package br.com.pokegio.berries;

import android.app.*;
import android.content.*;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Properties;
import java.lang.ref.WeakReference;

// Baixa o APK novo enquanto o app está aberto e instala ao fechar.
// Só atua na edição assinada com a chave permanente (br.com.pokegio.app).
public class Updater extends BroadcastReceiver {
 static final String APP_ID="br.com.pokegio.app",TAG="PokegioUpdate";
 static final String CHANNEL="https://raw.githubusercontent.com/rodezin12/POKEGIO/native-channel/native.properties";
 static final String RELEASES="https://github.com/rodezin12/POKEGIO/releases/download/native-v";

 static boolean supported(Context c){return APP_ID.equals(c.getPackageName());}
 static SharedPreferences store(Context c){return c.getSharedPreferences("atualizacao",Context.MODE_PRIVATE);}
 static File apk(Context c){return new File(c.getCacheDir(),"atualizacao.apk");}
 static String version(Context c){
  try{return c.getPackageManager().getPackageInfo(c.getPackageName(),0).versionName;}
  catch(android.content.pm.PackageManager.NameNotFoundException e){return "";}
 }
 static long current(Context c)throws Exception{
  android.content.pm.PackageInfo info=c.getPackageManager().getPackageInfo(c.getPackageName(),0);
  return Build.VERSION.SDK_INT>=28?info.getLongVersionCode():info.versionCode;
 }

 static void check(Context context){
  if(!supported(context))return;
  final Context c=context.getApplicationContext();
  new Thread(()->{
   // Sem rede ou sem canal publicado, o guia continua como está.
   try{download(c);}catch(Exception e){Log.w(TAG,"Atualização não baixada: "+e.getMessage());}
  }).start();
 }
 static synchronized void download(Context c)throws Exception{
  Properties p=new Properties();
  p.load(new ByteArrayInputStream(fetch(CHANNEL,8192)));
  String version=p.getProperty("version",""),sha=p.getProperty("apk.sha256","");
  if(!"1".equals(p.getProperty("protocol"))||!version.matches("\\d{1,2}\\.\\d{1,2}\\.\\d{1,2}")||sha.length()!=64)return;
  String[] v=version.split("\\.");
  long code=Long.parseLong(v[0])*10000+Long.parseLong(v[1])*100+Long.parseLong(v[2]);
  if(code<=current(c))return;
  int size=Integer.parseInt(p.getProperty("apk.size","0"));
  if(size<=0||size>60000000)return;
  if(!apk(c).isFile()||!sha.equals(hash(apk(c)))){
   byte[] data=fetch(RELEASES+version+"/POKEGIO-Android.apk",size);
   if(data.length!=size)throw new IOException("Tamanho inesperado");
   File part=new File(c.getCacheDir(),"atualizacao.parte");
   try(OutputStream out=new FileOutputStream(part)){out.write(data);}
   if(!sha.equals(hash(part))){part.delete();throw new IOException("Arquivo recusado");}
   if(!part.renameTo(apk(c)))throw new IOException("Não foi possível salvar");
  }
  SharedPreferences pstore=store(c);
  SharedPreferences.Editor edit=pstore.edit().putLong("code",code).putString("sha",sha).putString("version",version);
  if(pstore.getLong("code",0)!=code)edit.remove("ask").remove("failure").remove("deferred");
  edit.apply();
 }
 static byte[] fetch(String url,int limit)throws IOException{
  HttpURLConnection h=(HttpURLConnection)new URL(url).openConnection();
  h.setConnectTimeout(20000);h.setReadTimeout(30000);h.setUseCaches(false);
  try(InputStream in=h.getInputStream()){
   if(!"https".equals(h.getURL().getProtocol()))throw new IOException("Conexão sem HTTPS");
   ByteArrayOutputStream out=new ByteArrayOutputStream();
   byte[] block=new byte[65536];
   for(int n;(n=in.read(block))>0;){
    if(out.size()+n>limit)throw new IOException("Arquivo grande demais");
    out.write(block,0,n);
   }
   return out.toByteArray();
  }finally{h.disconnect();}
 }
 static String hash(File f)throws Exception{
  MessageDigest md=MessageDigest.getInstance("SHA-256");
  try(InputStream in=new FileInputStream(f)){
   byte[] block=new byte[65536];
   for(int n;(n=in.read(block))>0;)md.update(block,0,n);
  }
  StringBuilder s=new StringBuilder();
  for(byte b:md.digest())s.append(String.format("%02x",b&255));
  return s.toString();
 }

 // Ao fechar, só tente a atualização automática se não houver uma decisão pendente.
 static void install(Context context){
  if(!supported(context))return;
  final Context c=context.getApplicationContext();
  new Thread(()->{try{commit(c,false);}catch(Exception e){
   Log.w(TAG,"Instalação não iniciada",e);
   pending(c,"Não foi possível instalar o APK. Abra o POKEGIO para tentar de novo.");
  }}).start();
 }
 static synchronized void commit(Context c,boolean foreground)throws Exception{
  SharedPreferences p=store(c);
  if(!foreground&&p.getBoolean("ask",false))return;
  if(p.getLong("code",0)<=current(c)||!apk(c).isFile()||!hash(apk(c)).equals(p.getString("sha",""))){
   if(foreground)throw new IOException("Atualização indisponível ou inválida");
   return;
  }
  if(!c.getPackageManager().canRequestPackageInstalls()){
   if(foreground)throw new IOException("Permissão de instalação ausente");
   pending(c,"Abra o POKEGIO para autorizar a atualização do APK.");
   return;
  }
  PackageInstaller installer=c.getPackageManager().getPackageInstaller();
  int previous=p.getInt("session",-1);
  if(previous!=-1){
   if(!foreground)return;
   p.edit().remove("session").apply();
   try{installer.abandonSession(previous);}catch(RuntimeException ignored){}
  }
  PackageInstaller.SessionParams params=new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
  params.setAppPackageName(c.getPackageName());
  // A decisão final é do Android, inclusive ao voltar da permissão de instalação.
  if(Build.VERSION.SDK_INT>=31)params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
  int id=installer.createSession(params);
  try(PackageInstaller.Session session=installer.openSession(id)){
   try(InputStream in=new FileInputStream(apk(c));OutputStream out=session.openWrite("base.apk",0,apk(c).length())){
    byte[] block=new byte[65536];
    for(int n;(n=in.read(block))>0;)out.write(block,0,n);
    session.fsync(out);
   }
   // O sistema acrescenta o resultado ao intent, por isso ele precisa ser mutável.
   int flags=PendingIntent.FLAG_UPDATE_CURRENT|(Build.VERSION.SDK_INT>=31?PendingIntent.FLAG_MUTABLE:0);
   p.edit().putInt("session",id).putLong("sessionCode",p.getLong("code",0)).remove("failure").commit();
   session.commit(PendingIntent.getBroadcast(c,id,new Intent(c,Updater.class),flags).getIntentSender());
  }catch(Exception e){p.edit().remove("session").apply();installer.abandonSession(id);throw e;}
 }

 // Guarde só em memória a tela de confirmação da sessão, sem recriar o pedido
 // enquanto o Android espera a verificação ou uma escolha do usuário.
 static Intent confirmation;
 static int confirmationId=-1;
 @Override public void onReceive(Context c,Intent i){
  SharedPreferences p=store(c);
  int id=i.getIntExtra(PackageInstaller.EXTRA_SESSION_ID,-1);
  if(id<0||id!=p.getInt("session",-1))return;
  int status=i.getIntExtra(PackageInstaller.EXTRA_STATUS,PackageInstaller.STATUS_FAILURE);
  Prompt prompt=active.get();
  if(prompt!=null&&(!prompt.dialog.isShowing()||prompt.host.isFinishing()))prompt=null;
  if(status==PackageInstaller.STATUS_PENDING_USER_ACTION){
   confirmation=i.getParcelableExtra(Intent.EXTRA_INTENT);
   confirmationId=id;
   if(confirmation!=null&&prompt!=null&&prompt.busy){prompt.confirmWhenReady();return;}
   String message="Abra o POKEGIO para confirmar a atualização do APK.";
   if(prompt!=null)prompt.retry("Toque em Atualizar APK para confirmar a instalação.");
   else pending(c,message);
   return;
  }
  confirmation=null;
  p.edit().remove("session").remove("sessionCode").apply();
  if(status==PackageInstaller.STATUS_SUCCESS){clear(c);return;}
  Log.w(TAG,"Instalação recusada: "+i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
  String message;
  switch(status){
   case PackageInstaller.STATUS_FAILURE_ABORTED:message="Atualização cancelada.";break;
   case PackageInstaller.STATUS_FAILURE_STORAGE:message="Libere espaço no celular e tente novamente.";break;
   case PackageInstaller.STATUS_FAILURE_BLOCKED:message="O Android bloqueou a instalação.";break;
   case PackageInstaller.STATUS_FAILURE_CONFLICT:message="O APK não é compatível com a instalação atual. Mantenha seus dados e procure o suporte.";break;
   default:message="O Android não instalou o APK. Tente novamente.";
  }
  p.edit().putString("failure",message).putBoolean("ask",true).apply();
  if(prompt!=null)prompt.retry(message);
  else if(status!=PackageInstaller.STATUS_FAILURE_ABORTED)pending(c,message);
 }
 static void clear(Context c){
  confirmation=null;
  store(c).edit().clear().apply();
  c.getSystemService(NotificationManager.class).cancel(18);
 }
 // O aviso é opcional. A próxima abertura também oferece a atualização sem depender dele.
 static void pending(Context c,String message){
  store(c).edit().putBoolean("ask",true).apply();
  Intent screen=new Intent(c,Main.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
  NotificationManager nm=c.getSystemService(NotificationManager.class);
  if(!nm.areNotificationsEnabled())return;
  nm.createNotificationChannel(new NotificationChannel("atualizacao","Atualizações",NotificationManager.IMPORTANCE_DEFAULT));
  nm.notify(18,new Notification.Builder(c,"atualizacao").setSmallIcon(R.drawable.icon).setContentTitle("POKEGIO")
   .setContentText(message).setAutoCancel(true)
   .setContentIntent(PendingIntent.getActivity(c,18,screen,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT)).build());
 }
 static final int PERMISSION=73;
 static WeakReference<Prompt> active=new WeakReference<>(null);
 static Prompt onLaunch(Main c){
  if(!supported(c)||Main.Overlay.running)return null;
  SharedPreferences p=store(c);
  try{
   if(p.getLong("code",0)>current(c)&&apk(c).isFile()){
    if(!BerryAlarm.OPEN.equals(c.getIntent().getAction()))return new Prompt(c);
   }else if(p.contains("code"))clear(c);
  }catch(Exception e){Log.w(TAG,"Versão instalada indisponível",e);}
  check(c);
  return null;
 }
 static final class Prompt {
  final Main host;
  final AlertDialog dialog;
  final String versions;
  boolean busy;
  Prompt(Main c){
   host=c;
   active=new WeakReference<>(this);
   SharedPreferences p=store(c);
   p.edit().putBoolean("ask",true).apply();
   c.getSystemService(NotificationManager.class).cancel(18);
   versions="APK instalado "+version(c)+"    →    "+p.getString("version","nova versão")+"\n\n";
   boolean allowed=c.getPackageManager().canRequestPackageInstalls();
   boolean auto=allowed&&!p.getBoolean("deferred",false)&&!p.contains("failure");
   String tip=allowed?"O APK já foi baixado.":"O APK já foi baixado. Autorize o POKEGIO como fonte de instalação para atualizar automaticamente.";
   dialog=new AlertDialog.Builder(c).setTitle("Atualizar o POKEGIO")
    .setMessage(versions+p.getString("failure",tip))
    .setPositiveButton("Atualizar APK",null).setNegativeButton("Depois",(d,w)->later())
    .setOnCancelListener(d->later()).show();
   dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->begin());
   dialog.getWindow().getDecorView().getViewTreeObserver().addOnWindowFocusChangeListener(focused->{
    if(focused&&busy)confirmWhenReady();
   });
   if(auto)begin();
  }
  void later(){
   store(host).edit().putBoolean("deferred",true).apply();
   active.clear();
   host.update=null;
   check(host);
   host.openGuide();
  }
  void begin(){
   if(busy)return;
   if(!host.getPackageManager().canRequestPackageInstalls()){
    try{host.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
     Uri.parse("package:"+host.getPackageName())),PERMISSION);}
    catch(RuntimeException e){retry("O Android não abriu a permissão de instalação. Use o APK oficial pelo navegador.");}
    return;
   }
   busy=true;
   SharedPreferences p=store(host);
   p.edit().remove("deferred").apply();
   dialog.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(false);
   dialog.setMessage(versions+"Atualizando o POKEGIO…");
   if(confirmation!=null&&confirmationId==p.getInt("session",-1)&&p.getLong("sessionCode",0)==p.getLong("code",0)){
    confirmWhenReady();return;
   }
   confirmation=null;
   new Thread(()->{
    try{commit(host.getApplicationContext(),true);}
    catch(Exception e){
     Log.w(TAG,"Atualização não iniciada",e);
     host.runOnUiThread(()->retry("Não foi possível instalar. Toque em Depois para buscar o APK de novo."));
    }
   }).start();
  }
  void confirmWhenReady(){
   if(confirmation==null||!dialog.isShowing()||!dialog.getWindow().getDecorView().hasWindowFocus())return;
   Intent request=confirmation;
   confirmation=null;
   dialog.setMessage(versions+"Aguardando a verificação do Android…");
   try{host.startActivity(request);}
   catch(RuntimeException e){retry("O Android não conseguiu abrir a confirmação. Tente novamente.");}
  }
  void returnedFromSettings(){
   if(host.getPackageManager().canRequestPackageInstalls())begin();
   else retry("O Android ainda não autorizou a instalação pelo POKEGIO.");
  }
  void retry(String message){
   busy=false;
   dialog.setMessage(versions+message);
   dialog.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(true);
  }
 }
}

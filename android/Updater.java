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

// Baixa o APK novo enquanto o app está aberto e instala ao fechar.
// Só atua na edição assinada com a chave permanente (br.com.pokegio.app).
public class Updater extends BroadcastReceiver {
 static final String APP_ID="br.com.pokegio.app",TAG="PokegioUpdate";
 static final String CHANNEL="https://raw.githubusercontent.com/rodezin12/POKEGIO/native-channel/native.properties";
 static final String RELEASES="https://github.com/rodezin12/POKEGIO/releases/download/native-v";

 static boolean supported(Context c){return APP_ID.equals(c.getPackageName());}
 static SharedPreferences store(Context c){return c.getSharedPreferences("atualizacao",Context.MODE_PRIVATE);}
 static File apk(Context c){return new File(c.getCacheDir(),"atualizacao.apk");}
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
  store(c).edit().putLong("code",code).putString("sha",sha).apply();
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

 // Chamado ao fechar o guia e, se o Android pediu confirmação antes, na abertura seguinte.
 static void install(Context context){
  if(!supported(context))return;
  final Context c=context.getApplicationContext();
  new Thread(()->{try{commit(c);}catch(Exception e){Log.w(TAG,"Instalação não iniciada",e);}}).start();
 }
 static synchronized void commit(Context c)throws Exception{
  SharedPreferences p=store(c);
  if(p.getLong("code",0)<=current(c)||!apk(c).isFile()||!hash(apk(c)).equals(p.getString("sha","")))return;
  if(!c.getPackageManager().canRequestPackageInstalls()){
   p.edit().putBoolean("ask",true).apply();
   ask(c,new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+c.getPackageName())),
    "Toque e permita que o POKEGIO instale atualizações.");
   return;
  }
  PackageInstaller installer=c.getPackageManager().getPackageInstaller();
  PackageInstaller.SessionParams params=new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
  params.setAppPackageName(c.getPackageName());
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
   session.commit(PendingIntent.getBroadcast(c,id,new Intent(c,Updater.class),flags).getIntentSender());
  }catch(Exception e){installer.abandonSession(id);throw e;}
 }

 @Override public void onReceive(Context c,Intent i){
  int status=i.getIntExtra(PackageInstaller.EXTRA_STATUS,PackageInstaller.STATUS_FAILURE);
  if(status==PackageInstaller.STATUS_PENDING_USER_ACTION){
   Intent confirm=i.getParcelableExtra(Intent.EXTRA_INTENT);
   if(confirm==null)return;
   store(c).edit().putBoolean("ask",true).apply();
   ask(c,confirm,"Toque para concluir a atualização do POKEGIO.");
  }else if(status!=PackageInstaller.STATUS_SUCCESS){
   Log.w(TAG,"Instalação recusada: "+i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
  }
 }
 // Tenta abrir a tela do sistema e deixa uma notificação caso o Android bloqueie a abertura.
 static void ask(Context c,Intent screen,String message){
  screen.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
  NotificationManager nm=c.getSystemService(NotificationManager.class);
  nm.createNotificationChannel(new NotificationChannel("atualizacao","Atualizações",NotificationManager.IMPORTANCE_DEFAULT));
  nm.notify(18,new Notification.Builder(c,"atualizacao").setSmallIcon(R.drawable.icon).setContentTitle("POKEGIO")
   .setContentText(message).setAutoCancel(true)
   .setContentIntent(PendingIntent.getActivity(c,18,screen,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT)).build());
  try{c.startActivity(screen);}catch(RuntimeException e){Log.w(TAG,"Tela de atualização bloqueada",e);}
 }
 // Na abertura: conclui o que ficou pendente e procura uma versão nova.
 static void onLaunch(Context c){
  if(!supported(c))return;
  if(store(c).getBoolean("ask",false)){store(c).edit().remove("ask").apply();install(c);}
  else check(c);
 }
}

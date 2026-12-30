package br.com.pokegio.berries;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.util.Log;
import android.webkit.*;
import android.widget.Toast;
import org.json.*;
import java.util.*;

public final class BerryAlarm extends BroadcastReceiver {
 static final String CHANNEL="berries_v1", OPEN="br.com.pokegio.berries.OPEN";
 static final String WARNING="Colha o mais rápido possível para não ter perda de produção!";
 private static final String SYNC="POKEGIO.berries/1";
 static SharedPreferences store(Context c){return c.getSharedPreferences("berryTimers",0);}
 static NotificationManager manager(Context c){return c.getSystemService(NotificationManager.class);}
 static boolean exact(Context c){
  return Build.VERSION.SDK_INT<31 || c.getSystemService(AlarmManager.class).canScheduleExactAlarms();
 }
 static void channel(Context c){
  NotificationManager nm=manager(c);
  if(nm.getNotificationChannel(CHANNEL)!=null)return;
  NotificationChannel ch=new NotificationChannel(CHANNEL,"Regas e colheitas",NotificationManager.IMPORTANCE_HIGH);
  ch.setDescription("Lembretes dos lotes de berries confirmados");
  ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
  ch.setSound(Uri.parse("android.resource://"+c.getPackageName()+"/raw/berry_alert"),
    new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
  ch.enableVibration(true);
  ch.setVibrationPattern(new long[]{0,350,200,350,200,650});
  ch.enableLights(true);
  nm.createNotificationChannel(ch);
 }
 static boolean enabled(Context c){
  NotificationManager nm=manager(c);
  NotificationChannel ch=nm.getNotificationChannel(CHANNEL);
  return nm.areNotificationsEnabled()&&ch!=null&&ch.getImportance()!=NotificationManager.IMPORTANCE_NONE;
 }
 static JSONObject status(Context c) throws JSONException {
  NotificationChannel ch=manager(c).getNotificationChannel(CHANNEL);
  return new JSONObject().put("allowed",enabled(c)).put("exact",exact(c))
   .put("sound",ch!=null&&ch.getSound()!=null&&ch.getImportance()>=NotificationManager.IMPORTANCE_DEFAULT)
   .put("vibrate",ch!=null&&ch.shouldVibrate()).put("test",store(c).getLong("test",0));
 }
 static PendingIntent timer(Context c,int slot){
  Intent i=new Intent(c,BerryAlarm.class).setAction("br.com.pokegio.berries.TICK");
  return PendingIntent.getBroadcast(c,slot,i,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
 }
 static void arm(Context c,long at){
  AlarmManager am=c.getSystemService(AlarmManager.class);
  PendingIntent main=timer(c,40),backup=timer(c,41);
  if(at<=0){am.cancel(main);am.cancel(backup);return;}
  // O Android pode retirar a permissão e cancelar todos os alarmes exatos.
  // Mantenha um despertar inexato de reserva. Cada evento só é entregue uma vez.
  boolean precise=exact(c);
  am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at+(precise?120000L:0),backup);
  if(precise){
   try{am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,main);return;}
   catch(SecurityException e){am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,backup);}
  }
  am.cancel(main);
 }
 static boolean notifyLot(Context c,String id,String title,String text){
  if(!enabled(c))return false;
  Intent open=new Intent(c,Main.class).setAction(OPEN).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
  PendingIntent tap=PendingIntent.getActivity(c,26,open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  Notification n=new Notification.Builder(c,CHANNEL).setSmallIcon(R.drawable.icon)
   .setContentTitle(title).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text))
   .setCategory(Notification.CATEGORY_ALARM).setVisibility(Notification.VISIBILITY_PUBLIC)
   .setAutoCancel(true).setContentIntent(tap).build();
  try{manager(c).notify(id,26,n);return true;}
  catch(SecurityException ignored){return false;}
 }
 private static long earlier(long a,long b){return a==0?b:b==0?a:Math.min(a,b);}
 static String label(String s,int max){
  s=s.replaceAll("[\\p{Cntrl}]"," ").trim();
  return s.substring(0,Math.min(s.length(),max));
 }
 // Executado na thread principal. Há uma única fila para as duas janelas.
 static void sync(Context c,JSONArray lots) throws JSONException {
  if(lots.length()>2000)throw new JSONException("Lotes demais");
  JSONObject records=new JSONObject();
  for(int i=0;i<lots.length();i++){
   JSONObject l=lots.getJSONObject(i);
   String id=l.getString("id");
   long end=l.getLong("end"),water=l.getLong("water");
   if(!id.matches("[a-z0-9-]{1,72}")||end<=0||end>System.currentTimeMillis()+68*BerryPlan.H
      ||water<0||water>=end)throw new JSONException("Lote inválido");
   records.put(id,new JSONObject().put("end",end).put("water",water)
     .put("name",label(l.getString("name"),40)).put("number",Math.max(1,Math.min(9,l.optInt("n",1)))));
  }
  SharedPreferences p=store(c);
  JSONObject old=new JSONObject(p.getString("lots","{}"));
  for(Iterator<String> it=old.keys();it.hasNext();){
   String id=it.next();
   JSONObject before=old.getJSONObject(id),after=records.optJSONObject(id);
   if(after==null||after.getLong("water")!=before.getLong("water")||after.getLong("end")!=before.getLong("end"))
    manager(c).cancel(id,26);
   else after.put("sent",before.optLong("sent",0));
  }
  if(!p.edit().putString("lots",records.toString()).commit())throw new JSONException("Falha de gravação");
  check(c);
 }
 static void check(Context c) throws JSONException {
  channel(c);
  SharedPreferences p=store(c);
  JSONObject records=new JSONObject(p.getString("lots","{}"));
  long now=System.currentTimeMillis(),test=p.getLong("test",0),next=0;
  boolean changed=false;
  if(test>now)next=test;
  else if(test!=0){
   if(now-test<300000L)notifyLot(c,"_test","Teste de alarme · POKEGIO","Som e vibração para regas e colheitas.");
   p.edit().remove("test").commit();
  }
  for(Iterator<String> it=records.keys();it.hasNext();){
   String id=it.next();JSONObject l=records.getJSONObject(id);
   long end=l.getLong("end");
   BerryPlan.Event e=BerryPlan.resolve(l.getLong("water"),end,now);
   next=earlier(next,e.next);
   if(e.stage==0||l.optLong("sent",0)>=e.when)continue;
   boolean water=e.stage==1;
   String title=(water?"Hora de regar":"Hora de colher")+" · "+l.getString("name");
   String body=water?l.getInt("number")+"ª rega. Confira as gotas no jogo antes de regar.":WARNING;
   if(notifyLot(c,id,title,body)){
    l.put("sent",e.when);changed=true;
   }
  }
  if(changed)p.edit().putString("lots",records.toString()).commit();
  arm(c,next);
 }
 @Override public void onReceive(Context c,Intent i){
  try{check(c);}catch(Exception e){Log.e("BerryAlarm","Erro ao verificar prazos",e);}
 }

 // Só a página local pode iniciar uma edição ou solicitar alarmes.
 static WebChromeClient client(Main.Overlay overlay){
  return new WebChromeClient(){
   @Override public boolean onJsPrompt(WebView view,String url,String message,String data,JsPromptResult result){
    String page=view.getUrl();
    if(url==null||page==null||!Main.LOCAL.equals(url.split("[?#]",2)[0])
        ||!Main.LOCAL.equals(page.split("[?#]",2)[0])||data==null||data.length()>400000){
     result.cancel();return true;
    }
    Context c=view.getContext();
    boolean window="POKEGIO.support/1/window/message".equals(message)||"POKEGIO.support/1/window/email".equals(message);
    if(overlay!=null&&(window||"POKEGIO.support/1/message".equals(message)||"POKEGIO.support/1/email".equals(message))){
     overlay.editSupport(view,message.endsWith("/email"),data,result,window);
     return true;
    }
    if(!SYNC.equals(message)){result.cancel();return true;}
    try{
     JSONObject q=new JSONObject(data);
     channel(c);
     switch(q.getString("op")){
      case "sync":sync(c,q.getJSONArray("lots"));break;
      case "status":break;
      case "test":
       if(enabled(c)){
        store(c).edit().putLong("test",System.currentTimeMillis()+30000).commit();
        check(c);
       }
       break;
      case "exact":case "notifications":case "settings":
       c.startActivity(new Intent(c,Access.class).setAction(q.getString("op")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
       break;
      default:throw new JSONException("Comando desconhecido");
     }
     result.confirm(status(c).toString());
    }catch(Exception e){Log.w("BerryAlarm","Não foi possível executar o pedido",e);result.confirm("{}");}
    return true;
   }
  };
 }
 public static final class Access extends Activity {
  @Override protected void onCreate(Bundle b){
   super.onCreate(b);channel(this);
   String op=getIntent().getAction();
   if("notifications".equals(op)&&Build.VERSION.SDK_INT>=33
      &&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED
      &&(!store(this).getBoolean("asked",false)||shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))){
    store(this).edit().putBoolean("asked",true).apply();
    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},26);
    return;
   }
   if(b!=null){finish();return;}
   Intent i;
   if("exact".equals(op)&&Build.VERSION.SDK_INT>=31){
    i=new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getPackageName()));
   }else if(!manager(this).areNotificationsEnabled()){
    i=new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName());
   }else{
    i=new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName())
      .putExtra(Settings.EXTRA_CHANNEL_ID,CHANNEL);
   }
   try{startActivityForResult(i,27);}
   catch(RuntimeException e){Toast.makeText(this,"Abra as configurações do POKEGIO no Android.",Toast.LENGTH_LONG).show();finish();}
  }
  void done(){
   try{check(this);}catch(Exception e){Log.w("BerryAlarm","Falha ao reativar alarmes",e);}
   finish();
  }
  @Override public void onRequestPermissionsResult(int rc,String[] p,int[] r){super.onRequestPermissionsResult(rc,p,r);done();}
  @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);done();}
 }
}

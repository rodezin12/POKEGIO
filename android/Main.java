package br.com.pokegio.live;

import android.app.*;
import android.content.*;
import android.content.res.Configuration;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;

public class Main extends Activity {
 static final String LOCAL="https://appassets.androidplatform.net/assets/index.html";
 static final String REMOTE="https://raw.githubusercontent.com/rodezin12/POKEGIO/";
 static int dp(Context c,int n){return Math.round(n*c.getResources().getDisplayMetrics().density);}
 static TextView text(Context c,String s,int size){
  TextView t=new TextView(c);t.setGravity(Gravity.CENTER);t.setText(s);t.setTextSize(size);
  t.setTextColor(0xffeaf9ff);return t;
 }
 static WebView browser(Context c,boolean floating){
  WebView w=new WebView(c);w.setBackgroundColor(0xff07111e);
  WebSettings s=w.getSettings();s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setGeolocationEnabled(false);
  s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  w.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    return !LOCAL.equals(r.getUrl().toString().split("[?#]",2)[0]);
   }
   @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    String u=r.getUrl().toString();
    if(u.startsWith(REMOTE)&&"GET".equals(r.getMethod()))return null;
    if(LOCAL.equals(u.split("[?#]",2)[0])&&r.isForMainFrame()){
     try{return new WebResourceResponse("text/html","UTF-8",c.getAssets().open("index.html"));}catch(IOException ignore){}
    }
    return new WebResourceResponse("text/plain","utf-8",new ByteArrayInputStream(new byte[0]));
   }
  });
  w.loadUrl(LOCAL+(floating?"?floating=1":""));return w;
 }
 boolean normal=false;
 WebView standalone;
 @Override public void onCreate(Bundle saved){
  super.onCreate(saved);
  LinearLayout box=new LinearLayout(this);box.setOrientation(LinearLayout.VERTICAL);
  int p=dp(this,18);box.setPadding(p,p,p,p);box.setBackgroundColor(0xff081523);
  box.addView(text(this,"POKEGIO",25));
  TextView tip=text(this,"Permita a sobreposição para consultar o guia durante o jogo. Você também pode abrir o guia em uma janela comum.",15);
  tip.setPadding(0,p,0,p);box.addView(tip);
  Button enable=new Button(this);enable.setText("Ativar janela flutuante");box.addView(enable);
  Button skip=new Button(this);skip.setText("Abrir sem sobreposição");box.addView(skip);
  enable.setOnClickListener(v->{
   try{startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:"+getPackageName())));}
   catch(Exception e){Toast.makeText(this,"Use as configurações de sobreposição do Android.",Toast.LENGTH_LONG).show();}
  });
  skip.setOnClickListener(v->regular());
  setContentView(box);
 }
 void regular(){normal=true;standalone=browser(this,false);setContentView(standalone);getWindow().setLayout(-1,-1);}
 @Override public void onResume(){
  super.onResume();
  if(!normal&&Settings.canDrawOverlays(this)){
   try{startForegroundService(new Intent(this,Overlay.class));finish();}
   catch(RuntimeException e){regular();}
  }
 }
 @Override public void onBackPressed(){if(standalone!=null&&standalone.canGoBack())standalone.goBack();else super.onBackPressed();}
 @Override public void onDestroy(){if(standalone!=null)standalone.destroy();super.onDestroy();}

 public static class Overlay extends Service {
  WindowManager wm;WindowManager.LayoutParams lp;
  LinearLayout panel;FrameLayout shell;ImageView icon;WebView web;
  int width,height,top,left,screenW,screenH;boolean small,attached,wide;
  SharedPreferences pref;
  int d(int n){return dp(this,n);}
  static int clamp(int n,int min,int max){return Math.max(Math.min(min,max),Math.min(max,n));}
  @Override public IBinder onBind(Intent i){return null;}
  @Override public void onCreate(){
   super.onCreate();String id="guia";
   NotificationManager nm=getSystemService(NotificationManager.class);
   nm.createNotificationChannel(new NotificationChannel(id,"Janela flutuante",NotificationManager.IMPORTANCE_LOW));
   int flags=PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT;
   PendingIntent open=PendingIntent.getActivity(this,1,new Intent(this,Main.class),flags);
   PendingIntent quit=PendingIntent.getService(this,2,new Intent(this,Overlay.class).setAction("close"),flags);
   startForeground(17,new Notification.Builder(this,id).setSmallIcon(R.drawable.icon).setContentTitle("POKEGIO")
    .setContentText("Toque para restaurar o guia.").setContentIntent(open).setOngoing(true)
    .addAction(new Notification.Action.Builder((android.graphics.drawable.Icon)null,"Fechar",quit).build()).build());
   wm=getSystemService(WindowManager.class);pref=getSharedPreferences("janela",MODE_PRIVATE);
  }
  @Override public int onStartCommand(Intent it,int flags,int startId){
   if(!Settings.canDrawOverlays(this)||it==null||"close".equals(it.getAction())){stopSelf();return START_NOT_STICKY;}
   try{if(!attached)setup();else if(small)collapse(false);}catch(RuntimeException e){stopSelf();}
   return START_NOT_STICKY;
  }
  void setup(){
   shell=new FrameLayout(this);GradientDrawable bg=new GradientDrawable();bg.setCornerRadius(d(16));bg.setColor(0xff0a1a2d);bg.setStroke(d(1),0xff33546b);
   shell.setBackground(bg);shell.setClipToOutline(true);panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);
   shell.addView(panel,new FrameLayout.LayoutParams(-1,-1));
   LinearLayout bar=new LinearLayout(this);
   TextView drag=text(this,"⠿  POKEGIO",14);drag.setGravity(Gravity.CENTER_VERTICAL);drag.setPadding(d(12),0,0,0);
   drag.setContentDescription("Mover janela");drag.setOnTouchListener(motion(false));
   bar.addView(drag,new LinearLayout.LayoutParams(0,-1,1));
   TextView minus=text(this,"−",25),close=text(this,"×",24),resize=text(this,"◢",17);
   minus.setContentDescription("Minimizar");minus.setOnClickListener(v->collapse(true));
   close.setContentDescription("Fechar");close.setOnClickListener(v->stopSelf());
   resize.setContentDescription("Ajustar tamanho");resize.setOnTouchListener(motion(true));
   bar.addView(resize,d(44),-1);bar.addView(minus,d(44),-1);bar.addView(close,d(44),-1);
   panel.addView(bar,-1,d(40));web=browser(this,true);panel.addView(web,new LinearLayout.LayoutParams(-1,0,1));
   icon=new ImageView(this);icon.setImageResource(R.drawable.icon);icon.setContentDescription("Restaurar POKEGIO");
   icon.setVisibility(View.GONE);icon.setOnClickListener(v->collapse(false));icon.setOnTouchListener(motion(false));
   shell.addView(icon,new FrameLayout.LayoutParams(-1,-1));
   lp=new WindowManager.LayoutParams(d(300),d(450),WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
     WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE|WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,PixelFormat.TRANSLUCENT);
   lp.gravity=Gravity.TOP|Gravity.LEFT;readSize();wm.addView(shell,lp);attached=true;
  }
  String key(){return wide?"l":"p";}
  void readSize(){
   DisplayMetrics dm=new DisplayMetrics();wm.getDefaultDisplay().getMetrics(dm);
   screenW=dm.widthPixels;screenH=dm.heightPixels;wide=screenW>screenH;
   String k=key();int w=pref.getInt(k+"w",Math.min(d(376),(int)(screenW*(wide?.40:.87))));
   int h=pref.getInt(k+"h",Math.min(d(650),(int)(screenH*(wide?.81:.71))));
   width=clamp(w,d(224),screenW);height=clamp(h,d(184),screenH);
   left=pref.getInt(k+"x",wide?screenW-width-d(8):(screenW-width)/2);top=pref.getInt(k+"y",(screenH-height)/2);
   lp.width=small?d(54):width;lp.height=small?d(54):height;
   lp.x=small?pref.getInt(k+"ix",screenW-d(60)):left;lp.y=small?pref.getInt(k+"iy",screenH/2):top;layout();
  }
  void remember(){
   String k=key();SharedPreferences.Editor e=pref.edit();
   if(small)e.putInt(k+"ix",lp.x).putInt(k+"iy",lp.y);
   else e.putInt(k+"x",lp.x).putInt(k+"y",lp.y).putInt(k+"w",lp.width).putInt(k+"h",lp.height);
   e.apply();
  }
  void collapse(boolean now){remember();small=now;panel.setVisibility(now?View.GONE:View.VISIBLE);icon.setVisibility(now?View.VISIBLE:View.GONE);if(now)web.onPause();else web.onResume();readSize();}
  void layout(){
   lp.x=clamp(lp.x,0,screenW-lp.width);lp.y=clamp(lp.y,0,screenH-lp.height);
   if(attached)try{wm.updateViewLayout(shell,lp);}catch(RuntimeException e){stopSelf();}
  }
  View.OnTouchListener motion(boolean size){
   return new View.OnTouchListener(){
    int x,y,w,h;float a,b;boolean moved;
    public boolean onTouch(View v,MotionEvent ev){
     int dx=Math.round(ev.getRawX()-a),dy=Math.round(ev.getRawY()-b);
     switch(ev.getActionMasked()){
      case MotionEvent.ACTION_DOWN:a=ev.getRawX();b=ev.getRawY();x=lp.x;y=lp.y;w=lp.width;h=lp.height;moved=false;break;
      case MotionEvent.ACTION_MOVE:
       if(!moved&&Math.abs(dx)+Math.abs(dy)<d(5))break;moved=true;
       if(size){lp.width=clamp(w+dx,d(224),screenW);lp.height=clamp(h+dy,d(184),screenH);}
       else{lp.x=x+dx;lp.y=y+dy;}layout();break;
      case MotionEvent.ACTION_UP:if(!moved&&v==icon)v.performClick();else remember();break;
      case MotionEvent.ACTION_CANCEL:remember();break;
     }
     return true;
    }
   };
  }
  @Override public void onConfigurationChanged(Configuration c){super.onConfigurationChanged(c);if(attached)readSize();}
  @Override public void onDestroy(){if(attached){wm.removeViewImmediate(shell);attached=false;}if(web!=null)web.destroy();stopForeground(true);super.onDestroy();}
 }
}

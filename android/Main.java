package br.com.pokegio.berries;

import android.app.*;
import android.content.*;
import android.content.res.Configuration;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.util.Log;
import android.hardware.display.DisplayManager;
import br.com.pokegio.berries.PanelSize.Box;
import br.com.pokegio.berries.PanelSize.Handle;
import android.view.*;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.text.InputType;
import android.text.InputFilter;
import android.webkit.*;
import android.widget.*;
import java.io.*;

public class Main extends Activity {
 static final String LOCAL="https://appassets.androidplatform.net/assets/index.html";
 static final String REMOTE="https://raw.githubusercontent.com/rodezin12/POKEGIO/";
 static final String SUPPORT="https://formspree.io/f/xeakvjpd";
 static int dp(Context c,int n){return Math.round(n*c.getResources().getDisplayMetrics().density);}
 static TextView text(Context c,String s,int size){
  TextView t=new TextView(c);t.setGravity(Gravity.CENTER);t.setText(s);t.setTextSize(size);
  t.setTextColor(0xffeaf9ff);return t;
 }
 static final String TAG="PokegioOverlay";
 interface RendererLoss {void lost(WebView view);}
 static void release(WebView view){
  if(view.getParent() instanceof ViewGroup)((ViewGroup)view.getParent()).removeView(view);
  view.destroy();
 }
 static Button reloadButton(Context context,Runnable reload){
  Button button=new Button(context);
  button.setText("O guia foi interrompido. Toque para reabrir.");
  button.setOnClickListener(v->reload.run());
  return button;
 }
 static WebView browser(Context c,boolean floating,RendererLoss owner){
  WebView w=new WebView(c);w.setBackgroundColor(0xff07111e);
  WebSettings s=w.getSettings();s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setGeolocationEnabled(false);
  s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  s.setUserAgentString(s.getUserAgentString()+" POKEGIO-Alarms/1"+(floating?" POKEGIO-Support/1":""));
  w.setWebChromeClient(BerryAlarm.client(floating?(Overlay)c:null));
  w.setWebViewClient(new WebViewClient(){
   @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){
    Log.w(TAG,"Renderizador do guia encerrado. Falha interna="+detail.didCrash());
    release(view);
    owner.lost(view);
    return true;
   }
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    return !LOCAL.equals(r.getUrl().toString().split("[?#]",2)[0]);
   }
   @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    String u=r.getUrl().toString();
    if(u.startsWith(REMOTE)&&"GET".equals(r.getMethod()))return null;
    if(SUPPORT.equals(u)&&!r.isForMainFrame()&&"POST".equals(r.getMethod()))return null;
    if(LOCAL.equals(u.split("[?#]",2)[0])&&r.isForMainFrame()){
     try{return new WebResourceResponse("text/html","UTF-8",c.getAssets().open("index.html"));}catch(IOException ignore){}
    }
    return new WebResourceResponse("text/plain","utf-8",new ByteArrayInputStream(new byte[0]));
   }
  });
  boolean plant=floating?((Overlay)c).wantLots:BerryAlarm.OPEN.equals(((Main)c).getIntent().getAction());
  w.loadUrl(LOCAL+"?apk="+Uri.encode(Updater.version(c))+(floating?"&floating=1&supportIme=1&supportWindow=1":"")+(plant?"#berries":""));return w;
 }
 static void openLots(WebView view){
  if(view!=null)view.evaluateJavascript("window.dispatchEvent(new Event('pg-alert'));location.hash='berries';",null);
 }
 @Override protected void onNewIntent(Intent i){
  super.onNewIntent(i);setIntent(i);
  if(update==null&&BerryAlarm.OPEN.equals(i.getAction())){
   if(standalone!=null)openLots(standalone);
   else if(!Settings.canDrawOverlays(this))regular();
  }
 }
 boolean normal=false;
 Updater.Prompt update;
 WebView standalone;
 @Override public void onCreate(Bundle saved){
  super.onCreate(saved);
  LinearLayout box=new LinearLayout(this);box.setOrientation(LinearLayout.VERTICAL);
  int p=dp(this,18);box.setPadding(p,p,p,p);box.setBackgroundColor(0xff081523);
  box.addView(text(this,"POKEGIO",25));
  TextView tip=text(this,"Para usar o guia sobre o jogo, ative a janela flutuante. Arraste o título para mover e os cantos inferiores para redimensionar. O quadrado entre − e × maximiza ou restaura a janela.",15);
  tip.append(" Toque em ◐ para ajustar a opacidade da janela de 30% a 100%.");
  tip.setPadding(0,p,0,p);box.addView(tip);
  Button enable=new Button(this);enable.setText("Ativar janela flutuante");box.addView(enable);
  Button skip=new Button(this);skip.setText("Abrir sem sobreposição");box.addView(skip);
  enable.setOnClickListener(v->{
   try{startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:"+getPackageName())));}
   catch(Exception e){Toast.makeText(this,"Use as configurações de sobreposição do Android.",Toast.LENGTH_LONG).show();}
  });
  skip.setOnClickListener(v->regular());
  ScrollView intro=new ScrollView(this);intro.addView(box);setContentView(intro);
  update=Updater.onLaunch(this);
  if(BerryAlarm.OPEN.equals(getIntent().getAction())&&!Settings.canDrawOverlays(this))regular();
 }
 void regular(){
  normal=true;
  standalone=browser(this,false,view->{
   if(standalone!=view)return;
   standalone=null;
   if(!isFinishing()&&!isDestroyed())setContentView(reloadButton(this,this::regular));
  });
  setContentView(standalone);getWindow().setLayout(-1,-1);
 }
 @Override public void onResume(){
  super.onResume();
  if(update==null)openGuide();
 }
 void openGuide(){
  if(!normal&&Settings.canDrawOverlays(this)){
   try{startForegroundService(new Intent(this,Overlay.class).setAction(BerryAlarm.OPEN.equals(getIntent().getAction())?BerryAlarm.OPEN:null));finish();}
   catch(RuntimeException e){regular();}
  }
 }
 @Override protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(request==Updater.PERMISSION&&update!=null)update.returnedFromSettings();
 }
 @Override public void onBackPressed(){if(standalone!=null&&standalone.canGoBack())standalone.goBack();else super.onBackPressed();}
 @Override public void onDestroy(){
  if(update!=null)update.dialog.dismiss();
  if(standalone!=null){release(standalone);standalone=null;if(isFinishing())Updater.install(this);}
  super.onDestroy();
 }

 // Alternativa acionada pelo usuário em aparelhos que impedem o teclado em sobreposições.
 // A atividade é privada. Nenhum rascunho passa pelo Intent nem é gravado no aparelho.
 public static final class SupportWindow extends Activity {
  static java.lang.ref.WeakReference<Overlay.SupportEditor> pending;
  Overlay.SupportEditor session;
  @Override public void onCreate(Bundle state){
   super.onCreate(state);
   session=pending==null?null:pending.get();
   pending=null;
   if(session==null||!session.moveTo(this)){session=null;finish();return;}
   getWindow().setLayout(WindowManager.LayoutParams.MATCH_PARENT,WindowManager.LayoutParams.WRAP_CONTENT);
  }
  @Override protected void onStop(){
   super.onStop();
   if(session!=null&&!isChangingConfigurations())session.finish(true);
  }
 }

 public static class Overlay extends Service {
  static boolean running;
  WindowManager wm;WindowManager.LayoutParams lp;
  LinearLayout panel;FrameLayout shell,content;ImageView icon;WebView web;
  PanelSize bounds;
  Box window,bubble;
  TextView drag;
  View maximize;
  int opacity;
  LinearLayout opacityBar;
  LinearLayout edge;
  GradientDrawable background;
  boolean small,maximized,attached,wantLots;
  SupportEditor editor;
  SharedPreferences pref;
  int d(int n){return dp(this,n);}
  @Override public IBinder onBind(Intent i){return null;}
  @Override public void onCreate(){
   super.onCreate();running=true;String id="guia";
   NotificationManager nm=getSystemService(NotificationManager.class);
   nm.createNotificationChannel(new NotificationChannel(id,"Janela flutuante",NotificationManager.IMPORTANCE_LOW));
   int flags=PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT;
   PendingIntent open=PendingIntent.getActivity(this,1,new Intent(this,Main.class),flags);
   PendingIntent quit=PendingIntent.getService(this,2,new Intent(this,Overlay.class).setAction("close"),flags);
   startForeground(17,new Notification.Builder(this,id).setSmallIcon(R.drawable.icon).setContentTitle("POKEGIO")
    .setContentText("Toque para restaurar o guia.").setContentIntent(open).setOngoing(true)
    .addAction(new Notification.Action.Builder((android.graphics.drawable.Icon)null,"Fechar",quit).build()).build());
   Context ui=this;
   if(Build.VERSION.SDK_INT>=30){
    Display display=getSystemService(DisplayManager.class).getDisplay(Display.DEFAULT_DISPLAY);
    ui=createDisplayContext(display).createWindowContext(WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,null);
   }
   wm=ui.getSystemService(WindowManager.class);pref=getSharedPreferences("janela",MODE_PRIVATE);
  }
  @Override public int onStartCommand(Intent it,int flags,int startId){
   if(!Settings.canDrawOverlays(this)||it==null||"close".equals(it.getAction())){stopSelf();return START_NOT_STICKY;}
   wantLots=BerryAlarm.OPEN.equals(it.getAction());
   if(!attached){
    try{setup();}catch(RuntimeException e){Log.e(TAG,"Falha ao abrir a sobreposição",e);stopSelf();}
   }else{if(small)collapse(false);if(wantLots)openLots(web);}
   return START_NOT_STICKY;
  }
  void setup(){
   shell=new FrameLayout(this);shell.setMotionEventSplittingEnabled(false);
   shell.setOnTouchListener((v,event)->{
    if(editor==null||editor.activity!=null||event.getActionMasked()!=MotionEvent.ACTION_OUTSIDE)return false;
    editor.finish(true);
    return true;
   });
   background=new GradientDrawable();background.setColor(0xff0a1a2d);background.setStroke(d(1),0xff33546b);
   shell.setBackground(background);shell.setClipToOutline(true);
   panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);
   shell.addView(panel,new FrameLayout.LayoutParams(-1,-1));
   LinearLayout bar=new LinearLayout(this);
   bar.setLayoutDirection(View.LAYOUT_DIRECTION_LTR);
   drag=text(this,"⠿  POKEGIO",13);drag.setGravity(Gravity.CENTER_VERTICAL);drag.setPadding(d(10),0,0,0);drag.setSingleLine();
   drag.setOnTouchListener(motion(Handle.MOVE));
   bar.addView(drag,new LinearLayout.LayoutParams(0,-1,1));
   TextView toggle=text(this,"◐",23);
   toggle.setTextColor(0xff84e8fa);toggle.setContentDescription("Ajustar opacidade");
   toggle.setOnClickListener(v->{if(editor==null)opacityBar.setVisibility(opacityBar.isShown()?View.GONE:View.VISIBLE);});
   bar.addView(toggle,d(40),-1);
   TextView minus=text(this,"−",25),close=text(this,"×",24);
   minus.setContentDescription("Minimizar");minus.setOnClickListener(v->collapse(true));
   close.setContentDescription("Fechar");close.setOnClickListener(v->stopSelf());
   maximize=new View(this){
    final Paint stroke=linePaint();
    @Override protected void onDraw(Canvas c){
     float x=getWidth()/2f,y=getHeight()/2f,r=d(7);
     if(maximized){
      c.translate(-d(2),d(2));
      c.drawLine(x-r+d(4),y-r,x-r+d(4),y-r-d(4),stroke);
      c.drawLine(x-r+d(4),y-r-d(4),x+r+d(4),y-r-d(4),stroke);
      c.drawLine(x+r+d(4),y-r-d(4),x+r+d(4),y+r-d(4),stroke);
      c.drawLine(x+r+d(4),y+r-d(4),x+r,y+r-d(4),stroke);
     }
     c.drawRoundRect(x-r,y-r,x+r,y+r,d(2),d(2),stroke);
    }
   };
   maximize.setFocusable(true);
   maximize.setOnClickListener(v->{maximized=!maximized;showMode();});
   bar.addView(minus,d(44),-1);bar.addView(maximize,d(44),-1);bar.addView(close,d(44),-1);
   panel.addView(bar,-1,d(PanelSize.BAR_DP));
   opacity=Math.max(30,Math.min(100,pref.getInt("opacity",100)));
   opacityBar=new LinearLayout(this);
   opacityBar.setGravity(Gravity.CENTER_VERTICAL);opacityBar.setBackgroundColor(0xff123249);
   opacityBar.setPadding(d(8),0,d(8),0);opacityBar.setVisibility(View.GONE);
   opacityBar.setLayoutDirection(View.LAYOUT_DIRECTION_LTR);
   TextView percent=text(this,opacity+"%",13);
   SeekBar level=new SeekBar(this);
   level.setContentDescription("Opacidade da janela em porcentagem");
   level.setMin(30);level.setMax(100);level.setProgress(opacity);
   android.content.res.ColorStateList ice=android.content.res.ColorStateList.valueOf(0xff84e8fa);
   level.setProgressTintList(ice);level.setThumbTintList(ice);
   level.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){
    public void onStartTrackingTouch(SeekBar b){}
    public void onStopTrackingTouch(SeekBar b){pref.edit().putInt("opacity",opacity).apply();}
    public void onProgressChanged(SeekBar b,int n,boolean user){
     opacity=n;percent.setText(n+"%");layout();
     if(!b.isPressed())pref.edit().putInt("opacity",n).apply();
    }
   });
   TextView reset=text(this,"100%",13);
   reset.setContentDescription("Restaurar opacidade total");reset.setTextColor(0xff84e8fa);
   reset.setOnClickListener(v->level.setProgress(100));
   opacityBar.addView(percent,d(42),-1);
   opacityBar.addView(level,new LinearLayout.LayoutParams(0,-1,1));
   opacityBar.addView(reset,d(48),-1);
   panel.addView(opacityBar,-1,d(44));
   content=new FrameLayout(this);
   panel.addView(content,new LinearLayout.LayoutParams(-1,0,1));
   loadGuide();
   // Borda própria para não interceptar rolagem, links nem o botão Próximo.
   edge=new LinearLayout(this);edge.setLayoutDirection(View.LAYOUT_DIRECTION_LTR);
   edge.addView(grip(Handle.LOWER_LEFT,"Arraste o canto esquerdo para redimensionar"),d(60),-1);
   edge.addView(grip(Handle.BOTTOM,"Arraste para ajustar a altura"),new LinearLayout.LayoutParams(0,-1,1));
   edge.addView(grip(Handle.LOWER_RIGHT,"Arraste o canto direito para redimensionar"),d(60),-1);
   panel.addView(edge,-1,d(PanelSize.EDGE_DP));
   icon=new ImageView(this);icon.setImageResource(R.drawable.icon);icon.setContentDescription("Restaurar POKEGIO");
   icon.setVisibility(View.GONE);icon.setOnClickListener(v->collapse(false));icon.setOnTouchListener(motion(Handle.MOVE));
   shell.addView(icon,new FrameLayout.LayoutParams(-1,-1));
   lp=new WindowManager.LayoutParams(d(300),d(450),WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
     WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE|WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,PixelFormat.TRANSLUCENT);
   lp.gravity=Gravity.TOP|Gravity.LEFT;
   readSize();wm.addView(shell,lp);attached=true;
  }
  Paint linePaint(){
   Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);p.setColor(0xff84e8fa);
   p.setStrokeWidth(d(2));p.setStrokeCap(Paint.Cap.ROUND);p.setStyle(Paint.Style.STROKE);return p;
  }
  View grip(Handle handle,String hint){
   View v=new View(this){
    final Paint stroke=linePaint();
    @Override protected void onDraw(Canvas c){
     float x=getWidth()/2f,y=getHeight()/2f;
     if(handle==Handle.BOTTOM){
      c.drawLine(x-d(16),y,x+d(16),y,stroke);return;
     }
     if(handle==Handle.LOWER_RIGHT)c.scale(-1,1,x,y);
     c.drawLine(d(10),y-d(6),d(22),y+d(6),stroke);
     c.drawLine(d(18),y-d(6),d(30),y+d(6),stroke);
    }
   };
   v.setContentDescription(hint);v.setOnTouchListener(motion(handle));return v;
  }
  String key(){return bounds.landscape?"l":"p";}
  int defaultLeft(int w){return bounds.landscape?bounds.screenW-w-d(8):(bounds.screenW-w)/2;}
  // O serviço pode receber a rotação antes de o WindowContext atualizar as
  // métricas. Espere a orientação certa antes de consultar as preferências.
  int orientation,framesLeft;
  final Runnable refreshBounds=()->{if(attached)readSize();};
  void readSize(){
   PanelSize next;
   DisplayMetrics dm=getResources().getDisplayMetrics();
   if(Build.VERSION.SDK_INT>=30){
    WindowMetrics metrics=wm.getCurrentWindowMetrics();
    Rect screen=metrics.getBounds();
    int types=WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout();
    lp.setFitInsetsTypes(types);
    Insets insets=metrics.getWindowInsets().getInsetsIgnoringVisibility(types);
    next=new PanelSize(screen.width()-insets.left-insets.right,screen.height()-insets.top-insets.bottom,dm.density);
   }else{
    DisplayMetrics legacy=new DisplayMetrics();wm.getDefaultDisplay().getMetrics(legacy);
    next=new PanelSize(legacy.widthPixels,legacy.heightPixels,legacy.density);
   }
   if(orientation!=Configuration.ORIENTATION_UNDEFINED &&
      next.landscape!=(orientation==Configuration.ORIENTATION_LANDSCAPE) && framesLeft>0){
    framesLeft--;shell.postOnAnimation(refreshBounds);return;
   }
   bounds=next;
   String k=key();
   int w=bounds.width(pref.getInt(k+"w",bounds.defaultW)),h=bounds.height(pref.getInt(k+"h",bounds.defaultH));
   window=bounds.fit(pref.getInt(k+"x",defaultLeft(w)),pref.getInt(k+"y",(bounds.screenH-h)/2),w,h);
   int size=Math.min(d(54),Math.min(bounds.screenW,bounds.screenH));
   bubble=new Box(bounds.left(pref.getInt(k+"ix",bounds.screenW-d(60)),size),
      bounds.top(pref.getInt(k+"iy",bounds.screenH/2),size),size,size);
   showMode();
  }
  void remember(){
   String k=key();SharedPreferences.Editor e=pref.edit();
   if(small)e.putInt(k+"ix",bubble.x).putInt(k+"iy",bubble.y);
   else if(!maximized)e.putInt(k+"x",window.x).putInt(k+"y",window.y).putInt(k+"w",window.w).putInt(k+"h",window.h);
   e.apply();
  }
  void loadGuide(){
   content.removeAllViews();
   web=browser(this,true,view->{
    if(web!=view)return;
    web=null;
    if(editor!=null)editor.finish(false);
    // Enquanto só o ícone está visível, não recrie o renderizador.
    // Se o guia estava aberto, evite um ciclo de recargas após uma falha.
    if(attached&&panel.getVisibility()==View.VISIBLE)offerReload();
   });
   content.addView(web);
  }
  void offerReload(){
   content.removeAllViews();
   content.addView(reloadButton(this,this::reopenGuide));
  }
  void reopenGuide(){
   try{loadGuide();}
   catch(RuntimeException e){
    Log.w(TAG,"Falha ao recarregar o guia",e);
    offerReload();
   }
  }
  // Enquanto o formulário aguarda o resultado, só o EditText recebe as teclas.
  void editSupport(WebView source,boolean email,String value,JsPromptResult result,boolean window){
   if(source!=web||!attached||small||editor!=null||value.length()>(email?254:5000)){
    result.cancel();return;
   }
   editor=new SupportEditor(email,value,result);
   editor.open();
   if(window&&editor!=null)editor.openWindow();
  }
  final class SupportEditor {
   final JsPromptResult result;
   final LinearLayout container=new LinearLayout(Overlay.this);
   final EditText field;
   final TextView keyboard;
   SupportWindow activity;
   int attempts;
   final Runnable requestIme=this::showKeyboard;
   final int oldFlags=lp.flags,oldMode=lp.softInputMode,oldBar=opacityBar.getVisibility();
   SupportEditor(boolean email,String value,JsPromptResult reply){
    result=reply;
    String label=email?"E-mail":"Mensagem";
    container.setOrientation(LinearLayout.VERTICAL);
    container.setBackgroundColor(0xff0b1524);
    container.setPadding(d(5),0,d(5),d(5));
    LinearLayout controls=new LinearLayout(Overlay.this);
    TextView cancel=text(Overlay.this,"Cancelar",13),done=text(Overlay.this,"Pronto",13);
    keyboard=text(Overlay.this,"Teclado",13);
    keyboard.setContentDescription("Abrir teclado em uma janela do Android");
    keyboard.setTextColor(0xff8de5f5);keyboard.setBackgroundColor(0xff143651);
    keyboard.setOnClickListener(v->openWindow());
    done.setBackgroundColor(0xff08758e);
    cancel.setOnClickListener(v->finish(false));
    done.setOnClickListener(v->finish(true));
    controls.addView(cancel,d(58),-1);
    controls.addView(keyboard,new LinearLayout.LayoutParams(0,-1,1));
    controls.addView(done,d(54),-1);
    container.addView(controls,-1,d(40));
    field=new EditText(Overlay.this){
     @Override public void onWindowFocusChanged(boolean focused){
      super.onWindowFocusChanged(focused);
      if(focused)requestKeyboard();
     }
     @Override public boolean onKeyPreIme(int key,KeyEvent event){
      if(key!=KeyEvent.KEYCODE_BACK)return super.onKeyPreIme(key,event);
      if(event.getAction()==KeyEvent.ACTION_UP&&!event.isCanceled())finish(true);
      return true;
     }
    };
    field.setHint(label);field.setTextSize(16);
    field.setSaveEnabled(false);
    field.setOnClickListener(v->requestKeyboard());
    field.setBackgroundColor(0xff06111f);field.setTextColor(Color.WHITE);field.setHintTextColor(0xff9db7d4);
    field.setPadding(d(8),d(6),d(8),d(6));
    field.setGravity(Gravity.START|Gravity.TOP);
    field.setSingleLine(email);
    field.setInputType(InputType.TYPE_CLASS_TEXT|(email?InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS:
      InputType.TYPE_TEXT_FLAG_MULTI_LINE|InputType.TYPE_TEXT_FLAG_CAP_SENTENCES));
    field.setFilters(new InputFilter[]{new InputFilter.LengthFilter(email?254:5000)});
    field.setImeOptions(EditorInfo.IME_FLAG_NO_EXTRACT_UI|(email?EditorInfo.IME_ACTION_DONE:EditorInfo.IME_ACTION_NONE));
    if(email)field.setOnEditorActionListener((v,id,e)->{
     if(id!=EditorInfo.IME_ACTION_DONE)return false;
     finish(true);return true;
    });
    field.setText(value);field.setSelection(field.length());
    container.addView(field,new LinearLayout.LayoutParams(-1,0,1));
   }
   void requestKeyboard(){
    if(editor!=this)return;
    handler.removeCallbacks(requestIme);
    attempts=0;
    handler.post(requestIme);
   }
   void showKeyboard(){
    if(editor!=this||!attached||small||!field.isAttachedToWindow())return;
    if(!field.isFocused())field.requestFocus();
    if(field.hasWindowFocus()&&field.isFocused()){
     if(Build.VERSION.SDK_INT>=30){
      WindowInsets insets=field.getRootWindowInsets();
      if(insets!=null&&insets.isVisible(WindowInsets.Type.ime()))return;
      WindowInsetsController control=field.getWindowInsetsController();
      if(control!=null&&attempts==0)control.show(WindowInsets.Type.ime());
      else getSystemService(InputMethodManager.class).showSoftInput(field,0);
     }else if(getSystemService(InputMethodManager.class).showSoftInput(field,0))return;
    }
    if(++attempts<4)handler.postDelayed(requestIme,attempts*140L);
   }
   void openWindow(){
    if(editor!=this||activity!=null)return;
    SupportWindow.pending=new java.lang.ref.WeakReference<>(this);
    try{
     startActivity(new Intent(Overlay.this,SupportWindow.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }catch(RuntimeException e){
     SupportWindow.pending=null;
     requestKeyboard();
    }
   }
   boolean moveTo(SupportWindow target){
    if(editor!=this||!attached||small||activity!=null)return false;
    activity=target;
    handler.removeCallbacks(requestIme);
    content.removeView(container);
    shell.setVisibility(View.INVISIBLE);
    keyboard.setText(field.getHint());
    keyboard.setContentDescription(null);
    keyboard.setOnClickListener(v->requestKeyboard());
    target.setContentView(container,new ViewGroup.LayoutParams(-1,d(field.getMaxLines()==1?108:206)));
    field.requestFocus();
    requestKeyboard();
    return true;
   }
   void open(){
    opacityBar.setVisibility(View.GONE);
    web.clearFocus();
    content.addView(container,new FrameLayout.LayoutParams(-1,-1));
    lp.flags=(oldFlags&~WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE)|WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH;
    lp.softInputMode=WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE|WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE;
    showMode();
    requestKeyboard();
   }
   void finish(boolean save){
    if(editor!=this)return;
    editor=null;
    handler.removeCallbacks(requestIme);
    if(SupportWindow.pending!=null&&SupportWindow.pending.get()==this)SupportWindow.pending=null;
    String value=field.getText().toString();
    if(field.hasWindowFocus())getSystemService(InputMethodManager.class).hideSoftInputFromWindow(field.getWindowToken(),0);
    field.clearFocus();
    if(activity==null)content.removeView(container);
    else{
     activity.session=null;
     activity.finish();
     activity=null;
    }
    lp.flags=oldFlags;lp.softInputMode=oldMode;
    opacityBar.setVisibility(oldBar);
    if(attached){showMode();shell.setVisibility(View.VISIBLE);}
    if(web!=null){
     if(save)result.confirm(value);else result.cancel();
    }
   }
  }
  void collapse(boolean now){
   if(!attached||small==now)return;
   if(now&&editor!=null)editor.finish(true);
   small=now;
   showMode();
  }
  // Troque o conteúdo só depois que o Android aceitar as novas dimensões.
  void syncContent(){
   if(small==(icon.getVisibility()==View.VISIBLE))return;
   panel.setVisibility(small?View.GONE:View.VISIBLE);
   icon.setVisibility(small?View.VISIBLE:View.GONE);
   if(small)opacityBar.setVisibility(View.GONE);
   try{
    if(web==null){if(!small)reopenGuide();}
    else if(small)web.onPause();
    else web.onResume();
   }catch(RuntimeException e){
    Log.w(TAG,"Falha ao pausar ou retomar o guia",e);
    if(web!=null){release(web);web=null;}
    if(!small)offerReload();
   }
  }
  void showMode(){
   edge.setVisibility(maximized||editor!=null?View.GONE:View.VISIBLE);
   background.setCornerRadius(small?d(16):maximized?0:d(14));
   drag.setContentDescription(maximized?"POKEGIO":"Mover janela");
   maximize.setContentDescription(maximized?"Restaurar janela":"Maximizar");
   maximize.invalidate();layout();
  }
  void layout(){
   Box box=bounds.visible(window,bubble,small,maximized);
   lp.x=box.x;lp.y=box.y;
   lp.alpha=small?1.0f:opacity/100f;
   boolean full=maximized&&!small;
   lp.width=full?WindowManager.LayoutParams.MATCH_PARENT:box.w;
   lp.height=full?WindowManager.LayoutParams.MATCH_PARENT:box.h;
   // A edição ocupa a parte de cima da tela sem alterar o tamanho salvo da janela.
   if(editor!=null){
    lp.y=0;
    lp.height=Math.min(box.h,Math.max(d(144),bounds.screenH/2));
   }
   String title=full?"POKEGIO":box.w<d(282)?"⠿":"⠿  POKEGIO";
   if(!title.contentEquals(drag.getText()))drag.setText(title);
   if(attached&&!retryPending)applyWindow();
  }
  // A tentativa precisa sobreviver à remoção da própria View. Reutilize as
  // medidas mais recentes, inclusive se houver rotação durante a recuperação.
  final Handler handler=new Handler(Looper.getMainLooper());
  int retries;
  boolean retryPending;
  final Runnable retryWindow=()->{
   retryPending=false;
   if(attached)layout();
  };
  void placeWindow(){
   if(shell.getParent()==null)wm.addView(shell,lp);
   else wm.updateViewLayout(shell,lp);
  }
  void applyWindow(){
   try{
    placeWindow();
   }catch(RuntimeException e){
    Log.w(TAG,"Falha ao atualizar a janela. Minimizada="+small+", tentativa="+(retries+1),e);
    if(!Settings.canDrawOverlays(this)){stopSelf();return;}
    if(retries<2){
     retryPending=true;
     handler.postDelayed(retryWindow,++retries*120L);
    }else{
     retries=0;
     // Sem nenhuma janela após as tentativas, não deixe um serviço invisível.
     if(shell.getParent()==null)stopSelf();
     else small=icon.getVisibility()==View.VISIBLE;
    }
    return;
   }
   retries=0;
   syncContent();
  }
  View.OnTouchListener motion(Handle handle){
   return new View.OnTouchListener(){
    Box start;PanelSize display;
    float a,b;boolean moved;
    public boolean onTouch(View v,MotionEvent ev){
     int action=ev.getActionMasked();
     if(action==MotionEvent.ACTION_DOWN){
      if(editor!=null)return false;
      if(maximized&&!small)return false;
      display=bounds;start=small?bubble:window;
      a=ev.getRawX();b=ev.getRawY();moved=false;return true;
     }
     if(start==null||display!=bounds)return true;
     if(action==MotionEvent.ACTION_CANCEL||action==MotionEvent.ACTION_POINTER_DOWN){
      if(moved)remember();start=null;return true;
     }
     if(action!=MotionEvent.ACTION_MOVE&&action!=MotionEvent.ACTION_UP)return true;
     int dx=Math.round(ev.getRawX()-a),dy=Math.round(ev.getRawY()-b);
     if(moved||Math.abs(dx)+Math.abs(dy)>=d(5)){
      moved=true;
      Box next=bounds.drag(start,handle,dx,dy);
      if(small)bubble=next;else window=next;
      layout();
     }
     if(action==MotionEvent.ACTION_UP){
      start=null;
      if(moved)remember();else if(v.isClickable())v.performClick();
     }
     return true;
    }
   };
  }
  @Override public void onConfigurationChanged(Configuration c){
   super.onConfigurationChanged(c);
   if(!attached)return;
   orientation=c.orientation;framesLeft=12;
   shell.removeCallbacks(refreshBounds);
   shell.postOnAnimation(refreshBounds);
  }
  @Override public void onDestroy(){
   running=false;attached=false;
   if(editor!=null)editor.finish(false);
   handler.removeCallbacks(retryWindow);
   if(shell!=null){
    shell.removeCallbacks(refreshBounds);
    if(shell.getParent()!=null)try{wm.removeViewImmediate(shell);}
    catch(IllegalArgumentException e){Log.w(TAG,"Janela já removida",e);}
   }
   if(web!=null){release(web);web=null;}
   // A janela fechou: momento de instalar sem interromper o jogo.
   Updater.install(this);
   stopForeground(true);super.onDestroy();
  }
 }
}

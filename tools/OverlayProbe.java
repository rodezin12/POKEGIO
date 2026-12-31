package br.com.pokegio.berries;

import android.util.Log;
import android.content.Intent;
import android.view.View;
import android.view.WindowManager;
import android.text.InputType;
import android.webkit.WebView;
import android.webkit.WebViewRenderProcess;

// Serviço exclusivo do APK descartável de overlay-test.py, executado no Android 14.
public class OverlayProbe extends Main.Overlay {
 static final String TAG="OverlayProbe";
 int scenario;
 boolean alternative,direct;
 WebView previous;

 @Override public int onStartCommand(Intent intent,int flags,int startId){
  int action=super.onStartCommand(intent,flags,startId);
  if(attached&&pref.getInt("scenario",0)==0)shell.postDelayed(()->locateField("message",40),1800);
  return action;
 }

 // O emulador toca nos campos reais. Nunca toque em Enviar mensagem.
 void locateField(String name,int attempts){
  if(web==null||attempts<=0)return;
  web.evaluateJavascript("(()=>{const el=id=>document.getElementById('pg-support-'+id);"+
    "if(!el('open'))return null;if(el('modal').hidden)el('open').click();"+
    "if(!el('info').textContent.includes('APK "+Updater.version(this)+"'))return null;"+
    "const f=el('"+(direct?"key-":"")+name+"');f.scrollIntoView({block:'center'});const b=f.getBoundingClientRect();"+
    "return b.width?[(b.x+b.width/2)/innerWidth,(b.y+b.height/2)/innerHeight]:null})()",value->{
     if(value==null||"null".equals(value)){
      shell.postDelayed(()->locateField(name,attempts-1),500);return;
     }
     try{
      org.json.JSONArray point=new org.json.JSONArray(value);
      int[] p=new int[2];web.getLocationOnScreen(p);
      Log.i(TAG,"Campo "+step(name)+" "+(p[0]+(int)(web.getWidth()*point.getDouble(0)))+
        " "+(p[1]+(int)(web.getHeight()*point.getDouble(1))));
      watchEditor(name,120);
     }catch(org.json.JSONException e){throw new AssertionError(e);}
  });
 }
 String step(String name){return (direct?"direto-":alternative?"janela-":"")+name;}
 void watchEditor(String name,int attempts){
  if(attempts<=0)return;
  if(editor==null||!editor.field.hasWindowFocus()||!editor.field.hasFocus()){
   shell.postDelayed(()->watchEditor(name,attempts-1),250);return;
  }
  int type=editor.field.getInputType();
  boolean email="email".equals(name);
  if((lp.flags&WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE)!=0||
     (email?(type&InputType.TYPE_MASK_VARIATION)!=InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS:
       (type&InputType.TYPE_TEXT_FLAG_MULTI_LINE)==0))throw new AssertionError("Foco ou tipo incorreto");
  if(alternative&&editor.activity==null){
   if(direct){shell.postDelayed(()->watchEditor(name,attempts-1),250);return;}
   View key=editor.keyboard;
   int[] pos=new int[2];key.getLocationOnScreen(pos);
   Log.i(TAG,"Teclado "+step(name)+" "+(pos[0]+key.getWidth()/2)+" "+(pos[1]+key.getHeight()/2));
   shell.postDelayed(()->watchEditor(name,attempts-1),250);
   return;
  }
  if(alternative&&(!editor.activity.hasWindowFocus()||shell.isShown())){
   shell.postDelayed(()->watchEditor(name,attempts-1),250);return;
  }
  if(alternative&&!(direct?"testeteste":"teste").equalsIgnoreCase(editor.field.getText().toString()))
   throw new AssertionError("Rascunho não preservado");
  // A caixa do Android muda de posição quando o teclado ocupa a tela.
  // Meça o botão após a janela receber os insets finais da IME.
  if(alternative&&!editor.field.getRootWindowInsets().isVisible(android.view.WindowInsets.Type.ime())){
   shell.postDelayed(()->watchEditor(name,attempts-1),250);return;
  }
  editor.container.postDelayed(()->locateDone(name),350);
 }
 void locateDone(String name){
  java.util.ArrayList<View> buttons=new java.util.ArrayList<>();
  editor.container.findViewsWithText(buttons,"Pronto",View.FIND_VIEWS_WITH_TEXT);
  View done=buttons.get(0);
  int[] p=new int[2];done.getLocationOnScreen(p);
  Log.i(TAG,"Pronto "+step(name)+" "+(p[0]+done.getWidth()/2)+" "+(p[1]+done.getHeight()/2));
  checkResult(name,120);
 }
 void checkResult(String name,int attempts){
  if(attempts<=0)return;
  if(editor!=null||shell.hasWindowFocus()){
   shell.postDelayed(()->checkResult(name,attempts-1),250);return;
  }
  if((lp.flags&WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE)==0)throw new AssertionError("Janela reteve o foco");
  String expected=direct?"testetesteteste":alternative?"testeteste":"teste";
  web.evaluateJavascript("document.getElementById('pg-support-"+name+"').value.toLowerCase()==='"+expected+"'",value->{
   if(!"true".equals(value)){shell.postDelayed(()->checkResult(name,attempts-1),250);return;}
   Log.i(TAG,"Edição confirmada "+step(name));
   if("message".equals(name))locateField("email",5);
   else if(!alternative){alternative=true;locateField("message",5);}
   else if(!direct){direct=true;locateField("message",5);}
   else web.evaluateJavascript("document.getElementById('pg-support-close').click()",null);
  });
 }

 @Override void placeWindow(){
  if(scenario==3&&small&&retries==0){
   Log.i(TAG,"Atualização recusada uma vez");
   throw new IllegalArgumentException("Falha transitória de teste");
  }
  super.placeWindow();
 }

 @Override void collapse(boolean now){
  if(now){
   previous=web;
   scenario=pref.getInt("scenario",0)+1;
   pref.edit().putInt("scenario",scenario).commit();
   if(scenario==1){
    Log.i(TAG,"Janela removida antes de minimizar");
    wm.removeViewImmediate(shell);
   }
  }
  super.collapse(now);
  if(now&&scenario==2){
   WebViewRenderProcess renderer=web.getWebViewRenderProcess();
   if(renderer!=null&&renderer.terminate())Log.i(TAG,"Renderizador encerrado com o guia minimizado");
  }
  if(!now){
   if((web!=previous)!=(scenario==2))throw new AssertionError("Troca inesperada de WebView");
   previous=null;
   checkGuide(30);
  }
 }

 void checkGuide(int attempts){
  if(web==null||!attached||small)return;
  web.evaluateJavascript("!!document.getElementById('pg-home') && typeof document.getElementById('pg-gym')?.onclick === 'function'",value->{
   if("true".equals(value))Log.i(TAG,"Guia ativo "+scenario);
   else if(attempts>0)shell.postDelayed(()->checkGuide(attempts-1),400);
  });
 }
}

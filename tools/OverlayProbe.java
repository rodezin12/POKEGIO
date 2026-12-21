package br.com.pokegio.opacidade;

import android.util.Log;
import android.webkit.WebViewRenderProcess;

// Serviço exclusivo do APK descartável de overlay-test.py, executado no Android 14.
public class OverlayProbe extends Main.Overlay {
 static final String TAG="OverlayProbe";
 int scenario;

 @Override void collapse(boolean now){
  if(now){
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
  if(!now)checkGuide(30);
 }

 void checkGuide(int attempts){
  if(web==null||!attached||small)return;
  web.evaluateJavascript("!!document.getElementById('pg-home') && typeof document.getElementById('pg-gym')?.onclick === 'function'",value->{
   if("true".equals(value))Log.i(TAG,"Guia ativo "+scenario);
   else if(attempts>0)shell.postDelayed(()->checkGuide(attempts-1),400);
  });
 }
}

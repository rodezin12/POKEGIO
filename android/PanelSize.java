package br.com.pokegio.flex;

// Todas as medidas da janela são em pixels, inclusive os limites do display.
final class PanelSize {
 final int screenW,screenH,minW,minH,defaultW,defaultH;
 final boolean landscape;
 PanelSize(int w,int h,float density){
  screenW=w; screenH=h; landscape=w>h;
  minW=Math.min(w,Math.round(200*density));
  minH=Math.min(h,Math.round(168*density));
  defaultW=width(Math.min(Math.round(320*density),Math.round(w*(landscape?.35f:.74f))));
  defaultH=height(Math.min(Math.round(450*density),Math.round(h*(landscape?.70f:.55f))));
 }
 int width(int value){return clamp(value,minW,screenW);}
 int height(int value){return clamp(value,minH,screenH);}
 int left(int value,int width){return clamp(value,0,screenW-width);}
 int top(int value,int height){return clamp(value,0,screenH-height);}
 static int clamp(int n,int min,int max){return Math.max(min,Math.min(max,n));}
}

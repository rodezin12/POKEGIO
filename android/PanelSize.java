package br.com.pokegio.opacidade;

// Todas as medidas da janela são em pixels, inclusive os limites do display.
final class PanelSize {
 static final int BAR_DP=40,EDGE_DP=24;
 enum Handle { MOVE, LOWER_LEFT, BOTTOM, LOWER_RIGHT }

 static final class Box {
  final int x,y,w,h;
  Box(int x,int y,int w,int h){this.x=x;this.y=y;this.w=w;this.h=h;}
 }

 final int screenW,screenH,minW,minH,defaultW,defaultH;
 final boolean landscape;
 PanelSize(int w,int h,float density){
  screenW=w; screenH=h; landscape=w>h;
  minW=Math.min(w,Math.round(200*density));
  minH=Math.min(h,Math.round((130+BAR_DP+EDGE_DP)*density));
  defaultW=width(Math.min(Math.round(320*density),Math.round(w*(landscape?.35f:.74f))));
  defaultH=height(Math.min(Math.round(450*density),Math.round(h*(landscape?.70f:.55f))));
 }
 int width(int value){return clamp(value,minW,screenW);}
 int height(int value){return clamp(value,minH,screenH);}
 int left(int value,int width){return clamp(value,0,screenW-width);}
 int top(int value,int height){return clamp(value,0,screenH-height);}
 Box fit(int x,int y,int w,int h){
  w=width(w);h=height(h);
  return new Box(left(x,w),top(y,h),w,h);
 }

 // Calcule cada movimento a partir do toque inicial para não acumular erros.
 // O canto oposto fica fixo, inclusive ao atingir os limites da tela.
 Box drag(Box start,Handle handle,int dx,int dy){
  int x=start.x,y=start.y,w=start.w,h=start.h;
  if(handle==Handle.MOVE)return new Box(left(x+dx,w),top(y+dy,h),w,h);
  if(handle==Handle.LOWER_LEFT){
   int right=x+w;
   w=clamp(w-dx,minW,right);
   x=right-w;
  }else if(handle==Handle.LOWER_RIGHT){
   w=clamp(w+dx,minW,screenW-x);
  }
  return new Box(x,y,w,clamp(h+dy,minH,screenH-y));
 }

 // A tela cheia e o ícone nunca substituem as medidas da janela salva.
 Box visible(Box window,Box icon,boolean minimized,boolean maximized){
  if(minimized)return icon;
  return maximized?new Box(0,0,screenW,screenH):window;
 }

 static int clamp(int n,int min,int max){return Math.max(min,Math.min(max,n));}
}

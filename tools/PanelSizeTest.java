package br.com.pokegio.opacidade;

import br.com.pokegio.opacidade.PanelSize.Box;
import br.com.pokegio.opacidade.PanelSize.Handle;

public class PanelSizeTest {
 public static void main(String[] args){
  PanelSize portrait=new PanelSize(720,1600,2f);
  assert !portrait.landscape && portrait.defaultW==533 && portrait.defaultH==880;
  assert portrait.width(-2000)==400 && portrait.height(-2000)==388;
  assert portrait.width(9000)==720 && portrait.height(9000)==1600;
  checkGestures(portrait);
  for(int[] device:new int[][]{{1920,1080,3},{2400,1080,3},{1600,720,2},{1280,720,2}}){
   int w=device[0],h=device[1],d=device[2];
   PanelSize size=new PanelSize(w,h,d);
   checkGestures(size);
   assert size.landscape && size.defaultW<w*.40 && size.defaultH<h*.81;
   assert size.width(size.defaultW-20*d)<size.defaultW;
   assert size.height(size.defaultH-20*d)<size.defaultH;
   assert size.left(w,size.defaultW)==w-size.defaultW && size.top(-4,size.defaultH)==0;
   assert size.top(h,size.defaultH)==h-size.defaultH && size.left(-4,size.defaultW)==0;
   assert size.left(w,size.width(w*2))==0 && size.top(h,size.height(h*2))==0;
  }
  PanelSize tiny=new PanelSize(340,290,2f);
  assert tiny.width(20)==340 && tiny.height(40)==290;
  checkGestures(tiny);
  System.out.println("OK: cantos, borda, movimento, maximizar, minimizar e restaurar em retrato e paisagem.");
 }

 static void checkGestures(PanelSize size){
  int width=size.screenW,height=size.screenH;
  Box start=size.fit((width-size.defaultW)/2,(height-size.defaultH)/2,size.defaultW,size.defaultH);
  Box left=size.drag(start,Handle.LOWER_LEFT,-width,height);
  assert left.x==0 && left.w==start.x+start.w && left.y==start.y && left.h==height-start.y;
  Box right=size.drag(start,Handle.LOWER_RIGHT,width,height);
  assert right.x==start.x && right.w==width-start.x && right.y==start.y && right.h==height-start.y;
  Box reduced=size.drag(start,Handle.LOWER_LEFT,width,-height);
  assert reduced.x+reduced.w==start.x+start.w && reduced.w==size.minW && reduced.h==size.minH;
  Box bottom=size.drag(start,Handle.BOTTOM,width,-height);
  assert bottom.w==start.w && bottom.x==start.x && bottom.y==start.y && bottom.h==size.minH;
  if(start.w>=size.minW+11 && start.h>=size.minH+17){
   Box drag=size.drag(start,Handle.LOWER_RIGHT,-11,-17);
   assert drag.w==start.w-11 && drag.h==start.h-17;
   Box reverse=size.drag(drag,Handle.LOWER_RIGHT,11,17);
   assert reverse.w==start.w && reverse.h==start.h;
  }
  Box icon=size.drag(new Box(0,0,54,54),Handle.MOVE,width,height);
  assert icon.x==width-54 && icon.y==height-54;
  Box full=size.visible(start,icon,false,true);
  assert full.x==0 && full.y==0 && full.w==width && full.h==height;
  assert size.visible(start,icon,true,true)==icon && size.visible(start,icon,true,false)==icon;
  assert size.visible(start,icon,false,true).w==width && size.visible(start,icon,false,false)==start;
  for(Handle handle:Handle.values()){
   for(int dx=-width;dx<=width;dx+=37)for(int dy=-height;dy<=height;dy+=41){
    Box b=size.drag(start,handle,dx,dy);
    assert b.x>=0 && b.y>=0 && b.w>=size.minW && b.h>=size.minH;
    assert b.x+b.w<=width && b.y+b.h<=height;
   }
  }
 }
}

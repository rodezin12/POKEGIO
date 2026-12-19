package br.com.pokegio.flex;

public class PanelSizeTest {
 public static void main(String[] args){
  PanelSize portrait=new PanelSize(720,1600,2f);
  assert !portrait.landscape && portrait.defaultW==533 && portrait.defaultH==880;
  assert portrait.width(-2000)==400 && portrait.height(-2000)==336;
  assert portrait.width(9000)==720 && portrait.height(9000)==1600;
  for(int[] device:new int[][]{{1920,1080,3},{2400,1080,3},{1600,720,2},{1280,720,2}}){
   int w=device[0],h=device[1],d=device[2];
   PanelSize size=new PanelSize(w,h,d);
   assert size.landscape && size.defaultW<w*.40 && size.defaultH<h*.81;
   assert size.width(size.defaultW-20*d)<size.defaultW;
   assert size.height(size.defaultH-20*d)<size.defaultH;
   assert size.left(w,size.defaultW)==w-size.defaultW && size.top(-4,size.defaultH)==0;
   assert size.top(h,size.defaultH)==h-size.defaultH && size.left(-4,size.defaultW)==0;
   assert size.left(w,size.width(w*2))==0 && size.top(h,size.height(h*2))==0;
  }
  PanelSize tiny=new PanelSize(340,290,2f);
  assert tiny.width(20)==340 && tiny.height(40)==290;
  System.out.println("OK: tamanho inicial, redução, ampliação e limites em retrato e paisagem.");
 }
}

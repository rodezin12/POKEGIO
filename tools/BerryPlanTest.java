package br.com.pokegio.berries;
public class BerryPlanTest {
 public static void main(String[] args){
  long h=BerryPlan.H;
  for(int duration:new int[]{16,20,42,44,67}){
   long end=duration*h;
   assert BerryPlan.resolve(8*h,end,0).next==8*h;
   assert BerryPlan.resolve(8*h,end,8*h-1).stage==0;
   assert BerryPlan.resolve(8*h,end,8*h).stage==1;
   assert BerryPlan.resolve(8*h,end,8*h).next==end;
   assert BerryPlan.resolve(17*h,end,9*h).next==Math.min(17*h,end);
   assert BerryPlan.resolve(17*h,end,17*h).stage==(duration==16?2:1);
   assert BerryPlan.resolve(8*h,end,end).stage==2;
   assert BerryPlan.resolve(0,end,end+6*h).stage==3;
   assert BerryPlan.resolve(8*h,end,end+7*h).next==0;
   assert BerryPlan.resolve(8*h,end,end+8*h).stage==4;
  }
  System.out.println("Alarmes Android: 5 durações, atraso, prioridade, lembretes e encerramento OK");
 }
}

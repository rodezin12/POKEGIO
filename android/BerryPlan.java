package br.com.pokegio.berries;

// Prazos absolutos em milissegundos. Somente a próxima rega é confirmável.
// A colheita continua agendada mesmo que ninguém registre a rega.
final class BerryPlan {
 static final long H=3600000L;
 static final class Event {
  final int stage;
  final long when, next;
  Event(int stage,long when,long next){this.stage=stage;this.when=when;this.next=next;}
 }
 static Event resolve(long water,long end,long now){
  if(now>=end+7*H)return new Event(4,end+7*H,0);
  if(now>=end+6*H)return new Event(3,end+6*H,end+7*H);
  if(now>=end)return new Event(2,end,end+6*H);
  if(water>0&&water<end){
   if(now<water)return new Event(0,0,water);
   return new Event(1,water,end);
  }
  return new Event(0,0,end);
 }
}

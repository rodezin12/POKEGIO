package br.com.pokegio.berries;

import android.os.Bundle;
import android.util.Log;

// Atividade criada só na instalação descartável de tools/overlay-test.py.
public class AlarmProbe extends Main {
 int tries;
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  regular();
  standalone.postDelayed(this::schedule,900);
 }
 void schedule(){
  if(standalone==null)return;
  String script="(function(){if(!document.querySelector('#pg-home')||!document.querySelector('#pg-check'))return '';"+
   "const now=Date.now();return prompt('POKEGIO.berries/1',JSON.stringify({op:'sync',lots:["+
   "{id:'regateste',water:now+10000,end:now+3600000,n:1,name:'Leppa Berry'},"+
   "{id:'colheitateste',water:0,end:now+10000,n:2,name:'Sitrus Berry'}]}))})()";
  standalone.evaluateJavascript(script,value->{
   if(value!=null&&value.contains("allowed")){
    Log.i("AlarmProbe","Agenda salva "+value);finishAndRemoveTask();
   }else if(++tries<25)standalone.postDelayed(this::schedule,700);
   else Log.e("AlarmProbe","Agenda indisponível");
  });
 }
}

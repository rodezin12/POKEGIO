// node tools/shiny.mjs [--write caminho/para/hordas-pokegio.json]
import assert from 'node:assert/strict';
import fs from 'node:fs';
const path='app/index.html',html=fs.readFileSync(path,'utf8');
const block=/(<script type="application\/json" id="pg-shiny-data">)([\s\S]*?)(<\/script>)/;
const egg=JSON.parse(html.match(/id="pg-eggs-data">(.*?)<\/script>/)[1]).D;
function compact(input){
 const {consulta,spots,hordas,ordemTaxas,estacoes}=input;
 assert.deepEqual(ordemTaxas,['Manhã','Dia','Noite']);
 const seasons=estacoes.map(s=>s.nome);
 assert.deepEqual(seasons,['Primavera','Verão','Outono','Inverno']);
 const areas={},mons={};
 for(const {chave,regiao,local,ambiente,avisos} of spots){
   assert(!Object.hasOwn(areas,chave));
   areas[chave]={region:regiao,place:local,terrain:ambiente};
   if(avisos.length)areas[chave].notes=avisos;
 }
 // Uma ficha por espécie e área. Só unimos estações idênticas, inclusive forma e nível.
 for(const h of hordas){
   const {dex,pokemon,spot,tamanho,estacao,nivelMin:lo,nivelMax:hi,forma:form,taxasPct:rates,golpesParaConferir:moves}=h;
   const mon=mons[dex]??={name:pokemon,spots:{}};
   assert.equal(mon.name,pokemon);
   const group=mon.spots[spot]??={size:tamanho,windows:[]};
   assert.equal(group.size,tamanho);
   const item={lo,hi,rates};
   if(form!=null)item.form=form;
   if(moves.length)item.moves=moves;
   const equal=group.windows.find(({seasons,...w})=>JSON.stringify(w)===JSON.stringify(item));
   const season=seasons.indexOf(estacao);
   if(equal)equal.seasons.push(season);
   else group.windows.push({...item,seasons:[season]});
 }
 return {date:consulta,seasons,periods:ordemTaxas,areas,mons};
}
function check({areas,mons}){
 let rows=0;
 const pools=new Map(),used=new Set();
 for(const [dex,mon] of Object.entries(mons)){
   assert.equal(mon.name,egg[dex][0]);
   assert(Object.keys(mon.spots).length);
   for(const [id,{size,windows}] of Object.entries(mon.spots)){
     assert(areas[id]&&[3,5].includes(size)&&windows.length);
     used.add(id);
     const seen=new Set();
     for(const w of windows){
       assert(w.lo>=1&&w.hi>=w.lo&&w.hi<=100&&w.seasons.length);
       assert.equal(w.rates.length,3);
       assert(w.rates.some(p=>p!==0));
       for(const s of w.seasons){
         assert([0,1,2,3].includes(s)&&!seen.has(s));
         seen.add(s);rows++;
         w.rates.forEach((p,t)=>{
           if(p===null){assert.equal(mon.name,'Zorua');return}
           assert(Number.isFinite(p)&&p>=0&&p<=100);
           if(!p)return;
           const key=[id,s,t].join('/'),pool=pools.get(key)||{size,sum:0};
           assert.equal(pool.size,size);
           pool.sum+=p;pools.set(key,pool);
         });
       }
     }
   }
 }
 for(const [k,v] of pools)assert(Math.abs(100-v.sum)<.02,'Soma das taxas em '+k);
 assert.equal(used.size,Object.keys(areas).length);
 assert.deepEqual([Object.keys(mons).length,used.size,rows,pools.size],[320,677,4665,8106]);
 console.log('Shiny Hunting · 320 Pokémon, 677 spots, '+rows+' registros, '+pools.size+' combinações');
}
const write=process.argv[2]==='--write';
const data=write?compact(JSON.parse(fs.readFileSync(process.argv[3],'utf8'))):JSON.parse(html.match(block)[2]);
check(data);
if(write){
 assert(block.test(html));
 const body=JSON.stringify(data).replaceAll('<','\\u003c');
 fs.writeFileSync(path,html.replace(block,(_,open,old,close)=>open+body+close));
}

import {testHomePages,testEggMoves} from './eggs.mjs';
import {testBerries} from './berries.mjs';
import {checkPalette} from './palette.mjs';
import {testExtras} from './extras.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// Instalação isolada para testes. O aplicativo distribuído não carrega módulos da rede.
const prefix='work/reference';
const require=createRequire(resolve(prefix,'entry.cjs'));
if(!fs.existsSync(prefix+'/node_modules/@smogon/calc/package.json')){
 execFileSync('npm',['install','--prefix',prefix,'--ignore-scripts','--no-save','--no-audit','--no-fund','@smogon/calc@0.12.0'],{stdio:'inherit'});
}
const C=require('@smogon/calc');
assert.equal(require('@smogon/calc/package.json').version,'0.12.0');
const source=fs.readFileSync('app/index.html','utf8');
const hash=s=>createHash('sha256').update(s).digest('hex');
for(const path of ['dist/data/production.min.js','dist/production.min.js']){
 const official=fs.readFileSync(prefix+'/node_modules/@smogon/calc/'+path,'utf8').trim();
 const embedded=source.split('// '+path+'\n')[1].split('\n')[0];
 console.log(path,official.length,embedded.length,hash(official),hash(embedded));
 assert.equal(hash(embedded),hash(official),'O pacote embutido deve ser idêntico ao publicado no npm');
}
const gen=C.Generations.get(5);
// Mesmos ajustes do PokeMMO que o app aplica sobre o motor.
const MMO=JSON.parse(source.match(/const MMO=(\{.*?\}),MOVES4=/)[1]);
const startA=['Garchomp',{level:50,nature:'Jolly',evs:{atk:252}}];
const startD=['Metagross',{level:50,nature:'Adamant',evs:{hp:252}}];
const special=['Kingdra',{level:67,nature:'Modest',item:'Choice Specs',ability:'Swift Swim',evs:{spa:252,spe:252,hp:6},ivs:{atk:0,spa:27},boosts:{spa:1,spe:-1}}];
const wall=['Blissey',{level:81,nature:'Calm',ability:'Natural Cure',item:'Leftovers',evs:{hp:252,spd:200},ivs:{hp:21,spd:16},boosts:{spd:2}}];
const cases=[
 [startA,startD,'Earthquake'],
 [startD,startA,'Meteor Mash'],
 ...[undefined,'Sun','Rain','Sand','Hail'].flatMap(w=>[false,true].map(c=>[special,wall,'Surf',w,c])),
 [wall,special,'Seismic Toss'],
 [['Pikachu',{level:100,item:'Light Ball'}],['Magikarp',{level:1}],'Thunderbolt'],
 [['Pikachu',{level:1}],['Garchomp',{level:100}],'Thunderbolt'],
 [['Smeargle',{level:1}],['Snorlax',{level:100}],'Tackle'],
 [['Cloyster',{level:50,ability:'Skill Link'}],['Dragonite',{level:50}],'Icicle Spear'],
 [['Garchomp',{level:100}],['Aron',{level:1,ability:'Sturdy'}],'Earthquake'],
 [['Garchomp',{level:100}],['Eevee',{level:1,item:'Focus Sash'}],'Earthquake'],
 [startA,startD,'Swords Dance'],
 [startA,['Metagross',{level:50,nature:'Adamant'}],'Earthquake'],
];
function expected([a,d,m,weather,isCrit]){
 const poke=([n,o])=>new C.Pokemon(gen,n,{...o,overrides:MMO.s[n]});
 const A=poke(a),D=poke(d);
 const move=new C.Move(gen,m,{overrides:MMO.m[m],ability:A.ability,item:A.item,isCrit});
 const [x,y]=C.calculate(gen,A,D,move,new C.Field({weather,gameType:'Singles'})).range();
 const hp=D.maxHP(),pct=v=>(v*100/hp).toFixed(1).replace('.',',')+'%';
 return [x+' – '+y+' de '+hp+' HP',pct(x)+' – '+pct(y)];
}
export async function testDamage(browser,overlay){
 const initial=overlay?{width:318,height:244}:{width:1280,height:800};
 const ctx=await browser.newContext({viewport:initial,reducedMotion:overlay?'reduce':'no-preference',hasTouch:overlay,offline:true});
 const page=await ctx.newPage(),errors=[],requests=[];
 page.setDefaultTimeout(8500);
 page.on('pageerror',err=>errors.push(err.message));
 page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().includes('appassets.androidplatform.net')&&!r.url().includes('/stable/channel.json'))requests.push(r.url())});
 const target=overlay?'https://appassets.androidplatform.net/assets/index.html?floating=1':pathToFileURL(resolve('dist/POKEGIO.html')).href;
 if(overlay)await page.route('https://appassets.androidplatform.net/**',r=>r.fulfill({path:'dist/POKEGIO.html',contentType:'text/html'}));
 await page.addInitScript(()=>{localStorage.setItem('pg-current','9');localStorage.setItem('pmmodone','{"2":true}');localStorage.setItem('pg-star-idioma','pt')});
 await page.goto(target);
 const L=id=>page.locator('#damagePanel #'+id);
 const home=page.locator('#pg-home:not(.starting) #pg-calc:enabled');
 await home.waitFor();
 assert.equal(await home.textContent(),'Calculadora de dano');
 const dimensions=[[200,130],[224,214],[267,402],[280,214],[318,244],[320,450],[360,740],[390,844],[412,915],[464,915],[844,390],[640,320],[900,365],[900,480],[960,540],[1280,800],[768,1024],[1366,768],[478,921],[478,366],[844,366],[768,480],[478,520],[520,520],[539,921],[540,921],[540,479],[540,480],[540,540],[600,540],[864,479],[864,480],[864,764],[1024,764],[1024,1024],[1280,720],[1920,1080],[2560,1440],[3840,2160]];
 const problems=[],metrics=new Map(),innerSizes=new Map();
 for(const [width,height] of dimensions){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const bounds=await page.evaluate(mobile=>{
   const joined=!mobile&&innerWidth>=540&&innerHeight>=480;
   const rect=id=>document.getElementById(id).getBoundingClientRect();
   const ids=['pg-gym','pg-red','pg-elite','pg-hooh','pg-calc','pg-iv','pg-eggs',...(joined?['pg-berries','pg-raids']:[])];
   const boxes=ids.map(rect),[g,r,e,h,c,i,m,fruit,raid]=boxes;
   const title=rect('pg-title'),subtitle=document.querySelector('.pg-calculators-title').getBoundingClientRect();
   const fits=ids.every((id,n)=>{
     const b=boxes[n],t=document.querySelector('#'+id+' > span:last-child').getBoundingClientRect();
     if(joined&&id==='pg-calc'){
       const label=document.querySelector('#pg-calc > span:last-child'),word=document.createRange();
       word.setStart(label.firstChild,0);word.setEnd(label.firstChild,'Calculadora'.length);
       if(word.getClientRects().length>1)return false;
     }
     return t.left>=b.left-1&&t.right<=b.right+1&&t.top>=b.top-1&&t.bottom<=b.bottom+1;
   });
   const next=rect('pg-next-menu'),all=joined?boxes:[...boxes,next];
   const distinct=all.every((a,j)=>all.slice(j+1).every(b=>a.right<=b.left||b.right<=a.left||a.top>=b.bottom||b.top>=a.bottom));
   const inside=fits&&distinct&&all.every(b=>b.width>0&&b.left>=-1&&b.top>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1)
     &&document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth+1;
   const desktop=!mobile&&innerWidth>=478&&innerHeight>=366;
   const uniform=boxes.every((b,j)=>b.height>=26&&Math.abs(b.height-(j<4?g:c).height)<1&&Math.abs(b.width-(j<4?g:c).width)<1
     &&(desktop?b.width+1>=b.height:Math.abs(b.width-b.height)<1));
   const home=rect('pg-home');
   const guides=r.left>=g.right&&Math.abs(g.top-r.top)<1&&Math.abs(e.top-h.top)<1
     &&Math.abs(g.left-e.left)<1&&Math.abs(r.left-h.left)<1&&e.top>=g.bottom;
   const calculators=subtitle.top>=Math.max(e.bottom,h.bottom)-1&&i.left>=c.right&&m.left>=i.right
     &&Math.abs(i.top-c.top)<1&&Math.abs(m.top-i.top)<1&&Math.abs((c.left+m.right)-(g.left+(joined?fruit:r).right))<2;
   const fluid=mobile?home.width<=478.5:Math.abs(home.width-innerWidth)<1;
   const matrix=joined?next.width===0&&rect('pg-prev-menu').width===0
     &&Math.abs(fruit.top-g.top)<1&&Math.abs(raid.top-e.top)<1&&Math.abs(raid.left-fruit.left)<1
     &&Math.abs(fruit.left-m.left)<1&&Math.abs(g.left-c.left)<1&&Math.abs(r.left-i.left)<1
     &&boxes.every(b=>Math.abs(b.width-g.width)<1&&Math.abs(b.height-g.height)<1)
     :next.width>0&&rect('pg-prev-menu').width===0;
   const layout=matrix&&!document.getElementById('pg-main').inert&&guides&&calculators&&fluid&&Math.abs(home.left+home.right-innerWidth)<2
     &&document.getElementById('pg-plantation').inert;
   return {title:title.width>0&&title.bottom<=g.top+1&&subtitle.width>0&&subtitle.bottom<=c.top+1,inside,tiles:uniform&&layout,
     size:[g.width,g.height,c.width,c.height,...['.pg-word','#pg-title','#pg-elite > span','#pg-iv > span:last-child'].map(sel=>parseFloat(getComputedStyle(document.querySelector(sel)).fontSize))],
     coords:all.map(b=>[b.x,b.y,b.width,b.height]),fits,layout,distinct,scroll:[document.documentElement.scrollWidth,document.documentElement.scrollHeight]};
  },overlay);
  metrics.set(width+'x'+height,bounds.size);
  if(!bounds.title||!bounds.inside||!bounds.tiles)problems.push([width,height,'menu',bounds]);
 }
 console.log("Menu",JSON.stringify(problems));
 if(!overlay){
  const at=(w,h)=>metrics.get(w+'x'+h);
  assert(at(864,764)[0]>260&&at(1024,764)[0]>at(864,764)[0],'O menu acompanha a largura da janela do PC');
  for(const [width,height] of [[1920,1080],[2560,1440],[3840,2160]]){
    const ratio=height/720;
    assert(at(width,height).every((v,i)=>Math.abs(v-ratio*at(1280,720)[i])<1),'Botões e fontes proporcionais em '+width);
  }
  console.log('PC · botões e fontes em 864 × 764, Full HD e 4K',JSON.stringify([at(864,764),at(1920,1080),at(3840,2160)]));
 }
 if(!overlay){
  // Exercita a mesma faixa que o canal de atualização reserva em produção.
  for(const [width,height] of [[478,520],[540,480],[864,764],[1920,1080],[3840,2160]]){
   await page.setViewportSize({width,height});
   assert(await page.evaluate(async()=>{
    const root=document.documentElement,notice=document.querySelector('#pg-notice');
    const before=root.style.getPropertyValue('--notice'),hidden=notice.hidden;
    try{
     notice.hidden=false;root.style.setProperty('--notice','36px');
     await new Promise(resolve=>requestAnimationFrame(()=>resolve()));
     const home=document.getElementById('pg-home').getBoundingClientRect();
     const header=notice.getBoundingClientRect();
     return Math.abs(home.top-header.bottom)<1&&Math.abs(home.bottom-innerHeight)<1&&root.scrollWidth<=innerWidth+1&&root.scrollHeight<=innerHeight+1;
    }finally{
     notice.hidden=hidden;root.style.setProperty('--notice',before);
    }
   }),'Aviso de atualização e menu no PC em '+width+' × '+height);
  }
 }
 await testHomePages(page,dimensions,overlay);
 await page.setViewportSize(initial);
 assert.equal(await page.evaluate(()=>document.querySelector('#damagePanel').shadowRoot),null);
 const time=Date.now();
 await home.click();await L('output').waitFor();
 await checkPalette(page,'#pg-calc','#damagePanel','#sheet button,.editStats');
 console.log('Abertura offline até o primeiro cálculo (ms)',Date.now()-time);
 assert(await page.locator('#pg-home').isHidden());
 assert.equal(ctx.pages().length,1);
 assert.deepEqual([await L('damage').textContent(),await L('percent').textContent()],expected(cases[0]));
 assert(!/PRÉVIA/i.test(await L('sheet').innerText()));
 await page.locator('#damagePanel').evaluate(async p=>{await Promise.all(p.getAnimations().map(a=>a.finished.catch(()=>{})))});
 const summary=page.locator('#damagePanel .editStats');
 for(const i of [0,1]){
  const el=summary.nth(i),box=await el.boundingBox();
  assert(box.height>=46);
  await el.click({position:{x:box.width-10,y:box.height/2}});
  const grid=page.locator('#damagePanel .grid').nth(i);
  assert(await grid.isVisible());await el.click({position:{x:4,y:10}});assert(await grid.isHidden());await el.click();
 }
 if(overlay){
  const pick=async(id,v,letter)=>{
   await L('pick-'+id).tap();
   if(letter){await L('alpha').tap();await L('letters').getByText(letter,{exact:true}).tap()}
   await L('choices').getByText(v,{exact:true}).tap();
   assert.equal(await L(id).inputValue(),v);
  };
  await pick('a','Kingdra','K');await pick('alvl','67');await pick('aspaev','252');
  await pick('ahpev','6');assert.equal(await L('atotal').textContent(),'EVs · 510 / 510');
  await pick('aspeup','-6');await pick('move','Surf','S');await pick('weather','Chuva');
  await L('pick-dit').tap();
  await checkPalette(page,'#pg-calc','#damagePanel','#picker button');
  await L('cancel').tap();assert.equal(await L('dit').inputValue(),'Nenhum');
 }else{
  await L('alvl').fill('67');await L('dlvl').fill('81');await L('alvl').blur();
  await L('a').selectOption('Kingdra');await L('anat').selectOption('Modest');
  await L('aab').selectOption('Swift Swim');await L('ait').selectOption('Choice Specs');
  await L('aspaev').fill('252');await L('ahpev').fill('200');assert.equal(await L('ahpev').inputValue(),'6');
  await L('aspeup').selectOption('-6');await L('aatkiv').fill('0');
  await L('move').selectOption('Surf');await L('weather').selectOption('Chuva');
  await L('dspdiv').fill('60');assert.equal(await L('dspdiv').inputValue(),'31');
  await L('ddefev').fill('300');assert.equal(await L('ddefev').inputValue(),'252');
  await L('dlvl').fill('110');assert.equal(await L('dlvl').inputValue(),'100');
  await L('dlvl').fill('0');assert.equal(await L('dlvl').inputValue(),'1');
  await L('dlvl').fill('81');
 }
 assert.equal(await L('alvl').inputValue(),'67');assert.equal(await L('dlvl').inputValue(),overlay?'50':'81');
 assert.equal(await L('d').inputValue(),'Metagross');
 assert.equal(await L('dspeup').inputValue(),'0');
 await L('crit').check();
 const state=()=>page.locator('#damagePanel').evaluate(host=>{
  const root=host.shadowRoot;
  return ['attack','defense'].map(id=>Array.from(root.getElementById(id).querySelectorAll('input,select'),el=>el.value));
 });
 const before=await state();
 await L('swap').click();assert.deepEqual(await state(),before.slice().reverse());
 assert.equal(await L('weather').inputValue(),'Chuva');assert(await L('crit').isChecked());assert.equal(await L('move').inputValue(),'Surf');
 await L('swap').click();assert.deepEqual(await state(),before);
 await L('license').locator('summary').click();
 for(const [width,height] of dimensions){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r())));
  const bad=await page.locator('#damagePanel').evaluate(host=>{
   const root=host.shadowRoot,s=root.getElementById('sheet'),main=root.querySelector('main');
   const bad=[];
   if(Math.abs(host.getBoundingClientRect().height-innerHeight)>1||document.documentElement.scrollHeight>innerHeight+1)bad.push('altura da janela');
   if(s.scrollWidth>s.clientWidth+1||main.scrollWidth>main.clientWidth+1||host.scrollWidth>host.clientWidth+1)bad.push('largura');
   for(const el of root.querySelectorAll('input,select,button,.editStats,.result,.grid,.grid>span,.pair')){
    if(!el.offsetHeight)continue;
    const r=el.getBoundingClientRect();
    if(r.left< -1||r.right>innerWidth+1||el.matches('.editStats')&&r.height<46||el.matches('button,.grid>span')&&el.scrollWidth>el.clientWidth+1)bad.push(el.id||el.className||el.textContent.slice(0,15));
   }
   return bad;
  });
  if(bad.length)problems.push([width,height,'painel',bad]);
  if(!overlay&&(width===1920||width===3840)){
   const label=await L('back').boundingBox();
   innerSizes.set(width,label.height);
  }
 }
 await page.setViewportSize(initial);
 if(!overlay)assert(Math.abs(innerSizes.get(3840)-2*innerSizes.get(1920))<2,'Controle da calculadora em escala');
 console.log('Dimensões',dimensions.length,overlay?'overlay':'desktop e celular',JSON.stringify(problems));
 const results=await page.locator('#damagePanel').evaluate((host,cases)=>{
  const root=host.shadowRoot,q=id=>root.getElementById(id),set=(id,v)=>{q(id).value=v;if(q(id).value!==String(v))throw Error('Opção ausente '+id+' '+v)};
  const times=[],out=[];
  for(const [a,d,m,w,crit] of cases){
   const t=performance.now();
   for(const [s,[name,opts]] of [['a',a],['d',d]]){
    set(s,name);set(s+'lvl',opts.level);set(s+'nat',opts.nature||'Serious');set(s+'ab',opts.ability||'Automática');set(s+'it',opts.item||'Nenhum');
    for(const k of ['hp','atk','def','spa','spd','spe']){
     set(s+k+'ev',opts.evs?.[k]??0);set(s+k+'iv',opts.ivs?.[k]??31);
     const n=opts.boosts?.[k]??0;if(k!=='hp')set(s+k+'up',n>0?'+'+n:String(n));
    }
   }
   set('move',m);q('weather').selectedIndex=[undefined,'Sun','Rain','Sand','Hail'].indexOf(w||undefined);q('crit').checked=!!crit;
   q('move').dispatchEvent(new Event('input',{bubbles:true}));
   if(q('output').hidden)throw Error(q('notice').textContent);
   out.push(['damage','percent','verdict'].map(id=>q(id).textContent));
   times.push(performance.now()-t);
  }
  return {out,times}
 },cases);
 for(const [i,actual] of results.out.entries()){
  assert.deepEqual(actual.slice(0,2),expected(cases[i]),'Dano '+i+' '+cases[i][2]);
 }
 console.log('Smogon 0.12.0:',results.out.length,'combates',results.out[0],'mediana ms',results.times.sort((a,b)=>a-b)[Math.floor(results.times.length/2)]);
 assert.match(results.out[13][2],/Nocaute garantido/);assert.match(results.out[14][2],/Sem dano/);assert.match(results.out[15][2],/Sobrevive/);
 assert.match(results.out[17][2],/Sturdy/);assert.match(results.out[18][2],/Focus Sash/);
 assert.match(results.out[20][2],/Pode nocautear/);
 await L('back').click();await home.waitFor();
 await home.click();await L('back').waitFor();assert.equal(await L('move').inputValue(),'Earthquake');
 await page.goBack();await home.waitFor();
 await testExtras(page,overlay);
 await testEggMoves(page,overlay);
 await testBerries(page,overlay);
 assert.deepEqual(await page.evaluate(()=>['pg-current','pmmodone','pg-star-idioma'].map(k=>localStorage.getItem(k))),['9','{"2":true}','pt']);
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);assert.deepEqual(problems,[]);
 await ctx.close();
}

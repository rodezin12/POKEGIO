import {chromium} from '../work/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const guide=fs.readFileSync('app/index.html','utf8');
const base=JSON.parse(fs.readFileSync('dist/channel.json'));
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
for(const android of [false,true]){
 const ctx=await browser.newContext({viewport:android?{width:318,height:244}:{width:478,height:921},reducedMotion:'reduce'});
 const p=await ctx.newPage();
 p.setDefaultTimeout(13000);
 p.on('pageerror',e=>console.log('Erro JS',e.message));
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,160))});
 const target=android?'https://appassets.androidplatform.net/assets/index.html?floating=1':pathToFileURL(resolve('dist/POKEGIO.html')).href;
 if(android)await p.route('https://appassets.androidplatform.net/**',r=>r.fulfill({path:'dist/POKEGIO.html',contentType:'text/html'}));
 let mode='same';
 const version='9998.1.1';
 const newer=guide.replace('content="'+base.version+'"','content="'+version+'"').replace('<body','<body data-updated="yes"');
 const fresh={...base,version,sha256:createHash('sha256').update(newer).digest('hex'),size:Buffer.byteLength(newer)};
 await p.route('https://raw.githubusercontent.com/**',r=>{
  if(mode==='offline')return r.abort();
  const url=r.request().url();
  const text=url.includes('channel.json')?JSON.stringify(mode==='same'?base:fresh):mode==='bad'?newer.replace('yes','bad'):newer;
  return r.fulfill({body:text,headers:{'Access-Control-Allow-Origin':'*','Content-Type':'text/plain'}})
 });
 await p.goto(target);
 await p.locator('#pg-channel').filter({hasText:'Em dia'}).waitFor();
 await p.locator('#pg-gym').click();await p.locator('#pg-dance').click();
 const bag=p.locator('#pg-star .gs-pack');
 await bag.locator('summary').first().click();
 assert.match(await bag.locator('summary').first().textContent(),/5 equipados \+ 25 na mochila/);
 for(const [section,expected] of Object.entries({
  held:[['Choice Specs',3],['Choice Scarf',2]],spare:[['Choice Scarf',1],['Choice Band',1]],
  use:[['X. SpA',16],['X. Acc',3],['X. Speed',3],['Leppa Berry',1]]
 })){
  assert.deepEqual(await bag.locator('[data-stock="'+section+'"] [data-item]').evaluateAll(els=>
   els.map(el=>[el.dataset.item,parseInt(el.querySelector('b').textContent,10)])),expected);
 }
 await bag.locator('[data-switch]').click();
 assert.match(await bag.innerText(),/Precisão X/);
 await bag.locator('[data-switch]').click();
 await bag.locator('summary').first().click();
 // Compare both team views with the first item swap in the route.
 const starters=[['Weezing','Choice Scarf','Cachecol Escolha'],['Blastoise','Choice Specs','Óculos Escolha']];
 for(const [name,item,pt] of starters){
  await p.locator('#pg-star [data-mon]').filter({hasText:name}).click();
  const first=p.locator('#pg-star .gs-pair>div').first();
  assert.equal(await first.locator('span').textContent(),'Item inicial');
  assert.equal(await first.locator('b').textContent(),item);
  await p.locator('#pg-star [data-l="pt"]').click();
  assert.equal(await first.locator('b').textContent(),pt);
  await p.locator('#pg-star [data-l="en"]').click();
  const drawer=p.locator('.box-team .poke-card').filter({hasText:name});
  assert.equal(await drawer.locator('.poke-field').first().locator('span').textContent(),item);
 }
 await p.locator('#pg-star [data-start]').click();
 await p.locator('#pg-guide').waitFor();
 assert.equal(await p.locator('#tabs button').count(),33);
 await p.locator('#next').click();await p.locator('#pg-return').click();await p.locator('#pg-star [data-back]').click();await p.locator('#pg-homeback').click();
 await p.locator('#pg-red').click();await p.locator('#pg-red-card').click();await p.locator('[data-lead="Pikachu"]').click();
 await p.locator('[data-region="5"]').click();await p.locator('#pgc [data-reset]').click();await p.locator('#pgc [data-back]').click();await p.locator('#pg-homeback').click();
 mode='bad';await p.locator('#pg-channel').click();await p.locator('#pg-channel').filter({hasText:'recusado'}).waitFor();
 assert.equal(await p.locator('body').getAttribute('data-updated'),null);
 mode='new';await p.locator('#pg-channel').click();await p.locator('body[data-updated=yes]').waitFor();
 await p.locator('#pg-channel').filter({hasText:'Em dia'}).waitFor();
 mode='offline';await p.reload();await p.locator('body[data-updated=yes]').waitFor();
 assert.equal(await p.evaluate(()=>localStorage.getItem('pg-current')),'1');
 await p.locator('#pg-gym').click();await p.locator('#pg-dance').click();await p.locator('#pg-star [data-start]').click();await p.locator('#pg-guide').waitFor();
 assert.equal(await p.locator('#routePos').textContent(),'2 de 33','retomar após saída parcial');
 await p.locator('#place0').click();
 await p.locator('#done').click();
 const variations=[3,3,1,2,1,1,1,2,1,2,2,1,1,0,1,1,2,0,0,4,1,0,1,0,3,1,4,3,2,3,2,2,1];
 let total=0;
 for(let i=0;i<33;i++){
  assert.equal(await p.locator('#routePos').textContent(),(i+1)+' de 33');
  const next=p.locator('#next');
  const buttons=p.locator('#rngPlans [data-rng]'),panel=p.locator('#rngPanel');
  assert.equal(await buttons.count(),variations[i]?variations[i]+1:0,'opções em '+i);
  assert.match(await panel.textContent(),/Estratégia padrão/);
  if(i===16)assert.deepEqual(await buttons.allTextContents(),['Padrão','Torterra','Sableye']);
  if(i===0)assert.deepEqual(await buttons.evaluateAll(bs=>bs.map(b=>b.getAttribute('aria-label'))),['Padrão','Mamoswine','Walrein ou Glalie','Froslass']);
  for(let j=1;j<=variations[i];j++){
   const choice=buttons.nth(j);
   await choice.click();
   total++;
   assert.equal(await choice.getAttribute('aria-pressed'),'true');
   assert.equal(await p.locator('#rngPlans [data-rng][aria-pressed=true]').count(),1);
   assert.equal(await panel.locator('.play:not(.note11)').count(),1);
   assert(await panel.locator('.instruction').count()>0);
   const txt=await panel.textContent();
   assert(!txt.includes('Estratégia padrão'));
   if(i===0&&j===1){assert(txt.includes('Incinerate'));assert(!txt.includes('Assurance'))}
   if(i===0&&j===2){assert(txt.includes('X. SpA')&&txt.includes('Tentacruel')&&txt.includes('Weavile'));assert(!txt.includes('Froslass'))}
   if(i===4)assert(txt.includes('Fake Out')&&txt.includes('Blizzard'));
   if(i===9&&j===1)assert(txt.includes('queimar')&&txt.includes('X. SpA')&&txt.includes('Turno 3'));
   if(i===15)assert.match(await p.locator('#rngPlans').textContent(),/Leppa Berry/);
   if(i===29&&j===3)assert(txt.includes('128'));
   if(i===0&&android)await panel.locator('.rngSwap').click();
  }
  if(i===0){
   await buttons.first().click();
   assert.match(await panel.textContent(),/Estratégia padrão/);
   assert(!(await panel.textContent()).includes('Incinerate'));
  }
  assert(await p.locator('#rngPlans').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'largura do seletor em '+i);

  if(i===1||i===3){
   const expected=i===1?'Choice Scarf → Choice Band':'Choice Specs → Choice Scarf';
   assert((await p.locator('#content .exitStep').textContent()).includes(expected));
  }
  assert(await next.isEnabled());
  if(i===32){
   assert.equal(await next.textContent(),'Fim da rota');
   assert.equal(await p.locator('#content .cityHead h2').textContent(),'Pastoria');
  }
  await next.click();
 }
 await p.locator('#pg-gym').waitFor();
 assert(await p.locator('#pg-red').isVisible());
 assert(await p.locator('#pg-guide').isHidden());
 assert.equal(await p.evaluate(()=>location.hash),'#home');
 assert.equal(await p.evaluate(()=>localStorage.getItem('pg-last')),'#home');
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('pmmodone'))[0]),true);
 assert.equal(await p.evaluate(()=>localStorage.getItem('pg-current')),'0');
 await p.locator('#pg-gym').click();await p.locator('#pg-dance').click();
 // A troca de hash atualiza a ficha em display(), após o clique.
 await p.locator('#pg-star [data-city]').waitFor({state:'visible'});
 assert.equal(await p.locator('#pg-star [data-city]').textContent(),'Mahogany');
 await p.locator('#pg-star [data-start]').click();await p.locator('#pg-guide').waitFor();
 assert.equal(await p.locator('#routePos').textContent(),'1 de 33');
 assert.equal(await p.locator('#rngPlans [aria-pressed=true]').textContent(),'Padrão');
 if(android){
  for(const [width,height] of [[267,402],[280,214],[224,214],[200,130]]){
   await p.setViewportSize({width,height});
   await p.locator('#rngPlans [data-rng="2"]').click();
   assert.match(await p.locator('#rngPanel').textContent(),/X. SpA/);
   assert(await p.locator('#rngPlans').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   assert(await p.locator('#next').evaluate(el=>el.getBoundingClientRect().right<=innerWidth+1));
   assert(await p.locator('#content').evaluate(el=>el.clientHeight>45));
   await p.locator('#rngPanel .rngSwap').click();
  }
  await p.locator('#next').click();
  assert.equal(await p.locator('#routePos').textContent(),'2 de 33');
 }
 assert.equal(total,52);
 console.log('OK: '+total+' variações, mochila, trocas, retomada parcial, Fim da rota, marcações e reinício em Mahogany.');
 console.log(android?'Android simulado':'PC file:', 'OK: 33 ginásios, Red, integridade, nova versão, modo offline e progresso.');
 await ctx.close();
}
}finally{await browser.close()}

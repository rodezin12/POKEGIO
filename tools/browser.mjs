import {checkPalette} from './palette.mjs';
import {testDamage} from './damage.mjs';
import {testSupport} from './support-test.mjs';
import {testGymGuides} from './gym-test.mjs';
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
for(const overlay of [false,true])await testDamage(browser,overlay);
for(const android of [false,true]){
 const ctx=await browser.newContext({viewport:android?{width:318,height:244}:{width:478,height:921},reducedMotion:'reduce'});
 const p=await ctx.newPage();
 p.setDefaultTimeout(13000);
 p.on('pageerror',e=>console.log('Erro JS',e.message));
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,160))});
async function reveal(selector,book){
 const target=typeof selector==='string'?p.locator(selector):selector;
 if(await target.isVisible())return;
 const nav=p.locator(book+' > .pg-pages:visible');
 if(!await nav.count())throw Error('Controle sem página: '+target);
 const back=nav.locator('button').first(),next=nav.locator('button').last();
 for(let i=0;i<24&&await back.isEnabled();i++)await back.click();
 for(let i=0;i<24&&!await target.isVisible()&&await next.isEnabled();i++)await next.click();
 assert(await target.isVisible(),'Não foi possível chegar a '+target)
}
async function checkLeppa(panel,i){
 const note=panel.locator('.note11 p').filter({hasText:'Leppa Berry'});
 await reveal(note,'#pg-guide');
 const txt=await note.textContent();
 if(i===8)assert.match(txt,/Opelucid.*1 Leppa Berry.*Vanilluxe.*PPs de Blizzard/);
 else assert.match(txt,/Leppa Berry.*Water Spout/);
}
async function choose(index){
 const choice=p.locator('#rngPlans [data-rng]').nth(index);
 const back=p.locator('#rngBack');
 if(await back.isVisible()){
  const selected=p.locator('#rngPlans [data-rng][aria-pressed=true]');
  await back.click();
  assert(await selected.isVisible(),'A seta deve recuperar a opção selecionada');
 }
 await reveal(choice,'#pg-guide');
 await choice.click();
 assert(await back.isVisible());
 assert(await p.locator('.rngChoices').isHidden());
 assert(await p.locator('#content .cityHead').isHidden());
 assert(await p.locator('#rngPanel').isVisible());
 assert.equal(await p.locator('.rngName').textContent(),await choice.textContent());
}

 const target=android?'https://appassets.androidplatform.net/assets/index.html?floating=1':pathToFileURL(resolve('dist/POKEGIO.html')).href;
 if(android)await p.route('https://appassets.androidplatform.net/**',r=>r.fulfill({path:'dist/POKEGIO.html',contentType:'text/html'}));
 let mode='same';
 const version='9998.1.1';
 const newer=guide.replace('content="'+base.version+'"','content="'+version+'"').replace('<body','<body data-updated="yes"');
 const fresh={...base,version,sha256:createHash('sha256').update(newer).digest('hex'),size:Buffer.byteLength(newer)};
 await p.route('https://raw.githubusercontent.com/**',r=>{
  if(mode==='offline')return r.abort();
  const url=r.request().url();
  const text=url.includes('channel.json')?JSON.stringify(mode==='same'?base:{...base,latest:fresh}):mode==='bad'?newer.replace('yes','bad'):newer;
  return r.fulfill({body:text,headers:{'Access-Control-Allow-Origin':'*','Content-Type':'text/plain'}})
 });
 await p.goto(target);
 await p.locator('#pg-check').filter({hasText:'Em dia'}).waitFor();
 await testSupport(p);
 await p.locator('#pg-donate-open').click();
 await p.locator('#pg-pix-modal').waitFor({state:'visible'});
 assert.equal(await p.locator('#pg-pix-message').textContent(),'Apoie o projeto Pokegio para podermos continuar trazendo o melhor conteúdo para vocês');
 assert.match(await p.locator('#pg-pix-any-amount').textContent(),/Não há valor mínimo/);
 assert.equal(await p.locator('#pg-pix-key').inputValue(),'76f433e0-3d4b-421d-a661-5e8800f24663');
 assert.equal(await p.locator('#pg-pix-recipient').textContent(),'Beneficiário: GEOVANNI ANDERSON LIMA MA');
 assert.equal(await p.locator('#pg-pix-city').textContent(),'Cidade: São Cristóvão');
 const expectedPixPayload='00020126400014br.gov.bcb.pix0111107667654580203Pix5204000053039865802BR5925GEOVANNI_ANDERSON_LIMA_MA6013SAO_CRISTOVAO622905252gKfdK7ShM66VsLpa8LyRUz0q6304650A';
 assert.equal(await p.locator('#pg-pix-qr').getAttribute('data-pix-payload'),expectedPixPayload);
 assert.match(await p.locator('#pg-pix-qr').getAttribute('src'),/^data:image\/png;base64,/);
 await p.waitForFunction(()=>{const q=document.querySelector('#pg-pix-qr');return q&&q.complete&&q.naturalWidth>=400});
 const keyRect=await p.locator('#pg-pix-key').boundingBox(),copyRect=await p.locator('#pg-pix-copy').boundingBox();
 assert(Math.abs(keyRect.y-copyRect.y)<3&&copyRect.x>=keyRect.x+keyRect.width-1,'Botão de cópia fica ao lado da chave');
 await p.evaluate(()=>{Object.defineProperty(window,'isSecureContext',{configurable:true,value:true});Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.__copiedPix=value}}})});
 await p.locator('#pg-pix-copy').click();
 assert.equal(await p.evaluate(()=>window.__copiedPix),'76f433e0-3d4b-421d-a661-5e8800f24663');
 assert.equal(await p.locator('#pg-pix-status').textContent(),'Chave Pix copiada.');
 await p.keyboard.press('Escape');await p.locator('#pg-pix-modal').waitFor({state:'hidden'});
 await p.locator('#pg-gym').click();await p.locator('#pg-dance').waitFor();
 await checkPalette(p,'#pg-gym','#pg-home','#pg-dance,#pg-six,#pg-seven,#pg-homeback');
 if(!android)await testGymGuides(p);
 await p.locator('#pg-dance').click();
 async function report(name,sel){
  const result=await p.locator(sel).evaluate(box=>{
   let screen=0,over=0,wide=0;
   do{
    screen++;
    over=Math.max(over,box.scrollHeight-box.clientHeight);
    wide=Math.max(wide,box.scrollWidth-box.clientWidth);
    if(!box.nav||box.nav.hidden||box.nav.lastElementChild.disabled)break;
    box.nav.lastElementChild.click()
   }while(screen<35);
   while(box.nav&&!box.nav.hidden&&!box.nav.firstElementChild.disabled)box.nav.firstElementChild.click();
   return [screen,over,wide]
  });
  console.log('PÁGINAS',name,result.join('/'));
  if(result[1]>1||result[2]>2)console.log('Revisar',name,JSON.stringify(result));
 }
 await p.locator('#pg-star').waitFor();
 await checkPalette(p,'#pg-gym','#pg-star');
 await report('Time','.gs-body');
 async function movesBox(selector,book){
  const box=p.locator(selector);
  await reveal(box,book);
  const shape=await box.evaluate(el=>{
   const css=getComputedStyle(el);
   return [el.childElementCount,css.gap,parseFloat(css.borderRadius)>0,
    Array.from(el.children).every(node=>parseFloat(getComputedStyle(node).borderRadius)===0)];
  });
  assert.deepEqual(shape,[4,'0px',true,true]);
 }
 await movesBox('#pg-star .gs-moves','#pg-star');
 assert.match(await p.locator('#pg-star .gs-moves').textContent(),/PP MAX.*Sem Ocarina/);
 await reveal('#pg-star .gs-tabs','#pg-star');
 const bag=p.locator('#pg-star .gs-pack');
 await bag.locator('summary').first().click();
 await p.locator('#pg-star .gs-body.packing').waitFor();
 await report('Mochila','.gs-body');
 assert.match(await bag.locator('summary').first().textContent(),/5 equipados \+ 26 na mochila/);
 for(const [section,expected] of Object.entries({
  held:[['Choice Specs',3],['Choice Scarf',2]],spare:[['Choice Scarf',1],['Choice Band',1]],
  use:[['X. SpA',16],['X. Acc',3],['X. Speed',3],['Leppa Berry',2]]
 })){
  assert.deepEqual(await bag.locator('[data-stock="'+section+'"] [data-item]').evaluateAll(els=>
   els.map(el=>[el.dataset.item,parseInt(el.querySelector('b').textContent,10)])),expected);
 }
 assert.match(await bag.locator('[data-stock="use"] .gs-label').textContent(),/24$/);
 const berries=bag.locator('.gs-stock > p').filter({hasText:'Castelia'});
 await reveal(berries,'#pg-star');
 assert.match(await berries.innerText(),/Leppa Berry.*Castelia.*Blizzard.*Vanilluxe.*Mistralton.*Water Spout.*Blastoise/);
 assert.match(await bag.locator('.gs-stock details p').filter({hasText:'Leppa Berry'}).textContent(),/Castelia · Mistralton/);
 await bag.locator('[data-switch]').click();
 await reveal(bag.locator('[data-item="X. Acc"]'),'#pg-star');
 assert.match(await bag.innerText(),/Precisão X/);
 assert.match(await berries.textContent(),/Fruta Leppa.*Nevasca.*Jato de Água/);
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
 await checkPalette(p,'#pg-gym','#pg-guide');
 assert.deepEqual(await p.locator('#dock button').evaluateAll(bs=>bs.map(b=>[b.id,b.textContent.trim()])),[['prev','Anterior'],['mapSwitch',''],['next','Próximo']]);
 assert.equal(await p.locator('#dock button svg').count(),1);
 assert(await p.locator('#prev').isDisabled());
 await p.locator('#mapSwitch').click();
 await checkPalette(p,'#pg-gym','#routeZoom');
 assert.match(await p.locator('#routeTitle').textContent(),/Mahogany/);
 await p.locator('#closeZoom').click();
 await choose(1);
 await p.locator('#mapSwitch').click();await p.locator('#closeZoom').click();
 assert(await p.locator('#rngBack').isVisible());
 await p.locator('#next').click();
 assert.equal(await p.locator('#routePos').textContent(),'2 de 33');
 assert(await p.locator('.rngChoices').isVisible());
 await choose(0);
 await p.locator('#prev').click();
 assert.equal(await p.locator('#routePos').textContent(),'1 de 33');
 assert(await p.locator('.rngChoices').isVisible());
 await p.locator('#routeMenu').click();await report('Rota','#routeDrawer');
 await checkPalette(p,'#pg-gym','#pg-guide','#routeDrawer button');
 await p.locator('#routeTools').click();await report('Progresso','#routeDrawer');
 await p.locator('#drawerClose').click();
 await p.locator('#next').click();await p.locator('#pg-return').click();await p.locator('#pg-star [data-back]').click();await p.locator('#pg-homeback').click();
 await p.locator('#pg-red').click();await p.locator('#pg-red-card').waitFor();
 await checkPalette(p,'#pg-red','#pg-home','#pg-red-card,#pg-homeback');
 await p.locator('#pg-red-card').click();await p.locator('#pgc').waitFor();await report('Aberturas','#pgc .rc-wrap');
 await checkPalette(p,'#pg-red','#pgc');
 assert.equal(await p.locator('#pgc [data-count]').textContent(),'Aberturas');
 assert(await p.locator('#pgc [data-count]').isVisible());
 assert.equal(await p.locator('[data-lead]').count(),14);
 await p.locator('#pgc [data-team]').click();
 await checkPalette(p,'#pg-red','#pgc');
 await movesBox('#pgc .rc-moves','#pgc');
 await p.locator('#pgc [data-back]').click();
 await reveal('[data-lead="Pikachu"]','#pgc');await p.locator('[data-lead="Pikachu"]').click();
 await report('Pikachu','#pgc .rc-wrap');
 await reveal('[data-region="5"]','#pgc');await p.locator('[data-region="5"]').click();await report('Unova','#pgc .rc-wrap');await p.locator('#pgc [data-reset]').click();await p.locator('#pgc [data-back]').click();await p.locator('#pg-homeback').click();
 // O carregador antigo vê a ponte, mas só o guia vê a nova edição.
 mode='bad';await p.evaluate(()=>window.dispatchEvent(new Event('online')));
 await p.locator('#pg-install').waitFor();
 await p.locator('#pg-install').click();await p.locator('#pg-notice').filter({hasText:'recusado'}).waitFor();
 assert.equal(await p.locator('body').getAttribute('data-updated'),null);
 await p.locator('#pg-later').click();await p.locator('#pg-notice').waitFor({state:'hidden'});
 await p.locator('#pg-check').filter({hasText:'Atualizar'}).waitFor();
 mode='new';await p.locator('#pg-check').click();
 await p.locator('#pg-install').click();await p.locator('body[data-updated=yes]').waitFor();
 await p.locator('#pg-check').filter({hasText:'Em dia'}).waitFor();
 console.log('OK: aviso sem clique na versão, integridade, Depois e Atualizar.');
 mode='offline';await p.reload();await p.locator('body[data-updated=yes]').waitFor();
 assert.equal(await p.evaluate(()=>localStorage.getItem('pg-current')),'1');
 await p.locator('#pg-gym').click();await p.locator('#pg-dance').click();await p.locator('#pg-star [data-start]').click();await p.locator('#pg-guide').waitFor();
 assert.equal(await p.locator('#routePos').textContent(),'2 de 33','retomar após saída parcial');
 await p.locator('#place0').click();
 await p.locator('#routeMenu').click();
 await p.locator('#routeTools').click();
 await reveal('#done','#pg-guide');
 await p.locator('#done').click();
 await p.locator('#drawerClose').click();
 const variations=[3,3,1,2,1,1,1,2,1,2,2,1,1,0,1,1,2,0,0,4,1,0,1,0,3,1,4,3,2,3,2,2,1];
 let total=0;
 for(let i=0;i<33;i++){
  assert.equal(await p.locator('#routePos').textContent(),(i+1)+' de 33');
  const next=p.locator('#next');
  const buttons=p.locator('#rngPlans [data-rng]'),panel=p.locator('#rngPanel');
  assert.equal(await buttons.count(),variations[i]?variations[i]+1:0,'opções em '+i);
  if(variations[i]){
   assert(await panel.isHidden());
   assert(await p.locator('.rngChoices').isVisible());
   const rects=await buttons.evaluateAll(bs=>bs.filter(b=>b.offsetHeight).map(b=>b.getBoundingClientRect().toJSON()));
   assert(rects.length>0);
   assert(rects.every((r,k)=>!k||r.top>=rects[k-1].bottom-0.5),'RNGs em coluna');
   await choose(0);
  }else assert.equal(await p.locator('#rngBack').count(),0);
  assert.match(await panel.textContent(),/Estratégia padrão/);
  if(i===8||i===15)await checkLeppa(panel,i);
  if(i===16)assert.deepEqual(await buttons.allTextContents(),['Padrão','Torterra','Sableye']);
  if(i===0)assert.deepEqual(await buttons.evaluateAll(bs=>bs.map(b=>b.getAttribute('aria-label'))),['Padrão','Mamoswine','Walrein ou Glalie','Froslass']);
  for(let j=1;j<=variations[i];j++){
   const choice=buttons.nth(j);
   await choose(j);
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
   if(i===8||i===15)await checkLeppa(panel,i);
   if(i===29&&j===3)assert(txt.includes('128'));

  }
  if(i===0){
   await choose(0);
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
 assert(await p.locator('#rngPanel').isHidden());
 assert(await p.locator('.rngChoices').isVisible());
 assert.equal(await p.locator('.rngChoices button').first().textContent(),'Padrão');
 const failures=[];
 const sizes=android?[[318,244],[267,402],[280,214],[224,214],[200,130]]:[[478,921],[390,556]];
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height});
  const metrics=await p.evaluate(()=>{
   const box=document.querySelector('#content'),over=[],wide=[],more=[];
   let screens=0;
   for(let i=0;i<33;i++){
    changeGym(i);
    const options=Array.from(box.querySelectorAll('[data-rng]'));
    const views=options.length?[null,...options]:[null];
    for(const [j,b] of views.entries()){
     if(b){
      box.querySelector('#rngBack')?.click();
      b.click();
     }
     const key=(i+1)+'-'+(options.length?j-1:0);
     if(box.nav&&!box.nav.hidden)more.push(key);
     for(let n=0;n<10;n++){
      screens++;
      if(box.scrollHeight>box.clientHeight+1)over.push([key,n,box.scrollHeight-box.clientHeight,Array.from(box.querySelectorAll('.rngDetailBar,.instruction,.phase,.note11,.exitStep')).map(el=>el.offsetHeight)]);
      if(box.scrollWidth>box.clientWidth+2)wide.push([key,n,box.scrollWidth-box.clientWidth]);
      if(!box.nav||box.nav.hidden||box.nav.lastElementChild.disabled)break;
      box.nav.lastElementChild.click();
     }
    }
   }
   changeGym(0);
   return {screens,paged:more.length,overflow:over.length,wide:wide.length,issues:over.slice(0,10),x:wide.slice(0,4)}
  });
  console.log('TELA',width,height,JSON.stringify(metrics));
  if(width>=224&&(metrics.overflow||metrics.wide))failures.push([width,height,metrics.overflow,metrics.wide]);
  assert(await p.locator('#mapSwitch').evaluate(m=>{
    const r=m.getBoundingClientRect();
    return Math.abs((r.left+r.right-innerWidth)/2)<1&&r.bottom<=innerHeight+1
  }),'Ícone centralizado');
  await choose(2);
  assert.match(await p.locator('#rngPanel').textContent(),/X. SpA/);
  assert(await p.locator('#next').evaluate(el=>el.getBoundingClientRect().right<=innerWidth+1));
  assert(await p.locator('#content').evaluate(el=>el.clientHeight>35));
  await choose(0);
 }
 await p.locator('#mapSwitch').click();await p.locator('#routeZoom[open]').waitFor();
 await p.locator('#closeZoom').click();
 await p.locator('#next').click();
 assert.equal(await p.locator('#routePos').textContent(),'2 de 33');
 assert.deepEqual(failures,[],'rolagem nas janelas padrão');
 assert.equal(total,52);
 console.log('OK: Caixa de golpes, Aberturas, mapa central, Anterior, Próximo, lista e retorno da RNG.');
 console.log('OK: '+total+' variações, mochila, trocas, retomada parcial, Fim da rota, marcações e reinício em Mahogany.');
 console.log(android?'Android simulado':'PC file:', 'OK: 33 ginásios, Red, integridade, nova versão, modo offline e progresso.');
 await ctx.close();
}
}finally{await browser.close()}

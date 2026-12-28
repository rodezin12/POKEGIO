import {compileRaids} from './raids.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {checkPalette} from './palette.mjs';

// Dados efêmeros para testar a troca de configuração, as duas tipagens e a paginação.
function fixture(){
 const src=fs.readFileSync('app/index.html','utf8');
 const set=(name,moves,nature='Adamant')=>name+' @ Life Orb\nAbility: Blaze\nEVs: 4 HP / 252 '+(nature==='Adamant'?'Atk':'SpA')+' / 252 Spe\n'+nature+' Nature\n- '+moves;
 const physical=set('Chama (Infernape) (M)','Flare Blitz\n- Close Combat\n- Mach Punch\n- Thunder Punch');
 const special=set('Infernape','Flamethrower\n- Focus Blast\n- Grass Knot\n- Nasty Plot','Modest')+'\nIVs: 0 Atk';
 const list=compileRaids(src,[physical,special,...['Charmander','Charmeleon','Charizard','Cyndaquil','Quilava','Typhlosion'].map(s=>set(s,'Flamethrower','Modest'))].join('\n\n'));
 assert.equal(list.length,7);
 assert.deepEqual(list[0].builds.map(b=>b.role),['Físico','Especial']);
 assert.equal(list[0].builds[1].ivs[1],0);
 assert.throws(()=>compileRaids(src,physical.replace('252 Atk','253 Atk')),/inválido/);
 assert.throws(()=>compileRaids(src,physical.replace('4 HP','60 HP')),/510/);
 assert.throws(()=>compileRaids(src,physical+'\n\n'+physical),/repetida/);
 return list;
}

async function testChristmas(page,dimensions,overlay){
 const panel=page.locator('#pg-christmas-panel'),grid=panel.locator('.rc-grid');
 const field=panel.locator('input'),cards=grid.locator('button'),info=panel.locator('dialog');
 const activate=button=>overlay?button.tap():button.click();
 await panel.waitFor();
 await panel.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{}))));
 assert.equal(await panel.locator('#pg-christmas-title').textContent(),'Raids de Natal');
 await checkPalette(page,'#pg-red','#pg-christmas-panel','.rc-grid button,.rc-search');
 const names='Glaceon Raichu Stantler Chimecho Sawsbuck Beartic Clefable Tangrowth Vanilluxe Togekiss Gardevoir Salamence Jirachi Jirachi'.split(' ');
 const actual=await cards.evaluateAll(buttons=>buttons.map(b=>[
   b.querySelector('b').textContent,b.querySelectorAll('.christmas-stars i').length,
   b.querySelector('[role=img]').getAttribute('aria-label'),b.querySelector('img').naturalWidth
 ]));
 assert.deepEqual(actual,names.map((name,i)=>{
   const stars=i<7?3:i<13?4:5;
   return [name,stars,stars+' estrelas',96];
 }));
 for(const [width,height] of dimensions){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const result=await panel.evaluate(el=>{
     const box=el.querySelector('.rc-wrap'),nav=box.nav,seen=[];
     const next=nav&&!nav.hidden?nav.lastElementChild:null;
     if(next)while(!nav.firstElementChild.disabled)nav.firstElementChild.click();
     for(let i=0;i<6;i++){
       const visible=Array.from(box.querySelectorAll('[data-raid]')).filter(b=>b.offsetHeight);
       if(box.scrollWidth>box.clientWidth+1||box.scrollHeight>box.clientHeight+1)return 'rolagem';
       if(!visible.length||visible.length%3&&next&&!next.disabled)return 'fileira incompleta';
       for(const [j,b] of visible.entries()){
         const rect=b.getBoundingClientRect(),label=b.querySelector('b').getBoundingClientRect();
         if(rect.left< -1||rect.right>innerWidth+1||rect.bottom>innerHeight+1||label.width>rect.width+1)return b.dataset.raid;
         if(j%3===0&&j&&b.offsetTop<=visible[j-1].offsetTop)return 'mais de três colunas';
         if(j%3!==0&&(b.offsetTop!==visible[j-1].offsetTop||b.offsetLeft<=visible[j-1].offsetLeft))return 'menos de três colunas';
         seen.push(b.dataset.raid);
       }
       if(!next||next.disabled)break;
       next.click();
     }
     return seen;
   });
   assert.deepEqual(result,names,'Raids de Natal em '+width+' × '+height);
 }
 await page.setViewportSize({width:318,height:244});
 if(overlay){
   await activate(field);
   for(const key of ['J','I','R','OK'])await activate(panel.locator('[data-key="'+key+'"]'));
 }else await field.fill('JIR');
 const pair=grid.locator('button:visible');
 assert.deepEqual(await pair.locator('b').allTextContents(),['Jirachi','Jirachi']);
 for(const i of [0,1]){
   await activate(pair.nth(i));await info.waitFor();
   assert.equal(await info.locator('b').textContent(),'Jirachi');
   assert.equal(await info.locator('.christmas-stars i').count(),4+i);
   if(i)await activate(info.locator('button'));else await page.keyboard.press('Escape');
   await info.waitFor({state:'hidden'});
   assert.equal(await pair.count(),2);
 }
 if(!overlay){
   await field.fill('zzz');await panel.locator('[role=status]').waitFor();
   await field.fill('clefa');await field.press('Enter');await info.waitFor();
   assert.equal(await info.locator('b').textContent(),'Clefable');
   await activate(info.locator('button'));
 }
 await activate(panel.locator('[data-clear]'));
 assert.equal(await field.inputValue(),'');
 assert.equal(await pair.first().locator('b').textContent(),'Glaceon');
 await activate(panel.locator('#pg-christmas-back'));
 console.log('Natal · 14 raids, três colunas, busca e dificuldades em '+dimensions.length+' tamanhos');
}

export async function testRaidHub(page,dimensions,overlay){
 const raid=page.locator('#pg-raids'),panel=page.locator('#pg-raids-panel');
 const catalog=page.locator('#pg-raid-catalog'),seasonal=page.locator('#pg-seasonal-raids');
 const christmas=page.locator('#pg-christmas-raids'),back=page.locator('#pg-homeback');
 const activate=button=>overlay?button.tap():button.click();
 async function checkTiles(count){
   // Medir as posições de repouso, sem a elevação de 3 px no hover.
   await page.mouse.move(0,0);
   await page.locator('.pg-menu').evaluate(menu=>Promise.all(menu.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{}))));
   for(const [width,height] of dimensions){
     await page.setViewportSize({width,height});
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     const valid=await page.locator('.pg-raid-tile:visible').evaluateAll((tiles,count)=>{
       const rect=el=>el.getBoundingClientRect();
       const boxes=tiles.map(rect);
       const inView=b=>b.left>=-1&&b.top>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1;
       return boxes.length===count&&boxes.every((b,i)=>{
         const img=tiles[i].querySelector('img'),label=tiles[i].querySelector('span');
         const t=rect(label);
         return inView(b)&&Math.abs(b.width-b.height)<1&&img.naturalWidth>0&&img.src.startsWith('data:image/')
           &&rect(img).height>0&&label.scrollWidth<=label.clientWidth+1&&t.bottom<=b.bottom+1
           &&t.left>=b.left-1&&t.right<=b.right+1
           &&(!i||(Math.abs(boxes[0].top-b.top)<1&&boxes[0].right<b.left&&Math.abs(boxes[0].width-b.width)<1));
       })&&inView(rect(document.getElementById('pg-homeback')))
         &&document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth+1;
     },count);
     assert(valid,'Raid HUB · '+count+' botão(ões) em '+width+' × '+height);
   }
 }
 const at=s=>panel.locator(s);
 await page.setViewportSize({width:464,height:915});
 const actual=await page.locator('#pg-raids-data').textContent();
 if(overlay)await page.locator('#pg-raids-data').evaluate((el,data)=>el.textContent=JSON.stringify(data),fixture());
 await activate(raid);await catalog.waitFor();
 assert.deepEqual(await page.locator('#pg-raid-choices span').allTextContents(),['Pokémons e Itens','Raids Seazonais']);
 assert(await panel.isHidden());
 await checkTiles(2);
 await activate(seasonal);await christmas.waitFor();
 assert.equal(await christmas.textContent().then(s=>s.trim()),'Raids de Natal');
 await checkTiles(1);
 await page.setViewportSize({width:464,height:915});
 await activate(christmas);await testChristmas(page,dimensions,overlay);
 await christmas.waitFor();
 assert(await christmas.evaluate(el=>document.activeElement===el));
 await page.setViewportSize({width:464,height:915});
 await page.keyboard.press('Escape');await seasonal.waitFor();
 assert(await seasonal.evaluate(el=>document.activeElement===el));
 await activate(catalog);
 await at('#back').waitFor();
 assert(await page.locator('#pg-home').isHidden());
 assert.equal(await at('[data-type]').count(),18);
 const types=await at('[data-type]').allTextContents();
 assert.deepEqual(types,['Todos','Fogo','Água','Planta','Inseto','Voador','Dragão','Gelo','Lutador','Fantasma','Veneno','Psíquico','Elétrico','Normal','Pedra','Aço','Terra','Sombrio']);
 if(!overlay){
   const stock=JSON.parse(actual);
   assert.equal(new Set(stock.map(m=>m.name)).size,stock.length);
   for(const m of stock)assert(m.types.length&&m.types.every(t=>types.includes(t)));
   for(const type of types){
     const t=at('[data-type="'+type+'"]');await t.click();
     assert.equal(await t.getAttribute('aria-pressed'),'true');
     const group=stock.filter(m=>type==='Todos'||m.types.includes(type));
     assert.deepEqual(await at('article h2').allTextContents(),group.map(m=>m.name),type);
     assert.equal(await at('#empty').isVisible(),group.length===0);
   }
   await at('[data-type="Todos"]').click();
   if(stock.length>0&&stock.length<=6){
     assert.equal(await at('article:visible').count(),stock.length);
     assert(await panel.evaluate(el=>el.scrollHeight<=el.clientHeight+1));
   }
   for(const [i,mon] of stock.entries()){
     const card=at('article').nth(i),build=mon.builds[0];
     assert.deepEqual(await card.locator('.types span').allTextContents(),mon.types);
     assert.deepEqual(await card.locator('.moves li').allTextContents(),build.moves);
     if(!build.moves.length){assert.equal(await card.locator('.pending').count(),1);continue}
     assert.deepEqual(await card.locator('.stats div').nth(1).locator('span').allTextContents(),['IVs',...build.ivs.map(String)]);
     assert.deepEqual(await card.locator('.stats div').nth(2).locator('span').allTextContents(),['EVs',...build.evs.map(String)]);
   }
   console.log('Raid HUB · catálogo conferido em Todos e nas 17 tipagens · '+stock.length+' Pokémon');
 }
 if(overlay){
   const visible=at('article:visible');
   assert.equal(await visible.count(),6);
   assert(await panel.evaluate(el=>el.scrollHeight<=el.clientHeight+1));
   await at('#next').click();assert.equal(await visible.count(),1);
   await at('#previous').click();
   await at('[data-type="Lutador"]').click();assert.equal(await visible.count(),1);
   assert.match(await visible.innerText(),/Close Combat/);
   assert(await at('.sprite span').evaluate(el=>getComputedStyle(el).backgroundImage.startsWith('url(')));
   await at('[data-pick="1"]').click();
   assert.match(await visible.innerText(),/Modest/);assert.match(await visible.innerText(),/Grass Knot/);
   await at('[data-type="Aço"]').click();assert(await at('#empty').isVisible());
   await at('#all').click();assert.equal(await visible.count(),6);
   await at('[data-type="Fogo"]').click();assert.match(await visible.first().innerText(),/Modest/);
 }
 for(const [width,height] of dimensions){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
   const bounds=await panel.evaluate(el=>{
     const root=el.shadowRoot;
     const overflow=Array.from(root.querySelectorAll('article:not([hidden]),#filters button')).filter(n=>n.scrollWidth>n.clientWidth+1);
     return [el.scrollWidth<=el.clientWidth+1,overflow.map(x=>x.textContent.slice(0,20))];
   });
   assert.deepEqual(bounds,[true,[]],'Raid HUB '+width+' × '+height+' '+JSON.stringify(bounds));
 }
 await at('#view').click();await at('#items').waitFor();
 assert(await at('#dex').isHidden());
 await at('#view').click();await at('#dex').waitFor();
 await at('#back').click();await catalog.waitFor();
 assert(await catalog.evaluate(el=>document.activeElement===el));
 await catalog.click();await at('#back').waitFor();
 await page.keyboard.press('Escape');await catalog.waitFor();
 await activate(back);await raid.waitFor();
 assert.equal(await page.evaluate(()=>location.hash),'#plantation');
 await activate(raid);await catalog.waitFor();
 await page.goBack();await raid.waitFor();
 assert.equal(await page.evaluate(()=>location.hash),'#plantation');
 console.log('Raid HUB: 18 filtros, '+dimensions.length+' tamanhos, '+(overlay?'configurações e paginação':'catálogo do app'));
}

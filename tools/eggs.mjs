import {testRaidHub} from './raids-test.mjs';
import {testShiny} from './shiny-test.mjs';
import {testLegends} from './legends-test.mjs';
import assert from 'node:assert/strict';

export async function testHomePages(page,dimensions,overlay){
 const next=page.locator('#pg-next-menu'),prev=page.locator('#pg-prev-menu');
 if(!overlay)await page.setViewportSize({width:478,height:921});
 await next.click();
 await prev.waitFor();
 await page.locator('#pg-berries').waitFor();
 await page.evaluate(()=>Promise.all(document.querySelector('.pg-menu').getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{}))));
 for(const [width,height] of dimensions){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
   assert(await page.locator('#pg-shiny').evaluate(el=>{
     const r=el.getBoundingClientRect(),raid=document.getElementById('pg-raids').getBoundingClientRect();
     const inside=n=>n.width>0&&n.height>0&&n.top>=r.top-1&&n.bottom<=r.bottom+1&&n.left>=r.left-1&&n.right<=r.right+1;
     return r.top>=-1&&r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1
       &&(r.top>=raid.bottom||r.left>=raid.right)
       &&inside(el.querySelector('img').getBoundingClientRect())&&inside(el.querySelector('span').getBoundingClientRect());
   }),'Atalho do Shiny Hunting em '+width+' × '+height);
   assert(await page.locator('#pg-legends').evaluate(el=>{
     const r=el.getBoundingClientRect(),shiny=document.getElementById('pg-shiny').getBoundingClientRect();
     return r.width>0&&r.left>=shiny.right-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1
       &&Array.from(el.querySelectorAll('img,span')).every(child=>{
         const t=child.getBoundingClientRect();
         return t.width>0&&t.height>0&&t.top>=r.top-1&&t.bottom<=r.bottom+1&&t.left>=r.left-1&&t.right<=r.right+1;
       });
   }),'Rotação de Lendários em '+width+' × '+height);
   if(!overlay&&width>=540&&height>=480){
     assert(await page.locator('#pg-choices #pg-berries').isVisible());
     assert(await page.locator('#pg-choices #pg-raids').isVisible());
     assert(await page.locator('#pg-main').evaluate(n=>!n.inert));
     assert(await prev.isHidden()&&await next.isHidden());
     assert.equal(await page.evaluate(()=>location.hash),'#plantation');
     continue;
   }
   const valid=await page.evaluate(()=>{
     const b=id=>document.getElementById(id).getBoundingClientRect();
     const title=b('pg-plantation-title'),fruit=b('pg-berries'),left=b('pg-prev-menu');
     const heading=b('pg-raids-title'),raid=b('pg-raids');
     const grid=b('pg-raids-grid'),shiny=b('pg-shiny'),legends=b('pg-legends');
     const icon=document.querySelector('#pg-raids .raid-badge').getBoundingClientRect();
     const label=document.querySelector('#pg-raids > span').getBoundingClientRect();
     const square=[raid,shiny,legends].every(r=>Math.abs(r.width-r.height)<1&&Math.abs(r.height-raid.height)<1);
     const space=Math.abs(grid.left-raid.left)<1&&Math.abs(grid.right-legends.right)<1&&raid.right<shiny.left&&shiny.right<legends.left;
     const stacked=icon.height>0&&icon.bottom<=label.top+1&&label.bottom<=raid.bottom+1;
     return square&&space&&stacked&&document.getElementById('pg-main').inert&&!document.getElementById('pg-plantation').inert
       &&title.bottom<=fruit.top+1&&fruit.height>=30&&fruit.width>=60&&left.right<=fruit.left+1
       &&fruit.bottom<=heading.top+1&&heading.bottom<=raid.top+1&&raid.height>=30&&left.right<=raid.left+1
       &&[title,fruit,left,heading,grid,raid].every(r=>r.top>=-1&&r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1)
       &&document.documentElement.scrollWidth<=innerWidth+1&&document.documentElement.scrollHeight<=innerHeight+1;
   });
   assert(valid,'Plantação ou Raid HUB fora da segunda página em '+width+' × '+height);
 }
 await testLegends(page,overlay);
 await testShiny(page,overlay);
 await testRaidHub(page,dimensions,overlay);
 if(!overlay)await page.setViewportSize({width:478,height:921});
 await prev.click();await next.waitFor();
 if(!overlay){
   await page.setViewportSize({width:864,height:764});
   const raid=page.locator('#pg-choices #pg-raids');
   await raid.waitFor();
   const home=await page.evaluate(()=>location.hash);
   await page.keyboard.press('ArrowRight');
   assert.equal(await page.evaluate(()=>location.hash),home);
   await raid.click();
   await page.locator('#pg-raid-choices').waitFor();
   await page.keyboard.press('Escape');
   await raid.waitFor();
   assert.equal(await page.evaluate(()=>location.hash),home);
   assert(await raid.evaluate(el=>document.activeElement===el));
   await page.setViewportSize({width:478,height:921});
   await next.waitFor();
   assert(await next.evaluate(el=>document.activeElement===el));
 }
 await page.locator('#pg-eggs').waitFor();
}

export async function testEggMoves(page,overlay){
 const eggs=page.locator('#pg-eggs'),ui=page.locator('#pg-eggs-panel');
 const at=s=>ui.locator(s);
 const read=()=>at('#result').innerText();
 const choose=async(name,id)=>{
   await at('#pk').click();await at('#search').fill(name);
   await at('#items [data-val="'+id+'"]').click();
   assert.equal(await at('#pk strong').textContent(),name);
 };
 await eggs.click();await at('#pk').waitFor();
 assert(await page.locator('#pg-home').isHidden());
 assert.equal(await at('#mv strong').textContent(),'Water Spout');
 assert.equal(await at('.formula').count(),2);
 assert.match(await read(),/Wailmer/);assert.match(await read(),/48/);
 assert.match(await at('.child .name').first().innerText(),/Remoraid\s*♂/);
 await at('[data-swap="1"]').click();assert.match(await read(),/Wailord/);
 await at('[data-open="donors"]').click();await at('[data-val="0"]').click();
 assert.match(await read(),/Wailmer/);
 await choose('Timburr',532);assert.match(await read(),/Hitmonchan/);
 await at('#mv').click();await at('[data-val="4"]').click();assert.match(await read(),/Por TM/);
 await choose('Blastoise',9);assert.match(await read(),/Wartortle/);
 await choose('Pichu',172);assert.match(await read(),/Light Ball/);
 await choose('Exeggcute',102);assert.equal(await at('#mv strong').textContent(),'Growth');
 assert.equal(await at('.formula').count(),1);
 await choose('Murkrow',198);assert.match(await read(),/Sem combinação confirmada/);
 await choose('Ditto',132);assert(await at('#mv').isDisabled());
 await choose('Bulbasaur',1);assert.match(await read(),/Por TM/);
 await choose('Dratini',147);assert.match(await read(),/Nível 50/);
 await choose('Eevee',133);assert.match(await read(),/Nível 30/);
 assert.equal(await at('.formula').count(),0);
 await at('#mv').click();await page.keyboard.press('Escape');assert(await at('#result').isVisible());
 await choose('Squirtle',7);
 for(const [width,height] of [[200,130],[318,244],[360,740],[464,915],[844,390],[1280,800]]){
   await page.setViewportSize({width,height});
   assert(await ui.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Largura de Egg Moves em '+width);
 }
 await page.setViewportSize(overlay?{width:318,height:244}:{width:1280,height:800});
 await at('#exit').click();await eggs.waitFor();
 await eggs.click();await at('#pk').waitFor();await page.goBack();await eggs.waitFor();
 console.log('Menu em duas páginas e Egg Moves offline',overlay?'flutuante':'desktop');
}

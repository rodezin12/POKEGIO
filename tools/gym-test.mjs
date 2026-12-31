import assert from 'node:assert/strict';
import {checkPalette} from './palette.mjs';

// Exercita as mesmas abas, filtros, mapas e seletores de planos usados pelo jogador.
export async function testGymGuides(p){
 const team=p.locator('#pg-star'),run=p.locator('#pg-guide');
 const back=async()=>{await p.locator('#pg-return').click();await team.waitFor()};
 const menu=async()=>{await team.locator('[data-back]').click();await p.locator('#pg-six').waitFor()};
 const start=async()=>{await team.locator('[data-start]').click();await run.waitFor()};
 for(const [id,icon,paths] of [
  ['six','Weezing',[['basic',29,0],['default',31,3],['potential',34,7]]],
  ['seven','Aerodactyl',[['main',28,0],['extra',32,0]]]
 ]){
  const button=p.locator('#pg-'+id);
  await button.click();await team.waitFor();
  await checkPalette(p,'#pg-gym','#pg-star');
  assert.equal(await team.locator('.gs-tabs button').count(),6);
  const src=await button.locator('img').getAttribute('src');
  assert.equal(src,await team.locator('.gs-tabs [aria-label="'+icon+'"] img').getAttribute('src'));
  assert.equal(await team.locator('[data-path][aria-pressed=true]').getAttribute('data-path'),paths[0][0]);
  for(const [mode,total,qty] of paths){
   await team.locator('[data-path="'+mode+'"]').click();
   assert.match(await team.locator('.gs-pack > summary').textContent(),new RegExp('6 equipados \\+ '+qty+' na mochila'));
   await start();
   assert.equal(await p.locator('#tabs [role=tab]').count(),total);
   assert.equal(await p.locator('#progressCount').textContent(),'0/'+total+' concluídos');
   assert.equal(await p.locator('.box-team .poke-card').count(),6);
   const result=await p.evaluate(()=>{
    const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
    const regions=new Set();let plans=0;
    for(const tab of all('#tabs [role=tab]')){
     tab.click();
     const name=$('#content h2').textContent;
     const map=$('#mapHolder svg');
     const city=name.split(' ')[0];
     if(!tab.textContent.includes(name)||!map?.textContent.includes(city)||!map.querySelector('g[transform]')||/NaN|undefined/.test(map.outerHTML))throw Error('Mapa de '+name);
     regions.add($('#mapHolder img').dataset.map);
     if(all('#content .party-pair .party-mon').length!==2)throw Error('Dupla de '+name);
     const choices=all('#rngPlans [data-rng]');
     for(const choice of choices.length?choices:[null]){
      choice?.click();
      if(!$('#rngPanel .instruction')||/undefined|NaN/.test($('#content').textContent))throw Error('Plano de '+name);
      plans++;
      if(choice)$('#rngBack').click();
     }
    }
    $('#place0').click();
    $('#routeMenu').click();
    $('#regionFilter').value='Unova';
    $('#search').value='striaton';
    $('#search').dispatchEvent(new Event('input'));
    const matches=all('#goList button').length;
    $('#routeMenu').click();
    $('#done').click();
    $('#next').click();
    return {plans,regions:regions.size,matches};
   });
   console.log('Gym Rerun',id,mode,total,result);
   assert(result.plans>total);assert.equal(result.regions,5);assert.equal(result.matches,3);
   assert.equal(await p.locator('#progressCount').textContent(),'1/'+total+' concluídos');
   await back();
  }
  await menu();
 }
 await p.locator('#pg-six').click();await team.waitFor();
 assert.equal(await team.locator('[data-path][aria-pressed=true]').getAttribute('data-path'),'potential');
 await team.locator('[data-path="basic"]').click();await start();
 assert.equal(await p.locator('#routePos').textContent(),'2 de 29');
 assert.equal(await p.locator('#progressCount').textContent(),'1/29 concluídos');
 await back();await menu();
 assert.equal(await p.evaluate(()=>localStorage.getItem('pmmodone')),null);
}

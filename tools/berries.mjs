import assert from 'node:assert/strict';

export async function testBerries(page,overlay){
 const menu=page.locator('.pg-menu > #pg-plantation');
 assert.equal(await menu.locator('h2').textContent(),'PLANTAÇÃO DE BERRIES');
 assert.equal(await menu.locator('#pg-berries img').evaluate(img=>img.naturalWidth>0),true);
 const panel=page.locator('#pg-berries-panel');
 const $=sel=>panel.locator(sel),click=action=>$('[data-do="'+action+'"]').click();
 const key='pokegio.berries.v1';
 const records=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).lots,key);
 await page.setViewportSize(overlay?{width:318,height:244}:{width:1280,height:800});
 await page.evaluate(()=>{
   Object.defineProperty(window,'Notification',{value:undefined,configurable:true});
   const start=Date.now();window.testHours=0;
   Date.now=()=>start+window.testHours*3600000;
 });
 const advance=h=>page.evaluate(hours=>{
   window.testHours+=hours;
   window.dispatchEvent(new Event('focus'));
 },h);
 await menu.locator('button').click();
 await $('#recipe').waitFor();
 assert.equal(await $('.berry').count(),64);
 assert.match(await $('#needed').innerText(),/Very Spicy/i);
 await click('sim');
 await click('plus');
 await click('plant');
 await click('confirm');
 for(const n of [1,2]){
   assert.equal(await $('.timer').textContent(),'08:00:00');
   await click('jump');
   assert.match(await $('.lotbox').innerText(),/Hora de regar/i);
   await click('water');
 }
 assert.equal(await $('.timer').textContent(),'04:00:00');
 await click('jump');
 await click('harvest');
 if(overlay){
   await $('#picked').click();
   for(const digit of ['1','2','ok'])await $('#pg-pad [data-key="'+digit+'"]').click();
 }else await $('#picked').fill('12');
 await click('finish');
 assert.match(await $('#bf-content').innerText(),/12 frutos colhidos/i);
 assert.deepEqual(await records(),[]);
 await click('sim');
 await click('plant');await click('confirm');
 const [lot]=await records();
 assert.equal(lot.end-lot.start,20*3600000);
 await click('home');await menu.waitFor();
 await advance(9);
 await page.locator('#pg-berries-open').click();
 await click('water');
 assert.equal(await $('.timer').textContent(),'08:00:00');
 await advance(8);await click('water');
 assert.equal(await $('.timer').textContent(),'03:00:00');
 await advance(3);await $('[data-do="harvest"]').waitFor();
 const warning='Colha o mais rápido possível para não ter perda de produção!';
 assert((await $('#bf-notice').innerText()).includes(warning));
 assert((await $('.lotbox').innerText()).includes(warning));
 assert.equal((await records())[0].waters.length,2);
 await click('home');await menu.waitFor();
 assert((await page.locator('#pg-berries-open').innerText()).includes(warning));
 console.log('Plantação offline, regas, colheita, alerta e histórico',overlay?'flutuante':'desktop');
}

import assert from 'node:assert/strict';

export async function testBerries(page,overlay){
 await page.setViewportSize(overlay?{width:318,height:244}:{width:1280,height:800});
 if(overlay){
   await page.locator('#pg-next-menu').click();await page.locator('#pg-prev-menu').waitFor();
 }
 const menu=page.locator(overlay?'.pg-menu > #pg-plantation':'#pg-choices');
 assert.equal(await page.locator('#pg-plantation-title').textContent(),'PLANTAÇÃO DE BERRIES');
 assert.equal(await menu.locator('#pg-berries img').evaluate(img=>img.naturalWidth>0),true);
 const panel=page.locator('#pg-berries-panel');
 const $=sel=>panel.locator(sel),click=action=>$('[data-do="'+action+'"]').click();
 const key='pokegio.berries.v1';
 const records=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).lots,key);
 await page.evaluate(()=>{
   Object.defineProperty(window,'Notification',{value:undefined,configurable:true});
   const start=Date.now();window.testHours=0;
   Date.now=()=>start+window.testHours*3600000;
 });
 const advance=h=>page.evaluate(hours=>{
   window.testHours+=hours;
   window.dispatchEvent(new Event('focus'));
 },h);
 if(overlay)await page.evaluate(()=>{
   Object.defineProperty(navigator,'userAgent',{configurable:true,value:navigator.userAgent+' POKEGIO-Alarms/1'});
   window.sent=[];
   window.prompt=(name,s)=>{
     if(name!=='POKEGIO.berries/1')throw Error('Protocolo de alarme');
     const command=JSON.parse(s);
     window.sent.push(command);
     return JSON.stringify({allowed:true,exact:true,sound:true,vibrate:true,test:command.op==='test'?Date.now()+30000:0});
   };
 });
 assert.equal(await page.locator('#pg-raids-title').textContent(),'RAIDS E SHINIES');
 await menu.locator('#pg-berries').click();
 await $('#grid').waitFor();
 assert.equal(await $('#recipe').count(),0);
 assert.equal(await $('#needed').count(),0);
 const choose=()=>$('.berry[data-id="leppa"]').click();
 const onscreen=async sel=>assert(await $(sel).evaluate(el=>{
   const b=el.getBoundingClientRect();
   return b.top>=-1&&b.left>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1;
 }),sel+' fora da tela');
 assert.equal(await $('.berry').count(),64);
 await onscreen('#nextPage');
 await $('#nextPage').click();assert.match(await $('#pageLabel').textContent(),/^2 /);
 await $('#prevPage').click();
 await choose();
 assert.equal(await $('#grid').count(),0);
 assert.match(await $('#needed').innerText(),/Very Spicy/i);
 assert.equal(await $('#plant').innerText(),'Confirmar Plantação');
 for(const viewport of [{width:318,height:244},{width:360,height:640},{width:412,height:915},{width:844,height:390}]){
   await page.setViewportSize(viewport);
   await onscreen('#backList');await onscreen('#plant');
   await onscreen('.seeds');
 }
 await page.setViewportSize(overlay?{width:318,height:244}:{width:1280,height:800});
 await click('previous');await $('#grid').waitFor();
 assert.equal((await records()).length,0);
 await click('sim');
 await choose();await click('plus');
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
 await choose();await click('confirm');
 const [lot]=await records();
 const lastQueue=()=>page.evaluate(()=>window.sent.filter(c=>c.op==='sync').at(-1).lots);
 if(overlay){
   const pending=await lastQueue();
   assert.equal(pending.length,1);
   assert.equal(pending[0].water,lot.start+8*3600000);
   assert.equal(pending[0].end,lot.end);
   await $('#bells').click();await click('nativeTest');
   assert(await page.evaluate(()=>window.sent.some(c=>c.op==='test')));
 }
 assert.equal(lot.end-lot.start,20*3600000);
 await click('home');await menu.waitFor();
 await advance(9);
 if(!overlay){
   const alert='#pg-berries.pending';
   await page.locator('#pg-choices '+alert).waitFor();
   await page.setViewportSize({width:478,height:921});
   await page.locator('#pg-plantation '+alert).waitFor({state:'attached'});
   await page.setViewportSize({width:1280,height:800});
   await page.locator('#pg-choices '+alert).waitFor();
 }
 await page.locator('#pg-berries-open').click();
 await click('water');
 assert.equal(await $('.timer').textContent(),'08:00:00');
 if(overlay)assert.equal((await lastQueue())[0].water,lot.start+17*3600000);
 await advance(8);await click('water');
 if(overlay)assert.equal((await lastQueue())[0].water,0);
 assert.equal(await $('.timer').textContent(),'03:00:00');
 await advance(3);await $('[data-do="harvest"]').waitFor();
 const warning='Colha o mais rápido possível para não ter perda de produção!';
 assert((await $('#bf-notice').innerText()).includes(warning));
 assert((await $('.lotbox').innerText()).includes(warning));
 assert.equal((await records())[0].waters.length,2);
 await click('home');await menu.waitFor();
 assert((await page.locator('#pg-berries-open').innerText()).includes(warning));
 await page.locator('#pg-berries-open').click();
 await click('harvest');
 await $('#picked').fill('6');
 await click('finish');
 if(overlay)assert.deepEqual(await lastQueue(),[]);
 await click('home');await menu.waitFor();
 console.log('Plantação offline, regas, colheita, alerta e histórico',overlay?'flutuante':'desktop');
}

import assert from 'node:assert/strict';

export async function testShiny(page,overlay){
 await page.setViewportSize(overlay?{width:318,height:244}:{width:864,height:764});
 const entry=page.locator('#pg-shiny'),host=page.locator('#pg-shiny-panel');
 const at=selector=>host.locator(selector);
 const pick=async(s)=>overlay?at(s).tap():at(s).click();
 const best=at('article').first();
 await entry.click();
 await at('#search').waitFor();
 assert.equal(await page.evaluate(()=>location.hash),'#shiny');
 assert(await at('[data-val]').count()>=4);
 await pick('[data-page="1"]');
 assert.equal(await at('[data-val="10"]').count(),0);
 if(overlay){
   assert(await at('#search').evaluate(n=>n.readOnly));
   await pick('#search');
   for(const k of '280')await pick('[data-key="'+k+'"]');
   await pick('[data-key="OK"]');
 }else{
   await at('#search').fill('raLts');
   await at('#search').press('Enter');
 }
 await best.waitFor();
 assert.equal(await best.getAttribute('data-spot'),'3-4402-S');
 assert.equal(await at('.recommended .rec').innerText(),'SPOT RECOMENDADO');
 assert.equal(await best.locator('h2').textContent(),'Route 102');
 assert.deepEqual(await best.locator('.times strong').allTextContents(),['33,33%','33,33%','—']);
 assert.equal(await at('article').count(),4);
 assert(await host.evaluate(h=>h.scrollWidth<=h.clientWidth+1));
 await pick('#period');
 await pick('[data-filter="3"]');
 assert.equal(await at('article').count(),0);
 await pick('#reset');
 await best.waitFor();
 if(!overlay){
   const choose=async(name,dex)=>{
     await pick('#pk');
     await at('#search').fill(name);
     await pick('[data-val="'+dex+'"]');
   };
   await choose('#058',58);
   assert.equal(await best.locator('h2').textContent(),'Route 37');
   assert.equal(await best.locator('.rate').textContent(),'3× · 100%');
   assert.equal(await at('article').nth(1).locator('.rate').textContent(),'5× · 50%');
   await choose('Abomasnow',460);
   assert.equal(await best.locator('.rate').textContent(),'5× · 100%');
   await pick('#season');
   await pick('[data-filter="2"]');
   assert.equal(await best.locator('.rate').textContent(),'5× · 40%');
   await pick('#reset');
   await choose('Zorua',570);
   assert.equal(await best.locator('.yield').textContent(),'Taxa desconhecida');
   assert.equal(await best.locator('h2').textContent(),'Lostlorn Forest');
   await choose('Tentacool',72);
   assert.equal(await at('article').count(),10);
   await pick('#more');
   assert(await at('article').count()>10);
   await pick('#pk');
   await page.keyboard.press('Escape');
   await best.waitFor();
   await page.keyboard.press('Escape');
 }else await pick('#exit');
 await entry.waitFor();
 assert.equal(await page.evaluate(()=>location.hash),'#plantation');
 console.log('Shiny Hunting · busca, filtros e recomendação',overlay?'flutuante':'desktop');
}

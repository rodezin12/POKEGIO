import assert from 'node:assert/strict';

export async function testLegends(page,overlay){
 const entry=page.locator('#pg-legends'),panel=page.locator('#pg-legends-panel');
 const at=s=>panel.locator(s);
 const birds='Zapdos Moltres Articuno Zapdos Moltres Articuno Zapdos Moltres Articuno Zapdos Moltres Articuno'.split(' ');
 const beasts='Entei Suicune Raikou Entei Suicune Raikou Entei Suicune Raikou Entei Suicune Raikou'.split(' ');
 const months='Janeiro Fevereiro Março Abril Maio Junho Julho Agosto Setembro Outubro Novembro Dezembro'.split(' ');
 await page.setViewportSize(overlay?{width:318,height:244}:{width:864,height:764});
 const open=()=>overlay?entry.tap():entry.click();
 const setClock=(ms,event)=>page.evaluate(([time,name])=>{
   Date.now=()=>time;
   (name==='visibilitychange'?document:window).dispatchEvent(new Event(name));
 },[ms,event]);
 await page.evaluate(()=>{window.legendsNow=Date.now});
 try{
   await open();await panel.waitFor();
   assert.equal(await page.evaluate(()=>location.hash),'#legends');
   assert.equal(await at('h1').textContent(),'Rotação de Lendários');
   const table=await at('tbody tr').evaluateAll(rows=>rows.map(r=>Array.from(r.cells,c=>c.textContent)));
   assert.deepEqual(table,months.map((m,i)=>[m,birds[i],beasts[i]]));
   for(let month=0;month<12;month++){
     const end=Date.UTC(2028,month+1,1),next=(month+1)%12;
     await setClock(end-1,'focus');
     assert.equal(await at('#current').textContent(),months[month]+' 2028');
     assert.deepEqual(await at('article h3').allTextContents(),[birds[month],beasts[month]]);
     assert.equal(await at('tr[aria-current] th').textContent(),months[month]);
     assert.equal(await at('#local').getAttribute('datetime'),new Date(end).toISOString());
     assert.equal(await at('#next-pair').textContent(),birds[next]+' · '+beasts[next]);
     await setClock(end,month%2?'visibilitychange':'pageshow');
     assert.deepEqual(await at('article h3').allTextContents(),[birds[next],beasts[next]]);
     assert.equal(await at('#current').textContent(),months[next]+' '+(month===11?2029:2028));
     const icons=await entry.locator('img').evaluateAll(els=>els.map(el=>el.src));
     assert.deepEqual(icons,await at('article img').evaluateAll(els=>els.map(el=>el.src)));
     assert(icons.every(src=>src.startsWith('data:image/png;base64,'))&&icons[0]!==icons[1]);
   }
   const sizes=[[200,130],[318,244],[360,740],[478,921],[864,764]];
   const press=target=>overlay?target.tap():target.click();
   const cases=[
     ['Zapdos','article img','Sandslash'],
     ['Suicune','#next-pair a','Net Ball'],
     ['Articuno','tbody img','Empoleon'],
     ['Entei','tbody a','Kingler'],
     ['Moltres','tbody a','Samurott'],
     ['Raikou','tbody a','Breloom']
   ];
   for(const [name,selector,tip] of cases){
     const parent=selector.split(' ')[0];
     const target=at(parent+' a[href="#legends/'+name+'"]').last();
     await target.scrollIntoViewIfNeeded();
     const top=await at('#body').evaluate(el=>el.scrollTop);
     await press(selector.endsWith('img')?target.locator('img'):target);
     await at('#legend-guide').waitFor();
     assert.equal(await page.evaluate(()=>location.hash),'#legends/'+name);
     assert.equal(await at('#legend-species').textContent(),name);
     const kanto=birds.includes(name);
     assert.equal(await at('#legend-region').textContent(),kanto?'Kanto':'Johto');
     assert.equal(await at('#legend-active').textContent(),[birds[0],beasts[0]].includes(name)?'Na rotação atual':'Fora da rotação');
     assert.equal(await at('#legend-months span').count(),4);
     assert.equal(await at('#legend-spots strong').first().textContent(),kanto?'Five Isle Meadow':'Rota 45');
     assert.equal(await at('#legend-spots strong').allTextContents().then(t=>t.some(x=>x.includes('Surf'))),kanto||name==='Suicune');
     assert((await at('#legend-tip').textContent()).includes(tip));
     assert((await at('.odds').textContent()).includes('Legendary Lure'));
     assert((await at('.odds').textContent()).includes('0,0125% a 0,1%'));
     if(name==='Suicune'){
       await setClock(Date.UTC(2029,1,1),'visibilitychange');
       assert.equal(await at('#legend-active').textContent(),'Na rotação atual');
       await setClock(Date.UTC(2029,0,1),'focus');
     }
     if(overlay)await at('#back').tap();else await page.keyboard.press('Escape');
     await at('#body').waitFor();
     assert.equal(await page.evaluate(()=>location.hash),'#legends');
     if(parent==='tbody'){
       assert(await target.evaluate(el=>el===el.getRootNode().activeElement));
       assert(Math.abs(await at('#body').evaluate(el=>el.scrollTop)-top)<2);
     }
   }
   await press(at('article a').first());
   await at('#legend-guide').waitFor();
   for(const [width,height] of sizes){
     await page.setViewportSize({width,height});
     assert(await at('#legend-guide').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Guia em '+width);
   }
   await page.goBack();
   await at('#body').waitFor();
   for(const [width,height] of sizes){
     await page.setViewportSize({width,height});
     assert(await panel.evaluate(el=>[el,...el.shadowRoot.querySelectorAll('header,#body,article,table,th,td')].every(e=>e.scrollWidth<=e.clientWidth+1)),'Lendários em '+width);
   }
   if(overlay)await at('#back').tap();else await page.keyboard.press('Escape');
   await entry.waitFor();
   assert(await entry.evaluate(el=>el===document.activeElement));
   assert.equal(await page.evaluate(()=>location.hash),'#plantation');
   console.log('Rotação de Lendários · 12 viradas UTC, seis guias, spots, retorno ao calendário e ao menu');
 }finally{
   await page.evaluate(()=>{Date.now=window.legendsNow;delete window.legendsNow;window.dispatchEvent(new Event('focus'))});
 }
}

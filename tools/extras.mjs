import assert from 'node:assert/strict';

export async function testExtras(page,overlay){
 const at=s=>page.locator(s);
 const click=async s=>at(s).click();
 const read=s=>at(s).textContent();
 await click('#pg-iv');
 await at('#iv-live strong').waitFor();
 assert.match(await read('#iv-live'),/5\/6 IVs garantidos.*Jolly/);
 assert.match(await read('#iv-o3'),/8 · 16 · 24/);
 assert.match(await read('#iv-o5'),/31/);
 if(overlay){
   await at('#iv-a0').tap();
   const key=async name=>page.getByRole('dialog').getByRole('button',{name,exact:true}).tap();
   await key('2');await key('7');await key('OK');
   assert.equal(await at('#iv-a0').inputValue(),'27');
   await at('#iv-i1').tap();await key('Everstone');
 }else{
   await at('#iv-a0').fill('32');
   assert.equal(await at('#iv-a0').getAttribute('aria-invalid'),'true');
   await at('#iv-a0').fill('27');
   await at('#iv-i1').selectOption('E');
 }
 assert(await at('#iv-use').isDisabled());
 await click('#iv-example');await click('#iv-use');
 assert.equal(await read('#iv-qty'),'32 Pokémon');
 assert.equal(await read('#iv-pairs'),'31 cruzamentos');
 await click('#iv-quick4');
 assert.equal(await read('#iv-pairs'),'63 cruzamentos');
 await click('#iv-prev');
 assert.equal(await at('#iv-jump').inputValue(),'61');
 await click('#iv-next');
 assert.match(await read('#iv-branch'),/Filhote final/);
 await click('#iv-prices summary');
 if(overlay){
   await at('#iv-c0').tap();
   for(const name of ['5','0','0','OK'])await page.getByRole('dialog').getByRole('button',{name,exact:true}).tap();
 }else await at('#iv-c0').fill('500');
 assert.equal(await at('#iv-c0').inputValue(),'500');
 await click('.pg-ivback');
 await click('#pg-iv');
 assert.equal(await at('#iv-c0').inputValue(),'500');
 await click('.pg-ivback');
 await click('#pg-elite');
 await at('.dx-team').waitFor();
 assert.equal(await at('.dx-mon').count(),6);
 await at('.dx-mon').nth(2).click();
 assert.match(await read('.dx-spec'),/Politoed · Nv. 25.*Damp Rock/);
 await click('.dx-team');
 assert.deepEqual(await at('.dx-region small').allTextContents(),['Blue','Lance','Wallace','Cynthia','Alder']);
 await at('.dx-region').first().click();
 await at('.dx-trainer').first().click();
 await at('.dx-lead').filter({hasText:'Bronzong'}).click();
 assert.match(await read('.dx-steps'),/Stealth Rock/);
 await at('.dx-choice').first().click();
 assert.match(await read('.dx-back'),/Passo anterior/);
 await click('.dx-back');await click('.dx-other');
 assert.equal(await read('.dx-lead[aria-current=true]'),'Bronzong');
 await click('.dx-back');await click('.dx-back');
 const results=await page.evaluate(async()=>{
   const root=document.getElementById('pg-elite-info');
   const list=s=>Array.from(root.querySelectorAll(s)),go=(s,i=0)=>list(s)[i].click();
   const icons=new Set(),portraits=new Set();
   const check=async img=>{await img.decode();if(!img.naturalWidth)throw Error('Imagem vazia');return img.src};
   let count=0,testing=0,missing=0;
   for(const img of list('.dx-mon img,.dx-region img'))await check(img);
   for(let r=0;r<5;r++){
     go('.dx-region',r);
     const trainers=list('.dx-grid button');
     if(trainers.length!==5||new Set(trainers.map(b=>b.offsetTop)).size!==5)throw Error('Lista de treinadores');
     for(let c=0;c<5;c++){
       portraits.add(await check(list('.dx-grid img')[c]));
       go('.dx-grid button',c);
       const leads=list('.dx-lead');
       for(const img of list('.dx-lead img'))icons.add(await check(img));
       for(let l=0;l<leads.length;l++){
         go('.dx-lead',l);count++;
         const status=list('.dx-small')[0].textContent;
         if(status.includes('Em teste'))testing++;
         if(status.includes('Sem rota'))missing++;
         else if(!list('.dx-steps,.dx-choice,.dx-tip').length)throw Error('Estratégia vazia');
         go('.dx-other');
       }
       go('.dx-back');
     }
     go('.dx-back');
   }
   return [count,icons.size,portraits.size,testing,missing];
 });
 console.log('Elite 4 offline e simulador/planejador de IV',overlay?'flutuante':'desktop',results);
 assert.deepEqual(results,[622,221,23,3,2]);
 await click('.dx-menu');await at('#pg-gym').waitFor();
}

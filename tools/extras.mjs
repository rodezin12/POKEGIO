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
 await at('.dx-team').first().waitFor();
 assert.deepEqual(await at('.dx-team').allTextContents(),['DingXianYou','Oni Swamp']);
 assert.equal(await at('.dx-mon,.dx-spec,.dx-start,.dx-region').count(),0);
 const before=page.viewportSize();
 for(const width of [200,320,720]){
   await page.setViewportSize({width,height:380});
   assert(await at('.dx-team').evaluateAll(async cards=>{
     for(const card of cards)await card.querySelector('img').decode();
     return cards[0].offsetTop===cards[1].offsetTop&&cards.every(c=>
       c.offsetWidth>=44&&Math.abs(c.offsetWidth-c.offsetHeight)<=1&&
       c.scrollWidth<=c.clientWidth+1&&c.scrollHeight<=c.clientHeight+1&&
       c.querySelector('img').naturalWidth===96
     );
   }),'Equipes quadradas em '+width);
 }
 await page.setViewportSize(before);
 const prepare=async index=>{
   await at('.dx-team').nth(index).click();
   assert.equal(await at('.dx-mon').count(),6);
   assert.equal(await at('.dx-region').count(),0);
   for(const img of await at('.dx-mon img').all())await img.evaluate(el=>el.decode());
 };
 await prepare(0);
 await at('.dx-mon').nth(4).click();
 assert.match(await read('.dx-spec'),/Poliwrath.*5×31 · Ataque Especial livre/);
 assert.doesNotMatch(await read('.dx-spec'),/31 em todos/);
 await at('.dx-mon').nth(2).click();
 assert.match(await read('.dx-spec'),/Politoed · Nv. 25.*Damp Rock/);
 await click('.dx-start');
 assert.equal(await at('.dx-mon,.dx-spec').count(),0);
 assert.deepEqual(await at('.dx-region small').allTextContents(),['Gary','Lance','Wallace','Cynthia','Alder']);
 await at('.dx-region').first().click();
 await at('.dx-trainer').first().click();
 const initial=page.viewportSize();
 for(const [width,height] of [[200,130],[240,180],[318,244],[360,740],[844,390],[1280,800]]){
   await page.setViewportSize({width,height});
   const problem=await page.evaluate(()=>{
     const root=document.querySelector('#pg-elite-info');
     const grid=root.querySelector('.dx-leads');
     const cards=[...grid.children],box=e=>e.getBoundingClientRect();
     if(cards.length<4||root.scrollWidth>root.clientWidth+1)return 'Área da grade';
     for(const [i,button] of cards.entries()){
       const a=box(button),col=box(cards[i%3]),row=box(cards[i-i%3]);
       const img=box(button.querySelector('img')),label=box(button.querySelector('span'));
       if(Math.abs(a.width-a.height)>1||a.width<44||a.left!==col.left||a.top!==row.top||
          (i%3&&a.left<box(cards[i-1]).right)||(i>=3&&a.top<box(cards[i-3]).bottom)||
          !parseFloat(getComputedStyle(button).borderRadius)||img.height<10||img.top<a.top||
          label.top<img.bottom-1||label.bottom>a.bottom+1||button.scrollWidth>button.clientWidth+1)
         return [i,button.textContent,a.toJSON(),img.toJSON(),label.toJSON()];
     }
     return null;
   });
   assert.equal(problem,null,'Grade '+width+'x'+height+' '+JSON.stringify(problem));
 }
 await page.setViewportSize(initial);
 await at('.dx-lead').filter({hasText:'Bronzong'}).click();
 assert.match(await read('.dx-steps'),/Stealth Rock/);
 await at('.dx-choice').first().click();
 assert.match(await read('.dx-back'),/Passo anterior/);
 await click('.dx-back');await click('.dx-other');
 assert.equal(await read('.dx-lead[aria-current=true]'),'Bronzong');
 await click('.dx-back');await click('.dx-back');
 const inspect=()=>page.evaluate(async()=>{
   const root=document.getElementById('pg-elite-info');
   const list=s=>Array.from(root.querySelectorAll(s)),go=(s,i=0)=>list(s)[i].click();
   const icons=new Set(),portraits=new Set();
   const check=async img=>{await img.decode();if(!img.naturalWidth)throw Error('Imagem vazia');return img.src};
   let count=0,testing=0,missing=0,incomplete=0;
   for(const img of list('.dx-region img'))await check(img);
   const gary=list('.dx-region img')[0];
   if(gary.alt!=='Gary'||list('.dx-region small')[0].textContent!=='Gary')throw Error('Campeão de Kanto');
   for(let r=0;r<5;r++){
     go('.dx-region',r);
     const trainers=list('.dx-grid button');
     if(trainers.length!==5||new Set(trainers.map(b=>b.offsetTop)).size!==5)throw Error('Lista de treinadores');
     if(trainers.some(b=>/\d+\s+iniciais/i.test(b.textContent+' '+b.getAttribute('aria-label'))))throw Error('Contagem de iniciais');
     for(let c=0;c<5;c++){
       portraits.add(await check(list('.dx-grid img')[c]));
       if(!r&&c===4&&(!list('.dx-champ')[0].textContent.startsWith('Gary')||list('.dx-champ img')[0].src!==gary.src))throw Error('Retrato de Gary');
       go('.dx-grid button',c);
       if(!r&&c===4&&list('.dx-foe h3')[0].textContent!=='Gary')throw Error('Iniciais de Gary');
       const leads=list('.dx-lead');
       if(list('.dx-lead-title')[0].textContent!=='Qual Pokémon entrou primeiro?')throw Error('Título dos iniciais');
       if(new Set(leads.map(b=>b.offsetLeft)).size!==3||leads.some(b=>Math.abs(b.offsetWidth-b.offsetHeight)>1))throw Error('Grade de iniciais');
       for(const img of list('.dx-lead img'))icons.add(await check(img));
       for(let l=0;l<leads.length;l++){
         go('.dx-lead',l);count++;
         const rng=list('.dx-rng>summary')[0];
         if(!rng||rng.textContent.includes('Sem combinação'))throw Error('Sem formação '+[r,c,l]);
         const status=list('.dx-small')[0].textContent;
         if(status.includes('Em teste'))testing++;
         if(status.includes('Sem rota'))missing++;
         else if(status.includes('incompleta')){
           incomplete++;
           if(!list('.dx-alert')[0]?.textContent.includes('Trick')||list('.dx-steps').length)throw Error('Rota parcial');
         }
         else if(!list('.dx-steps,.dx-choice,.dx-tip').length)throw Error('Estratégia vazia');
         go('.dx-other');
       }
       go('.dx-back');
     }
     go('.dx-back');
   }
   return [count,icons.size,portraits.size,testing,missing,incomplete];
 });
 const openLead=async(region,trainer,lead)=>{
   await at('.dx-region').nth(region).click();
   await at('.dx-grid button').filter({hasText:trainer}).click();
   await at('.dx-lead').filter({hasText:lead}).first().click();
 };
 const regions=async()=>{await click('.dx-other');await click('.dx-back');await click('.dx-back')};
 const rng='.dx-rng>summary';
 await openLead(2,'Drake','Lucario');
 assert.match(await read(rng),/3 formações/);
 await click(rng);
 await at('.rng-slot').first().waitFor();
 assert.equal(await at('.rng-slot').count(),18);
 await at('.rng-move').selectOption('High Jump Kick');
 assert.match(await read(rng),/RNG 7.*Choice Scarf.*Dispensa Encore/);
 assert.equal(await at('.rng-slot').count(),6);
 assert.match(await read('.rng-team'),/Haxorus/);
 await at('.rng-item').selectOption('Life Orb');
 assert.match(await read(rng),/Sem combinação/);
 await click('.rng-clear');
 await at('.rng-seen').selectOption('Altaria');
 assert.match(await read(rng),/RNG 8.*Life Orb/);
 await click(rng);
 await click('.dx-other');
 await at('.dx-lead').filter({hasText:'Lucario'}).click();
 await at('.dx-choice').filter({hasText:'Hi Jump Kick'}).click();
 assert.match(await read(rng),/RNG 7.*Choice Scarf/);
 await click('.dx-back');
 assert.match(await read(rng),/3 formações/);
 await at('.dx-choice').filter({hasText:'Close Combat'}).click();
 assert.match(await read(rng),/RNG 8.*Life Orb/);
 assert.equal(await at('.dx-steps li span').first().textContent(),'Encore');
 await regions();
 const ding=await inspect();
 assert.deepEqual(ding,[622,221,23,3,2,0]);
 await click('.dx-back');
 assert.match(await read('.dx-spec'),/Politoed · Nv. 25/);
 await click('.dx-back');
 await prepare(1);
 assert.deepEqual(await at('.dx-mon').allTextContents(),['Chansey','Quagsire','Gengar','Volcarona','Salamence','Scrafty']);
 assert.doesNotMatch(await read('.dx-note'),/Politoed|Reamplifier/);
 await at('.dx-mon').nth(1).click();
 assert.match(await read('.dx-spec'),/Quagsire · Nv. 100.*Leftovers.*Water Absorb.*Bold.*0 Spe.*EncorePP Max.*RecoverPP Max · Egg Move/);
 await at('.dx-mon').nth(2).click();
 assert.match(await read('.dx-spec'),/Gengar · Nv. 100.*Spell Tag.*ThunderboltPP Max/);
 await click('.dx-start');
 assert.equal(await at('.dx-region[aria-current]').count(),0);
 await at('.dx-region').first().click();
 await at('.dx-trainer').first().click();
 assert.equal(await at('.dx-lead[aria-current]').count(),0);
 await at('.dx-lead').filter({hasText:'Bronzong'}).click();
 await at('.dx-choice').filter({hasText:'Zen Headbutt'}).click();
 assert.deepEqual(await at('.dx-steps li span').allTextContents(),[
   'Troque para Quagsire','Yawn até entrar Vileplume','Troque para Gengar',
   '2× Nasty Plot sem usar Encore','Ataque até entrar Chansey','1× Nasty Plot para chegar a +6'
 ]);
 assert.deepEqual(await at('.dx-steps li b').allTextContents(),['1','2','3','4','5','6']);
 await click('.dx-restart');
 assert.match(await read('.dx-steps'),/Stealth Rock/);
 await click('.dx-next');
 assert.match(await read('.dx-foe'),/Oni Swamp.*Bruno/);
 await click('.dx-back');await click('.dx-back');
 await openLead(4,'Alder','Lucario');
 await click(rng);
 await at('.rng-move').selectOption('High Jump Kick');
 assert.equal(await at('.rng-team').count(),2);
 await at('.rng-seen').selectOption('Braviary');
 assert.match(await read(rng),/RNG 7.*Choice Scarf/);
 await at('.rng-slot').first().locator('summary').click();
 assert.match(await at('.rng-slot p').first().textContent(),/High Jump Kick/);
 for(const width of [200,318,478,960]){
   await page.setViewportSize({width,height:400});
   assert.ok(await at('#pg-elite-info').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'RNG em '+width);
 }
 await page.setViewportSize(initial);
 await regions();
 const oni=await inspect();
 assert.deepEqual(oni,[624,222,23,3,6,1]);
 await at('.dx-region').nth(1).click();
 await at('.dx-trainer').filter({hasText:'Koga'}).click();
 await at('.dx-lead').filter({hasText:'Bisharp'}).click();
 const detour=at('.dx-choice').filter({hasText:'Yawn acerta Gengar'});
 assert.match(await detour.textContent(),/Após Yawn, com Quagsire/);
 await detour.click();
 assert.equal(await at('.dx-cap').first().textContent(),'Após Yawn, com Quagsire');
 assert.deepEqual(await at('.dx-steps li span').allTextContents(),['Protect','Recover até entrar Lapras','Troque para Volcarona','1× Quiver Dance']);
 assert.deepEqual(await at('.dx-steps li b').allTextContents(),['1','2','3','4']);
 await click('.dx-back');
 assert.equal(await at('.dx-steps li span').first().textContent(),'Stealth Rock');
 await click('.dx-other');await click('.dx-back');
 await click('.dx-champ');
 await at('.dx-lead').filter({hasText:'Lucario'}).click();
 await at('.dx-choice').filter({hasText:'Close Combat'}).click();
 await at('.dx-choice').filter({hasText:'Chansey cai por crítico'}).click();
 assert.deepEqual(await at('.dx-steps li span').allTextContents(),['Use Revive em Chansey','Com Chansey de volta ao campo, use Stealth Rock']);
 console.log('Elite 4 offline e simulador/planejador de IV',overlay?'flutuante':'desktop',{ding,oni});
 await click('.dx-menu');await at('#pg-gym').waitFor();
}

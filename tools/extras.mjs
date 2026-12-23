import {checkPalette} from './palette.mjs';
import assert from 'node:assert/strict';

export async function testExtras(page,overlay){
 const at=s=>page.locator(s);
 const click=async s=>at(s).click();
 const read=s=>at(s).textContent();
 await click('#pg-iv');
 await at('#iv-live strong').waitFor();
 await checkPalette(page,'#pg-iv','#pg-iv-panel');
 assert.match(await read('#iv-live'),/5\/6 IVs garantidos.*Jolly/);
 assert.match(await read('#iv-o3'),/8 · 16 · 24/);
 assert.match(await read('#iv-o5'),/31/);
 if(overlay){
   await at('#iv-a0').tap();
   await checkPalette(page,'#pg-iv','#iv-picker');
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
 await checkPalette(page,'#pg-iv','#pg-iv-panel','#iv-p button');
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
 await testHooh(page,overlay);
 await testElite(page,overlay);
}

async function testHooh(page,overlay){
 const at=s=>page.locator(s);
 const click=s=>at(s).click();
 const read=s=>at(s).textContent();
 const panel=at('#pg-hooh-panel');
 const palette=()=>checkPalette(page,'#pg-hooh','#pg-hooh-panel');
 const initial=page.viewportSize();
 async function checkLayout(selector){
   for(const width of [200,318,720]){
     await page.setViewportSize({width,height:width===318?244:380});
     assert(await panel.evaluate((root,selector)=>{
       const controls=[...root.querySelectorAll(selector)];
       return root.scrollWidth<=root.clientWidth+1&&controls.length>0&&controls.every(el=>
         el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1);
     },selector),'Conteúdo do Ho-oH sem cortes em '+width+' px · '+selector);
   }
   await page.setViewportSize(initial);
 }
 const eliteBox=await at('#pg-elite').boundingBox(),hoohBox=await at('#pg-hooh').boundingBox();
 assert(eliteBox&&hoohBox&&Math.abs(eliteBox.y-hoohBox.y)<1&&hoohBox.x>eliteBox.x,'Ho-oH ao lado de Elite 4');
 const elite=at('#pg-elite');
 assert.equal(await elite.getAttribute('aria-label'),'Elite 4');
 assert(await elite.evaluate(async button=>{
   const art=button.querySelector('.pg-cynthia'),frame=art.getBoundingClientRect();
   const pic=new Image();
   pic.src=art.querySelector('image').getAttribute('href');
   await pic.decode();
   const face=new Image();
   face.src=art.querySelector('g[mask="url(#pg-cynthia-face)"] image').getAttribute('href');
   await face.decode();
   if(!face.src.startsWith('data:image/')||face.naturalWidth<150||face.naturalHeight<134)return false;
   const box=button.getBoundingClientRect(),caption=button.querySelector('span').getBoundingClientRect();
   return pic.naturalWidth===736&&pic.naturalHeight===1308&&
     frame.width>0&&frame.height>0&&frame.left>=box.left&&frame.right<=box.right&&
     frame.top>=box.top&&frame.bottom<=box.bottom+1&&caption.bottom<=box.bottom+1&&
     (frame.bottom<=caption.top+1||frame.right<=caption.left+1);
 }),'Cynthia deve carregar offline e caber sem cobrir a legenda da Elite 4');
 if(!overlay){
   const output=(id,data)=>{
     for(const part of data.match(/.{1,3100}/g))console.log('FACE-'+id+' '+part);
   };
   const saved=page.viewportSize();
   await page.setViewportSize({width:860,height:740});
   const svg=elite.locator('.pg-cynthia');
   const packaged=await svg.evaluate(async art=>{
     const input=new Image();input.src=art.querySelector('g[mask] image').getAttribute('href');await input.decode();
     const canvas=document.createElement('canvas');canvas.width=canvas.height=240;
     const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';
     ctx.drawImage(input,0,0,240,240);return canvas.toDataURL('image/webp',0.967).split(',')[1];
   });
   output(240,packaged);
   await svg.evaluate(art=>{
     window.testCynthia=art;
     document.body.append(art);
     art.setAttribute('viewBox','285 380 150 120');
     art.style.cssText='position:fixed;left:0;top:0;width:750px;height:600px;background:#0a1e33;z-index:2147483646';
   });
   for(const [id,opacity] of [[100,'0'],[200,'1']]){
     await page.evaluate(v=>window.testCynthia.querySelector('g[mask]').style.opacity=v,opacity);
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
     output(id,(await page.screenshot({type:'jpeg',quality:93,clip:{x:0,y:0,width:750,height:600}})).toString('base64'));
   }
   await elite.evaluate(b=>{
     const art=window.testCynthia;
     art.setAttribute('viewBox','-4 341 698 562');art.removeAttribute('style');
     art.querySelector('g[mask]').removeAttribute('style');
     b.prepend(art);delete window.testCynthia;
   });
   for(const [width,height] of [[478,921],[864,764],[1920,1080],[3840,2160]]){
     await page.setViewportSize({width,height});
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
     output(width,(await elite.screenshot({type:'png',animations:'disabled'})).toString('base64'));
   }
   await page.setViewportSize(saved);
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
 }
 assert(await at('#pg-hooh img').evaluate(async img=>{
   await img.decode();
   const canvas=document.createElement('canvas');
   canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
   const ctx=canvas.getContext('2d');
   ctx.drawImage(img,0,0);
   const {data}=ctx.getImageData(0,0,canvas.width,canvas.height);
   const margin=Math.floor(canvas.height*.02)*canvas.width*4;
   let visible=false;
   for(let i=3;i<data.length;i+=4){
     if(data[i]<128)continue;
     if(i<margin||i>=data.length-margin)return false;
     visible=true;
   }
   const box=img.getBoundingClientRect(),button=img.parentElement.getBoundingClientRect();
   return visible&&getComputedStyle(img).objectFit==='contain'&&box.top>button.top&&box.bottom<button.bottom;
 }),'Ícone do Ho-oH com espaço acima e abaixo da arte');
 await click('#pg-hooh');
 await at('#pg-hooh-panel').waitFor();
 assert(await at('#pg-hooh-panel').isVisible());
 assert.equal(new URL(page.url()).hash,'#hooh');
 await palette();
 assert.deepEqual(await panel.locator('img').evaluateAll(imgs=>imgs.map(i=>i.alt)),['Ducklett']);
 assert.equal(await panel.locator('.dx-spec,.dx-start').count(),0);
 assert.equal(await read('.hooh-heading'),'Ho-oH');
 await checkLayout('#pg-hooh-team');
 assert(await at('#pg-hooh-team').evaluate(card=>{
   const box=card.getBoundingClientRect(),grid=card.parentElement.getBoundingClientRect();
   return Math.abs(box.width-box.height)<=1&&Math.abs(box.left+box.right-grid.left-grid.right)<=2;
 }),'Cartão da equipe quadrado e centralizado');
 assert.equal(await read('#pg-hooh-team'),'Time de farm');
 assert.equal(await at('#pg-hooh-team').getAttribute('aria-label'),'Time de farm de Ho-oH');
 assert.equal(await at('#pg-hooh-team img').getAttribute('alt'),'Ducklett');
 assert.equal(await at('#pg-hooh-team img').evaluate(async img=>{await img.decode();return img.naturalWidth}),96);
 await click('#pg-hooh-team');
 await palette();
 assert.equal(await read('.hooh-heading'),'Time de farm');
 assert.equal(await panel.getAttribute('aria-label'),'Time de farm de Ho-oH');
 const members=at('.hooh-member');
 assert.deepEqual(await members.allTextContents(),['Shuckle','Rotom-Heat','Ducklett']);
 assert.equal(await panel.locator('img').count(),3);
 assert.equal(await read('.hooh-member[aria-pressed=true]'),'Shuckle');
 assert(await members.evaluateAll(async cards=>{
   await Promise.all(cards.map(card=>card.querySelector('img').decode()));
   return cards.every(card=>card.offsetTop===cards[0].offsetTop&&card.querySelector('img').naturalWidth===96);
 }),'Três Pokémon lado a lado');
 const specs=[];
 for(const card of await members.all()){
   await card.click();
   const name=await card.textContent();
   assert.equal(await read('.hooh-member[aria-pressed=true]'),name);
   assert.equal(await read('#hooh-spec strong'),name);
   specs.push(await at('#hooh-spec').evaluate(spec=>({
     facts:[...spec.querySelectorAll('.hooh-fact')].map(row=>[row.querySelector('b').textContent,row.querySelector('span').textContent]),
     moves:[...spec.querySelectorAll('.hooh-move')].map(move=>move.textContent)
   })));
 }
 assert.deepEqual(specs,[
   {facts:[['Nível','100'],['Item','Sitrus Berry'],['Natureza','Bold'],['EVs','252 Def / 252 SpD / 4 HP'],['IVs','31 HP / 31 Def / 31 SpD']],moves:['Guard Split','Bind']},
   {facts:[['Nível','100'],['Item','Shell Bell'],['Natureza','Modest'],['EVs','252 HP / 252 SpA / 4 SpD'],['IVs','25 HP / 25 Def / 31 SpA / 25 SpD']],moves:['Nasty Plot','Snatch','Discharge','Thunderbolt']},
   {facts:[],moves:['Fly','Aqua Ring']}
 ]);
 await members.nth(1).click();
 await checkLayout('.hooh-member,#hooh-spec,.hooh-start');
 assert(await at('.hooh-start').isEnabled(),'Iniciar run ativo');
 await click('.hooh-start');
 assert.equal(await read('.hooh-run-heading'),'Farm de Ho-oH');
 assert.equal(await panel.getAttribute('aria-label'),'Farm de Ho-oH');
 await palette();
 await checkLayout('.hooh-tab,.hooh-action,.hooh-next');
 assert.equal(await panel.locator('img').count(),0);
 assert.deepEqual(await at('.hooh-phase-tab').allTextContents(),['Ho-oH · primeira fase','Ho-oH Shiny']);
 assert.deepEqual(await at('.hooh-turn-tab').allTextContents(),['Turno 1','Turno 2','Turno 3','Turno 4','Turno 5+']);
 assert.deepEqual(await at('.hooh-action').allTextContents(),['Shuckle — Guard Split no Rotom','Rotom — Snatch em si mesmo','Ducklett — Aqua Ring']);
 await at('.hooh-turn-tab').first().focus();
 await page.keyboard.press('ArrowRight');
 assert.equal(await read('.hooh-turn-title'),'Turno 2');
 assert.equal(await at('.hooh-turn-tab').nth(1).getAttribute('aria-selected'),'true');
 assert.equal(await at('.hooh-turn-tab').nth(1).evaluate(el=>el===document.activeElement),true);
 await at('.hooh-turn-tab').nth(1).press('ArrowLeft');
 assert.equal(await read('.hooh-turn-title'),'Turno 1');
 assert.equal(await at('.hooh-turn-tab').first().evaluate(el=>el===document.activeElement),true);
 await click('.hooh-next');
 assert.equal(await read('.hooh-turn-title'),'Turno 2');
 assert.deepEqual(await at('.hooh-action').allTextContents(),['Shuckle — Bind no Ho-oH','Rotom — Nasty Plot','Ducklett — use qualquer movimento; será derrotado neste turno']);
 await at('.hooh-turn-tab').nth(2).click();
 assert.deepEqual(await at('.hooh-action').allTextContents(),['Shuckle — Bind no Ho-oH','Rotom — Nasty Plot']);
 await at('.hooh-turn-tab').nth(3).click();
 assert.match(await read('.hooh-run-note'),/somente se ainda estiver vivo/);
 await click('.hooh-next');
 assert.equal(await read('.hooh-turn-title'),'Turno 5');
 assert.deepEqual(await at('.hooh-action').allTextContents(),['Rotom — Discharge']);
 await click('.hooh-next');
 assert.equal(await read('.hooh-turn-title'),'Turno 6');
 await palette();
 await click('#hooh-phase-change');
 assert.equal(await read('.hooh-phase-tab[aria-selected=true]'),'Ho-oH Shiny');
 await at('.hooh-phase-tab').nth(1).press('ArrowLeft');
 assert.equal(await read('.hooh-phase-tab[aria-selected=true]'),'Ho-oH · primeira fase');
 assert.equal(await at('.hooh-phase-tab').first().evaluate(el=>el===document.activeElement),true);
 await at('.hooh-phase-tab').first().press('ArrowRight');
 assert.equal(await read('.hooh-phase-tab[aria-selected=true]'),'Ho-oH Shiny');
 assert.equal(await at('.hooh-phase-tab').nth(1).getAttribute('aria-selected'),'true');
 assert.equal(await at('.hooh-phase-tab').nth(1).evaluate(el=>el===document.activeElement),true);
 assert.equal(await read('.hooh-turn-title'),'Turno 1');
 assert.match(await read('.hooh-run-note'),/status são resetados/);
 assert.deepEqual(await at('.hooh-action').allTextContents(),['Rotom — Nasty Plot']);
 await click('.hooh-next');
 assert.deepEqual(await at('.hooh-turn-tab').allTextContents(),['Turno 1','Turno 2+']);
 assert.equal(await read('.hooh-turn-title'),'Turno 2');
 assert.deepEqual(await at('.hooh-action').allTextContents(),['Rotom — Thunderbolt']);
 assert.match(await read('.hooh-run-note'),/ataque que reseta os status, use Nasty Plot/);
 await palette();
 assert.equal(await at('#hooh-finish').textContent(),'FIM DO GUIA');
 await click('#hooh-finish');
 await at('#pg-home').waitFor();
 assert(await at('#pg-home').isVisible());
 await click('#pg-hooh');
 await click('#pg-hooh-team');
 await members.nth(1).click();
 await click('.hooh-start');
 await click('#pg-hooh-back');
 assert.equal(await read('.hooh-heading'),'Time de farm');
 assert.equal(await read('.hooh-member[aria-pressed=true]'),'Rotom-Heat');
 await click('#pg-hooh-back');
 assert.equal(await read('.hooh-heading'),'Ho-oH');
 assert.equal(await at('.hooh-heading').evaluate(el=>el===document.activeElement),true);
 await click('#pg-hooh-back');
 await at('#pg-home').waitFor();
 await click('#pg-hooh');
 await click('#pg-hooh-team');
 await panel.locator('.dx-menu').click();
 await at('#pg-home').waitFor();
}

async function testElite(page,overlay){
 const panel=page.locator('#pg-elite-info');
 const at=s=>panel.locator(s);
 const click=s=>at(s).click();
 const read=s=>at(s).textContent();
 await page.locator('#pg-elite').click();
 await at('.dx-team').first().waitFor();
 await checkPalette(page,'#pg-elite','#pg-elite-info');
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
 await checkPalette(page,'#pg-elite','#pg-elite-info');
 await at('.dx-mon').nth(4).click();
 assert.match(await read('.dx-spec'),/Poliwrath.*5×31 · Ataque Especial livre/);
 assert.doesNotMatch(await read('.dx-spec'),/31 em todos/);
 await at('.dx-mon').nth(2).click();
 assert.match(await read('.dx-spec'),/Politoed · Nv. 25.*Damp Rock/);
 await click('.dx-start');
 await checkPalette(page,'#pg-elite','#pg-elite-info');
 assert.equal(await at('.dx-mon,.dx-spec').count(),0);
 assert.deepEqual(await at('.dx-region small').allTextContents(),['Gary','Lance','Wallace','Cynthia','Alder']);
 await at('.dx-region').first().click();
 await checkPalette(page,'#pg-elite','#pg-elite-info');
 await at('.dx-trainer').first().click();
 await checkPalette(page,'#pg-elite','#pg-elite-info');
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
 await checkPalette(page,'#pg-elite','#pg-elite-info');
 assert.match(await read('.dx-steps'),/Stealth Rock/);
 await at('.dx-choice').first().click();
 assert.match(await read('.dx-back'),/Passo anterior/);
 await click('.dx-back');await click('.dx-other');
 assert.equal(await read('.dx-lead[aria-current=true]'),'Bronzong');
 await click('.dx-back');await click('.dx-back');
 for(const selector of ['#elite-data','#oni-data']){
   assert.doesNotMatch(await page.locator(selector).textContent(),/\bpul(?:e|ar)\s+(?:o\s+)?Encore\b/i);
 }
 const inspect=()=>page.evaluate(async()=>{
   const root=document.getElementById('pg-elite-info');
   const list=s=>Array.from(root.querySelectorAll(s)),go=(s,i=0)=>list(s)[i].click();
   const icons=new Set(),portraits=new Set(),tested=new Set(),loaded=new Set();
   const catalog=JSON.parse(document.querySelector('#e4-rivals').textContent);
   const regions=['Kanto','Johto','Hoenn','Sinnoh','Unova'];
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
         const tips=list('.dx-body .dx-tip');
         if(tips.some(t=>!(t.compareDocumentPosition(list('.dx-opponent')[0])&Node.DOCUMENT_POSITION_FOLLOWING)))throw Error('Nota fora do início da RNG');
         const notes=list('.rng-note button');
         if(!notes.length||list('.dx-opponent select,.dx-opponent details').length)throw Error('Nota inválida '+[r,c,l]);
         const trainer=list('.dx-foe h3')[0].textContent;
         const teams=catalog[regions[r]][trainer];
         for(const b of notes){
           const id=Number(b.textContent.match(/\d+$/)[0]),key=[r,c,id].join('/');
           if(tested.has(key))continue;
           if(window.matchMedia('(any-hover: hover)').matches)b.dispatchEvent(new PointerEvent('pointerenter',{pointerType:'mouse'}));
           else b.click();
           const cells=list('.rng-slot'),row=teams[id-1];
           if(cells.length!==6||cells.some((e,i)=>e.textContent!==row[i][0]+row[i][1].replace('*','')||e.querySelectorAll('img').length!==2))throw Error('Time '+key);
           for(const img of list('.rng-slot img'))if(!loaded.has(img.src))loaded.add(await check(img));
           tested.add(key);
         }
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
   if(tested.size!==204)throw Error('Formações verificadas '+tested.size);
   return [count,icons.size,portraits.size,testing,missing,incomplete];
 });
 const openLead=async(region,trainer,lead)=>{
   await at('.dx-region').nth(region).click();
   await at('.dx-grid button').filter({hasText:trainer}).click();
   await at('.dx-lead').filter({hasText:lead}).first().click();
 };
 const regions=async()=>{await click('.dx-other');await click('.dx-back');await click('.dx-back')};
 const note='.rng-single',card='.rng-team';
 const reveal=async target=>{
   if(overlay)await target.tap();
   else await target.hover();
   await at(card).waitFor({timeout:3000});
   if(overlay)assert(await at(card).evaluate(el=>el.classList.contains('rng-inline')),'Toque deve abrir a grade dentro da nota');
 };
 const dismiss=async target=>{
   if(overlay)await target.tap();
   else await page.mouse.move(1,1);
   await at(card).waitFor({state:'hidden',timeout:3000});
 };
 const checkTeam=async (id,item,mon='Lucario')=>{
   assert.equal(await read(note),'Oponente está usando o time '+id);
   await reveal(at(note));
   assert.equal(await read(card+' h4'),'Time '+id);
   assert.equal(await at('.rng-slot').count(),6);
   assert.equal(await at('.rng-slot').filter({hasText:mon}).locator('small').textContent(),item);
   await dismiss(at(note));
 };
 await openLead(0,'Lorelei','Articuno');
 assert.equal(await at('.dx-opponent select,.dx-opponent details').count(),0);
 assert.equal(await at('.rng-slot').count(),0);
 await checkTeam(4,'Focus Sash');
 for(const [width,height] of [[200,130],[318,244],[478,750],[960,680]]){
   await page.setViewportSize({width,height});
   if(width===478)await panel.evaluate(el=>{el.scrollTop=0});
   console.log('Grade da nota',overlay?'toque':'mouse',width,height);
   await reveal(at(note));
   assert.deepEqual(await at('.rng-slot').allTextContents(),['ArticunoLeftovers','ClaydolChoice Scarf','MantineLife Orb','LucarioFocus Sash','NidokingLife Orb','LaprasLife Orb']);
   assert.ok(await at(card).evaluate(async el=>{
     const slots=[...el.querySelectorAll('.rng-slot')],images=[...el.querySelectorAll('img')];
     await Promise.all(images.map(i=>i.decode()));
     const pane=document.querySelector('#pg-elite-info');
     return images.length===12&&images.every(i=>i.naturalWidth>0)&&
       new Set(slots.map(x=>x.offsetLeft)).size===3&&new Set(slots.map(x=>x.offsetTop)).size===2&&
       el.scrollWidth<=el.clientWidth+1&&pane.scrollWidth<=pane.clientWidth+1&&el.clientHeight>35;
   }),'Grade do time em '+width);
   await dismiss(at(note));
 }
 await page.setViewportSize(initial);
 if(!overlay){
   await at('.dx-menu').focus();
   await page.keyboard.press('Tab');
   assert.ok(await at(note).evaluate(e=>e===document.activeElement),'Foco na nota');
   await at(card).waitFor({timeout:3000});
   await page.keyboard.press('Escape');
   assert(await at(card).isHidden());
   assert.equal(await read(note),'Oponente está usando o time 4');
 }
 await regions();
 await openLead(2,'Drake','Lucario');
 assert.deepEqual(await at('.rng-number').allTextContents(),['6','7','8']);
 await at('.dx-choice').filter({hasText:'Hi Jump Kick'}).click();
 await checkTeam(7,'Choice Scarf');
 await click('.dx-back');
 assert.deepEqual(await at('.rng-number').allTextContents(),['6','7','8']);
 await at('.dx-choice').filter({hasText:'Close Combat'}).click();
 await checkTeam(8,'Life Orb');
 assert.equal(await at('.dx-steps li span').first().textContent(),'Encore');
 await regions();
 const choose=label=>at('.dx-choice').filter({hasText:label}).click();
 const steps=async expected=>assert.deepEqual(await at('.dx-steps li span').allTextContents(),expected);
 const possible=async ids=>assert.deepEqual(await at('.rng-number').allTextContents(),ids.map(String));
 const gengar='Troque para Gengar';
 const checkTip=async expected=>{
   const tip=at('.dx-rng-tip');
   assert.equal(await tip.count(),1);
   assert.equal(await tip.textContent(),expected);
   assert.equal(await at('.dx-picked').count(),1);
   assert(await tip.evaluate(n=>n.previousElementSibling.matches('.dx-row')&&n.nextElementSibling.matches('.dx-opponent')
     &&['.dx-path','.dx-steps'].every(s=>{
       const after=n.parentNode.querySelector(s);
       return !after||!!(n.compareDocumentPosition(after)&Node.DOCUMENT_POSITION_FOLLOWING);
     })), 'Anotação da RNG antes do time, da variação e dos turnos');
   for(const [width,height] of overlay?[[218,304],[318,244]]:[[478,750],[864,764]]){
     await page.setViewportSize({width,height});
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
     const bounds=await tip.evaluate(n=>{
       const panel=n.closest('#pg-elite-info'),box=n.getBoundingClientRect(),limit=panel.getBoundingClientRect();
       return [box.top>=limit.top,box.bottom<=limit.bottom+1,box.right<=limit.right+1,n.scrollWidth<=n.clientWidth+1,
         box.bottom<=n.nextElementSibling.getBoundingClientRect().top+1];
     });
     assert.deepEqual(bounds,[true,true,true,true,true],'Anotação visível em '+width+' × '+height+' · '+expected);
   }
   await page.setViewportSize(initial);
 };
 await openLead(2,'Drake','Altaria');
 await checkTip('Quando Lucario entrar, troque para Gengar e repita Shadow Ball.');
 await steps(['Stealth Rock',gengar,'Encore','Nasty Plot','Nasty Plot']);
 await regions();
 await openLead(2,'Sidney','Absol');
 await choose('Sem Life Orb');
 await choose('Entra Magnezone');
 await choose('Entra Darmanitan');
 await checkTip('Não use Encore. Para poupar X Accuracy, use 3× Nasty Plot.');
 assert.equal(await read('.dx-rng-tip strong'),'Não use Encore');
 await steps([gengar,'Nasty Plot','Use X Accuracy']);
 assert.equal(await read(note),'Oponente está usando o time 3');
 await reveal(at(note));await dismiss(at(note));
 await click('.dx-back');
 assert.doesNotMatch(await read('.dx-body'),/Para poupar X Accuracy, use 3× Nasty Plot/);
 await regions();
 console.log('Elite 4 · Anotações de Drake e Sidney no início da tela',overlay?'flutuante':'PC');
 await openLead(0,'Lorelei','Lapras');
 await choose('Entra Lucario');
 await choose('Rota econômica');
 await steps([gengar,'Encore (turno 3)','Nasty Plot']);
 await choose('Entra Mantine ou Lapras');
 await steps(['Troque para Chansey','Soft-Boiled até entrar Lucario',gengar,'Encore (turno 8)','2× Nasty Plot','Encore (turno 11)','Use X Speed']);
 await click('.dx-restart');
 await choose('Entra Bronzong');
 await choose('Após Explosion, entra Nidoking');
 await choose('Fica');
 assert.match(await read(note),/time 8$/);
 await regions();
 await openLead(0,'Gary','Skarmory');
 await choose('Brave Bird');
 await possible([3,5,9,11]);
 await choose('Entra Poliwrath');
 await checkTeam(11,'Focus Sash','Poliwrath');
 await steps([gengar,'Encore','Nasty Plot','Use X Speed','Finalize com Shadow Ball']);
 assert.equal(await read('.dx-small'),'Relato em jogo');
 assert.match(await read('.dx-tip'),/Jolteon.*100%/);
 await regions();
 await openLead(2,'Sidney','Salamence');
 await choose('Sem Intimidate');
 assert.equal(await at('.dx-steps li span').last().textContent(),'Drain Punch em Aggron ou Ice Punch em Salamence');
 assert.match(await read('.dx-tip'),/Time 1.*Sableye.*pouco dano.*X Attack/);
 await regions();
 await openLead(4,'Shauntal','Chandelure');
 await choose('Entra Lucario');
 await possible([2,4,8]);
 await steps([gengar,'Encore','2× Nasty Plot','Encore','Use X Speed','Use X Accuracy']);
 await regions();
 await openLead(1,'Bruno','Slowbro');
 await choose('Entra Heracross');
 assert.match(await read(note),/time 5$/);
 await steps(['Soft-Boiled ou Teleport',gengar,'Encore (turno 4)','Nasty Plot','Use X Accuracy']);
 await regions();
 await openLead(3,'Flint','Conkeldurr');
 await steps(['Stealth Rock',gengar,'Encore','Nasty Plot']);
 await choose('Fica');
 await steps(['Nasty Plot','Encore','Use X Accuracy']);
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
 await at('.dx-choice').filter({hasText:'High Jump Kick (HP verde)'}).click();
 assert.deepEqual(await at('.rng-number').allTextContents(),['4','7']);
 for(const [i,item] of ['Life Orb','Choice Scarf'].entries()){
   const number=at('.rng-number').nth(i);
   await reveal(number);
   assert.equal(await at('.rng-slot').count(),6);
   assert.equal(await at('.rng-slot').filter({hasText:'Lucario'}).locator('small').textContent(),item);
   await dismiss(number);
 }
 await at('.dx-choice').filter({hasText:'Latias'}).click();
 await checkTeam(4,'Life Orb');
 await regions();
 await openLead(0,'Lorelei','Lapras');
 await choose('Bronzong');
 for(const reaction of ['Zen Headbutt','Earthquake','Após Explosion, entra Vileplume','Nidoking (teste 1)','Nidoking (teste 2)']){
   await possible([2,5,6,7,8]);
   await choose(reaction);
   assert.match(await read(note),/time 8$/);
   if(reaction.includes('Nidoking')){
     await checkTeam(8,'Life Orb','Nidoking');
     assert.match(await read('.dx-tip:not(.dx-alert)'),/Sheer Force.*Life Orb/);
   }
   await click('.dx-back');
 }
 await possible([2,5,6,7,8]);
 await regions();
 console.log('Elite 4 · Encore, Gary, Sidney e identificação de Bronzong conferidos');
 await openLead(1,'Will','Absol');
 await checkTip('Não use Encore.');
 await steps(['Soft-Boiled enquanto aguarda Close Combat',gengar,'2× Nasty Plot']);
 await regions();
 await openLead(1,'Karen','Houndoom');
 await choose('Entra Gallade');
 assert.equal(await read('.dx-rng-tip strong'),'Não use Encore quando Gengar voltar contra Vileplume');
 await steps([gengar,'Encore','Shadow Ball até entrar Rhyperior','Troque para Quagsire','Yawn até entrar Vileplume',gengar,'2× Nasty Plot']);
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
 await click('.dx-menu');await page.locator('#pg-gym').waitFor();
}

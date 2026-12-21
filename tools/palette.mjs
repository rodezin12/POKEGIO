import assert from 'node:assert/strict';

// Compara os estilos calculados, inclusive em componentes criados após a navegação.
export async function checkPalette(page,card,screen,selector='button'){
 const report=await page.locator(screen).evaluate((panel,{card,selector})=>{
   const menu=getComputedStyle(document.querySelector('#pg-home'));
   const expected=getComputedStyle(document.querySelector(card)).getPropertyValue('--pg-edge').trim();
   const surface=getComputedStyle(panel);
   const controls=Array.from((panel.shadowRoot||panel).querySelectorAll(selector));
   const problems=[];
   if(menu.backgroundColor!=='rgb(5, 7, 13)'||surface.backgroundColor!==menu.backgroundColor||
      surface.backgroundImage!==menu.backgroundImage)problems.push('fundo');
   if(!expected||!controls.length)problems.push('paleta ou controles ausentes');
   // A serialização CSS do navegador normaliza os valores hexadecimais para RGB.
   const sample=document.createElement('div');
   sample.style.backgroundImage=expected;
   const edge=sample.style.backgroundImage;
   for(const el of controls){
     const css=getComputedStyle(el);
     if(!edge||!css.backgroundImage.endsWith(edge)||!css.backgroundClip.endsWith('border-box')||
        parseFloat(css.borderTopWidth)<1||css.borderTopColor!=='rgba(0, 0, 0, 0)'){
       problems.push(el.id||el.className||el.textContent.trim().slice(0,32));
     }
   }
   return {count:controls.length,problems};
 },{card,selector});
 assert.deepEqual(report.problems,[],card+' em '+screen+' — '+report.problems.join(', '));
 console.log('Paleta',card,screen,report.count);
}

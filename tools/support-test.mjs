import assert from 'node:assert/strict';

async function testSupportKeys(page,field){
 const keys=async(...codes)=>{
   for(const key of codes)await field('keys').locator('[data-key="'+key+'"]').click();
 };
 if(!new URL(page.url()).searchParams.has('floating')){
   assert(!await field('key-message').isVisible());
   await field('message').click();
   assert(!await field('editor').isVisible());
   assert(await field('message').evaluate(el=>el===document.activeElement&&el.inputMode!=='none'));
   return;
 }
 assert((await field('info').textContent()).includes('Verificar app'));
 assert(await field('key-email').isVisible());
 await field('key-message').click();
 await field('editor').waitFor();
 const size=page.viewportSize();
 await page.setViewportSize({width:200,height:130});
 assert(await field('editor').evaluate(root=>Array.from(root.querySelectorAll('button,textarea')).every(el=>{
   const r=el.getBoundingClientRect();
   return r.width>0&&r.height>0&&r.x>=0&&r.y>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1;
 })));
 await page.setViewportSize(size);
 await keys('shift','O','l','accent','á',' ','a','back','enter','a','ç','accent','ã','o');
 await field('done').click();
 assert.equal(await field('message').inputValue(),'Olá \nação');
 await field('message').click();
 await keys('back');
 await field('cancel').click();
 assert.equal(await field('message').inputValue(),'Olá \nação');
 await field('email').click();
 await keys('a','_','numbers','1','numbers','@','t','.com');
 await field('done').click();
 assert.equal(await field('email').inputValue(),'a_1@t.com');
 assert.equal(await field('draft').inputValue(),'');
 await field('email').fill('');
 // O APK 2.0.3 responde ao prompt local com o texto do EditText ou null ao cancelar.
 const native=await page.evaluate(()=>{
   const original=window.prompt,ua=navigator.userAgent;
   const get=name=>document.getElementById('pg-support-'+name);
   const calls=[],values=['Linha 1\nLinha 2',null,'teste@example.invalid'];
   try{
     Object.defineProperty(navigator,'userAgent',{configurable:true,value:ua+' POKEGIO-Support/1'});
     window.prompt=(request,value)=>{calls.push([request,value]);return values.shift()};
     get('message').click();
     get('message').click();
     get('key-email').click();
     return [calls,get('message').value,get('email').value,get('editor').hidden];
   }finally{
     window.prompt=original;
     delete navigator.userAgent;
     get('email').value='';
   }
 });
 assert.deepEqual(native,[[['POKEGIO.support/1/message','Olá \nação'],
   ['POKEGIO.support/1/message','Linha 1\nLinha 2'],['POKEGIO.support/1/email','']],
   'Linha 1\nLinha 2','teste@example.invalid',true]);
}

// Exercita a política de conexão do pacote real. O teste nunca envia mensagens ao serviço.
export async function testSupport(page){
 const endpoint='https://formspree.io/f/xeakvjpd';
 const requests=[];
 let result=200;
 const intercept=route=>{
   const req=route.request();
   requests.push({url:req.url(),method:req.method(),headers:req.headers(),body:req.postData()});
   if(!result)return route.abort();
   return route.fulfill({status:result,headers:{'Access-Control-Allow-Origin':'*'},json:{ok:result===200}});
 };
 await page.route('https://formspree.io/**',intercept);
 try{
   const policy=await page.locator('meta[http-equiv="Content-Security-Policy" i]').first().getAttribute('content');
   assert.equal(policy.split(';').map(s=>s.trim()).find(s=>s.startsWith('connect-src ')),
     'connect-src https://raw.githubusercontent.com '+endpoint);
   assert(policy.includes("form-action 'none'"));
   const field=name=>page.locator('#pg-support-'+name);
   const send=async()=>{
     await page.locator('.pg-support-submit').click();
     await page.waitForFunction(()=>!document.querySelector('.pg-support-submit').disabled);
     return field('status').textContent();
   };
   await field('open').click();
   assert.equal(await field('form').getAttribute('action'),endpoint);
   await testSupportKeys(page,field);
   assert.equal(requests.length,0,'Pronto só confirma a edição, sem enviar o formulário');
   const message='Teste local do suporte',email='teste@example.invalid';
   await field('message').fill(message);
   assert.match(await send(),/Mensagem enviada/);
   assert.equal(requests.length,1);
   assert.equal(requests[0].url,endpoint);
   assert.equal(requests[0].method,'POST');
   assert.equal(requests[0].headers.accept,'application/json');
   assert.match(requests[0].headers['content-type'],/^multipart\/form-data;/);
   assert(requests[0].body.includes(message)&&!requests[0].body.includes('name="email"'));
   assert.equal(await field('message').inputValue(),'');
   await field('message').fill(message);
   await field('email').fill(email);
   for(const code of [0,503,429]){
     result=code;
     assert.match(await send(),code===429?/Limite de envios/:/Não foi possível enviar/);
     assert.equal(await field('message').inputValue(),message);
     assert.equal(await field('email').inputValue(),email);
     assert(await field('message').isEditable()&&await field('email').isEditable());
   }
   result=200;
   assert.match(await send(),/Mensagem enviada/);
   assert.equal(requests.length,5);
   assert(requests[4].body.includes(email));
   assert.equal(await field('email').inputValue(),'');
   await field('close').click();
   console.log('Suporte · POST simulado, e-mail opcional, falha de rede, HTTP 503 e 429, reenvio');
 }finally{
   await page.unroute('https://formspree.io/**',intercept);
 }
}

import assert from 'node:assert/strict';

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

import {chromium} from '../work/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const guide=fs.readFileSync('app/index.html','utf8');
const base=JSON.parse(fs.readFileSync('dist/channel.json'));
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
for(const android of [false,true]){
 const ctx=await browser.newContext({viewport:android?{width:318,height:244}:{width:478,height:921},reducedMotion:'reduce'});
 const p=await ctx.newPage();
 p.setDefaultTimeout(13000);
 p.on('pageerror',e=>console.log('Erro JS',e.message));
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,160))});
 const target=android?'https://appassets.androidplatform.net/assets/index.html?floating=1':pathToFileURL(resolve('dist/POKEGIO.html')).href;
 if(android)await p.route('https://appassets.androidplatform.net/**',r=>r.fulfill({path:'dist/POKEGIO.html',contentType:'text/html'}));
 let mode='same';
 const version='9998.1.1';
 const newer=guide.replace('content="'+base.version+'"','content="'+version+'"').replace('<body','<body data-updated="yes"');
 const fresh={...base,version,sha256:createHash('sha256').update(newer).digest('hex'),size:Buffer.byteLength(newer)};
 await p.route('https://raw.githubusercontent.com/**',r=>{
  if(mode==='offline')return r.abort();
  const url=r.request().url();
  const text=url.includes('channel.json')?JSON.stringify(mode==='same'?base:fresh):mode==='bad'?newer.replace('yes','bad'):newer;
  return r.fulfill({body:text,headers:{'Access-Control-Allow-Origin':'*','Content-Type':'text/plain'}})
 });
 await p.goto(target);
 await p.locator('#pg-channel').filter({hasText:'Em dia'}).waitFor();
 await p.locator('#pg-gym').click();await p.locator('#pg-dance').click();
 await p.locator('#pg-star [data-mon="2"]').click();
 assert.match(await p.locator('#pg-star .gs-info').innerText(),/Neutralizing Gas/);
 await p.locator('#pg-star [data-start]').click();
 await p.locator('#pg-guide').waitFor();
 assert.equal(await p.locator('#tabs button').count(),33);
 await p.locator('#next').click();await p.locator('#pg-return').click();await p.locator('#pg-star [data-back]').click();await p.locator('#pg-homeback').click();
 await p.locator('#pg-red').click();await p.locator('#pg-red-card').click();await p.locator('[data-lead="Pikachu"]').click();
 await p.locator('[data-region="5"]').click();await p.locator('#pgc [data-reset]').click();await p.locator('#pgc [data-back]').click();await p.locator('#pg-homeback').click();
 mode='bad';await p.locator('#pg-channel').click();await p.locator('#pg-channel').filter({hasText:'recusado'}).waitFor();
 assert.equal(await p.locator('body').getAttribute('data-updated'),null);
 mode='new';await p.locator('#pg-channel').click();await p.locator('body[data-updated=yes]').waitFor();
 await p.locator('#pg-channel').filter({hasText:'Em dia'}).waitFor();
 mode='offline';await p.reload();await p.locator('body[data-updated=yes]').waitFor();
 assert.equal(await p.evaluate(()=>localStorage.getItem('pg-current')),'1');
 await p.locator('#pg-gym').click();await p.locator('#pg-dance').click();await p.locator('#pg-star [data-start]').click();await p.locator('#pg-guide').waitFor();
 console.log(android?'Android simulado':'PC file:', 'OK: 33 ginásios, Red, integridade, nova versão, modo offline e progresso.');
 await ctx.close();
}
}finally{await browser.close()}

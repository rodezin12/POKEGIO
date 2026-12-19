import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(p+'/channel.json','utf8'));
const a=read('previous'),b=read('dist');
const n=s=>s.split('.').reduce((x,y)=>x*10000+Number(y),0);
if(n(a.version)>n(b.version)||(a.version===b.version&&(a.sha256!==b.sha256||a.revision!==b.revision)))throw Error('Aumente pokegio-version em app/index.html antes de publicar.');

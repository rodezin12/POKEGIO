import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(p+'/channel.json','utf8'));
const previous=read('previous'),a=previous.latest||previous,b=read('dist');
const n=s=>s.split('.').reduce((x,y)=>x*10000+Number(y),0);
if(n(a.version)>n(b.version)||(a.version===b.version&&(a.sha256!==b.sha256||a.revision!==b.revision)))throw Error('Aumente pokegio-version em app/index.html antes de publicar.');

// A referência externa é a primeira edição que entende avisos. O carregador
// antigo pode atualizar até ela. Edições posteriores dependem do botão Atualizar.
const bridge=previous.latest?previous:b;
fs.writeFileSync('dist/channel.json',JSON.stringify({...bridge,latest:b},null,2)+'\n');
console.log('Canal de compatibilidade',bridge.version,'· guia disponível',b.version);

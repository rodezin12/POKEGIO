import fs from 'node:fs';
import {runInNewContext} from 'node:vm';
import {pathToFileURL} from 'node:url';

// Somente os dados locais do jogo são lidos. Os sets são texto, nunca código.
export function parseRaids(src,raw,calc,catalog=''){
 const gen=calc.Generations.get(5);
 const dex=JSON.parse(src.match(/id="pg-eggs-data">([^<]+)<\/script>/)[1]).D;
 const norm=v=>v.toLowerCase().replace(/[^a-z0-9]/g,'');
 const numbers=new Map(dex.flatMap((p,i)=>p?[[norm(p[0]),i]]:[]));
 const types={Fire:'Fogo',Water:'Água',Grass:'Planta',Bug:'Inseto',Flying:'Voador',Dragon:'Dragão',Ice:'Gelo',Fighting:'Lutador',Ghost:'Fantasma',Poison:'Veneno',Psychic:'Psíquico',Electric:'Elétrico',Normal:'Normal',Rock:'Pedra',Steel:'Aço',Ground:'Terra',Dark:'Sombrio'};
 const stat=['hp','atk','def','spa','spd','spe'];
 const sets=new Map();
 const text=raw.replace(/^\uFEFF/,'').replace(/\r/g,'').split('\n').map(s=>s.trim()).filter(s=>!s.startsWith('#')).join('\n').trim();
 for(const [order,block] of (text?text.split(/\n{2,}/):[]).entries()){
   const [head,...lines]=block.split('\n');
   const fail=msg=>{throw new Error('Raid HUB · set '+(order+1)+' ('+head+'): '+msg)};
   const [who,item='']=head.split(/\s+@\s+/,2);
   const name=who.replace(/\s+\([MF]\)$/i,'').replace(/^.*\(([^()]+)\)$/,'$1').trim();
   const mon=gen.species.get(norm(name));
   const id=mon&&numbers.get(norm(mon.baseSpecies||mon.name));
   if(!id||mon.types.some(t=>!types[t]))fail('espécie ou forma não reconhecida');
   const fields=new Map(),moves=[];
   let nature='';
   for(const line of lines){
     const tag=line.match(/^([^:]+):\s*(.+)$/);
     const nat=line.match(/^(\w+) Nature$/i);
     if(/^[-~]\s+/.test(line))moves.push(line.slice(1).trim());
     else if(nat&&!nature)nature=nat[1];
     else if(tag&&/^(Ability|EVs|IVs|Level|Role|Label|Optional|Happiness|Shiny|Gender|Pokeball|OT|Language|Tera Type)$/i.test(tag[1])){
       const k=tag[1].toLowerCase();
       if(fields.has(k))fail('campo repetido: '+k);
       fields.set(k,tag[2].trim());
     }else fail('linha não reconhecida: '+line);
   }
   if(!Object.hasOwn(calc.NATURES,nature))fail('natureza ausente ou inválida');
   const ability=fields.get('ability'),level=Number(fields.get('level')||100);
   if(!ability||!Number.isInteger(level)||level<1||level>100)fail('habilidade ausente ou nível inválido');
   if(moves.length<1||moves.length>4||new Set(moves.map(norm)).size!==moves.length)fail('informe de um a quatro golpes diferentes');
   const split=k=>{
     const iv=k==='ivs',a=Array(6).fill(iv?31:0),seen=new Set();
     if(!fields.has(k))return a;
     for(const part of fields.get(k).split(/\s*\/\s*/)){
       const m=part.match(/^(\d+)\s+(\w+)$/),idx=m?stat.indexOf(m[2].toLowerCase()):-1;
       if(idx<0||seen.has(idx)||+m[1]>(iv?31:252))fail('valor inválido em '+k+': '+part);
       a[idx]=Number(m[1]);seen.add(idx);
     }
     if(!iv&&a.reduce((x,y)=>x+y)>510)fail('mais de 510 EVs');
     return a;
   };
   let role=fields.get('role');
   if(!role){
     const classes=moves.map(m=>gen.moves.get(norm(m.replace(/^Hidden Power\s*\[.+\]$/i,'Hidden Power')))?.category);
     if(classes.includes(undefined))fail('golpe fora da base local, confira a grafia ou defina Role');
     role=classes.includes('Physical')?(classes.includes('Special')?'Misto':'Físico'):(classes.includes('Special')?'Especial':'Suporte');
   }
   if(!['Físico','Especial','Misto','Suporte'].includes(role))fail('Role inválido');
   const build={role,nature,ability,item,level,ivs:split('ivs'),evs:split('evs'),moves};
   if(fields.has('label'))build.label=fields.get('label');
   if(fields.has('optional'))build.optional=fields.get('optional').split(/\s*,\s*/);
   const entry=sets.get(mon.name)||{id,name:mon.name,types:mon.types.map(t=>types[t]),builds:[]};
   if(entry.builds.some(b=>JSON.stringify(b)===JSON.stringify(build)))fail('configuração repetida');
   entry.builds.push(build);
   sets.set(mon.name,entry);
 }

 // Lista de referência: só tipagem, função e natureza. Não substitui um set completo.
 const full=new Set(sets.keys());
 for(const line of catalog.replace(/\r/g,'').split('\n').map(s=>s.trim()).filter(s=>s&&!s.startsWith('#'))){
   const [name,role,nature='']=line.split('|').map(s=>s.trim());
   const fail=msg=>{throw new Error('Raid HUB · catálogo ('+line+'): '+msg)};
   const mon=gen.species.get(norm(name));
   const id=mon&&numbers.get(norm(mon.baseSpecies||mon.name));
   if(!id||mon.types.some(t=>!types[t]))fail('espécie ou forma não reconhecida');
   if(!['Físico','Especial','Suporte','Menção'].includes(role))fail('função inválida');
   if(nature&&!nature.split('/').every(n=>Object.hasOwn(calc.NATURES,n.trim())))fail('natureza inválida');
   if(full.has(mon.name))continue;
   const entry=sets.get(mon.name)||{id,name:mon.name,types:mon.types.map(t=>types[t]),builds:[]};
   if(entry.builds.some(b=>b.role===role))fail('entrada repetida');
   entry.builds.push({role,nature,moves:[]});
   sets.set(mon.name,entry);
 }
 return [...sets.values()];
}

export function compileRaids(src,raw,catalog=''){
 const engine=src.match(/function loadDamageEngine\(\)\{[\s\S]*?\n\}/);
 if(!engine)throw Error('Motor de dados ausente');
 const calc=runInNewContext(engine[0]+'\nloadDamageEngine()',{}, {timeout:5000});
 return parseRaids(src,raw,calc,catalog);
}


// Entrada pública opcional. O app distribuído sempre usa o catálogo local.
export async function readPokePaste(url){
 const match=/^https:\/\/pokepast\.es\/([a-f0-9]{16})\/?(?:raw|json)?$/i.exec(url);
 if(!match)throw Error('Use o link de um Poképaste em https://pokepast.es/');
 const base='https://pokepast.es/'+match[1].toLowerCase();
 const errors=[];
 for(const endpoint of ['raw','json']){
   try{
     const response=await fetch(base+'/'+endpoint,{signal:AbortSignal.timeout(15000),redirect:'error',headers:{accept:endpoint==='raw'?'text/plain':'application/json'}});
     if(!response.ok)throw Error('HTTP '+response.status);
     const data=endpoint==='raw'?await response.text():(await response.json()).paste;
     if(typeof data!=='string'||data.length>128000||!data.trim()||/^\s*</.test(data))throw Error('exportação inválida');
     const blocks=data.replace(/^\uFEFF/,'').replace(/\r/g,'').trim().split(/\n\s*\n/);
     const sets=[];
     for(const block of blocks){
       const [head,...body]=block.split('\n').map(l=>l.trim());
       const attrs=body.filter(l=>/^(?:(?:Ability|Level|EVs|IVs|Role)\s*:|\w+\s+Nature$|[-~]\s+)/i.test(l));
       if(!attrs.length)continue;
       const first=head.replace(/\s+\([MF]\)(?=\s+@|$)/i,'').replace(/^.*\(([^()]+)\)(?=\s+@|$)/,'$1');
       sets.push([first,...attrs].join('\n'));
     }
     if(!sets.length)throw Error('nenhuma configuração de batalha');
     return sets;
   }catch(err){errors.push(endpoint+': '+err.message)}
 }
 throw Error('Falha ao ler o Poképaste. '+errors.join(' / '));
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const path='app/index.html',src=fs.readFileSync(path,'utf8');
 const raw=fs.readFileSync('raids/pokepastes.txt','utf8');
 const catalog=fs.readFileSync('raids/catalogo.txt','utf8');
 const pending=raw.match(/^# Importar: (\S+)\s*$/m);
 let list;
 if(pending){
   const sets=await readPokePaste(pending[1]);
   console.log('Prévia de importação · '+sets.length+' configurações');
   if(!process.argv.includes('--write'))for(const block of sets)console.log('Configuração para revisão '+JSON.stringify(block));
   list=compileRaids(src,raw+'\n\n'+sets.join('\n\n'),catalog);
   console.log('Prévia do catálogo · '+list.map(m=>m.name+' ('+m.types.join('/')+')').join(' · '));
   if(process.argv.includes('--write'))fs.writeFileSync('raids/pokepastes.txt',raw.replace(pending[0],()=> '# Fonte: '+pending[1]).trimEnd()+'\n\n'+sets.join('\n\n')+'\n');
 }
 else list=compileRaids(src,raw,catalog);
 const data=JSON.stringify(list).replaceAll('<','\\u003c');
 const tag=/<script type="application\/json" id="pg-raids-data">[^<]*<\/script>/g;
 if(src.match(tag)?.length!==1)throw Error('O bloco pg-raids-data precisa ser único');
 const next=src.replace(tag,()=>'<script type="application/json" id="pg-raids-data">'+data+'</script>');
 if(next!==src){
   if(!process.argv.includes('--write'))throw Error('Atualize com node tools/raids.mjs --write');
   fs.writeFileSync(path,next);
 }
 console.log('Raid HUB · '+list.length+' Pokémon · '+list.reduce((s,m)=>s+m.builds.length,0)+' configurações');
}

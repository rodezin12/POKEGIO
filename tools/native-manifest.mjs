// Gera o native.properties que os apps instalados consultam.
// Uso: node tools/native-manifest.mjs <pasta dos instaladores>
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const dir=process.argv[2];
assert(dir,'Informe a pasta dos instaladores');
const version=fs.readFileSync('native/VERSION','utf8').trim();
assert(/^\d{1,2}\.\d{1,2}\.\d{1,2}$/.test(version),'Defina native/VERSION como X.Y.Z');
const files={setup:'POKEGIO-Setup-x64.exe',deb:'POKEGIO-Linux-x86_64.deb',rpm:'POKEGIO-Linux-x86_64.rpm',
  run:'POKEGIO-Linux-x86_64.run',apk:'POKEGIO-Android.apk'};
let text='[native]\nprotocol=1\nversion='+version+'\n';
for(const [key,name] of Object.entries(files)){
  const path=dir+'/'+name;
  // O APK só existe quando há chave permanente de assinatura.
  if(!fs.existsSync(path)){assert(key==='apk','Falta '+name);continue;}
  const data=fs.readFileSync(path);
  text+=key+'.size='+data.length+'\n'+key+'.sha256='+createHash('sha256').update(data).digest('hex')+'\n';
}
process.stdout.write(text);

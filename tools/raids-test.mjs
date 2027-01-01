import {compileRaids,raidEngine} from './raids.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {checkPalette} from './palette.mjs';

// Dados efêmeros para testar a troca de configuração, as duas tipagens e a paginação.
function fixture(){
 const src=fs.readFileSync('app/index.html','utf8');
 const set=(name,moves,nature='Adamant')=>name+' @ Life Orb\nAbility: Blaze\nEVs: 4 HP / 252 '+(nature==='Adamant'?'Atk':'SpA')+' / 252 Spe\n'+nature+' Nature\n- '+moves;
 const physical=set('Chama (Infernape) (M)','Flare Blitz\n- Close Combat\n- Mach Punch\n- Thunder Punch');
 const special=set('Infernape','Flamethrower\n- Focus Blast\n- Grass Knot\n- Nasty Plot','Modest')+'\nIVs: 0 Atk';
 const list=compileRaids(src,[physical,special,...['Charmander','Charmeleon','Charizard','Cyndaquil','Quilava','Typhlosion'].map(s=>set(s,'Flamethrower','Modest'))].join('\n\n'));
 assert.equal(list.length,7);
 assert.deepEqual(list[0].builds.map(b=>b.role),['Físico','Especial']);
 assert.equal(list[0].builds[1].ivs[1],0);
 assert.throws(()=>compileRaids(src,physical.replace('252 Atk','253 Atk')),/inválido/);
 assert.throws(()=>compileRaids(src,physical.replace('4 HP','60 HP')),/510/);
 assert.throws(()=>compileRaids(src,physical+'\n\n'+physical),/repetida/);
 const sample=compileRaids(src,physical,'Flygon | Físico | Adamant',[
   'Infernape | | Close Combat, Focus Blast','Flygon | | Earthquake, Earth Power',
   'Flygon | | earthquake','Slowbro | | Trick Room, Scald','Jynx | Suporte | Skill Swap'
 ].join('\n'));
 assert.deepEqual(sample[0].builds[0],list[0].builds[0]);
 assert.deepEqual(sample[0].builds[1].moves,['Focus Blast']);
 assert.deepEqual(sample[1].builds.map(b=>[b.role,b.nature,b.moves]),[['Físico','Adamant',['Earthquake']],['Especial','',['Earth Power']]]);
 assert.deepEqual(sample[2].builds.map(b=>b.role),['Suporte','Especial']);
 assert.throws(()=>compileRaids(src,physical,'','Flygon | | NãoExiste'),/golpe desconhecido/);
 const ref={name:'Flygon',role:'Físico',source:'exemplo',ivs:{Atk:31,Spe:0},evs:{Atk:252},moves:['Earthquake']};
 const fromGuide=override=>compileRaids(src,physical,'Flygon | Físico | Adamant','',
   {sources:{exemplo:{label:'Exemplo',url:'https://example.org/'}},sets:[{...ref,...override}]});
 const partial=fromGuide({})[1].builds[0];
 assert.deepEqual(partial.ivs,[null,31,null,null,null,0]);
 assert.deepEqual(partial.evs,[null,252,null,null,null,null]);
 assert.equal(partial.level,undefined);
 assert.throws(()=>fromGuide({ivs:{Spe:32}}),/ivs inválidos/);
 assert.throws(()=>fromGuide({evs:{Atk:252,Def:252,Spe:252}}),/510 EVs/);
 assert.throws(()=>fromGuide({moves:['NãoExiste']}),/golpe desconhecido/);
 assert.throws(()=>fromGuide({source:'desconhecida'}),/fonte ausente/);
 return list;
}

// Valida a função de cada golpe em relação ao chefe e às instruções do guia.
function matchesGuide(boss,mon,move){
 const {name,type,category,target}=move;
 const spread=target==='allAdjacentFoes';
 const fighting=type==='Fighting'&&category==='Physical';
 switch(boss){
   case 'Glaceon':
     return (type==='Fire'&&category!=='Status')||['Heal Block','Tailwind'].includes(name)||(name==='Rock Slide'&&spread);
   case 'Raichu':
     if(mon.types.some(t=>t==='Terra'||t==='Pedra')){
       return type==='Ground'&&mon.builds.some(b=>b.moves.includes(name));
     }
     return fighting||(type==='Fire'&&(category==='Physical'||(category==='Special'&&spread)))||
       ['Sunny Day','Tailwind','Defog','Fake Tears','Safeguard'].includes(name);
   case 'Stantler':
     return (type==='Fighting'&&category!=='Status')||['Trick Room','Sweet Scent'].includes(name);
   case 'Chimecho':
     return (type==='Dark'&&category!=='Status')||['Haze','Heal Block','Trick Room'].includes(name);
   case 'Sawsbuck':
     return ['Tailwind','Haze','Sunny Day','Incinerate'].includes(name)||
       (type==='Fire'&&category==='Special'&&!target&&!move.flags?.contact);
   case 'Beartic':
     return name==='Tailwind'||(type==='Fire'&&category!=='Status');
   case 'Clefable':
     return ['Smeargle','Sableye'].includes(mon.name)?name==='Heal Block':
       fighting&&(name==='Close Combat'||(mon.name==='Gallade'&&name==='Sacred Sword'));
   case 'Tangrowth':
     return ['Tailwind','Heal Block','Incinerate'].includes(name)||
       (['Fire','Grass','Ground'].includes(type)&&category!=='Status'&&!target);
 }
}

async function testSuicune(page,info,activate){
 const {teams,turns}=JSON.parse(await page.locator('#pg-suicune-data').textContent());
 assert.deepEqual(teams.map(team=>team.map(m=>m.name).join(' ')),[
   'Jynx Vileplume Cradily Murkrow Zapdos 6º Pokémon',
   'Exeggutor Shaymin-Sky Zapdos Cradily Sableye Roserade',
   'Murkrow Virizion Roserade Ampharos Shaymin-Sky Zapdos',
   'Ninetales Shaymin-Sky Virizion Ampharos Zapdos Roserade'
 ]);
 assert.deepEqual(turns.map(t=>t.hp),[98,89,74,63,59,45,35,25,13,0,null]);
 assert.deepEqual(turns.map(t=>t.actions.map(a=>a?.order??'-').join(' ')),[
   '3 2 1 4','2 1 4 3','2 1 3/4 3/4','4 1 2/3 2/3','4 2 1 3','1 3 2 4',
   '1 3 2 4','2 1 3 4','1 4 2 3','1 - 3 2','- - - -'
 ]);
 for(const turn of turns)turn.actions.forEach((action,i)=>{
   for(const opt of [action,action?.alternative]){
     if(opt?.slot)assert(teams[i][opt.slot-1].moves.includes(opt.move),'P'+(i+1)+' · '+opt.move);
   }
 });
 const root=info.locator('#pg-suicune'),tabs=root.locator('.su-modes button'),players=root.locator('.su-players button');
 const rows=root.locator('.su-turn'),cards=root.locator('.su-set');
 await root.waitFor();
 assert.equal(await info.locator('.christmas-stars i').count(),5);
 assert(await info.locator('#pg-christmas-pending').isHidden());
 assert.equal(await rows.count(),11);
 assert.match(await rows.nth(1).textContent(),/Seed Flare.*Não é preciso reduzir a SpD/);
 assert.deepEqual(await rows.nth(4).locator('.su-option').allTextContents(),[
   'JynxFake Tears','CradilyAssault VestWrap','RoseradeCaptivate','AmpharosCaptivate',
   'AmpharosChoice SpecsThunder','VirizionLife OrbClose Combat'
 ]);
 assert.match(await rows.nth(7).textContent(),/Seismic Toss1,4%/);
 assert.match(await rows.nth(8).textContent(),/RoseradeChoice SpecsLeaf Storm\*/);
 assert.match(await rows.nth(9).textContent(),/≈ 0% HP.*dano adicional se necessário/);
 assert.match(await rows.last().textContent(),/6º Pokémon.*Golpe de Planta.*acima de 255.*Roserade ou Virizion/);
 await activate(players.nth(3));
 assert.equal(await root.locator('.su-action:visible').count(),10);
 await rows.nth(7).scrollIntoViewIfNeeded();
 const scroll=await root.locator('#pg-suicune-turns').evaluate(el=>el.scrollTop);
 await activate(tabs.last());
 assert.equal(await root.locator('.su-team-title').textContent(),'Jogador 3');
 for(const [i,team] of teams.entries()){
   await activate(players.nth(i+1));
   const sets=await cards.evaluateAll(els=>els.map(el=>({
     name:el.dataset.mon,fields:Array.from(el.querySelectorAll('.su-field'),f=>f.lastElementChild.textContent),
     stats:Array.from(el.querySelectorAll('tr'),row=>Array.from(row.cells).slice(1).map(c=>c.textContent).join('/')),
     moves:Array.from(el.querySelectorAll('.su-moves span'),m=>m.textContent)
   })));
   assert.equal(sets.length,6);
   for(const [n,m] of team.entries()){
     assert.equal(sets[n].name,m.name);
     if(!m.item){assert.equal(sets[n].stats.length,0);continue}
     assert.deepEqual(sets[n].fields,[m.item,m.ability,m.nature]);
     assert.deepEqual(sets[n].moves,m.moves);
     assert.deepEqual(sets[n].stats,['HP/Atk/Def/SpA/SpD/Spe',m.ev,m.iv]);
     assert.equal(m.ev.split('/').length,6);
     assert.equal(m.iv.split('/').length,6);
   }
   if(i===0)assert.equal(await cards.locator('mark').textContent(),'Suction Cups');
   if(i===1)assert.match(await cards.nth(3).textContent(),/Storm Drain/);
   if(i===3)assert.equal(await cards.nth(1).locator('tr').last().locator('td').last().textContent(),'29');
 }
 await activate(tabs.first());
 assert.equal(await root.locator('#pg-suicune-turns').evaluate(el=>el.scrollTop),scroll);
 await activate(players.first());
 for(const [width,height] of [[200,130],[318,244],[864,764]]){
   await page.setViewportSize({width,height});
   for(const tab of [tabs.last(),tabs.first()]){
     await activate(tab);
     assert(await info.evaluate(el=>[el,...el.querySelectorAll('.su-tools,.su-body,.su-action,.su-set')].every(n=>n.scrollWidth<=n.clientWidth+1)),'Suicune Alfa em '+width);
   }
 }
 await activate(info.locator('form button'));await info.waitFor({state:'hidden'});
}

async function checkRaidLayoutAndClose(page,info,activate){
 const guide=info.locator('#pg-christmas-guide'),team=info.locator('#pg-christmas-team');
 for(const [width,height] of [[200,130],[318,244],[864,764]]){
   await page.setViewportSize({width,height});
   assert(await guide.locator('.cg-content').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   if(width<=318)await activate(guide.locator('.cg-tabs button').last());
   await team.waitFor();
   assert(await info.evaluate(el=>[el,...el.querySelectorAll('.cg-content,li')].every(n=>n.scrollWidth<=n.clientWidth+1)));
   if(width<=318)await activate(guide.locator('.cg-tabs button').first());
 }
 await activate(info.locator('form button'));
 await page.setViewportSize({width:464,height:915});
}

async function testVanilluxe(page,grid,info,activate){
 const guide=info.locator('#pg-christmas-guide'),team=info.locator('#pg-christmas-team');
 await activate(grid.locator('[data-raid="Vanilluxe"]'));
 await guide.waitFor();
 assert.equal(await info.locator('.christmas-stars i').count(),4);
 assert(await info.locator('#pg-christmas-pending').isHidden());
 const lines=section=>guide.locator(section+' dl > div').evaluateAll(rows=>
   rows.map(row=>[row.querySelector('dt').textContent,row.querySelector('dd').textContent]));
 assert.deepEqual(await lines('.cg-events'),[
   ['Início','Neve permanente e Velocidade +2.'],['75% HP','Acid Armor.'],
   ['60% HP','Bolha física (Physical Bubble).'],['35% HP','Velocidade +2.']
 ]);
 const haze='Haze + ataque de Fogo.',fire='Ataque com Fogo.',physical='Ataque físico de Fogo ou Lutador.';
 assert.deepEqual(await lines('.cg-plan'),[haze,fire,physical,physical,fire,haze,fire].map((move,i)=>['Turno '+(i+1),move]));
 assert.match(await guide.locator('.cg-alert').textContent(),/Elimine Beartic.*prioridade.*Delibird.*Brave Bird.*Sem Beartic.*alvo único.*turnos pode variar/);
 assert.equal(await team.locator('[data-mon="Murkrow"] > span').textContent(),'Haze ×2');
 assert.equal(await team.locator('.cg-groups h4').textContent(),'Time de Sol');
 assert.deepEqual(await team.locator('.cg-groups strong').allTextContents(),
   'Flareon Magmortar Charizard Emboar Blaziken Chandelure Moltres Ninetales Volcarona Entei Heatran Infernape'.split(' '));
 assert.equal(await team.locator('.cg-moves').count(),1);
 const sprites=await team.locator('.cg-sprite').evaluateAll(list=>list.map(el=>getComputedStyle(el).backgroundPosition));
 assert.deepEqual(sprites,[198,136,467,6,500,257,609,146,38,637,244,485,392].map(n=>-(n%12)*40+'px '+(-Math.floor(n/12)*30)+'px'));
 await checkRaidLayoutAndClose(page,info,activate);
 await activate(grid.locator('[data-raid="Tangrowth"]'));
 await guide.waitFor();
 assert.equal(await guide.locator('dt').count(),6);
 assert.equal(await team.locator('li').count(),14);
 assert(await team.locator('.cg-groups').isHidden());
 await activate(info.locator('form button'));
 console.log('Vanilluxe · quatro mecânicas, sete turnos, Haze ×2 e 12 Pokémon do Time de Sol');
}

async function testTogekiss(page,grid,info,activate){
 const guide=info.locator('#pg-christmas-guide'),team=info.locator('#pg-christmas-team');
 await activate(grid.locator('[data-raid="Togekiss"]'));
 await guide.waitFor();
 assert.equal(await info.locator('.christmas-stars i').count(),4);
 assert.deepEqual(await guide.locator('dt').allTextContents(),['Início','80% HP','65% HP','35% HP']);
 assert.deepEqual(await guide.locator('dd').allTextContents(),
   ['Rainbow Field.','Togekiss usa Calm Mind.','Togekiss usa Tailwind.','Togekiss usa Wish.']);
 assert.match(await guide.locator('.cg-plan').textContent(),/chuva.*Politoed.*Drizzle.*Damp Rock.*Captivate.*Pelipper.*Choice Scarf.*Tailwind.*Murkrow.*Whimsicott.*Thunder.*Rotom.*Heat, Wash, Frost, Fan e Mow/);
 assert.match(await guide.locator('.cg-alert').textContent(),/80%.*Calm Mind.*Fake Tears.*Whimsicott.*35%.*Wish.*Heal Block.*Sableye.*Smeargle/);
 const mon=name=>team.locator('[data-mon="'+name+'"]');
 assert.equal(await mon('Politoed').locator('em').textContent(),'Drizzle · Damp Rock');
 assert.equal(await mon('Pelipper').locator('em').textContent(),'Choice Scarf');
 const moves=await team.locator('li').evaluateAll(cards=>cards.map(el=>[el.dataset.mon,el.querySelector('.cg-moves').textContent]));
 assert.deepEqual(moves,[
   ['Politoed','Captivate'],['Pelipper','Tailwind'],['Murkrow','Tailwind'],['Whimsicott','Tailwind · Fake Tears'],
   ['Sableye','Heal Block'],['Smeargle','Heal Block'],
   ...'Raikou Zapdos Ampharos Plusle Minun Rotom Galvantula Raichu Jolteon'.split(' ').map(name=>[name,'Thunder'])
 ]);
 assert.equal(await mon('Jolteon').locator('.cg-sprite').evaluate(el=>getComputedStyle(el).backgroundPosition),'-120px -330px');
 assert(await team.locator('.cg-groups').isHidden());
 await checkRaidLayoutAndClose(page,info,activate);
 console.log('Togekiss · chuva, quatro mecânicas, 15 recomendações e respostas a Calm Mind e Wish');
}

async function testGardevoir(page,grid,info,activate){
 const guide=info.locator('#pg-christmas-guide'),team=info.locator('#pg-christmas-team');
 await activate(grid.locator('[data-raid="Gardevoir"]'));
 await guide.waitFor();
 assert.equal(await info.locator('.christmas-stars i').count(),4);
 assert(await info.locator('#pg-christmas-pending').isHidden());
 assert.deepEqual(await guide.locator('.cg-events dt').allTextContents(),['Início','75% HP','50% HP','35% HP']);
 assert.deepEqual(await guide.locator('.cg-events dd').allTextContents(),[
   'A eficácia dos tipos se inverte a cada turno.','Gardevoir usa Calm Mind.','Gardevoir usa Wonder Room.','Gardevoir usa Trick Room.'
 ]);
 const dark='Ataque do tipo Sombrio ou Inseto.',fight='Ataque do tipo Lutador.';
 assert.deepEqual(await guide.locator('.cg-plan dt').allTextContents(),[1,2,3,4,5,6].map(n=>'Turno '+n));
 assert.deepEqual(await guide.locator('.cg-plan dd').allTextContents(),[
   dark,fight,'Ataque do tipo Sombrio ou Inseto (Wonder Room).','Ataque do tipo Lutador + Trick Room + Quash.',dark,fight
 ]);
 assert.equal(await guide.locator('.cg-alert h3 span').textContent(),'Wonder Room');
 assert.match(await guide.locator('.cg-alert > div').textContent(),/turno 3.*especiais.*físicos também podem.*Sucker Punch ou Assurance.*Lutadores físicos.*dano causado/);
 assert.deepEqual(await team.locator('.cg-utility li').evaluateAll(list=>list.map(el=>[
   el.dataset.mon,el.querySelector('.cg-moves').textContent
 ])),[['Gothitelle','Trick Room'],['Murkrow','Quash']]);
 assert.deepEqual(await team.locator('.cg-groups h4').allTextContents(),['Tipo Sombrio','Tipo Inseto','Tipo Lutador']);
 assert.deepEqual(await team.locator('.cg-groups ul').evaluateAll(lists=>lists.map(ul=>
   Array.from(ul.querySelectorAll('strong'),el=>el.textContent))),[
   'Hydreigon Honchkrow Krookodile Weavile Zoroark Crawdaunt Darkrai Spiritomb Tyranitar Absol Bisharp Shiftry'.split(' '),
   ['Galvantula','Volcarona'],['Infernape','Medicham','Gallade']
 ]);
 const ids=[576,198,635,430,553,461,571,342,491,442,248,359,625,275,596,637,392,308,475];
 const positions=await team.locator('.cg-sprite').evaluateAll(list=>list.map(el=>getComputedStyle(el).backgroundPosition));
 assert.deepEqual(positions,ids.map(n=>-(n%12)*40+'px '+(-Math.floor(n/12)*30)+'px'));
 await checkRaidLayoutAndClose(page,info,activate);
 console.log('Gardevoir · inversão, seis turnos, dois suportes e 17 atacantes');
}

async function testSalamence(page,grid,info,activate){
 const guide=info.locator('#pg-christmas-guide'),team=info.locator('#pg-christmas-team');
 await activate(grid.locator('[data-raid="Salamence"]'));
 await guide.waitFor();
 assert.equal(await info.locator('.christmas-stars i').count(),4);
 assert(await info.locator('#pg-christmas-pending').isHidden());
 assert.deepEqual(await guide.locator('.cg-events dt').allTextContents(),['Início','70% HP','50% HP','35% HP']);
 assert.deepEqual(await guide.locator('.cg-events dd').allTextContents(),[
   'Salamence usa Roar.','Salamence recebe Omni Boost.','Salamence usa Tailwind.','Salamence usa Wish.'
 ]);
 assert.deepEqual(await guide.locator('.cg-plan dt').allTextContents(),[1,2,3,4,5,6].map(n=>'Turno '+n));
 const turns=await guide.locator('.cg-plan dd').allTextContents();
 assert.match(turns[0],/suportes.*Roar.*Tailwind.*Xatu.*neve.*Vanilluxe/);
 assert.match(turns[1],/Gelo.*Heal Pulse/);
 assert.match(turns[2],/Gelo.*Haze.*Omni Boost.*Icy Wind.*Velocidade/);
 for(const i of [3,4,5])assert.match(turns[i],/Gelo.*rápidos/);
 assert.match(turns[4],/Heal Block.*Tailwind/);
 assert.equal(await guide.locator('.cg-alert h3 span').textContent(),'Velocidade de Salamence · 228');
 assert.match(await guide.locator('.cg-alert > div').textContent(),/Clefable.*Chimecho.*Heal Pulse.*Blizzard.*alvo único.*Xatu.*Choice Scarf.*Cloyster.*limite de dano.*turnos.*dano causado/);
 assert.deepEqual(await team.locator('.cg-utility li').evaluateAll(list=>list.map(el=>[
   el.dataset.mon,el.querySelector('em')?.textContent||'',el.querySelector(':scope > span').textContent
 ])),[
   ['Sableye','Prankster','Heal Block ×2'],['Vanilluxe','','Ativa a neve'],
   ['Murkrow','Suporte','Tailwind ×2 · Haze ×2'],['Xatu','Magic Bounce · Choice Scarf','Tailwind']
 ]);
 assert.equal(await team.locator('.cg-groups h4').textContent(),'Tipo Gelo');
 assert.deepEqual(await team.locator('.cg-groups strong').allTextContents(),
   'Jynx Weavile Beartic Cryogonal Articuno Glaceon Vanilluxe Mamoswine Walrein Abomasnow'.split(' '));
 const ids=[302,584,198,178,124,461,614,615,144,471,584,473,365,460];
 const positions=await team.locator('.cg-sprite').evaluateAll(list=>list.map(el=>getComputedStyle(el).backgroundPosition));
 assert.deepEqual(positions,ids.map(n=>-(n%12)*40+'px '+(-Math.floor(n/12)*30)+'px'));
 await checkRaidLayoutAndClose(page,info,activate);
 console.log('Salamence · seis turnos, quatro suportes, dez opções de Gelo e Velocidade 228');
}

async function testJirachiFour(page,info,activate){
 const root=info.locator('#pg-raid-steps'),players=root.locator('.su-players button'),rows=root.locator('.su-turn');
 await root.waitFor();
 assert(await info.locator('#pg-christmas-pending').isHidden());
 assert.match(await root.locator('.su-hint').textContent(),/Jirachi derrote Ninetales no turno 1.*Pikachu à direita de Jirachi/);
 assert(await root.locator('.su-body').evaluate(box=>box.firstElementChild.matches('.su-hint')&&box.scrollTop===0));
 assert.deepEqual(await rows.locator('.su-label').allTextContents(),[1,2,3,4,5,6].map(t=>'Turno '+t));
 const actual=await rows.evaluateAll(els=>els.map(row=>Array.from(row.querySelectorAll('.su-action'),card=>[
   +card.dataset.player,card.querySelector('.su-mon strong').textContent,
   card.querySelector('.su-item')?.textContent||'',card.querySelector('.su-move').textContent
 ])));
 const all=[1,2,3,4];
 assert.deepEqual(actual,[
   [[1,'Murkrow','','Defog'],[2,'Ninetales','Choice Specs','Heat Wave'],[3,'Murkrow','','Defog'],[4,'Jynx','Flame Orb','Trick']],
   all.map(p=>[p,'Charizard',p===2?'Fire Gem':'Choice Specs','Blast Burn']),
   all.map(p=>[p,'Darmanitan','Focus Sash','Flare Blitz']),
   all.map(p=>[p,'Archeops','Choice Band','Head Smash ou golpe Psíquico de alto dano']),
   all.map(p=>[p,'Volcarona','Assault Vest','Golpe de Fogo de alto dano']),
   all.map(p=>[p,'Gallade','Choice Scarf','Psycho Cut'])
 ]);
 for(const p of [...all,0]){
   await activate(players.nth(p));
   assert.equal(await players.nth(p).getAttribute('aria-pressed'),'true');
   const visible=await root.locator('.su-action:visible').evaluateAll(cards=>cards.map(c=>+c.dataset.player));
   assert.deepEqual(visible,actual.flatMap(row=>p?[p]:row.map(c=>c[0])));
 }
 for(const [width,height] of [[200,130],[864,764],[318,244]]){
   await page.setViewportSize({width,height});
   for(const p of [2,0]){
     await activate(players.nth(p));
     assert(await root.evaluate(el=>[el,...el.querySelectorAll('.su-tools,.su-body,.su-action:not([hidden]),.su-hint')]
       .every(n=>n.scrollWidth<=n.clientWidth+1)),'Largura da ficha do Jirachi 4★ em '+width);
   }
 }
 const body=root.locator('.su-body');
 assert.equal(await body.evaluate(box=>box.scrollTop),0);
 await body.evaluate(box=>{box.scrollTop=box.querySelectorAll('.su-turn')[2].offsetTop});
 for(const p of [2,0]){
   await activate(players.nth(p));
   assert(await body.evaluate(box=>Math.abs(box.scrollTop-box.querySelectorAll('.su-turn')[2].offsetTop)<=1),'Manter o turno 3 ao filtrar');
 }
 console.log('Natal · Jirachi 4★, aviso da RNG, seis turnos e filtros dos quatro jogadores');
}

async function testChristmas(page,dimensions,overlay){
 const dex=raidEngine(fs.readFileSync('app/index.html','utf8')).Generations.get(5);
 const panel=page.locator('#pg-christmas-panel'),grid=panel.locator('.rc-grid');
 const field=panel.locator('input'),cards=grid.locator('button'),info=panel.locator('dialog');
 const activate=button=>overlay?button.tap():button.click();
 await panel.waitFor();
 await panel.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{}))));
 assert.equal(await panel.locator('#pg-christmas-title').textContent(),'Raids de Natal');
 await checkPalette(page,'#pg-red','#pg-christmas-panel','.rc-grid button,.rc-search');
 const names='Glaceon Raichu Stantler Chimecho Sawsbuck Beartic Clefable Tangrowth Vanilluxe Togekiss Gardevoir Salamence Jirachi Jirachi'.split(' ');
 names.push('Suicune Alfa');
 const actual=await cards.evaluateAll(buttons=>buttons.map(b=>[
   b.querySelector('b').textContent,b.querySelectorAll('.christmas-stars i').length,
   b.querySelector('[role=img]').getAttribute('aria-label'),b.querySelector('img').naturalWidth
 ]));
 assert.deepEqual(actual,names.map((name,i)=>{
   const stars=i<7?3:i<13?4:5;
   return [name,stars,stars+' estrelas',96];
 }));
 for(const [width,height] of dimensions){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const result=await panel.evaluate(el=>{
     const box=el.querySelector('.rc-wrap'),nav=box.nav,seen=[];
     const next=nav&&!nav.hidden?nav.lastElementChild:null;
     if(next)while(!nav.firstElementChild.disabled)nav.firstElementChild.click();
     for(let i=0;i<6;i++){
       const visible=Array.from(box.querySelectorAll('[data-raid]')).filter(b=>b.offsetHeight);
       if(box.scrollWidth>box.clientWidth+1||box.scrollHeight>box.clientHeight+1)return 'rolagem';
       if(!visible.length||visible.length%3&&next&&!next.disabled)return 'fileira incompleta';
       for(const [j,b] of visible.entries()){
         const rect=b.getBoundingClientRect(),label=b.querySelector('b').getBoundingClientRect();
         if(rect.left< -1||rect.right>innerWidth+1||rect.bottom>innerHeight+1||label.width>rect.width+1)return b.dataset.raid;
         if(j%3===0&&j&&b.offsetTop<=visible[j-1].offsetTop)return 'mais de três colunas';
         if(j%3!==0&&(b.offsetTop!==visible[j-1].offsetTop||b.offsetLeft<=visible[j-1].offsetLeft))return 'menos de três colunas';
         seen.push(b.dataset.raid);
       }
       if(!next||next.disabled)break;
       next.click();
     }
     return seen;
   });
   assert.deepEqual(result,names,'Raids de Natal em '+width+' × '+height);
 }
 const hp=(...values)=>['Início',...values.map(v=>v+' HP')];
 const checks=[
   ['Glaceon',hp('80%','65%'),'Aerodactyl','Rock Slide','Flash Fire'],
   ['Raichu',hp('85%','60%','30%'),'Infernape','Flare Blitz','Prankster'],
   ['Stantler',hp('75%','50–60%','25%'),'Primeape','Close Combat','Hypnosis'],
   ['Chimecho',hp('65%','50%','33%'),'Bronzong','Heal Block','Sucker Punch'],
   ['Sawsbuck',hp('75%','50%','15%'),'Whimsicott','Sunny Day','Agility'],
   ['Beartic',hp('75%','30%','25%'),'Volcarona','Incinerate','Salac Berry'],
   ['Clefable',['Turno 1','Turno 2','Turno 3','Turno 4','Turno 5'],'Sableye','Heal Block','Haze não remove o buff da Clefable.'],
   ['Tangrowth',['Turno 1','Turno 2','Turno 3','Turno 4','Turno 5','Turno 6'],'Ninetales','Incinerate','Inversão aos 40% de HP']
 ];
 const hub=JSON.parse(await page.locator('#pg-raids-data').textContent());
 const murkrow=hub.find(m=>m.name==='Murkrow');
 assert(murkrow?.builds.length);
 for(const build of murkrow.builds){
   assert.equal(build.role,'Suporte');
   for(const label of [...build.moves,...(build.optional||[])]){
     assert.equal(dex.moves.get(label.toLowerCase().replace(/[^a-z0-9]/g,''))?.category,'Status','Murkrow · '+label);
   }
 }
 const guide=info.locator('#pg-christmas-guide'),team=info.locator('#pg-christmas-team');
 const recommended=new Set();
 const legendary=new Set(['Articuno','Zapdos','Moltres','Raikou','Entei','Suicune','Heatran','Terrakion','Virizion','Cobalion']);
 let total=0;
 await page.setViewportSize({width:464,height:915});
 for(const [name,labels,pick,move,note] of checks){
   await activate(grid.locator('[data-raid="'+name+'"]'));await guide.waitFor();
   assert.equal(await info.locator('h2 b').textContent(),name);
   assert.deepEqual(await guide.locator('dt').allTextContents(),labels);
   assert(await info.locator('#pg-christmas-pending').isHidden());
   assert((await info.locator('#pg-christmas-notes').textContent()).includes(note));
   assert.equal(await team.locator('h3').textContent(),'Pokémons recomendados');
   assert((await team.locator('[data-mon="'+pick+'"]').textContent()).includes(move));
   const recs=await team.locator('li').evaluateAll(items=>items.map(el=>{
     const s=getComputedStyle(el.querySelector('.cg-sprite'));
     const options=Array.from(el.querySelectorAll('.cg-moves'),line=>line.textContent);
     return [el.dataset.mon,s.backgroundPosition,s.backgroundImage.startsWith('url("data:image/'),el.dataset.source,options.join(' · '),options];
   }));
   const roster=new Map(recs.map(([mon,,,,moves])=>[mon,moves.split(' · ')]));
   assert.equal(roster.size,recs.length,'Espécie repetida em '+name);
   assert(roster.size>=10,'Poucas opções para '+name);
   total+=roster.size;
   if(['Glaceon','Raichu','Sawsbuck','Beartic','Tangrowth'].includes(name)){
     for(const mon of ['Murkrow','Whimsicott']){
       assert(roster.get(mon)?.includes('Tailwind'),mon+' em '+name);
       assert.equal(await team.locator('[data-mon="'+mon+'"] em').textContent(),'Suporte · Prankster');
     }
   }
   if(name==='Raichu'){
     for(const mon of ['Krookodile','Excadrill','Tyranitar','Garchomp','Rampardos']){
       assert.deepEqual(roster.get(mon),['Earthquake'],mon);
       assert.equal(await team.locator('[data-mon="'+mon+'"] em').textContent(),'Físico');
     }
     assert.deepEqual(roster.get('Flygon'),['Earthquake','Earth Power']);
     assert.deepEqual(await team.locator('[data-mon="Flygon"] > span').allTextContents(),
       ['Físico · Earthquake','Especial · Earth Power']);
     assert(!roster.has('Rhyperior'));
     assert(!roster.has('Zapdos'));
     assert.deepEqual(roster.get('Whimsicott'),['Tailwind','Fake Tears']);
     assert.deepEqual(roster.get('Murkrow'),['Tailwind','Defog']);
     assert.doesNotMatch(await guide.locator('.cg-plan').textContent(),/Gravity|Earthquake|Rock Slide|Sand Stream/);
   }
   for(const [mon,pos,icon,source,moves,options] of recs){
     recommended.add(mon);
     const m=hub.find(e=>e.name===mon);
     assert(m&&icon,mon+' no Raid HUB');
     if(name==='Raichu'&&!['Murkrow','Whimsicott'].includes(mon)){
       assert.notEqual(source,'prepare',mon+' precisa ter os golpes no HUB');
     }
     for(const label of roster.get(mon)){
       const move=dex.moves.get(label.toLowerCase().replace(/[^a-z0-9]/g,''));
       assert(move&&matchesGuide(name,m,move),name+' · '+mon+' · '+label+' fora do guia');
       if(mon==='Murkrow'){
         assert.equal(move.category,'Status',name+' · Murkrow só usa golpes de suporte');
         assert(m.builds.some(b=>b.moves.includes(label)));
       }
     }
     if((mon==='Suicune'&&name==='Beartic')||(mon==='Articuno'&&['Chimecho','Sawsbuck'].includes(name))){
       assert.equal(moves,mon==='Suicune'?'Tailwind':'Haze');
       assert.equal(source,'moves');
       assert.equal(await team.locator('[data-mon="'+mon+'"] em').textContent(),'Suporte');
     }else if(legendary.has(mon)){
       assert.doesNotMatch(moves,/Tailwind|Haze|Reflect|Light Screen|Fake Tears|Defog|Safeguard/);
       assert(!(await team.locator('[data-mon="'+mon+'"]').textContent()).includes('Suporte'));
     }
     assert.equal(pos,(-(m.id%12)*40)+'px '+(-Math.floor(m.id/12)*30)+'px');
     if(source!=='prepare'){
       for(const option of options)assert(m.builds.some(b=>option.split(' · ').every(move=>b.moves.includes(move))),mon+' · '+option);
       const complete=options.every(option=>m.builds.some(b=>b.level&&option.split(' · ').every(move=>b.moves.includes(move))));
       assert.equal(source,complete?'hub':'moves',mon+' · origem da recomendação');
     }
     if(name==='Chimecho'&&m.types.includes('Sombrio')&&mon!=='Murkrow')assert(moves.includes('Sucker Punch'));
   }
   if(name==='Stantler'){
     for(const mon of ['Slowbro','Smeargle','Mawile'])assert.match(await team.locator('[data-mon="'+mon+'"] em').textContent(),/Iron Ball/);
     assert.deepEqual(roster.get('Gallade'),['Close Combat','Sacred Sword']);
   }
   if(name==='Chimecho'){
     assert.deepEqual(roster.get('Murkrow'),['Haze']);
     assert.equal(await team.locator('[data-mon="Murkrow"] em').textContent(),'Suporte · Prankster');
     assert.match(await guide.locator('.cg-alert').textContent(),/Murkrow entra apenas como suporte com Haze/);
     assert.deepEqual(roster.get('Zoroark'),['Assurance','Sucker Punch']);
   }
   if(name==='Beartic')assert.deepEqual(roster.get('Suicune'),['Tailwind']);
   if(name==='Tangrowth'){
     assert.equal(await info.locator('.christmas-stars i').count(),4);
     const turns=await guide.locator('dd').allTextContents();
     assert.match(turns[0],/Tailwind.*Incinerate/);
     assert.match(turns[1],/Fogo/);
     assert.match(turns[2],/Fogo.*Heal Block.*inverter.*40% de HP/);
     assert.match(turns[3],/ainda não houve inversão.*Pokémon de Fogo.*Se já houve.*Planta ou Terra/);
     assert.match(turns[4],/Tailwind.*Heal Block se necessário.*Planta ou Terra/);
     assert.match(turns[5],/Planta ou Terra/);
     assert.match(await guide.locator('.cg-plan').textContent(),/Elimine Cherrim.*Heal Pulse.*Sem Cherrim.*alvo único.*Tangrowth.*Exeggutor.*Explosion/);
     assert.deepEqual(roster.get('Smeargle'),['Heal Block']);
     assert.deepEqual(roster.get('Volcarona'),['Incinerate','Fiery Dance','Flamethrower']);
     assert.deepEqual(roster.get('Roserade'),['Leaf Storm']);
     assert.deepEqual(roster.get('Serperior'),['Leaf Storm']);
     assert.deepEqual(roster.get('Nidoking'),['Earth Power']);
     assert.equal(roster.size,14);
     assert.equal(await team.locator('[data-source="prepare"]').count(),0);
     assert(await team.locator('.cg-help').evaluate(el=>el.hidden));
     assert.equal(await team.locator('[data-mon="Volcarona"] small').textContent(),'Set do HUB');
     assert.equal(await team.locator('[data-mon="Serperior"] small').textContent(),'Golpes do HUB');
     const volcarona=hub.find(m=>m.name==='Volcarona').builds;
     assert.deepEqual(volcarona[0].moves,['Bug Buzz','Overheat','Incinerate','Fiery Dance']);
     assert.deepEqual(volcarona.find(b=>b.label==='Tangrowth')?.moves,roster.get('Volcarona'));
     const serperior=hub.find(m=>m.name==='Serperior').builds;
     assert(serperior.some(b=>b.role==='Especial'&&b.moves.includes('Leaf Storm')));
     assert(serperior.some(b=>b.role==='Suporte'&&b.moves.includes('Glare')));
   }
   if(name==='Clefable'){
     const attack='Ataque do tipo Lutador.',block='Heal Block + ataque do tipo Lutador.';
     assert.deepEqual(await guide.locator('dd').allTextContents(),
       [block,attack,block,attack,attack+' Heal Block só se necessário.']);
     assert.match(await guide.locator('.cg-plan').textContent(),/Heal Block.*turnos 1 e 3.*turno 5 apenas se necessário/);
     assert.deepEqual([...roster.keys()],['Smeargle','Sableye','Primeape','Lucario','Gallade','Medicham','Mienshao','Heracross','Infernape','Machamp','Poliwrath']);
     for(const [mon,moves] of roster){
       const support=mon==='Smeargle'||mon==='Sableye';
       assert.deepEqual(moves,support?['Heal Block']:mon==='Gallade'?['Close Combat','Sacred Sword']:['Close Combat'],mon);
       assert.equal(await team.locator('[data-mon="'+mon+'"] em').textContent(),support?'Suporte':'Físico');
     }
     assert.equal(await team.locator('[data-source="prepare"]').count(),0);
   }
   if(name==='Chimecho'||name==='Sawsbuck')assert.deepEqual(roster.get('Articuno'),['Haze']);
   if(name==='Glaceon'){
     assert(!roster.has('Suicune'));
     assert.deepEqual(roster.get('Aerodactyl'),['Rock Slide']);
     assert.match(await guide.locator('.cg-alert').textContent(),/Rock Slide.*Glaceon e Flareon ao mesmo tempo/);
   }
   if(name==='Sawsbuck')assert(!recs.some(r=>r[4].includes('Blizzard')));
   if(['Glaceon','Clefable','Tangrowth'].includes(name)){
     for(const [width,height] of [[200,130],[318,244],[864,764]]){
       await page.setViewportSize({width,height});
       assert(await guide.locator('.cg-content').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Notas de '+name+' em '+width);
       if(width<=318)await activate(guide.locator('.cg-tabs button').last());
       await team.waitFor();
       assert(await info.evaluate(el=>[el,...el.querySelectorAll('.cg-content,li')].every(n=>n.scrollWidth<=n.clientWidth+1)),'Largura da ficha '+width);
       if(width<=318)await activate(guide.locator('.cg-tabs button').first());
     }
     await page.setViewportSize({width:464,height:915});
   }
   await activate(info.locator('form button'));await info.waitFor({state:'hidden'});
 }
 for(const mon of ['Typhlosion','Charizard','Ninetales','Suicune','Entei','Raikou','Moltres','Flygon','Garchomp','Smeargle','Camerupt','Rapidash'])assert(recommended.has(mon),mon);
 console.log('Natal · '+checks.length+' guias, marcos de HP, turnos, sprites e '+total+' recomendações do Raid HUB');
 await testSalamence(page,grid,info,activate);
 await testGardevoir(page,grid,info,activate);
 await testTogekiss(page,grid,info,activate);
 await testVanilluxe(page,grid,info,activate);
 await activate(grid.locator('[data-raid="Suicune Alfa"]'));
 await testSuicune(page,info,activate);
 await page.setViewportSize({width:318,height:244});
 if(overlay){
   await activate(field);
   for(const key of ['J','I','R','OK'])await activate(panel.locator('[data-key="'+key+'"]'));
 }else await field.fill('JIR');
 const pair=grid.locator('button:visible');
 assert.deepEqual(await pair.locator('b').allTextContents(),['Jirachi','Jirachi']);
 for(const i of [0,1]){
   await activate(pair.nth(i));await info.waitFor();
   assert.equal(await info.locator('b').textContent(),'Jirachi');
   assert.equal(await info.locator('.christmas-stars i').count(),4+i);
   assert(await guide.isHidden());
   assert(await info.locator('#pg-suicune').isHidden());
   if(i===0)await testJirachiFour(page,info,activate);
   else{
     assert(await info.locator('#pg-raid-steps').isHidden());
     assert(await info.locator('#pg-christmas-pending').isVisible());
   }
   if(i)await activate(info.locator('form button'));else await page.keyboard.press('Escape');
   await info.waitFor({state:'hidden'});
   assert.equal(await pair.count(),2);
 }
 if(!overlay){
   await field.fill('zzz');await panel.locator('[role=status]').waitFor();
   await field.fill('clefa');await field.press('Enter');await info.waitFor();
   assert.equal(await info.locator('b').textContent(),'Clefable');
   assert(await guide.isVisible());
   assert.equal(await guide.locator('dt').count(),5);
   await activate(info.locator('form button'));
 }
 await activate(panel.locator('[data-clear]'));
 assert.equal(await field.inputValue(),'');
 assert.equal(await pair.first().locator('b').textContent(),'Glaceon');
 await activate(panel.locator('#pg-christmas-back'));
 console.log('Natal · '+names.length+' raids, três colunas, busca e dificuldades em '+dimensions.length+' tamanhos');
}

async function testSuicuneHub(page,at,stock){
 const {teams}=JSON.parse(await page.locator('#pg-suicune-data').textContent());
 const entries=stock.filter(m=>m.builds.some(b=>b.player));
 assert.equal(entries.length,12);
 assert.equal(entries.flatMap(m=>m.builds.filter(b=>b.player)).length,25);
 assert.deepEqual(entries.find(m=>m.name==='Shaymin-Sky').types,['Planta','Voador']);
 assert.deepEqual(entries.find(m=>m.name==='Vileplume').types,['Planta','Veneno']);
 const filter=p=>at('[data-squad="'+p+'"]');
 await page.setViewportSize({width:478,height:1240});
 for(const [i,team] of teams.entries()){
   await filter(i+1).click();
   assert.equal(await at('article').count(),6);
   const cards=await at('article').evaluateAll(els=>els.map(el=>({
     names:Array.from(el.querySelectorAll('h2'),n=>n.textContent),
     player:el.querySelector('.squad-picks span').textContent,
     slot:el.querySelector('.source dt').textContent,
     nature:el.querySelector('.bar b')?.textContent,
     details:Array.from(el.querySelectorAll('.rows:not(.source) dd'),n=>n.textContent),
     stats:Array.from(el.querySelectorAll('.stats div'),row=>Array.from(row.children).slice(1).map(n=>n.textContent).join('/')),
     moves:Array.from(el.querySelectorAll('.moves li'),n=>n.textContent),
     note:el.querySelector('.squad-note')?.textContent,
     highlight:el.querySelector('.highlight')?.textContent
   })));
   for(const [slot,m] of team.entries()){
     const card=cards[slot];
     assert.deepEqual(card.names.sort(),(m.choices||[m.name]).slice().sort());
     assert.equal(card.player,'P'+(i+1));
     assert.equal(card.slot,'Vaga '+(slot+1));
     assert.deepEqual(card.moves,m.moves);
     assert.equal(card.nature,m.nature);
     assert.deepEqual(card.details,m.choices?[]:[m.ability,m.item]);
     assert.deepEqual(card.stats,m.choices?[]:['HP/Atk/Def/SpA/SpD/Spe',m.iv,m.ev]);
     assert.equal(card.note,m.note);
     assert.equal(card.highlight,m.highlight==='ability'?'Suction Cups':m.highlight==='speIV'?'29':undefined);
   }
   assert(await at('#cards').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 }
 assert(await at('.sprite .sky').evaluate(el=>getComputedStyle(el).backgroundImage.startsWith('url("data:image/png')));
 await filter(0).click();
 assert.equal(await at('article').count(),12);
 const zapdos=at('article[aria-label="Zapdos"]');
 assert.deepEqual(await zapdos.locator('.squad-picks button').allTextContents(),['P1','P2','P3','P4']);
 for(const [p,spe] of [[3,'80'],[4,'252'],[1,'252'],[2,'252']]){
   await zapdos.getByRole('button',{name:'Zapdos · Suicune Alfa · P'+p}).click();
   assert.equal(await zapdos.locator('.stats div').last().locator('span').last().textContent(),spe);
   assert.equal(await zapdos.locator('.rows dd').nth(1).textContent(),p===1?'Choice Specs':'Electric Gem');
 }
 await at('[data-type="Fogo"]').click();
 const fox=at('article[aria-label="Ninetales"]');
 while(await fox.isHidden()&&await at('#previous').isVisible()){
   await at('#next').click();
   if((await at('#page').textContent()).startsWith('1 /'))break;
 }
 await fox.locator('.squad-picks button').click();
 assert.deepEqual(await fox.locator('.moves li').allTextContents(),['Captivate']);
 await fox.locator('.modes button').first().click();
 assert.deepEqual(await fox.locator('.moves li').allTextContents(),['Incinerate','Flamethrower','Overheat','Fire Blast']);
 await at('[data-type="Todos"]').click();
 console.log('Raid HUB · Suicune Alfa, 23 builds e duas alternativas em quatro equipes');
}

export async function testRaidHub(page,dimensions,overlay){
 const raid=page.locator('#pg-raids'),panel=page.locator('#pg-raids-panel');
 const catalog=page.locator('#pg-raid-catalog'),seasonal=page.locator('#pg-seasonal-raids');
 const christmas=page.locator('#pg-christmas-raids'),back=page.locator('#pg-homeback');
 const activate=button=>overlay?button.tap():button.click();
 async function checkTiles(count){
   // Medir as posições de repouso, sem a elevação de 3 px no hover.
   await page.mouse.move(0,0);
   await page.locator('.pg-menu').evaluate(menu=>Promise.all(menu.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{}))));
   for(const [width,height] of dimensions){
     await page.setViewportSize({width,height});
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     const valid=await page.locator('.pg-raid-tile:visible').evaluateAll((tiles,count)=>{
       const rect=el=>el.getBoundingClientRect();
       const boxes=tiles.map(rect);
       const inView=b=>b.left>=-1&&b.top>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1;
       return boxes.length===count&&boxes.every((b,i)=>{
         const img=tiles[i].querySelector('img'),label=tiles[i].querySelector('span');
         const t=rect(label);
         return inView(b)&&Math.abs(b.width-b.height)<1&&img.naturalWidth>0&&img.src.startsWith('data:image/')
           &&rect(img).height>0&&label.scrollWidth<=label.clientWidth+1&&t.bottom<=b.bottom+1
           &&t.left>=b.left-1&&t.right<=b.right+1
           &&(!i||(Math.abs(boxes[0].top-b.top)<1&&boxes[0].right<b.left&&Math.abs(boxes[0].width-b.width)<1));
       })&&inView(rect(document.getElementById('pg-homeback')))
         &&document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth+1;
     },count);
     assert(valid,'Raid HUB · '+count+' botão(ões) em '+width+' × '+height);
   }
 }
 const at=s=>panel.locator(s);
 await page.setViewportSize({width:464,height:915});
 const actual=await page.locator('#pg-raids-data').textContent();
 await activate(raid);await catalog.waitFor();
 assert.deepEqual(await page.locator('#pg-raid-choices span').allTextContents(),['Pokémons e Itens','Raids Seazonais']);
 assert(await panel.isHidden());
 await checkTiles(2);
 await activate(seasonal);await christmas.waitFor();
 assert.equal(await christmas.textContent().then(s=>s.trim()),'Raids de Natal');
 await checkTiles(1);
 await page.setViewportSize({width:464,height:915});
 await activate(christmas);await testChristmas(page,dimensions,overlay);
 await christmas.waitFor();
 assert(await christmas.evaluate(el=>document.activeElement===el));
 await page.setViewportSize({width:464,height:915});
 await page.keyboard.press('Escape');await seasonal.waitFor();
 assert(await seasonal.evaluate(el=>document.activeElement===el));
 if(overlay)await page.locator('#pg-raids-data').evaluate((el,data)=>el.textContent=JSON.stringify(data),fixture());
 await activate(catalog);
 await at('#back').waitFor();
 assert(await page.locator('#pg-home').isHidden());
 assert.equal(await at('[data-type]').count(),18);
 const types=await at('[data-type]').allTextContents();
 assert.deepEqual(types,['Todos','Fogo','Água','Planta','Inseto','Voador','Dragão','Gelo','Lutador','Fantasma','Veneno','Psíquico','Elétrico','Normal','Pedra','Aço','Terra','Sombrio']);
 if(!overlay){
   const stock=JSON.parse(actual);
   assert.equal(new Set(stock.map(m=>m.name)).size,stock.length);
   for(const m of stock)assert(m.types.length&&m.types.every(t=>types.includes(t)));
   for(const type of types){
     const t=at('[data-type="'+type+'"]');await t.click();
     assert.equal(await t.getAttribute('aria-pressed'),'true');
     const group=stock.filter(m=>type==='Todos'||m.types.includes(type));
     assert.deepEqual(await at('article h2').allTextContents(),group.map(m=>m.name),type);
     assert.equal(await at('#empty').isVisible(),group.length===0);
   }
   await at('[data-type="Todos"]').click();
   if(stock.length>0&&stock.length<=6){
     assert.equal(await at('article:visible').count(),stock.length);
     assert(await panel.evaluate(el=>el.scrollHeight<=el.clientHeight+1));
   }
   for(const [i,mon] of stock.entries()){
     const card=at('article').nth(i),build=mon.builds[0];
     assert.deepEqual(await card.locator('.types span').allTextContents(),mon.types);
     assert.deepEqual(await card.locator('.moves li').allTextContents(),build.moves);
     if(build.player)assert.equal(await card.locator('.squad-picks strong').textContent(),build.guide);
     else if(build.guide)assert.equal(await card.locator('.source dd').textContent(),build.guide);
     assert.doesNotMatch(await card.textContent(),/undefined|null|NaN/);
     if(!build.moves.length)assert.equal(await card.locator('.pending').count(),1);
     if(!build.ivs||[...build.ivs,...build.evs].every(v=>v===null)){
       assert.equal(await card.locator('.stats').count(),0);
       continue;
     }
     const cell=x=>String(x??'—');
     assert.deepEqual(await card.locator('.stats div').nth(1).locator('span').allTextContents(),['IVs',...build.ivs.map(cell)]);
     assert.deepEqual(await card.locator('.stats div').nth(2).locator('span').allTextContents(),['EVs',...build.evs.map(cell)]);
   }
   console.log('Raid HUB · catálogo conferido em Todos e nas 17 tipagens · '+stock.length+' Pokémon');
   await testSuicuneHub(page,at,stock);
 }
 if(overlay){
   const visible=at('article:visible');
   assert.equal(await visible.count(),6);
   assert(await panel.evaluate(el=>el.scrollHeight<=el.clientHeight+1));
   await at('#next').click();assert.equal(await visible.count(),1);
   await at('#previous').click();
   await at('[data-type="Lutador"]').click();assert.equal(await visible.count(),1);
   assert.match(await visible.innerText(),/Close Combat/);
   assert(await at('.sprite span').evaluate(el=>getComputedStyle(el).backgroundImage.startsWith('url(')));
   await at('[data-pick="1"]').click();
   assert.match(await visible.innerText(),/Modest/);assert.match(await visible.innerText(),/Grass Knot/);
   await at('[data-type="Aço"]').click();assert(await at('#empty').isVisible());
   await at('#all').click();assert.equal(await visible.count(),6);
   await at('[data-type="Fogo"]').click();assert.match(await visible.first().innerText(),/Modest/);
 }
 for(const [width,height] of dimensions){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
   const bounds=await panel.evaluate(el=>{
     const root=el.shadowRoot;
     const overflow=Array.from(root.querySelectorAll('article:not([hidden]),#filters button')).filter(n=>n.scrollWidth>n.clientWidth+1);
     return [el.scrollWidth<=el.clientWidth+1,overflow.map(x=>x.textContent.slice(0,20))];
   });
   assert.deepEqual(bounds,[true,[]],'Raid HUB '+width+' × '+height+' '+JSON.stringify(bounds));
 }
 await at('#view').click();await at('#items').waitFor();
 assert(await at('#dex').isHidden());
 await at('#view').click();await at('#dex').waitFor();
 await at('#back').click();await catalog.waitFor();
 assert(await catalog.evaluate(el=>document.activeElement===el));
 await catalog.click();await at('#back').waitFor();
 await page.keyboard.press('Escape');await catalog.waitFor();
 await activate(back);await raid.waitFor();
 assert.equal(await page.evaluate(()=>location.hash),'#plantation');
 await activate(raid);await catalog.waitFor();
 await page.goBack();await raid.waitFor();
 assert.equal(await page.evaluate(()=>location.hash),'#plantation');
 console.log('Raid HUB: 18 filtros, '+dimensions.length+' tamanhos, '+(overlay?'configurações e paginação':'catálogo do app'));
}

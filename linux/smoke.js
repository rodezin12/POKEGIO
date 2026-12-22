// Sondagem do guia carregado no WebKitGTK. Somente na compilação de teste.
const q = sel => document.querySelector(sel);
const count = sel => document.querySelectorAll(sel).length;
const visible = sel => q(sel)?.getClientRects().length && !q(sel).disabled;
const has = (sel,str) => q(sel)?.textContent.includes(str);
const check = (ok,why) => { if (!ok) throw Error(why); };
const go = (sel,stage) => {
  if (!visible(sel)) return "WAIT " + sel + " " + location.hash;
  q(sel).click();
  window.phase = stage;
  return "CLICK " + sel;
};
try {
  if (!q('#pg-check')) return 'WAIT ' + document.title + ' ' + (document.body?.innerText || '').slice(0,95);
  switch (window.phase || 0) {
    case 0:
      check(window.isSecureContext && crypto.subtle, 'Origem sem WebCrypto ' + location.origin);
      if (offline) {
        check(localStorage.getItem('pg-current') === '1', 'Progresso ao reiniciar');
        check(localStorage.getItem('linux-test') === 'saved', 'Armazenamento local');
        return go('#pg-calc',20);
      }
      if (!has('#pg-check','Em dia')) return 'WAIT GitHub ' + q('#pg-check').textContent;
      localStorage.setItem('linux-test','saved');
      window.phase = -1;
      const r = indexedDB.open('pokegio-channel-v1',1);
      r.onerror = () => window.phase = -2;
      r.onsuccess = () => {
        window.phase = r.result.objectStoreNames.contains('versions') ? 10 : -2;
        r.result.close();
      };
      return 'PASS GitHub e WebCrypto';
    case -1: return 'WAIT IndexedDB';
    case -2: throw Error('IndexedDB indisponível');
    case 10: return go('#pg-calc',20);
    case 20: {
      const root=q('#damagePanel')?.shadowRoot;
      if(!visible('#damagePanel')||!root) return 'WAIT calculadora';
      const field=id=>root.getElementById(id);
      check(field('damage').textContent==='138 – 164 de 187 HP','Dano contra Metagross');
      check(field('percent').textContent==='73,8% – 87,7%','Porcentagem');
      check(field('sheet').scrollWidth<=field('sheet').clientWidth+1,'Largura da calculadora');
      const button=root.querySelector('.editStats');
      button.click();
      check(button.parentElement.open&&button.offsetHeight>=46,'Atributos');
      field('swap').click();
      check(field('a').value==='Metagross'&&field('d').value==='Garchomp','Inverter');
      field('back').click();
      window.phase=21;
      return 'PASS calculadora WebKit '+(offline?'offline':'online');
    }
    case 21: return go('#pg-eggs',24);
    case 24: {
      const ui=q('#pg-eggs-panel')?.shadowRoot;
      if(!visible('#pg-eggs-panel')||!ui)return 'WAIT Egg Moves';
      check(ui.querySelectorAll('.formula').length===2,'Cadeia de Water Spout');
      check(ui.getElementById('result').textContent.includes('Wailmer'),'Doador de Water Spout');
      ui.getElementById('exit').click();
      window.phase=25;
      return 'PASS Egg Moves WebKit';
    }
    case 25: return go('#pg-next-menu',26);
    case 26: return go('#pg-plantation #pg-berries',22);
    case 22: {
      const farm=q('#pg-berries-panel')?.shadowRoot;
      if(!visible('#pg-berries-panel')||!farm)return 'WAIT plantação';
      const click=action=>farm.querySelector('[data-do="'+action+'"]').click();
      check(farm.querySelectorAll('.berry').length===64,'Catálogo de berries');
      check(!farm.getElementById('needed'),'Sementes ocultas antes da seleção');
      const choose=()=>farm.querySelector('.berry[data-id="leppa"]').click();
      choose();
      check(farm.getElementById('needed').textContent.includes('Very Spicy'),'Receita da Leppa');
      click('previous');click('sim');choose();click('confirm');
      for(let n=1;n<=2;n++){
        check(farm.querySelector('.timer').textContent==='08:00:00','Rega '+n);
        click('jump');click('water');
      }
      click('jump');
      check(farm.querySelector('.lotbox').textContent.includes('Colha o mais rápido possível para não ter perda de produção!'),'Aviso de colheita');
      click('sim');click('home');
      window.phase=23;
      return 'PASS Plantação de Berries WebKit '+(offline?'offline':'online');
    }
    case 23: return go('#pg-prev-menu',27);
    case 27: return go('#pg-gym',1);
    case 1: return go('#pg-dance',2);
    case 2:
      if (!visible('#pg-star [data-start]')) return 'WAIT time';
      check(count('#pg-star .gs-moves > *') === 4, 'Caixa de golpes');
      return go('#pg-star [data-start]',3);
    case 3:
      if (!visible('#pg-guide')) return 'WAIT ginásios';
      check(count('#tabs button') === 33 && count('#dock button') === 3, 'Abas ou rodapé');
      if (offline) {
        check(has('#routePos','2 de 33'), 'Retomar sem internet');
        return 'OK retomada offline no 2º ginásio';
      }
      check(has('#routePos','1 de 33') && count('#rngPlans [data-rng]') === 4, 'Mahogany');
      return go('#rngPlans [data-rng="1"]', 4);
    case 4:
      check(has('#rngPanel','Incinerate') && has('.rngName','Mamoswine'), 'RNG de Mamoswine');
      return go('#rngBack',5);
    case 5: return go('#rngPlans [data-rng="2"]',6);
    case 6:
      check(has('#rngPanel','X. SpA'), 'Walrein ou Glalie');
      return go('#mapSwitch',7);
    case 7:
      check(q('#routeZoom').open, 'Mapa aberto');
      return go('#closeZoom',8);
    case 8:
      check(has('#rngPanel','X. SpA'), 'Preservar escolha');
      return go('#next',9);
    case 9:
      check(has('#routePos','2 de 33'), 'Próximo');
      return go('#prev',11);
    case 11:
      check(has('#routePos','1 de 33'), 'Anterior');
      return go('#next',12);
    case 12:
      location.hash='home';
      window.phase = 13;
      return 'COMPACT Red';
    case 13:
      if (innerWidth > 380) return 'WAIT resize';
      return go('#pg-red',14);
    case 14: return go('#pg-red-card',15);
    case 15:
      if (!visible('#pgc')) return 'WAIT Colored';
      check(has('#pgc [data-count]', 'Aberturas') && count('#pgc [data-lead]') === 14, 'Aberturas');
      q('#pgc [data-lead="Pikachu"]').click();
      window.phase = 16;
      return 'CLICK Pikachu';
    case 16:
      check(q('#pgc [data-region="5"]'), 'Regiões do Red');
      location.hash='home';
      window.phase = 17;
      return 'HOME';
    case 17: return 'OK 33 ginásios, RNGs, mapa, navegação, 14 aberturas e janela compacta';
  }
} catch (err) {
  return 'ERROR fase ' + window.phase + ' ' + err.message;
}

/* =========================================================================
   JOGO · JEVÓRTICE — o módulo que administra o jogo da JeV

   O jogo em si mora em 66_jogo_motor.js (window.JVX). Aqui fica a gestão:
     · Painel      — versão, catálogo, o que falta e atalho para jogar
     · Criaturas   — a ficha de cada espécie, desenhada pelo próprio jogo
     · Ilhas       — o mundo, ilha por ilha
     · Itens       — itens, trabalhos do Refúgio e visuais da loja
     · Roadmap     — o que entra em cada versão (editável)
     · Dinheiro    — onde o jogo vai ganhar dinheiro e quanto já entrou
     · Jogar       — abre o jogo em tela cheia, aqui dentro do JeV

   O jogo é ORIGINAL: nenhum nome, golpe, personagem ou visual de outra
   franquia. Dados editáveis ficam em CFG.jogo (sincroniza com a nuvem junto
   com a configuração, sem tabela nova — DB_VERSION igual).
   Mora fora de UNIDADES, como Escritório, Software, Day-Trade e Meta.
   ========================================================================= */
const JOGO = {
  id:'jogo', pg:'jogo', nome:'Jogo · JeVórtice', curto:'JeVórtice',
  ic:'ti-sparkles', cor:'#5F3DC4', bg:'#EFEAFE',
  desc:'O jogo de criaturas da JeV: catálogo, roadmap e dinheiro',
  tabs:[['jogo','JeVórtice','ti-sparkles']]
};
const JOGO_ABAS = [['painel','Painel','ti-layout-grid'],['criaturas','Criaturas','ti-star'],['ilhas','Ilhas','ti-map-2'],
  ['itens','Itens','ti-package'],['roadmap','Roadmap','ti-route'],['dinheiro','Dinheiro','ti-coin'],['jogar','Jogar','ti-player-play']];
let JOGO_ABA = 'painel';
let JOGO_RODANDO = null;

const JOGO_ROADMAP_PADRAO = [
  { v:'0.1', t:'Ilha Brasa-Viva: andar, lutar, capturar, evoluir, Refúgio e chefe', s:'feito' },
  { v:'0.1', t:'Loja de visuais (gemas) e prêmio por anúncio em modo teste', s:'feito' },
  { v:'0.2', t:'Arte de verdade das criaturas e do herói (gerada e revisada)', s:'afazer' },
  { v:'0.2', t:'Músicas e sons próprios', s:'afazer' },
  { v:'0.2', t:'Subir no CrazyGames (SDK de anúncios ligado)', s:'afazer' },
  { v:'0.3', t:'Arquipélago da Névoa + 6 criaturas novas', s:'afazer' },
  { v:'0.3', t:'Tripulação humana recrutável e barco voador', s:'afazer' },
  { v:'0.4', t:'Clã rival Garras de Cinza e passe de temporada', s:'afazer' },
  { v:'1.0', t:'Site próprio do jogo com conta, salvamento na nuvem e loja', s:'afazer' }
];
const JOGO_CANAIS = [
  { id:'crazygames', n:'CrazyGames', d:'Portal grande de jogos de navegador. Paga parte da receita dos anúncios. Pede SDK deles no jogo.', url:'https://developer.crazygames.com/' },
  { id:'poki',       n:'Poki',       d:'Portal com muito público jovem. Seleciona os jogos que entram; repassa receita de anúncio.', url:'https://developers.poki.com/' },
  { id:'gamedist',   n:'GameDistribution', d:'Distribui o jogo para centenas de sites ao mesmo tempo e divide a receita.', url:'https://gamedistribution.com/' },
  { id:'site',       n:'Site próprio', d:'Nosso domínio com anúncio que dá prêmio e loja de visuais. Fica com 100%, mas precisa trazer o público.', url:'' },
  { id:'midia',      n:'Divulgação (Mídia)', d:'Shorts do jogo sendo feito, levando gente dos canais para o jogo.', url:'' }
];
const JOGO_STATUS = { afazer:['A fazer','s-nt'], fazendo:['Fazendo','s-pd'], feito:['Feito','s-ok'] };

function jogoDados(){
  if (!CFG.jogo || typeof CFG.jogo !== 'object') CFG.jogo = {};
  const d = CFG.jogo;
  if (!Array.isArray(d.roadmap)) d.roadmap = JOGO_ROADMAP_PADRAO.map(x => ({ ...x }));
  if (!d.canais || typeof d.canais !== 'object') d.canais = {};
  if (!Array.isArray(d.receitas)) d.receitas = [];
  return d;
}
function jogoJVX(){ return (typeof window !== 'undefined' && window.JVX) ? window.JVX : null; }

function jogoCardHub(){
  const u = JOGO, J = jogoJVX(), d = jogoDados();
  const nEsp = J ? Object.keys(J.DADOS.ESPECIES).length : 0;
  const feitos = d.roadmap.filter(r => r.s==='feito').length;
  const rec = d.receitas.reduce((s,r) => s + (Number(r.valor)||0), 0);
  return `<div class="ucard" style="--uc:${u.cor};--ucb:${u.bg}" onclick="go('${u.pg}')">
      <div class="bar"></div>
      <div class="top2"><div class="ico"><i class="ti ${u.ic}"></i></div>
        <div style="flex:1;min-width:0"><h3>${esc(u.curto)}</h3><div class="sub">${esc(u.desc)}</div></div></div>
      <div class="body">
        <div class="kv"><span>Versão do jogo</span><b>${J ? esc(J.DADOS.versao) : '—'}</b></div>
        <div class="kv"><span>Criaturas no catálogo</span><b>${nEsp}</b></div>
        <div class="kv"><span>Roadmap feito</span><b>${feitos} de ${d.roadmap.length}</b></div>
        <div class="foot">
          <div><div class="tt">Receita do jogo</div><div class="res">${moedaK(rec)}</div></div>
          <div class="go">Abrir <i class="ti ti-arrow-right"></i></div></div>
      </div></div>`;
}

function jogoAba(a){ JOGO_ABA = a; jogoRender(); }
async function jogoRender(){
  const root = document.getElementById('jogo-root'); if (!root) return;
  if (JOGO_RODANDO && JOGO_ABA !== 'jogar') jogoFechar();
  const J = jogoJVX();
  let h = `<div class="ph"><div class="ic" style="background:${JOGO.bg};color:${JOGO.cor}"><i class="ti ${JOGO.ic}"></i></div>
    <div><h1>JeVórtice</h1><p>Jogo de navegador da JeV: capturar criaturas, lutar, evoluir e construir o Refúgio</p></div><div class="sp"></div>
    <button class="btn" style="background:${JOGO.cor};color:#fff" onclick="jogoAba('jogar')"><i class="ti ti-player-play"></i>Jogar</button></div>
    <div class="tabs">${JOGO_ABAS.map(([id,n,ic]) => `<div class="tab${JOGO_ABA===id?' on':''}" onclick="jogoAba('${id}')"><i class="ti ${ic}"></i> ${n}</div>`).join('')}</div>`;
  if (!J){ root.innerHTML = h + `<div class="al ae"><i class="ti ti-alert-circle"></i><div>O motor do jogo não carregou (66_jogo_motor.js fora do build).</div></div>`; return; }
  const f = { painel:jogoPainel, criaturas:jogoCriaturas, ilhas:jogoIlhas, itens:jogoItens, roadmap:jogoRoadmap, dinheiro:jogoDinheiro, jogar:jogoJogarHTML }[JOGO_ABA] || jogoPainel;
  root.innerHTML = h + f(J);
  if (JOGO_ABA === 'criaturas') jogoDesenharFichas(J);
  if (JOGO_ABA === 'jogar') jogoAbrir();
}

function jogoKV(r, v){ return `<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid var(--bg3);font-size:13px"><span class="tt">${r}</span><b>${v}</b></div>`; }
function jogoPainel(J){
  const D = J.DADOS, d = jogoDados();
  const base = Object.values(D.ESPECIES).filter(e => e.raro < 4);
  const prox = d.roadmap.filter(r => r.s !== 'feito').slice(0,4);
  const rec = d.receitas.reduce((s,r) => s + (Number(r.valor)||0), 0);
  return `<div class="mgrid">
    <div class="card" style="padding:16px"><div class="sh"><i class="ti ti-info-circle"></i>O jogo</div>
      ${jogoKV('Versão', esc(D.versao))}${jogoKV('Criaturas', base.length + ' + 1 chefe')}${jogoKV('Tipos', Object.keys(D.TIPOS).length)}
      ${jogoKV('Ilhas jogáveis', D.ILHAS.filter(i => i.status==='jogável').length + ' de ' + D.ILHAS.length)}
      <p class="tt" style="font-size:12.5px;line-height:1.55;margin-top:10px">O mundo se partiu no Estilhaço. Sobraram ilhas flutuando sobre um mar de nuvens. O jogador captura criaturas cheias de Brasa com Selos de Âmbar, luta com elas, faz a Fusão de Brasa quando a sincronia enche e monta um Refúgio onde elas trabalham sozinhas.</p></div>
    <div class="card" style="padding:16px"><div class="sh"><i class="ti ti-route"></i>Próximos passos</div>
      ${prox.map(r => jogoKV(esc(r.t), `<span class="st ${JOGO_STATUS[r.s][1]}">${esc(r.v)} · ${JOGO_STATUS[r.s][0]}</span>`)).join('') || '<p class="tt">Tudo feito!</p>'}
      <button class="btn gh" style="margin-top:10px" onclick="jogoAba('roadmap')">Ver roadmap</button></div>
    <div class="card" style="padding:16px"><div class="sh"><i class="ti ti-coin"></i>Dinheiro</div>
      ${jogoKV('Receita registrada', moeda(rec))}
      ${jogoKV('Canais ligados', JOGO_CANAIS.filter(c => d.canais[c.id]==='feito').length + ' de ' + JOGO_CANAIS.length)}
      <p class="tt" style="font-size:12.5px;line-height:1.55;margin-top:10px">Anúncio que dá prêmio, visuais na loja e portais de jogos. Sem caixa surpresa paga (o ECA Digital proíbe para menores) e sem pagar para ganhar.</p>
      <button class="btn gh" onclick="jogoAba('dinheiro')">Abrir</button></div>
  </div>`;
}

function jogoCriaturas(J){
  const D = J.DADOS, vistas = {};
  let h = `<p class="tt" style="font-size:12.5px;margin:0 0 12px">Cada linha é uma família: a criatura e as formas em que ela evolui (Ascensão). As fichas são desenhadas pelo próprio jogo.</p>`;
  for (const [id, e] of Object.entries(D.ESPECIES)){
    if (vistas[id]) continue;
    if (Object.values(D.ESPECIES).some(o => o.evo && o.evo[1] === id)) continue; // não é a primeira da família
    const fam = []; let at = id; while (at){ fam.push(at); vistas[at] = 1; at = D.ESPECIES[at].evo ? D.ESPECIES[at].evo[1] : null; }
    h += `<div class="card" style="padding:14px"><div style="display:flex;gap:14px;flex-wrap:wrap">` + fam.map((k,i) => {
      const x = D.ESPECIES[k], T = D.TIPOS[x.t];
      return `<div style="flex:1;min-width:220px;display:flex;gap:10px">
        <canvas class="jogo-ficha" data-esp="${k}" width="120" height="120" style="width:84px;height:84px;background:${T.cor}14;border-radius:12px;flex:none"></canvas>
        <div style="min-width:0"><b style="font-size:14.5px">${esc(x.n)}</b> <span class="st" style="background:${T.cor}22;color:${T.cor}">${esc(T.n)}</span>
          ${x.raro>=4 ? '<span class="st s-bl">Chefe</span>' : x.raro>=3 ? '<span class="st s-pu">Rara</span>' : ''}
          <div class="tt" style="font-size:12px;margin:3px 0">${esc(x.d)}</div>
          <div style="font-size:11.5px">Vida ${x.hp} · Ataque ${x.atk} · Defesa ${x.def} · Velocidade ${x.vel}</div>
          <div style="font-size:11.5px">Golpe: <b>${esc(x.golpe)}</b>${x.trab ? ' · Refúgio: ' + esc(D.TRABALHOS[x.trab].n) : ''}</div>
          ${x.evo ? `<div style="font-size:11.5px;color:${JOGO.cor}">Evolui no nível ${x.evo[0]} <i class="ti ti-arrow-right"></i></div>` : ''}</div></div>`;
    }).join('') + `</div></div>`;
  }
  return h;
}
function jogoDesenharFichas(J){
  document.querySelectorAll('canvas.jogo-ficha').forEach(c => { const g = c.getContext('2d'); g.clearRect(0,0,c.width,c.height); J.desenharCriatura(g, c.dataset.esp, 62, 66, 30, 0, 1); });
}

function jogoIlhas(J){
  return `<div class="mgrid">` + J.DADOS.ILHAS.map(i => `<div class="card" style="padding:16px">
    <div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:15px">${esc(i.n)}</b><span class="st ${i.status==='jogável'?'s-ok':'s-nt'}">${esc(i.status)}</span></div>
    <p class="tt" style="font-size:12.5px;line-height:1.55">${esc(i.d)}</p>
    ${jogoKV('Níveis', esc(i.nivel))}${jogoKV('Chefe', i.chefe ? esc(J.DADOS.ESPECIES[i.chefe].n) : 'a definir')}</div>`).join('') + `</div>`;
}

function jogoItens(J){
  const D = J.DADOS;
  const tab = (tit, linhas) => `<div class="card"><div class="sh" style="padding:14px 14px 0">${tit}</div><div class="bd"><table><tbody>${linhas}</tbody></table></div></div>`;
  return tab('Itens', Object.values(D.ITENS).map(i => `<tr><td><b>${esc(i.n)}</b></td><td>${esc(i.d)}</td><td>${i.receita ? Object.entries(i.receita).map(([k,v]) => v + ' ' + esc(D.ITENS[k].n)).join(' + ') : '—'}</td></tr>`).join(''))
    + tab('Trabalhos no Refúgio', Object.values(D.TRABALHOS).map(t => `<tr><td><b>${esc(t.n)}</b></td><td>${esc(t.d)}</td></tr>`).join(''))
    + tab('Visuais da loja (só aparência)', D.VISUAIS.map(v => `<tr><td><span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${v.cor};vertical-align:middle"></span> <b>${esc(v.n)}</b></td><td>${v.preco ? v.preco + ' gemas' : 'grátis'}</td></tr>`).join(''));
}

function jogoRoadmap(){
  const d = jogoDados();
  return `<div class="card"><div class="bd"><table><thead><tr><th>Versão</th><th>O que entra</th><th>Situação</th><th></th></tr></thead><tbody>
    ${d.roadmap.map((r,i) => `<tr><td><b>${esc(r.v)}</b></td><td>${esc(r.t)}</td>
      <td><select onchange="jogoRoadStatus(${i},this.value)" style="border:1px solid var(--border2);border-radius:8px;padding:5px">${Object.entries(JOGO_STATUS).map(([k,[n]]) => `<option value="${k}"${r.s===k?' selected':''}>${n}</option>`).join('')}</select></td>
      <td><button class="btn gh" style="padding:6px 9px" title="Tirar" onclick="jogoRoadTirar(${i})"><i class="ti ti-trash"></i></button></td></tr>`).join('')}
    </tbody></table></div>
    <div style="display:flex;gap:8px;padding:12px;flex-wrap:wrap;align-items:flex-end">
      <div class="fg" style="width:90px"><label>Versão</label><input id="jogo-rv" value="0.2"></div>
      <div class="fg" style="flex:1;min-width:200px"><label>O que entra</label><input id="jogo-rt" placeholder="Ex.: criatura nova de gelo"></div>
      <button class="btn" onclick="jogoRoadAdd()"><i class="ti ti-plus"></i>Pôr no roadmap</button></div></div>`;
}
async function jogoRoadStatus(i, s){ jogoDados().roadmap[i].s = s; await cfgSalvar(); toast('Roadmap salvo.'); jogoRender(); }
async function jogoRoadTirar(i){ jogoDados().roadmap.splice(i,1); await cfgSalvar(); jogoRender(); }
async function jogoRoadAdd(){
  const v = (document.getElementById('jogo-rv').value||'').trim(), t = (document.getElementById('jogo-rt').value||'').trim();
  if (!v || !t){ toast('Preencha a versão e o que entra.','aw'); return; }
  jogoDados().roadmap.push({ v, t, s:'afazer' }); await cfgSalvar(); toast('Entrou no roadmap.'); jogoRender();
}

function jogoDinheiro(){
  const d = jogoDados(), tot = d.receitas.reduce((s,r) => s + (Number(r.valor)||0), 0);
  return `<div class="al ai"><i class="ti ti-info-circle"></i><div>O jogo ganha com <b>anúncio que dá prêmio</b> (o jogador escolhe assistir), <b>visuais na loja</b> e a parte da receita que os <b>portais</b> repassam. Não há caixa surpresa paga nem item que dá força comprado com dinheiro.</div></div>
    <div class="card"><div class="sh" style="padding:14px 14px 0">Onde o jogo vai estar</div><div class="bd"><table><tbody>
    ${JOGO_CANAIS.map(c => { const s = d.canais[c.id] || 'afazer'; return `<tr><td><b>${esc(c.n)}</b>${c.url ? ` <a href="${esc(c.url)}" target="_blank" rel="noopener" class="tt" style="font-size:11px">abrir</a>` : ''}<div class="tt" style="font-size:12px">${esc(c.d)}</div></td>
      <td style="width:140px"><select onchange="jogoCanal('${c.id}',this.value)" style="border:1px solid var(--border2);border-radius:8px;padding:5px">${Object.entries(JOGO_STATUS).map(([k,[n]]) => `<option value="${k}"${s===k?' selected':''}>${n}</option>`).join('')}</select></td></tr>`; }).join('')}
    </tbody></table></div></div>
    <div class="card"><div class="sh" style="padding:14px 14px 0">Receita do jogo · total ${moeda(tot)}</div><div class="bd"><table><thead><tr><th>Mês</th><th>De onde</th><th>Valor</th><th></th></tr></thead><tbody>
    ${d.receitas.length ? d.receitas.map((r,i) => `<tr><td>${esc(r.mes)}</td><td>${esc(r.canal)}</td><td><b>${moeda(r.valor)}</b></td><td><button class="btn gh" style="padding:6px 9px" onclick="jogoRecTirar(${i})"><i class="ti ti-trash"></i></button></td></tr>`).join('') : '<tr><td colspan="4" class="tt">Nada ainda. Quando o primeiro portal pagar, registre aqui.</td></tr>'}
    </tbody></table></div>
    <div style="display:flex;gap:8px;padding:12px;flex-wrap:wrap;align-items:flex-end">
      <div class="fg" style="width:130px"><label>Mês</label><input id="jogo-rm" type="month" value="${new Date().toISOString().slice(0,7)}"></div>
      <div class="fg" style="width:170px"><label>De onde</label><select id="jogo-rc">${JOGO_CANAIS.filter(c => c.id!=='midia').map(c => `<option>${esc(c.n)}</option>`).join('')}</select></div>
      <div class="fg" style="width:130px"><label>Valor (R$)</label><input id="jogo-rvl" type="number" step="0.01" min="0"></div>
      <button class="btn" onclick="jogoRecAdd()"><i class="ti ti-plus"></i>Registrar</button></div></div>`;
}
async function jogoCanal(id, s){ jogoDados().canais[id] = s; await cfgSalvar(); toast('Salvo.'); }
async function jogoRecAdd(){
  const mes = document.getElementById('jogo-rm').value, canal = document.getElementById('jogo-rc').value, valor = Number(document.getElementById('jogo-rvl').value);
  if (!mes || !(valor > 0)){ toast('Informe o mês e um valor maior que zero.','aw'); return; }
  jogoDados().receitas.push({ mes, canal, valor }); await cfgSalvar(); toast('Receita registrada.'); jogoRender();
}
async function jogoRecTirar(i){ jogoDados().receitas.splice(i,1); await cfgSalvar(); jogoRender(); }

/* ---- Jogar: o jogo roda aqui dentro; anúncio em modo teste ---- */
function jogoJogarHTML(){
  return `<div class="al ai"><i class="ti ti-sparkles"></i><div>Setas ou WASD andam, Espaço ou E faz a ação. O progresso fica salvo neste computador. O anúncio da loja aqui é <b>modo teste</b>: dá o prêmio sem mostrar anúncio.</div></div>
    <div id="jogo-tela" style="position:relative;height:min(72vh,640px);border-radius:14px;overflow:hidden"></div>
    <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
      <button class="btn gh" onclick="jogoTelaCheia()"><i class="ti ti-eye"></i>Tela cheia</button>
      <button class="btn gh" onclick="jogoRecomecar()"><i class="ti ti-refresh"></i>Começar do zero</button></div>`;
}
function jogoAbrir(){
  const el = document.getElementById('jogo-tela'), J = jogoJVX(); if (!el || !J) return;
  if (JOGO_RODANDO) JOGO_RODANDO.parar();
  JOGO_RODANDO = J.iniciar(el, { chave:'jevortice_jev_v1', anuncio:(tipo, pronto) => { toast('Modo teste: anúncio pulado, prêmio entregue.','ai'); pronto(true); } });
}
function jogoFechar(){ if (JOGO_RODANDO){ JOGO_RODANDO.parar(); JOGO_RODANDO = null; } }
function jogoTelaCheia(){ const el = document.getElementById('jogo-tela'); if (el && el.requestFullscreen) el.requestFullscreen(); }
function jogoRecomecar(){ confirmar('Começar do zero', 'Apaga o progresso do jogo salvo neste computador. O catálogo e o roadmap do módulo não mudam.', () => { if (JOGO_RODANDO) JOGO_RODANDO.recomecar(); }); }

/* =========================================================================
   JEVÓRTICE — o jogo (motor + dados)

   Jogo de navegador ORIGINAL da JeV: capturar criaturas, lutar com elas,
   evoluir e construir um Refúgio onde elas trabalham. Nenhum nome, golpe,
   personagem ou visual vem de outra franquia: tudo aqui é nosso.

   Este arquivo roda em dois lugares:
     · dentro do JeV (módulo "Jogo · JeVórtice", botão Jogar)
     · sozinho, em jogo/jevortice/index.html, para subir nos portais
       (CrazyGames, Poki, GameDistribution) e no nosso site.

   Tudo fica dentro de window.JVX para não esbarrar em nada do JeV.
     JVX.DADOS              — tipos, espécies, itens, ilhas (o catálogo)
     JVX.iniciar(el, opc)   — liga o jogo dentro de um elemento
     JVX.desenharCriatura   — desenha uma criatura num canvas (o módulo usa)

   Dinheiro: JVX.iniciar aceita opc.anuncio(tipo, pronto). Nos portais, quem
   chama o anúncio é o SDK do portal; no JeV é modo teste (dá o prêmio direto).
   Não existe caixa surpresa paga: o ECA Digital proíbe para menores.
   ========================================================================= */
(function(){
'use strict';

const TIPOS = {
  fogo:   { n:'Fogo',   cor:'#E8590C', forte:['planta'] },
  planta: { n:'Planta', cor:'#2F9E44', forte:['agua','pedra'] },
  agua:   { n:'Água',   cor:'#1C7ED6', forte:['fogo'] },
  raio:   { n:'Raio',   cor:'#F2B705', forte:['agua'] },
  pedra:  { n:'Pedra',  cor:'#8D6E63', forte:['raio','fogo'] },
  sombra: { n:'Sombra', cor:'#6741D9', forte:['sombra','raio'] }
};

/* cada espécie: tipo, atributos base, trabalho no Refúgio, evolução (nível → próxima) e forma do desenho */
const ESPECIES = {
  fagulho:     { n:'Fagulho',     t:'fogo',   hp:40, atk:12, def:8,  vel:11, trab:'forja',  evo:[7,'brasaurio'],   raro:1, forma:'lagarto', golpe:'Cuspe de Brasa',
                 d:'Lagartinho de fogo, curioso e teimoso. Esquenta a forja do Refúgio.' },
  brasaurio:   { n:'Brasáurio',   t:'fogo',   hp:58, atk:17, def:11, vel:12, trab:'forja',  evo:[14,'vulcandra'],  raro:2, forma:'lagarto', golpe:'Rajada Rubra',
                 d:'Já anda em duas patas. A cauda vira uma tocha quando luta.' },
  vulcandra:   { n:'Vulcandra',   t:'fogo',   hp:78, atk:24, def:15, vel:13, trab:'forja',  evo:null,              raro:3, forma:'lagarto', golpe:'Erupção Coroada',
                 d:'A forma final. Dizem que nasceu do primeiro fogo depois do Estilhaço.' },
  musguinho:   { n:'Musguinho',   t:'planta', hp:46, atk:9,  def:11, vel:8,  trab:'plantar',evo:[7,'musgarao'],    raro:1, forma:'bola',    golpe:'Semente Saltitante',
                 d:'Bolinha de musgo que adora sol. Planta frutas sem ninguém pedir.' },
  musgarao:    { n:'Musgarão',    t:'planta', hp:64, atk:13, def:16, vel:8,  trab:'plantar',evo:[14,'florestrondo'],raro:2, forma:'bola',    golpe:'Cipó Chicote',
                 d:'Cresceu e ficou forte. Carrega uma horta nas costas.' },
  florestrondo:{ n:'Florestrondo',t:'planta', hp:86, atk:19, def:22, vel:9,  trab:'plantar',evo:null,              raro:3, forma:'bola',    golpe:'Raiz Trovejante',
                 d:'Uma floresta que anda. Quando pisa, a ilha inteira sente.' },
  coralim:     { n:'Coralim',     t:'agua',   hp:42, atk:11, def:9,  vel:12, trab:'pescar', evo:[8,'coralhao'],    raro:1, forma:'peixe',   golpe:'Jato de Coral',
                 d:'Peixe voador de coral. Nada no ar como se fosse água.' },
  coralhao:    { n:'Coralhão',    t:'agua',   hp:66, atk:18, def:14, vel:14, trab:'pescar', evo:null,              raro:2, forma:'peixe',   golpe:'Maré Cortante',
                 d:'Recife vivo com nadadeiras afiadas.' },
  trovelho:    { n:'Trovelho',    t:'raio',   hp:36, atk:13, def:7,  vel:17, trab:'minerar',evo:[9,'trovejante'],  raro:1, forma:'coelho',  golpe:'Salto Faísca',
                 d:'Coelho elétrico rapidíssimo. Some antes de você piscar.' },
  trovejante:  { n:'Trovejante',  t:'raio',   hp:58, atk:21, def:11, vel:21, trab:'minerar',evo:null,              raro:2, forma:'coelho',  golpe:'Chifre de Relâmpago',
                 d:'As orelhas viraram para-raios. Corre mais que o trovão.' },
  pedrongo:    { n:'Pedrongo',    t:'pedra',  hp:50, atk:11, def:15, vel:6,  trab:'minerar',evo:[9,'rochedonte'],  raro:1, forma:'tatu',    golpe:'Rolada de Rocha',
                 d:'Tatu de pedra. O melhor minerador do arquipélago.' },
  rochedonte:  { n:'Rochedonte',  t:'pedra',  hp:76, atk:17, def:24, vel:6,  trab:'minerar',evo:null,              raro:2, forma:'tatu',    golpe:'Avalanche',
                 d:'Uma montanha com patas. Cava túneis por diversão.' },
  sombrevo:    { n:'Sombrevo',    t:'sombra', hp:44, atk:15, def:10, vel:16, trab:'vigiar', evo:[12,'sombraluna'], raro:3, forma:'raposa',  golpe:'Garra Sombria',
                 d:'Raposa de sombra. Rara: aparece pouco e foge rápido.' },
  sombraluna:  { n:'Sombraluna',  t:'sombra', hp:66, atk:22, def:14, vel:19, trab:'vigiar', evo:null,              raro:3, forma:'raposa',  golpe:'Eclipse Lunar',
                 d:'Brilha à meia-noite. Quem a vê nunca esquece.' },
  tormentar:   { n:'Tormentar',   t:'raio',   hp:130,atk:22, def:18, vel:14, trab:null,     evo:null,              raro:4, forma:'chefe',   golpe:'Tempestade do Vórtice',
                 d:'Chefe da Ilha Brasa-Viva. Guarda o primeiro fragmento do Vórtice.' }
};

const ITENS = {
  selo:  { n:'Selo de Âmbar', d:'Prende uma criatura enfraquecida. Quanto mais fraca, mais fácil.', receita:{ pedra:2, fibra:1 } },
  fruta: { n:'Fruta-Brasa',   d:'Cura 40% da vida de uma criatura.',                                receita:null },
  pedra: { n:'Pedra',         d:'Material de construção e de selos.',                               receita:null },
  fibra: { n:'Fibra',         d:'Tirada das árvores. Vai nos selos e nas construções.',             receita:null },
  gema:  { n:'Gema do Vórtice', d:'Moeda rara: ganha em conquistas e serve para visuais da loja.',   receita:null }
};

const TRABALHOS = {
  forja:   { n:'Forja',    d:'Transforma 2 pedras e 1 fibra em 1 selo' },
  plantar: { n:'Plantar',  d:'Produz frutas e fibra' },
  pescar:  { n:'Pescar',   d:'Produz frutas' },
  minerar: { n:'Minerar',  d:'Produz pedra' },
  vigiar:  { n:'Vigiar',   d:'Às vezes encontra uma gema' }
};

const ILHAS = [
  { id:'brasaviva', n:'Ilha Brasa-Viva', nivel:'1 a 12', chefe:'tormentar', status:'jogável',
    d:'A primeira ilha. Campos, floresta, praia e um círculo de pedras onde dorme o Tormentar.' },
  { id:'nevoa',     n:'Arquipélago da Névoa', nivel:'12 a 22', chefe:null, status:'planejada',
    d:'Ilhas pequenas ligadas por pontes de cipó. Criaturas de água e sombra.' },
  { id:'forja',     n:'Ilha da Forja Antiga', nivel:'22 a 32', chefe:null, status:'planejada',
    d:'Ruínas de antes do Estilhaço. Clã rival dos Garras de Cinza.' }
];

const VISUAIS = [
  { id:'capa_azul',   n:'Capa Azul-Céu',     cor:'#1C7ED6', preco:0 },
  { id:'capa_brasa',  n:'Capa Brasa',        cor:'#E8590C', preco:5 },
  { id:'capa_jade',   n:'Capa Jade',         cor:'#2F9E44', preco:5 },
  { id:'capa_ouro',   n:'Capa Ouro JeV',     cor:'#D4A017', preco:12 },
  { id:'capa_eclipse',n:'Capa Eclipse',      cor:'#5F3DC4', preco:20 }
];

const DADOS = { TIPOS, ESPECIES, ITENS, TRABALHOS, ILHAS, VISUAIS, versao:'0.1' };

/* ---------------- números ---------------- */
function stats(c){
  const e = ESPECIES[c.esp], L = c.nv;
  return { hp: Math.round(e.hp * (1 + L*0.12) + L*2), atk: Math.round(e.atk * (1 + L*0.1)),
           def: Math.round(e.def * (1 + L*0.1)), vel: Math.round(e.vel * (1 + L*0.08)) };
}
function novaCriatura(esp, nv){ const c = { id: Math.random().toString(36).slice(2,9), esp, nv, xp:0 }; c.hpA = stats(c).hp; return c; }
function multTipo(ta, td){ if (TIPOS[ta].forte.includes(td)) return 1.5; if (TIPOS[td].forte.includes(ta)) return 0.67; return 1; }
function xpPara(nv){ return nv * 20; }

/* ---------------- desenho de criatura (formas simples, cor do tipo) ---------------- */
function desenharCriatura(ctx, esp, x, y, r, t, olhar){
  const e = ESPECIES[esp]; if (!e) return;
  const cor = TIPOS[e.t].cor, est = (e.raro>=3?3:e.raro);
  if (e.raro < 4) r *= 1 + (est-1)*0.14;
  t = t || 0; const pulo = Math.sin(t/220) * r*0.06;
  ctx.save(); ctx.translate(x, y + pulo); if (olhar < 0) ctx.scale(-1,1);
  const esc = (c,a) => { ctx.fillStyle = c; ctx.globalAlpha = a==null?1:a; };
  // sombra no chão
  esc('#000',0.18); ctx.beginPath(); ctx.ellipse(0, r*0.95 - pulo, r*0.8, r*0.18, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  const f = e.forma;
  if (f === 'lagarto'){
    esc(cor); ctx.beginPath(); ctx.ellipse(0, r*0.2, r*0.75, r*0.6, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-r*0.6, r*0.3); ctx.quadraticCurveTo(-r*1.3, r*0.1, -r*1.2, -r*0.4); ctx.lineTo(-r*0.5, r*0.0); ctx.fill();
    esc('#FFD43B'); ctx.beginPath(); ctx.moveTo(-r*1.2,-r*0.4); ctx.lineTo(-r*1.35,-r*0.9-est*r*0.1); ctx.lineTo(-r*1.0,-r*0.55); ctx.fill();
    esc(cor); ctx.beginPath(); ctx.arc(r*0.45, -r*0.3, r*0.48, 0, 7); ctx.fill();
    for (let i=0;i<est;i++){ esc('#FFE066'); ctx.beginPath(); ctx.moveTo(-r*0.3+i*r*0.3, -r*0.35); ctx.lineTo(-r*0.15+i*r*0.3, -r*0.65); ctx.lineTo(i*r*0.3, -r*0.35); ctx.fill(); }
  } else if (f === 'bola'){
    esc(cor); ctx.beginPath(); ctx.arc(0, 0, r*(0.8+est*0.05), 0, 7); ctx.fill();
    esc('#8CE99A'); for (let i=0;i<2+est;i++){ const a = -Math.PI/2 + (i-(1+est)/2)*0.5; ctx.beginPath(); ctx.ellipse(Math.cos(a)*r*0.8, Math.sin(a)*r*0.8, r*0.25, r*0.12, a, 0, 7); ctx.fill(); }
    if (est>=2){ esc('#E64980'); ctx.beginPath(); ctx.arc(r*0.35,-r*0.75,r*0.14,0,7); ctx.fill(); }
  } else if (f === 'peixe'){
    esc(cor); ctx.beginPath(); ctx.ellipse(0, 0, r*0.85, r*0.55, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-r*0.7,0); ctx.lineTo(-r*1.3,-r*0.5); ctx.lineTo(-r*1.3,r*0.5); ctx.fill();
    esc('#FF8787'); for (let i=0;i<1+est;i++){ ctx.beginPath(); ctx.moveTo(-r*0.3+i*r*0.25,-r*0.45); ctx.lineTo(-r*0.2+i*r*0.25,-r*0.95); ctx.lineTo(-r*0.05+i*r*0.25,-r*0.45); ctx.fill(); }
    esc('#A5D8FF',0.8); ctx.beginPath(); ctx.ellipse(0, r*0.25, r*0.5, r*0.18, 0.3, 0, 7); ctx.fill();
  } else if (f === 'coelho'){
    esc(cor); ctx.beginPath(); ctx.ellipse(0, r*0.25, r*0.6, r*0.6, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(r*0.2, -r*0.35, r*0.42, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -r*1.0, r*0.12, r*0.45, -0.25, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(r*0.35, -r*1.0, r*0.12, r*0.45, 0.25, 0, 7); ctx.fill();
    esc('#fff'); ctx.beginPath(); ctx.moveTo(-r*0.7, r*0.2); ctx.lineTo(-r*0.95, r*0.0); ctx.lineTo(-r*0.8, r*0.25); ctx.lineTo(-r*1.05, r*0.4); ctx.lineTo(-r*0.6, r*0.4); ctx.fill();
  } else if (f === 'tatu'){
    esc(cor); ctx.beginPath(); ctx.ellipse(0, r*0.15, r*0.9, r*0.7, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-r*0.9, r*0.1, r*1.8, r*0.35);
    esc('#5D4037'); for (let i=-2;i<=2;i++){ ctx.fillRect(i*r*0.32-2, -r*0.5, 4, r*0.9); }
    esc(cor); ctx.beginPath(); ctx.arc(r*0.85, r*0.15, r*0.35, 0, 7); ctx.fill();
    if (est>=2){ esc('#BCAAA4'); ctx.beginPath(); ctx.moveTo(-r*0.3,-r*0.55); ctx.lineTo(0,-r*1.0); ctx.lineTo(r*0.3,-r*0.55); ctx.fill(); }
  } else if (f === 'raposa'){
    esc(cor); ctx.beginPath(); ctx.ellipse(0, r*0.2, r*0.7, r*0.45, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-r*0.6, r*0.1); ctx.quadraticCurveTo(-r*1.4, -r*0.6, -r*0.9, -r*0.9); ctx.quadraticCurveTo(-r*0.8, -r*0.2, -r*0.3, r*0.2); ctx.fill();
    ctx.beginPath(); ctx.arc(r*0.5, -r*0.25, r*0.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(r*0.25,-r*0.5); ctx.lineTo(r*0.3,-r*1.0); ctx.lineTo(r*0.5,-r*0.6); ctx.fill();
    ctx.beginPath(); ctx.moveTo(r*0.6,-r*0.55); ctx.lineTo(r*0.8,-r*1.0); ctx.lineTo(r*0.85,-r*0.45); ctx.fill();
    esc('#E5DBFF',0.9); ctx.beginPath(); ctx.arc(-r*0.95, -r*0.85, r*0.12, 0, 7); ctx.fill();
  } else { // chefe
    esc('#343A40'); ctx.beginPath(); ctx.ellipse(0, r*0.1, r*1.0, r*0.85, 0, 0, 7); ctx.fill();
    esc(cor); for (let i=0;i<5;i++){ const a = -Math.PI + i*Math.PI/4; ctx.beginPath(); ctx.moveTo(Math.cos(a)*r*0.7, Math.sin(a)*r*0.7); ctx.lineTo(Math.cos(a)*r*1.5, Math.sin(a)*r*1.4); ctx.lineTo(Math.cos(a+0.25)*r*0.8, Math.sin(a+0.25)*r*0.8); ctx.fill(); }
    esc('#495057'); ctx.beginPath(); ctx.arc(r*0.5, -r*0.2, r*0.5, 0, 7); ctx.fill();
  }
  // olhos
  const ox = f==='lagarto'? r*0.55 : f==='coelho'? r*0.3 : f==='raposa'? r*0.6 : f==='tatu'? r*0.95 : f==='chefe'? r*0.6 : r*0.25;
  const oy = f==='lagarto'? -r*0.4 : f==='coelho'? -r*0.4 : f==='raposa'? -r*0.3 : f==='tatu'? r*0.05 : f==='chefe'? -r*0.3 : -r*0.1;
  esc('#fff'); ctx.beginPath(); ctx.arc(ox, oy, r*0.15, 0, 7); ctx.fill();
  esc(f==='chefe' ? '#FFD43B' : '#212529'); ctx.beginPath(); ctx.arc(ox + r*0.04, oy, r*0.08, 0, 7); ctx.fill();
  if (f!=='tatu' && f!=='peixe'){ esc('#fff'); ctx.beginPath(); ctx.arc(ox - r*0.3, oy, r*0.12, 0, 7); ctx.fill(); esc('#212529'); ctx.beginPath(); ctx.arc(ox - r*0.27, oy, r*0.06, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1; ctx.restore();
}

/* ---------------- mapa (mesma ilha sempre: semente fixa) ---------------- */
const TILE = 32, MW = 64, MH = 48;
function rnd(seed){ let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function gerarMapa(){
  const R = rnd(2026), G = [];
  const grade = []; for (let j=0;j<=8;j++){ grade[j]=[]; for (let i=0;i<=8;i++) grade[j][i] = R(); }
  const ruido = (x,y) => { const gx = x/MW*8, gy = y/MH*8, i = Math.floor(gx), j = Math.floor(gy), fx = gx-i, fy = gy-j;
    const s = v => v*v*(3-2*v), a = grade[j][i], b = grade[j][i+1], c = grade[j+1][i], d = grade[j+1][i+1];
    return a + (b-a)*s(fx) + (c-a)*s(fy) + (a-b-c+d)*s(fx)*s(fy); };
  for (let y=0;y<MH;y++){ G[y]=[]; for (let x=0;x<MW;x++){
    const dx = (x-MW/2)/(MW/2), dy = (y-MH/2)/(MH/2), d = Math.sqrt(dx*dx+dy*dy);
    const h = 1 - d + (ruido(x,y)-0.5)*0.55;
    let t = 'agua'; if (h > 0.12) t = 'areia'; if (h > 0.22) t = 'grama'; if (h > 0.55) t = (ruido(MW-1-x, MH-1-y) > 0.42 ? 'mata' : 'rocha');
    G[y][x] = t; } }
  // círculo do chefe ao norte e o Refúgio ao sul
  const cx = MW/2, cy = 11;
  for (let y=cy-3;y<=cy+3;y++) for (let x=cx-3;x<=cx+3;x++){ const dd = Math.hypot(x-cx,y-cy); G[y][x] = dd > 2.6 && dd < 3.5 ? 'rocha' : 'arena'; }
  G[cy+3][cx] = 'arena'; G[cy+3][cx-1] = 'arena';
  for (let y=31;y<=35;y++) for (let x=29;x<=35;x++) G[y][x] = 'grama';
  G[33][32] = 'refugio';
  return G;
}
const ANDAVEL = { grama:1, areia:1, arena:1, refugio:1, mata:1 };
const COR_TILE = { agua:'#3B8ED0', areia:'#F1D9A0', grama:'#7CC36E', mata:'#4E9A45', rocha:'#9E9E9E', arena:'#C9B79C', refugio:'#7CC36E' };

/* ---------------- o jogo ---------------- */
function iniciar(raiz, opc){
  opc = opc || {};
  const CHAVE = opc.chave || 'jevortice_save_v1';
  raiz.innerHTML = '';
  if (getComputedStyle(raiz).position === 'static') raiz.style.position = 'relative';
  raiz.classList.add('jvx');
  const css = document.createElement('style');
  css.textContent = `
  .jvx{background:#0b1d2e;overflow:hidden;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;touch-action:none}
  .jvx canvas{display:block;width:100%;height:100%}
  .jvx .hud{position:absolute;top:8px;left:8px;right:8px;display:flex;gap:6px;flex-wrap:wrap;pointer-events:none}
  .jvx .pill{background:rgba(0,0,0,.55);border-radius:20px;padding:5px 10px;font-size:13px;font-weight:600}
  .jvx .bts{position:absolute;right:10px;bottom:10px;display:grid;grid-template-columns:repeat(2,auto);gap:8px}
  .jvx button{font:inherit;border:0;border-radius:12px;padding:10px 14px;font-weight:700;cursor:pointer;background:#F2B705;color:#1b1b1b;box-shadow:0 3px 0 rgba(0,0,0,.35)}
  .jvx button.sec{background:#2b3e50;color:#fff}
  .jvx button:disabled{opacity:.45;cursor:default}
  .jvx .dpad{position:absolute;left:12px;bottom:12px;display:grid;grid-template-columns:repeat(3,48px);grid-template-rows:repeat(3,48px);gap:4px}
  .jvx .dpad button{padding:0;background:rgba(255,255,255,.18);color:#fff;font-size:20px}
  .jvx .cx{position:absolute;inset:0;background:rgba(4,12,22,.86);display:flex;align-items:center;justify-content:center;padding:14px}
  .jvx .jan{background:#13283d;border-radius:16px;max-width:640px;width:100%;max-height:100%;overflow:auto;padding:18px;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  .jvx h2{margin:0 0 6px;font-size:22px} .jvx p{margin:6px 0;color:#c9d6e2;font-size:14px;line-height:1.45}
  .jvx .lin{display:flex;align-items:center;gap:10px;padding:8px;border-radius:10px;background:#1b3550;margin:6px 0}
  .jvx .lin canvas{width:56px;height:56px;flex:none}
  .jvx .bar{height:8px;border-radius:6px;background:#0b1d2e;overflow:hidden;margin-top:4px}
  .jvx .bar i{display:block;height:100%}
  .jvx .msg{position:absolute;left:50%;top:56px;transform:translateX(-50%);background:rgba(0,0,0,.75);padding:8px 14px;border-radius:10px;font-size:14px;pointer-events:none;transition:opacity .3s;max-width:90%;text-align:center}
  .jvx .batalha{position:absolute;left:0;right:0;bottom:0;padding:10px;background:linear-gradient(transparent,rgba(0,0,0,.8) 25%);display:flex;flex-direction:column;gap:8px}
  .jvx .batalha .acs{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
  .jvx .log{text-align:center;font-size:15px;min-height:22px}
  .jvx .tipo{display:inline-block;font-size:11px;padding:2px 7px;border-radius:8px;font-weight:700}
  `;
  raiz.appendChild(css);
  const cv = document.createElement('canvas'); raiz.appendChild(cv);
  const ctx = cv.getContext('2d');
  const hud = document.createElement('div'); hud.className = 'hud'; raiz.appendChild(hud);
  const msgEl = document.createElement('div'); msgEl.className = 'msg'; msgEl.style.opacity = 0; raiz.appendChild(msgEl);
  const camada = document.createElement('div'); raiz.appendChild(camada);
  const bts = document.createElement('div'); bts.className = 'bts'; raiz.appendChild(bts);
  const toque = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  const dpad = document.createElement('div'); dpad.className = 'dpad'; if (toque) raiz.appendChild(dpad);

  const MAPA = gerarMapa();
  let S = carregar();
  let vivo = true, modo = S ? 'mundo' : 'inicio', luta = null, tMsg = 0;
  const teclas = {};
  let selvagens = [], recursos = [];

  function salvar(){ try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch(e){} }
  function carregar(){ try { const s = JSON.parse(localStorage.getItem(CHAVE)); return s && s.equipe ? s : null; } catch(e){ return null; } }
  function aviso(t){ msgEl.textContent = t; msgEl.style.opacity = 1; tMsg = performance.now() + 2600; }
  function el(html){ const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  function hoje(){ return new Date().toISOString().slice(0,10); }

  function novoJogo(esp){
    S = { x: 32*TILE+16, y: 34*TILE+16, equipe:[novaCriatura(esp,3)], refugio:[], mochila:{ selo:5, fruta:3, pedra:0, fibra:0, gema:0 },
          visual:'capa_azul', visuais:['capa_azul'], vistos:{}, capturados:{}, chefe:false, ultimoTick: Date.now(), anuncios:{ dia:hoje(), n:0 } };
    S.vistos[esp] = S.capturados[esp] = 1;
    salvar(); modo = 'mundo'; fecharJanela(); popular();
    aviso('Bem-vindo à Ilha Brasa-Viva! Ande pela grama para achar criaturas.');
  }

  /* ---- mundo ---- */
  function tileEm(px,py){ const x = Math.floor(px/TILE), y = Math.floor(py/TILE); return (MAPA[y] && MAPA[y][x]) || 'agua'; }
  function nivelZona(y){ return Math.max(2, Math.min(11, Math.round(2 + (34 - y/TILE) * 0.35 + Math.random()*2))); }
  function especieZona(px,py){
    const t = tileEm(px,py), r = Math.random();
    let viz = 'grama'; for (const [dx,dy] of [[3,0],[-3,0],[0,3],[0,-3]]) if (tileEm(px+dx*TILE,py+dy*TILE)==='agua') viz = 'agua';
    if (r < 0.05) return 'sombrevo';
    if (viz === 'agua' || t==='areia') return r < 0.6 ? 'coralim' : 'fagulho';
    if (t === 'mata') return r < 0.65 ? 'musguinho' : 'trovelho';
    if (r < 0.3) return 'pedrongo'; if (r < 0.6) return 'fagulho'; if (r < 0.82) return 'trovelho'; return 'musguinho';
  }
  function popular(){
    selvagens = []; recursos = [];
    const R = rnd(7);
    for (let y=0;y<MH;y++) for (let x=0;x<MW;x++){
      const t = MAPA[y][x];
      if (t==='mata' && R() < 0.18) recursos.push({ x:x*TILE+16, y:y*TILE+16, tipo:'fibra', volta:0 });
      if (t==='grama' && R() < 0.02) recursos.push({ x:x*TILE+16, y:y*TILE+16, tipo:'pedra', volta:0 });
    }
    for (let i=0;i<16;i++) gerarSelvagem();
  }
  function gerarSelvagem(){
    for (let k=0;k<40;k++){
      const x = (2 + Math.random()*(MW-4))*TILE, y = (2 + Math.random()*(MH-4))*TILE, t = tileEm(x,y);
      if (!ANDAVEL[t] || t==='arena' || t==='refugio') continue;
      if (Math.hypot(x-S.x, y-S.y) < 6*TILE) continue;
      const esp = especieZona(x,y);
      selvagens.push({ x, y, esp, nv: nivelZona(y), dx:0, dy:0, muda:0 }); return;
    }
  }
  function perto(t){ return recursos.find(r => r.volta < Date.now() && Math.hypot(r.x-S.x, r.y-S.y) < 30 && (!t || r.tipo===t)); }
  function acao(){
    if (modo !== 'mundo') return;
    const t = tileEm(S.x,S.y);
    if (t === 'refugio') return abrirRefugio();
    const r = perto();
    if (r){ S.mochila[r.tipo] = (S.mochila[r.tipo]||0) + 1 + (Math.random()<0.3?1:0); r.volta = Date.now() + 45000; aviso('+ ' + ITENS[r.tipo].n); salvar(); return; }
    if (t === 'arena' && Math.hypot(S.x - 32*TILE, S.y - 11*TILE) < 2.2*TILE){
      if (S.chefe) return aviso('O Tormentar já foi vencido. A próxima ilha chega na versão 0.2!');
      return comecarLuta({ esp:'tormentar', nv:12, chefe:true });
    }
    aviso('Nada aqui. Árvores dão fibra, pedras dão pedra, a casinha é o Refúgio.');
  }

  /* ---- produção do Refúgio (também conta o tempo fora, até 2 h) ---- */
  function produzir(){
    const agora = Date.now(), passou = Math.min(2*3600e3, agora - (S.ultimoTick||agora));
    const ciclos = Math.floor(passou / 30000); if (ciclos < 1) return 0;
    S.ultimoTick = (S.ultimoTick||agora) + ciclos*30000; if (agora - S.ultimoTick > 30000) S.ultimoTick = agora;
    const m = S.mochila; let feito = 0;
    for (let c=0;c<ciclos;c++) for (const cr of S.refugio){
      const tr = ESPECIES[cr.esp].trab, f = 1 + Math.floor(cr.nv/6);
      if (tr==='minerar'){ m.pedra += f; feito++; }
      else if (tr==='plantar'){ m.fruta += 1; m.fibra += f; feito++; }
      else if (tr==='pescar'){ m.fruta += f; feito++; }
      else if (tr==='forja' && m.pedra>=2 && m.fibra>=1){ m.pedra-=2; m.fibra-=1; m.selo+=1; feito++; }
      else if (tr==='vigiar' && Math.random()<0.15){ m.gema += 1; feito++; }
    }
    if (feito) salvar(); return feito;
  }

  /* ---- janelas ---- */
  function janela(html){ camada.innerHTML = ''; const cx = el(`<div class="cx"><div class="jan">${html}</div></div>`); camada.appendChild(cx); return cx; }
  function fecharJanela(){ camada.innerHTML = ''; if (modo==='janela') modo = 'mundo'; }
  function miniCv(esp, tam){ const c = document.createElement('canvas'); c.width = c.height = tam*2; const g = c.getContext('2d'); desenharCriatura(g, esp, tam, tam*1.05, tam*0.5, 0, 1); return c; }
  function linhaCriatura(c, botoes){
    const e = ESPECIES[c.esp], s = stats(c), T = TIPOS[e.t];
    const d = el(`<div class="lin"><div style="flex:1;min-width:0"><b>${e.n}</b> <span class="tipo" style="background:${T.cor}">${T.n}</span> · nível ${c.nv}
      <div class="bar"><i style="width:${Math.max(0,c.hpA/s.hp*100)}%;background:#51cf66"></i></div>
      <small style="color:#9fb3c8">vida ${Math.max(0,c.hpA)}/${s.hp} · trabalho: ${TRABALHOS[e.trab] ? TRABALHOS[e.trab].n : '—'}</small></div></div>`);
    d.insertBefore(miniCv(c.esp, 28), d.firstChild);
    (botoes||[]).forEach(b => { const bt = el(`<button class="sec">${b[0]}</button>`); bt.onclick = b[1]; d.appendChild(bt); });
    return d;
  }
  function telaInicio(){
    modo = 'inicio';
    const cx = janela(`<h2>JeVórtice</h2><p>O mundo se partiu no Estilhaço. Sobraram ilhas flutuando sobre um mar de nuvens, e criaturas cheias de Brasa.</p>
      <p><b>Escolha sua primeira criatura:</b></p><div id="jvxIni"></div>
      <p style="font-size:12px">Setas ou WASD andam · Espaço ou E faz a ação · no celular use os botões.</p>`);
    const box = cx.querySelector('#jvxIni');
    ['fagulho','musguinho','coralim'].forEach(esp => box.appendChild(linhaCriatura(novaCriatura(esp,3), [['Escolher', () => novoJogo(esp)]])));
  }
  function abrirEquipe(){
    if (modo!=='mundo') return; modo = 'janela';
    const cx = janela(`<h2>Equipe</h2><p>A primeira da lista é quem entra na luta. Até 6 na equipe; as outras ficam no Refúgio.</p><div id="jvxEq"></div>
      <h2 style="margin-top:14px;font-size:17px">Mochila</h2><p id="jvxMo"></p><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px"><button id="jvxF">Fechar</button></div>`);
    const box = cx.querySelector('#jvxEq');
    S.equipe.forEach((c,i) => box.appendChild(linhaCriatura(c, [
      ...(i>0 ? [['Liderar', () => { S.equipe.unshift(S.equipe.splice(i,1)[0]); salvar(); modo='mundo'; abrirEquipe(); }]] : []),
      ...(S.mochila.fruta>0 && c.hpA < stats(c).hp ? [['Fruta', () => { S.mochila.fruta--; c.hpA = Math.min(stats(c).hp, c.hpA + Math.ceil(stats(c).hp*0.4)); salvar(); modo='mundo'; abrirEquipe(); }]] : [])
    ])));
    cx.querySelector('#jvxMo').textContent = Object.entries(S.mochila).map(([k,v]) => ITENS[k].n + ': ' + v).join(' · ');
    cx.querySelector('#jvxF').onclick = fecharJanela;
  }
  function abrirRefugio(){
    modo = 'janela';
    const feito = produzir();
    S.equipe.forEach(c => c.hpA = stats(c).hp); salvar();
    const cx = janela(`<h2>Refúgio</h2><p>Sua equipe descansou e está com a vida cheia.${feito ? ' As criaturas do Refúgio trabalharam enquanto você estava fora.' : ''}
      As criaturas que ficam aqui trabalham sozinhas a cada 30 segundos, inclusive com o jogo fechado (até 2 horas).</p>
      <h2 style="font-size:17px">Na equipe</h2><div id="jvxE"></div><h2 style="font-size:17px">Trabalhando no Refúgio</h2><div id="jvxR"></div>
      <h2 style="font-size:17px">Oficina</h2><p>Selo de Âmbar: 2 pedras + 1 fibra. Você tem ${S.mochila.pedra} pedras e ${S.mochila.fibra} fibras.</p>
      <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:10px"><button id="jvxSelo" class="sec">Fazer selo</button><button id="jvxF">Fechar</button></div>`);
    const E = cx.querySelector('#jvxE'), R = cx.querySelector('#jvxR');
    S.equipe.forEach((c,i) => E.appendChild(linhaCriatura(c, S.equipe.length>1 ? [['Pôr p/ trabalhar', () => { S.refugio.push(S.equipe.splice(i,1)[0]); salvar(); abrirRefugio(); }]] : [])));
    if (!S.refugio.length) R.appendChild(el('<p>Ninguém ainda. Capture criaturas e mande para cá.</p>'));
    S.refugio.forEach((c,i) => R.appendChild(linhaCriatura(c, S.equipe.length<6 ? [['Trazer', () => { S.equipe.push(S.refugio.splice(i,1)[0]); salvar(); abrirRefugio(); }]] : [])));
    const bs = cx.querySelector('#jvxSelo'); bs.disabled = !(S.mochila.pedra>=2 && S.mochila.fibra>=1);
    bs.onclick = () => { S.mochila.pedra-=2; S.mochila.fibra-=1; S.mochila.selo++; salvar(); abrirRefugio(); };
    cx.querySelector('#jvxF').onclick = fecharJanela;
  }
  function abrirLoja(){
    if (modo!=='mundo') return; modo = 'janela';
    if (S.anuncios.dia !== hoje()) S.anuncios = { dia:hoje(), n:0 };
    const resta = 5 - S.anuncios.n;
    const cx = janela(`<h2>Loja</h2><p>Gemas do Vórtice: <b>${S.mochila.gema}</b>. Você ganha gemas vencendo o chefe e completando o catálogo. Visual não dá força: só deixa bonito.</p>
      <div id="jvxV"></div><h2 style="font-size:17px;margin-top:12px">Prêmio por anúncio</h2><p>Assista a um anúncio e ganhe 3 Selos de Âmbar. Restam ${resta} hoje.</p>
      <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:10px"><button id="jvxAd" class="sec">Ver anúncio (+3 selos)</button><button id="jvxF">Fechar</button></div>`);
    const V = cx.querySelector('#jvxV');
    VISUAIS.forEach(v => {
      const tem = S.visuais.includes(v.id), usando = S.visual === v.id;
      const d = el(`<div class="lin"><span style="width:28px;height:28px;border-radius:50%;background:${v.cor};flex:none"></span><div style="flex:1"><b>${v.n}</b><br><small>${v.preco ? v.preco + ' gemas' : 'grátis'}</small></div></div>`);
      const b = el(`<button class="sec">${usando ? 'Usando' : tem ? 'Usar' : 'Comprar'}</button>`);
      b.disabled = usando || (!tem && S.mochila.gema < v.preco);
      b.onclick = () => { if (!tem){ S.mochila.gema -= v.preco; S.visuais.push(v.id); } S.visual = v.id; salvar(); modo='mundo'; abrirLoja(); };
      d.appendChild(b); V.appendChild(d);
    });
    const ad = cx.querySelector('#jvxAd'); ad.disabled = resta <= 0;
    ad.onclick = () => { ad.disabled = true; const pronto = ok => { if (ok){ S.mochila.selo += 3; S.anuncios.n++; salvar(); aviso('+3 Selos de Âmbar!'); } modo='mundo'; abrirLoja(); };
      if (typeof opc.anuncio === 'function') opc.anuncio('premio', pronto); else pronto(true); };
    cx.querySelector('#jvxF').onclick = fecharJanela;
  }

  /* ---- luta por turnos ---- */
  function lider(){ return S.equipe.find(c => c.hpA > 0); }
  function comecarLuta(sv){
    const meu = lider(); if (!meu){ aviso('Sua equipe está sem forças. Volte ao Refúgio.'); return; }
    const inimigo = novaCriatura(sv.esp, sv.nv);
    S.vistos[sv.esp] = 1;
    luta = { meu, ini:inimigo, chefe:!!sv.chefe, ref:sv, brasa:6, sinc:0, fusao:0, log: (sv.chefe ? 'O Tormentar acordou!' : 'Um ' + ESPECIES[sv.esp].n + ' selvagem apareceu!'), trava:false, anim:0 };
    msgEl.style.opacity = 0; tMsg = 0;
    modo = 'luta'; desenharAcoes();
  }
  function dano(at, df, pot, tipo, fus){
    const sa = stats(at), sd = stats(df);
    let d = (pot * sa.atk / Math.max(1, sd.def)) * (0.85 + Math.random()*0.3) + at.nv*0.5;
    d *= tipo ? multTipo(tipo, ESPECIES[df.esp].t) : 1; if (fus) d *= 1.8;
    return Math.max(1, Math.round(d));
  }
  function desenharAcoes(){
    camada.innerHTML = ''; if (!luta) return;
    const L = luta, e = ESPECIES[L.meu.esp];
    const box = el(`<div class="batalha"><div class="log"></div><div class="acs"></div></div>`);
    box.querySelector('.log').textContent = L.log;
    const acs = box.querySelector('.acs');
    const add = (txt, fn, dis, sec) => { const b = el(`<button class="${sec?'sec':''}">${txt}</button>`); b.disabled = !!dis || L.trava; b.onclick = fn; acs.appendChild(b); };
    if (L.fim){ add('Continuar', fimLuta); camada.appendChild(box); return; }
    add('Golpe', () => turno('golpe'));
    add(e.golpe + ' (3 Brasa)', () => turno('especial'), L.brasa < 3 && !L.fusao);
    add(L.fusao ? 'Fusão ativa (' + L.fusao + ')' : 'Fusão de Brasa', () => turno('fusao'), L.sinc < 100 || L.fusao, true);
    if (!L.chefe) add('Selo (' + S.mochila.selo + ')', () => turno('selo'), S.mochila.selo < 1, true);
    add('Fruta (' + S.mochila.fruta + ')', () => turno('fruta'), S.mochila.fruta < 1, true);
    add('Fugir', () => turno('fugir'), L.chefe && false, true);
    camada.appendChild(box);
  }
  function turno(acaoEsc){
    const L = luta; if (!L || L.trava) return;
    const sM = stats(L.meu), sI = stats(L.ini), eM = ESPECIES[L.meu.esp], eI = ESPECIES[L.ini.esp];
    let txt = '';
    if (acaoEsc === 'fugir'){
      if (Math.random() < 0.75){ L.log = 'Você fugiu.'; L.fim = 'fuga'; desenharAcoes(); return; }
      txt = 'Não deu para fugir! ';
    } else if (acaoEsc === 'fruta'){
      S.mochila.fruta--; L.meu.hpA = Math.min(sM.hp, L.meu.hpA + Math.ceil(sM.hp*0.4)); txt = eM.n + ' comeu uma Fruta-Brasa. ';
    } else if (acaoEsc === 'fusao'){
      L.fusao = 3; L.sinc = 0; L.anim = performance.now(); txt = 'FUSÃO DE BRASA! Você e ' + eM.n + ' viraram um só! ';
    } else if (acaoEsc === 'selo'){
      S.mochila.selo--;
      const chance = Math.min(0.95, (1 - L.ini.hpA/sI.hp) * 0.75 + 0.15 - Math.max(0, L.ini.nv - L.meu.nv)*0.03 - (eI.raro>=3 ? 0.12 : 0));
      if (Math.random() < chance){
        const nova = L.ini; nova.hpA = Math.max(1, nova.hpA);
        const primeira = !S.capturados[nova.esp]; S.capturados[nova.esp] = 1;
        if (primeira) S.mochila.gema += 1;
        if (S.equipe.length < 6) S.equipe.push(nova); else S.refugio.push(nova);
        ganharXp(Math.round(nova.nv*6));
        L.log = 'Laço feito! ' + eI.n + ' entrou para o seu bando' + (S.equipe.includes(nova) ? '.' : ' e foi para o Refúgio.') + (primeira ? ' (+1 gema: espécie nova)' : '');
        L.fim = 'captura'; salvar(); desenharAcoes(); return;
      }
      txt = 'O selo quebrou! ';
    } else {
      const esp = acaoEsc === 'especial';
      if (esp && !L.fusao) L.brasa -= 3;
      const d = dano(L.meu, L.ini, esp ? 14 : 8, esp ? eM.t : null, L.fusao > 0);
      L.ini.hpA -= d; L.sinc = Math.min(100, L.sinc + 25);
      const m = esp ? multTipo(eM.t, eI.t) : 1;
      txt = eM.n + ' usou ' + (esp ? eM.golpe : 'Golpe') + ': ' + d + ' de dano' + (m>1 ? ' (foi forte!)' : m<1 ? ' (fraco contra ele)' : '') + '. ';
      L.anim = performance.now();
    }
    if (L.fusao && acaoEsc !== 'fusao') L.fusao--;
    L.brasa = Math.min(10, L.brasa + 1);
    if (L.ini.hpA <= 0){
      L.ini.hpA = 0; const xp = Math.round(L.ini.nv * 12 * (L.chefe ? 3 : 1));
      txt += eI.n + ' caiu! ' + ganharXp(xp);
      if (L.chefe){ S.chefe = true; S.mochila.gema += 10; txt += ' VOCÊ VENCEU O CHEFE DA ILHA! +10 gemas.'; }
      L.log = txt; L.fim = 'vitoria'; salvar(); desenharAcoes(); return;
    }
    // vez do inimigo
    L.trava = true; L.log = txt; desenharAcoes();
    setTimeout(() => {
      if (!luta) return;
      const especial = Math.random() < 0.35;
      const d = dano(L.ini, L.meu, especial ? 14 : 8, especial ? eI.t : null, false);
      L.meu.hpA -= d; L.sinc = Math.min(100, L.sinc + 15);
      let t2 = eI.n + ' usou ' + (especial ? eI.golpe : 'Golpe') + ': ' + d + ' de dano.';
      if (L.meu.hpA <= 0){
        L.meu.hpA = 0; const prox = lider();
        if (prox){ t2 += ' ' + eM.n + ' caiu! ' + ESPECIES[prox.esp].n + ' entra na luta.'; L.meu = prox; L.fusao = 0; }
        else { t2 += ' Sua equipe caiu. Você acorda no Refúgio.'; L.fim = 'derrota'; }
      }
      L.trava = false; L.log = txt + ' ' + t2; salvar(); desenharAcoes();
    }, 750);
  }
  function ganharXp(xp){
    const c = luta.meu; c.xp += xp; let t = '+' + xp + ' XP.';
    while (c.xp >= xpPara(c.nv)){
      c.xp -= xpPara(c.nv); c.nv++; t += ' Subiu para o nível ' + c.nv + '!';
      const ev = ESPECIES[c.esp].evo;
      if (ev && c.nv >= ev[0]){ const antes = ESPECIES[c.esp].n; const p = stats(c).hp; c.esp = ev[1]; c.hpA += stats(c).hp - p; S.vistos[c.esp] = S.capturados[c.esp] = 1; t += ' ASCENSÃO! ' + antes + ' virou ' + ESPECIES[c.esp].n + '!'; }
    }
    return t;
  }
  function fimLuta(){
    const L = luta; luta = null; camada.innerHTML = ''; modo = 'mundo';
    if (L.fim === 'derrota'){ S.x = 32*TILE+16; S.y = 34*TILE+16; S.equipe.forEach(c => c.hpA = stats(c).hp); }
    if (!L.chefe && L.fim !== 'fuga'){ selvagens = selvagens.filter(s => s !== L.ref); gerarSelvagem(); }
    if (L.fim === 'fuga' && L.ref && !L.chefe){ L.ref.x += (L.ref.x - S.x) * 2; L.ref.y += (L.ref.y - S.y) * 2; }
    salvar();
    const vistos = Object.keys(S.capturados).filter(k => k!=='tormentar').length, total = Object.keys(ESPECIES).length - 1;
    if (vistos === total && !S.catalogoOk){ S.catalogoOk = true; S.mochila.gema += 15; aviso('Catálogo completo! +15 gemas.'); salvar(); }
  }

  /* ---- botões e teclado ---- */
  function botoes(){
    bts.innerHTML = '';
    [['Ação', acao, ''], ['Equipe', abrirEquipe, 'sec'], ['Loja', abrirLoja, 'sec']].forEach(([t,f,c]) => { const b = el(`<button class="${c}">${t}</button>`); b.onclick = f; bts.appendChild(b); });
    dpad.innerHTML = '';
    [['',''],['↑','u'],['',''],['←','l'],['',''],['→','r'],['',''],['↓','d'],['','']].forEach(([t,k]) => {
      const b = el(`<button style="${t?'':'visibility:hidden'}">${t}</button>`);
      const on = e => { e.preventDefault(); teclas[k] = true; }, off = e => { e.preventDefault(); teclas[k] = false; };
      b.addEventListener('touchstart', on); b.addEventListener('touchend', off); b.addEventListener('touchcancel', off);
      b.addEventListener('mousedown', on); b.addEventListener('mouseup', off); b.addEventListener('mouseleave', off);
      dpad.appendChild(b);
    });
  }
  const MAPA_T = { ArrowUp:'u', KeyW:'u', ArrowDown:'d', KeyS:'d', ArrowLeft:'l', KeyA:'l', ArrowRight:'r', KeyD:'r' };
  function kd(e){ if (!document.body.contains(raiz)) return; if (MAPA_T[e.code]){ teclas[MAPA_T[e.code]] = true; e.preventDefault(); }
    if ((e.code==='Space' || e.code==='KeyE') && modo==='mundo'){ acao(); e.preventDefault(); } if (e.code==='Escape' && modo==='janela') fecharJanela(); }
  function ku(e){ if (MAPA_T[e.code]) teclas[MAPA_T[e.code]] = false; }
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);

  /* ---- laço principal ---- */
  let ult = performance.now(), anda = 0, olhar = 1;
  function tamanho(){ const r = raiz.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio||1); cv.width = Math.max(320, r.width*d); cv.height = Math.max(240, r.height*d); ctx.setTransform(d,0,0,d,0,0); }
  function passo(t){
    if (!vivo) return;
    const dt = Math.min(50, t - ult); ult = t;
    if (cv.width !== Math.round(Math.max(320, raiz.getBoundingClientRect().width*Math.min(2, window.devicePixelRatio||1)))) tamanho();
    if (tMsg && t > tMsg){ msgEl.style.opacity = 0; tMsg = 0; }
    if (modo === 'mundo' && S) mover(dt, t);
    desenhar(t);
    requestAnimationFrame(passo);
  }
  function mover(dt, t){
    let vx = (teclas.r?1:0) - (teclas.l?1:0), vy = (teclas.d?1:0) - (teclas.u?1:0);
    if (vx || vy){ const n = Math.hypot(vx,vy), v = 0.16*dt; const nx = S.x + vx/n*v, ny = S.y + vy/n*v;
      if (ANDAVEL[tileEm(nx, S.y)]) S.x = nx; if (ANDAVEL[tileEm(S.x, ny)]) S.y = ny; anda += dt; if (vx) olhar = vx; }
    for (const s of selvagens){
      if (t > s.muda){ s.muda = t + 800 + Math.random()*1800; const a = Math.random()*7; s.dx = Math.random()<0.4 ? 0 : Math.cos(a); s.dy = Math.random()<0.4 ? 0 : Math.sin(a); }
      const nx = s.x + s.dx*0.05*dt, ny = s.y + s.dy*0.05*dt;
      if (ANDAVEL[tileEm(nx,ny)] && tileEm(nx,ny)!=='refugio' && tileEm(nx,ny)!=='arena'){ s.x = nx; s.y = ny; } else s.muda = 0;
      if (Math.hypot(s.x-S.x, s.y-S.y) < 26){ comecarLuta(s); return; }
    }
    if (t % 5000 < dt) { if (produzir()) {} }
    if (Math.random() < 0.002) salvar();
  }
  function desenhar(t){
    const W = cv.width / Math.min(2, window.devicePixelRatio||1), H = cv.height / Math.min(2, window.devicePixelRatio||1);
    ctx.fillStyle = '#3B8ED0'; ctx.fillRect(0,0,W,H);
    if (!S){ desenharCriatura(ctx, 'fagulho', W*0.3, H*0.45, 40, t, 1); desenharCriatura(ctx, 'musguinho', W*0.5, H*0.35, 36, t+300, 1); desenharCriatura(ctx, 'coralim', W*0.7, H*0.45, 38, t+600, -1); hudTxt(); return; }
    if (modo === 'luta' && luta) return desenharLuta(W, H, t);
    const cx = Math.max(0, Math.min(MW*TILE - W, S.x - W/2)), cy = Math.max(0, Math.min(MH*TILE - H, S.y - H/2));
    ctx.save(); ctx.translate(-Math.round(cx), -Math.round(cy));
    const x0 = Math.max(0, Math.floor(cx/TILE)), y0 = Math.max(0, Math.floor(cy/TILE)), x1 = Math.min(MW, Math.ceil((cx+W)/TILE)), y1 = Math.min(MH, Math.ceil((cy+H)/TILE));
    for (let y=y0;y<y1;y++) for (let x=x0;x<x1;x++){
      const tl = MAPA[y][x]; ctx.fillStyle = COR_TILE[tl]; ctx.fillRect(x*TILE, y*TILE, TILE+1, TILE+1);
      if (tl==='agua'){ ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x*TILE + ((t/40 + y*7)%TILE), y*TILE+10, 8, 2); }
      if (tl==='mata'){ ctx.fillStyle = '#2B6A2E'; ctx.beginPath(); ctx.arc(x*TILE+16, y*TILE+14, 12, 0, 7); ctx.fill(); }
      if (tl==='rocha'){ ctx.fillStyle = '#757575'; ctx.beginPath(); ctx.moveTo(x*TILE+4,y*TILE+28); ctx.lineTo(x*TILE+16,y*TILE+4); ctx.lineTo(x*TILE+28,y*TILE+28); ctx.fill(); }
      if (tl==='refugio'){ ctx.fillStyle = '#8D5524'; ctx.fillRect(x*TILE+4, y*TILE+12, 24, 18); ctx.fillStyle = '#C0392B'; ctx.beginPath(); ctx.moveTo(x*TILE, y*TILE+14); ctx.lineTo(x*TILE+16, y*TILE-4); ctx.lineTo(x*TILE+32, y*TILE+14); ctx.fill(); }
    }
    const agora = Date.now();
    for (const r of recursos){ if (r.volta > agora || r.x < cx-20 || r.x > cx+W+20 || r.y < cy-20 || r.y > cy+H+20) continue;
      if (r.tipo==='fibra'){ ctx.fillStyle = '#A9E34B'; ctx.beginPath(); ctx.arc(r.x+6, r.y+6, 4, 0, 7); ctx.fill(); }
      else { ctx.fillStyle = '#ADB5BD'; ctx.beginPath(); ctx.arc(r.x, r.y, 7, 0, 7); ctx.fill(); } }
    if (!S.chefe){ desenharCriatura(ctx, 'tormentar', 32*TILE+16, 11*TILE+8, 26, t, 1); }
    for (const s of selvagens){ if (s.x < cx-40 || s.x > cx+W+40 || s.y < cy-40 || s.y > cy+H+40) continue; desenharCriatura(ctx, s.esp, s.x, s.y, 13, t + s.x, s.dx<0?-1:1); }
    // jogador + criatura líder seguindo
    const L = lider(); if (L) desenharCriatura(ctx, L.esp, S.x - olhar*22, S.y + 4, 10, t, olhar);
    const capa = (VISUAIS.find(v => v.id===S.visual) || VISUAIS[0]).cor, b = Math.sin(anda/80)*2;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(S.x, S.y+13, 10, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = capa; ctx.beginPath(); ctx.moveTo(S.x-9, S.y+12); ctx.lineTo(S.x, S.y-6+b); ctx.lineTo(S.x+9, S.y+12); ctx.fill();
    ctx.fillStyle = '#F1C27D'; ctx.beginPath(); ctx.arc(S.x, S.y-9+b, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(S.x, S.y-13+b, 7, Math.PI, 0); ctx.fill();
    ctx.restore();
    // dica de ação
    const tl = tileEm(S.x,S.y); let dica = '';
    if (tl==='refugio') dica = 'Ação: entrar no Refúgio'; else if (perto()) dica = 'Ação: coletar'; else if (tl==='arena' && !S.chefe) dica = 'Ação: desafiar o chefe';
    if (dica){ ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(W/2-90, H-120, 180, 26); ctx.fillStyle = '#fff'; ctx.font = '600 13px system-ui'; ctx.textAlign = 'center'; ctx.fillText(dica, W/2, H-102); ctx.textAlign = 'left'; }
    hudTxt();
  }
  function barra(x,y,w,v,cor){ ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(x,y,w,9); ctx.fillStyle = cor; ctx.fillRect(x,y,w*Math.max(0,Math.min(1,v)),9); }
  function desenharLuta(W, H, t){
    const L = luta, g = ctx.createLinearGradient(0,0,0,H); g.addColorStop(0, L.chefe ? '#2b1f3d' : '#9BD3F5'); g.addColorStop(1, L.chefe ? '#4a3b2a' : '#7CC36E');
    ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
    const r = Math.min(W,H)*0.11, sacode = (performance.now() - L.anim < 250) ? Math.sin(t)*4 : 0;
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(W*0.72, H*0.38+r, r*1.6, r*0.4, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(W*0.28, H*0.62+r, r*1.6, r*0.4, 0, 0, 7); ctx.fill();
    desenharCriatura(ctx, L.ini.esp, W*0.72 + sacode, H*0.38, r*(L.chefe?1.4:1), t, -1);
    if (L.fusao){ ctx.save(); ctx.globalAlpha = 0.35 + Math.sin(t/90)*0.15; ctx.fillStyle = TIPOS[ESPECIES[L.meu.esp].t].cor; ctx.beginPath(); ctx.arc(W*0.28, H*0.62, r*1.7, 0, 7); ctx.fill(); ctx.restore(); }
    desenharCriatura(ctx, L.meu.esp, W*0.28, H*0.62, r*(L.fusao?1.25:1), t, 1);
    const card = (c, x, y, extra) => { const e = ESPECIES[c.esp], s = stats(c);
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x, y, 200, extra ? 64 : 42);
      ctx.fillStyle = '#fff'; ctx.font = '700 14px system-ui'; ctx.fillText(e.n + '  nv ' + c.nv, x+8, y+17);
      ctx.fillStyle = TIPOS[e.t].cor; ctx.fillText(TIPOS[e.t].n, x+150, y+17);
      barra(x+8, y+25, 184, c.hpA/s.hp, '#51cf66');
      if (extra){ ctx.fillStyle = '#ddd'; ctx.font = '11px system-ui'; ctx.fillText('Brasa ' + L.brasa + '/10', x+8, y+50); barra(x+70, y+43, 50, L.brasa/10, '#ff922b');
        ctx.fillText('Sincronia', x+126, y+50); barra(x+128, y+53, 64, L.sinc/100, '#da77f2'); } };
    card(L.ini, 12, 52, false); card(L.meu, Math.max(12, W-212), Math.max(110, H - 190), true);
    hudTxt();
  }
  function hudTxt(){
    if (!S){ hud.innerHTML = ''; return; }
    const m = S.mochila;
    const html = `<span class="pill">Selos ${m.selo}</span><span class="pill">Frutas ${m.fruta}</span><span class="pill">Pedra ${m.pedra}</span><span class="pill">Fibra ${m.fibra}</span><span class="pill">Gemas ${m.gema}</span><span class="pill">Catálogo ${Object.keys(S.capturados).filter(k=>k!=='tormentar').length}/${Object.keys(ESPECIES).length-1}</span>`;
    if (hud.innerHTML !== html) hud.innerHTML = html;
    bts.style.display = dpad.style.display = (modo === 'mundo') ? '' : 'none';
  }

  botoes(); tamanho();
  if (S){ popular(); const f = produzir(); if (f) aviso('Suas criaturas trabalharam no Refúgio enquanto você esteve fora!'); } else telaInicio();
  requestAnimationFrame(passo);

  return {
    parar(){ vivo = false; if (S) salvar(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); raiz.innerHTML = ''; },
    estado(){ return S; },
    selvagens(){ return selvagens; },
    recomecar(){ localStorage.removeItem(CHAVE); S = null; selvagens = []; telaInicio(); }
  };
}

const JVX = { DADOS, iniciar, desenharCriatura, stats, novaCriatura, multTipo, gerarMapa };
if (typeof window !== 'undefined') window.JVX = JVX;
if (typeof module !== 'undefined' && module.exports) module.exports = JVX;
})();

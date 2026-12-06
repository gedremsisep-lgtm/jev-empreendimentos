/* =========================================================================
   PUBLICADOR — abre a plataforma já com o vídeo anexado e o texto escrito

   O que ele faz, em ordem:
     1. abre a página de envio da plataforma numa janela do próprio JeV,
        numa sessão separada e permanente — você entra na sua conta uma
        vez e o login fica salvo para as próximas;
     2. espera o campo de arquivo aparecer e anexa o vídeo nele, do mesmo
        jeito que aconteceria se você tivesse escolhido pelo Windows;
     3. espera a caixa de legenda aparecer e escreve o texto, disparando
        os eventos que a página precisa ouvir para aceitar o que foi
        escrito (senão o site acha que o campo continua vazio);
     4. mostra uma faixa por cima dizendo o que conseguiu e o que não
        conseguiu, e PARA. Nunca clica em publicar.

   O passo 4 é o padrão. Publicar sozinho só acontece quando você liga
   "Postar sozinho" numa conta (aba Contas e postagem): aí, depois de
   anexar e escrever, o JeV clica nos botões da própria rede até publicar,
   e conta o que conseguiu.

   Cada conta tem a sua própria sessão (o seu próprio "navegador"), então
   dá para ter duas contas do TikTok, três do Instagram, e assim por diante,
   cada uma logada uma vez só.
   ========================================================================= */
const { BrowserWindow, session, shell, app } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const PARTICAO = 'persist:jev-publicacao';

/* Navegador "de verdade" aos olhos dos sites: o Google, por exemplo, recusa
   o login quando percebe que é um programa embutido. */
const UA_CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/' + (process.versions.chrome || '130.0.0.0') + ' Safari/537.36';

function particao(conta) {
  const c = String(conta || '').replace(/[^\w-]/g, '').slice(0, 60);
  return c ? 'persist:jev-conta-' + c : PARTICAO;
}
function sessao(conta) {
  const s = session.fromPartition(particao(conta));
  if (!s.__jevUA) { try { s.setUserAgent(UA_CHROME); } catch (e) {} s.__jevUA = true; }
  return s;
}

/* onde entrar em cada rede e qual biscoito prova que a conta está logada */
const LOGIN = {
  tt:   { url:'https://www.tiktok.com/login', dom:'tiktok.com', ck:['sessionid'] },
  yt:   { url:'https://accounts.google.com/ServiceLogin?service=youtube&continue=https%3A%2F%2Fstudio.youtube.com',
          dom:'youtube.com', ck:['SID','__Secure-3PSID','SAPISID'] },
  ig:   { url:'https://www.instagram.com/accounts/login/', dom:'instagram.com', ck:['sessionid'] },
  fb:   { url:'https://www.facebook.com/login', dom:'facebook.com', ck:['c_user'] },
  x:    { url:'https://x.com/i/flow/login', dom:'x.com', ck:['auth_token'] },
  kwai: { url:'https://www.kwai.com/creators', dom:'kwai.com', ck:null },
  pin:  { url:'https://www.pinterest.com/login/', dom:'pinterest.com', ck:['_auth'] }
};
LOGIN.yts = LOGIN.yt;

/* Como achar as coisas em cada página. Nada de nome de classe: os sites
   trocam isso toda semana. Só estrutura, que muda muito mais devagar. */
const PLATAFORMAS = {
  tt:   { nome:'TikTok',           url:'https://www.tiktok.com/tiktokstudio/upload', titulo:false },
  yts:  { nome:'YouTube Shorts',   url:'https://studio.youtube.com/channel/UC/videos/upload', titulo:true },
  yt:   { nome:'YouTube',          url:'https://studio.youtube.com/channel/UC/videos/upload', titulo:true },
  kwai: { nome:'Kwai',             url:'https://www.kwai.com/creators', titulo:false },
  fb:   { nome:'Facebook',         url:'https://business.facebook.com/latest/reels_composer', titulo:false },
  ig:   { nome:'Instagram',        url:'https://www.instagram.com', titulo:false },
  x:    { nome:'X (Twitter)',      url:'https://x.com/compose/post', titulo:false },
  rum:  { nome:'Rumble',           url:'https://rumble.com/upload.php', titulo:true },
  dm:   { nome:'Dailymotion',      url:'https://www.dailymotion.com/upload', titulo:true },
  pin:  { nome:'Pinterest',        url:'https://www.pinterest.com/pin-creation-tool/', titulo:true },
  li:   { nome:'LinkedIn',         url:'https://www.linkedin.com/feed/', titulo:false },
  snap: { nome:'Snapchat',         url:'https://profile.snapchat.com', titulo:false },
  tw:   { nome:'Twitch',           url:'https://dashboard.twitch.tv', titulo:true }
};

const janelas = new Map();

/* Quanto esperar a página montar cada coisa. Os testes baixam isso para
   não ficarem 2 minutos esperando páginas que nunca vão montar nada. */
const ESPERA = Number(process.env.JEV_PUB_ESPERA || 0) || 40000;

/* -------------------------------------------------------------- ajudantes */
function esperar(ms){ return new Promise(r => setTimeout(r, ms)); }

/* Procura, repetidas vezes, até a página montar o elemento. Sites modernos
   demoram para desenhar: perguntar uma vez só quase sempre dá vazio. */
async function aguardar(wc, expressao, ms) {
  const fim = Date.now() + (ms || ESPERA);
  while (Date.now() < fim) {
    try {
      const v = await wc.executeJavaScript(expressao, true);
      if (v) return v;
    } catch (e) { /* a página pode estar navegando; tenta de novo */ }
    await esperar(600);
  }
  return null;
}

/* ------------------------------------------------------- anexar o arquivo */
/* Não dá para "digitar" um caminho num campo de arquivo por JavaScript —
   o navegador proíbe, e ainda bem. O jeito certo é falar com o motor do
   Chromium por baixo (o mesmo canal que as ferramentas de desenvolvedor
   usam) e entregar o arquivo direto ao campo. */
async function anexarArquivo(wc, arquivo) {
  if (!arquivo || !fs.existsSync(arquivo)) return { ok:false, motivo:'arquivo não encontrado' };

  const achou = await aguardar(wc, `(function(){
    var l = document.querySelectorAll('input[type=file]');
    return l.length ? true : false;
  })()`, ESPERA);
  if (!achou) return { ok:false, motivo:'a página não mostrou campo de arquivo' };

  try {
    if (!wc.debugger.isAttached()) wc.debugger.attach('1.3');
  } catch (e) {
    return { ok:false, motivo:'não consegui falar com a página: ' + e.message };
  }

  try {
    const doc = await wc.debugger.sendCommand('DOM.getDocument', { depth: -1, pierce: true });
    const achados = await wc.debugger.sendCommand('DOM.querySelectorAll', {
      nodeId: doc.root.nodeId, selector: 'input[type=file]'
    });
    if (!achados.nodeIds || !achados.nodeIds.length) return { ok:false, motivo:'campo de arquivo sumiu' };

    /* prefere o campo que aceita vídeo; se nenhum declarar, usa o primeiro */
    let alvo = achados.nodeIds[0];
    for (const id of achados.nodeIds) {
      try {
        const a = await wc.debugger.sendCommand('DOM.getAttributes', { nodeId: id });
        const at = a.attributes || [];
        const i = at.indexOf('accept');
        if (i >= 0 && /video|mp4|\*/.test(at[i+1] || '')) { alvo = id; break; }
      } catch (e) {}
    }
    await wc.debugger.sendCommand('DOM.setFileInputFiles', { nodeId: alvo, files: [arquivo] });
    return { ok:true };
  } catch (e) {
    return { ok:false, motivo: e.message };
  } finally {
    try { if (wc.debugger.isAttached()) wc.debugger.detach(); } catch (e) {}
  }
}

/* -------------------------------------------------------- escrever o texto */
/* Escrever em campo de site moderno tem uma pegadinha: mexer no .value na
   mão não avisa o React, e o site continua achando que está vazio. Por isso
   usamos o setter nativo e disparamos os eventos na sequência certa. */
const ESCREVER = `(function(texto, minimo){
  function visivel(el){
    var r = el.getBoundingClientRect();
    var s = getComputedStyle(el);
    return r.width > 60 && r.height > 12 && s.visibility !== 'hidden' && s.display !== 'none';
  }
  function nota(el){
    var n = 0, ml = Number(el.getAttribute('maxlength') || 0);
    if (ml >= minimo) n += 40;
    var ph = ((el.getAttribute('placeholder') || '') + ' ' + (el.getAttribute('aria-label') || '') +
              ' ' + (el.getAttribute('data-placeholder') || '')).toLowerCase();
    if (/legenda|caption|descri|description|texto|say something|escreva|conte/.test(ph)) n += 60;
    if (/t[ií]tulo|title/.test(ph)) n -= 30;
    n += Math.min(20, el.getBoundingClientRect().height / 6);
    return n;
  }
  var cand = [].slice.call(document.querySelectorAll('textarea, div[contenteditable=true], [role=textbox]'))
              .filter(visivel);
  if (!cand.length) return {ok:false, motivo:'nenhuma caixa de texto visível'};
  cand.sort(function(a,b){ return nota(b) - nota(a); });
  var el = cand[0];

  el.focus();
  if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
    var proto = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
    var setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    setter.call(el, texto);
    el.dispatchEvent(new Event('input', {bubbles:true}));
    el.dispatchEvent(new Event('change', {bubbles:true}));
  } else {
    el.dispatchEvent(new InputEvent('beforeinput', {bubbles:true, inputType:'insertText', data:texto}));
    var deu = false;
    try { deu = document.execCommand('insertText', false, texto); } catch(e) {}
    if (!deu || !el.textContent) el.textContent = texto;
    el.dispatchEvent(new InputEvent('input', {bubbles:true, inputType:'insertText', data:texto}));
  }
  var escrito = (el.value !== undefined ? el.value : el.textContent) || '';
  return {ok: escrito.indexOf(texto.slice(0, 20)) >= 0, escrito: escrito.length};
})`;

async function escreverTexto(wc, texto, minimo) {
  if (!texto) return { ok:false, motivo:'sem texto' };
  const pronto = await aguardar(wc, `(function(){
    return document.querySelectorAll('textarea, div[contenteditable=true], [role=textbox]').length > 0;
  })()`, ESPERA);
  if (!pronto) return { ok:false, motivo:'a página não mostrou caixa de legenda' };
  await esperar(1200);
  try {
    const r = await wc.executeJavaScript(
      `(${ESCREVER})(${JSON.stringify(texto)}, ${Number(minimo) || 200})`, true);
    return r || { ok:false, motivo:'sem resposta da página' };
  } catch (e) {
    return { ok:false, motivo: e.message };
  }
}

/* ------------------------------------------------------------- a faixa */
function faixa(wc, dados) {
  const html = JSON.stringify(dados);
  return wc.executeJavaScript(`(function(d){
    var v = document.getElementById('jev-faixa'); if (v) v.remove();
    var f = document.createElement('div');
    f.id = 'jev-faixa';
    f.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483647;' +
      'font:14px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;color:#fff;' +
      'background:' + (d.tudo ? '#137A4B' : '#8A5A00') + ';padding:12px 16px;' +
      'box-shadow:0 -6px 24px rgba(0,0,0,.28);display:flex;gap:14px;align-items:center';
    var t = document.createElement('div'); t.style.flex = '1';
    t.innerHTML = '<b>JeV</b> &nbsp;' + d.recado;
    var b = document.createElement('button');
    b.textContent = 'Colar o texto de novo';
    b.style.cssText = 'background:#fff;color:#0A2531;border:0;border-radius:8px;padding:8px 14px;' +
      'font-weight:700;cursor:pointer';
    b.onclick = function(){ window.__jevColar && window.__jevColar(); };
    var x = document.createElement('button');
    x.textContent = 'Fechar aviso';
    x.style.cssText = 'background:transparent;color:#fff;border:1px solid rgba(255,255,255,.5);' +
      'border-radius:8px;padding:8px 12px;cursor:pointer';
    x.onclick = function(){ f.remove(); };
    f.appendChild(t); f.appendChild(b); f.appendChild(x);
    document.body.appendChild(f);
  })(${html})`, true).catch(() => {});
}

/* ------------------------------------------------------------ a chamada */
function abrirJanela(chave, titulo, conta) {
  let j = janelas.get(chave);
  if (j && !j.isDestroyed()) { j.focus(); return j; }
  const part = particao(conta);
  sessao(conta);
  j = new BrowserWindow({
    width: 1180, height: 860, show: true,
    title: titulo,
    autoHideMenuBar: true,
    webPreferences: { partition: part, contextIsolation: true, nodeIntegration: false, sandbox: false }
  });
  j.webContents.setUserAgent(UA_CHROME);
  janelas.set(chave, j);
  j.on('closed', () => janelas.delete(chave));
  /* link que abre em nova janela continua dentro da mesma sessão */
  j.webContents.setWindowOpenHandler(() => ({
    action: 'allow',
    overrideBrowserWindowOptions: { webPreferences: { partition: part } }
  }));
  return j;
}

/* ------------------------------------------------- publicar sozinho */
/* O roteiro de cliques de cada rede. Procuramos o botão pelo que está
   escrito nele (em português e em inglês), nunca por nome de classe. */
const AVANCAR = ['avançar','next','próximo','seguinte','continuar'];
const ROTEIRO = {
  tt:  [ { seletor:'[data-e2e="post_video_button"]', rotulos:['postar','post','publicar'], final:true } ],
  yt:  [ { radio:'VIDEO_MADE_FOR_KIDS_NOT_MFK', opcional:true },
         { seletor:'#next-button', rotulos:AVANCAR }, { seletor:'#next-button', rotulos:AVANCAR },
         { seletor:'#next-button', rotulos:AVANCAR },
         { radio:'PUBLIC', opcional:true },
         { seletor:'#done-button', rotulos:['publicar','publish','salvar','save'], final:true } ],
  fb:  [ { rotulos:AVANCAR, opcional:true }, { rotulos:AVANCAR, opcional:true },
         { rotulos:['publicar','publish','compartilhar','share','postar'], final:true } ],
  ig:  [ { rotulos:AVANCAR, opcional:true }, { rotulos:AVANCAR, opcional:true },
         { rotulos:['compartilhar','share'], final:true } ],
  padrao: [ { rotulos:['publicar','postar','publish','post','compartilhar','share','enviar'], final:true } ]
};
ROTEIRO.yts = ROTEIRO.yt;

const ACHAR = `(function(p){
  function vis(el){ var r = el.getBoundingClientRect(); var s = getComputedStyle(el);
    return r.width > 6 && r.height > 6 && s.visibility !== 'hidden' && s.display !== 'none'; }
  function des(el){ return !!(el.disabled || el.getAttribute('aria-disabled') === 'true' || el.hasAttribute('disabled') ||
    (el.closest && el.closest('[disabled],[aria-disabled=true]'))); }
  if (document.getElementById('jev-faixa')) document.getElementById('jev-faixa').remove();
  var el = null;
  if (p.radio){ var rr = document.querySelector('[name="' + p.radio + '"]'); if (rr && vis(rr)) el = rr; }
  if (!el && p.seletor){ var l = [].slice.call(document.querySelectorAll(p.seletor)).filter(vis); el = l[l.length-1] || null; }
  if (!el && p.rotulos){
    var c = [].slice.call(document.querySelectorAll('button,[role=button],ytcp-button,tp-yt-paper-button')).filter(vis);
    for (var i = c.length - 1; i >= 0; i--){
      var t = String(c[i].innerText || '').trim().toLowerCase();
      var a = String(c[i].getAttribute('aria-label') || '').trim().toLowerCase();
      if (p.rotulos.indexOf(t) >= 0 || p.rotulos.indexOf(a) >= 0){ el = c[i]; break; }
    }
  }
  if (!el) return null;
  if (des(el)) return { desativado:true };
  el.scrollIntoView({ block:'center' });
  var r = el.getBoundingClientRect();
  return { x: Math.round(r.left + r.width/2), y: Math.round(r.top + r.height/2) };
})`;

const SUCESSO = /(v[ií]deo publicado|publicado com sucesso|postado com sucesso|seu v[ií]deo foi (publicado|postado|enviado|compartilhado)|seu reel foi|reel compartilhado|publica[cç][aã]o compartilhada|your (video|post|reel) (has been|was|is) (published|posted|shared|live)|video published|post shared|reel shared)/i;

/* clique "de gente": o site recebe o mesmo evento de um mouse de verdade */
async function clicarEm(wc, x, y) {
  wc.sendInputEvent({ type:'mouseMove', x, y });
  wc.sendInputEvent({ type:'mouseDown', x, y, button:'left', clickCount:1 });
  await esperar(80);
  wc.sendInputEvent({ type:'mouseUp', x, y, button:'left', clickCount:1 });
}

/* A rede só libera o botão de publicar quando o envio termina; por isso o
   último passo espera bem mais (vídeo grande demora). */
const ESPERA_ENVIO = Number(process.env.JEV_PUB_ENVIO || 0) || 10 * 60 * 1000;

async function clicarPublicar(wc, pid) {
  const roteiro = ROTEIRO[pid] || ROTEIRO.padrao;
  const passos = [];
  let urlAntes = '';
  try { urlAntes = wc.getURL(); } catch (e) {}
  for (const p of roteiro) {
    const limite = Date.now() + (p.final ? ESPERA_ENVIO : (p.opcional ? Math.min(ESPERA, 15000) : ESPERA));
    let feito = false;
    while (Date.now() < limite) {
      let r = null;
      try { r = await wc.executeJavaScript('(' + ACHAR + ')(' + JSON.stringify(p) + ')', true); } catch (e) {}
      if (r && r.x != null) { await clicarEm(wc, r.x, r.y); feito = true; break; }
      await esperar(1500);
    }
    const nome = p.radio ? 'opção ' + p.radio : '"' + (p.rotulos || [p.seletor])[0] + '"';
    passos.push(nome + (feito ? ' ok' : ' não achei'));
    if (!feito && !p.opcional) {
      return { publicou:false, passos, motivo:'não achei o botão ' + nome + ' liberado na página' };
    }
    await esperar(p.final ? 500 : 2500);
  }
  /* confirma de verdade: a rede tem que dizer que publicou, ou sair da tela de envio */
  const fim = Date.now() + 120000;
  while (Date.now() < fim) {
    let v = null;
    try {
      v = await wc.executeJavaScript(`({ t: String(document.body && document.body.innerText || '').slice(0, 30000), u: location.href })`, true);
    } catch (e) {}
    if (v) {
      if (SUCESSO.test(v.t)) return { publicou:true, passos };
      if (pid === 'tt' && urlAntes && /upload/.test(urlAntes) && !/upload/.test(v.u)) return { publicou:true, passos };
    }
    await esperar(2000);
  }
  return { publicou:false, talvez:true, passos, motivo:'cliquei em publicar, mas a rede não mostrou a confirmação — confira na conta' };
}

/* ------------------------------------------------ o Chrome de verdade
   O Google recusa login em janela embutida ("este navegador pode não ser
   seguro"), e o TikTok esconde o "Continuar com o Google" nela. Por isso,
   quando o Chrome (ou o Edge) está instalado, cada conta ganha um PERFIL
   próprio do Chrome, numa pasta do JeV:
     - para ENTRAR, o JeV abre esse perfil como um Chrome comum, sem
       nenhum controle ligado. Você entra como sempre, até pelo Google;
     - para POSTAR, o JeV abre o mesmo perfil já logado, com o canal de
       controle por "cano" (--remote-debugging-pipe), anexa o vídeo,
       escreve a legenda e clica em publicar.
   O perfil é separado do seu Chrome do dia a dia: nada do seu navegador
   pessoal é lido nem mexido. */
function acharChrome() {
  if (acharChrome._c !== undefined) return acharChrome._c;
  const env = process.env;
  const cand = [
    path.join(env['PROGRAMFILES'] || 'C:\\Program Files', 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(env['LOCALAPPDATA'] || '', 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Microsoft\\Edge\\Application\\msedge.exe'),
    path.join(env['PROGRAMFILES'] || 'C:\\Program Files', 'Microsoft\\Edge\\Application\\msedge.exe'),
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
  ];
  if (env.JEV_CHROME) cand.unshift(env.JEV_CHROME);
  acharChrome._c = cand.find(c => { try { return c && fs.existsSync(c); } catch (e) { return false; } }) || null;
  return acharChrome._c;
}
function perfilDir(conta) {
  const c = String(conta || '').replace(/[^\w-]/g, '').slice(0, 60) || 'padrao';
  const base = process.env.JEV_PERFIS || path.join(app ? app.getPath('userData') : require('os').tmpdir(), 'perfis-redes');
  return path.join(base, c);
}

/* fala com o Chrome pelo "cano" 3/4: mensagens JSON separadas por \0 */
function abrirChromeControlado(conta, extras) {
  return new Promise((resolve, reject) => {
    const args = ['--user-data-dir=' + perfilDir(conta), '--remote-debugging-pipe', '--no-first-run',
                  '--no-default-browser-check'].concat(extras || [])
                  .concat(process.env.JEV_CHROME_ARGS ? process.env.JEV_CHROME_ARGS.split(' ') : []);
    let pr;
    try { pr = spawn(acharChrome(), args, { stdio:['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] }); }
    catch (e) { return reject(e); }
    const escrever = pr.stdio[3], ler = pr.stdio[4];
    let id = 0, buf = '', vivo = true;
    const espera = new Map();
    const ouvintes = [];
    ler.on('data', d => {
      buf += d.toString('utf8');
      let i;
      while ((i = buf.indexOf('\0')) >= 0) {
        const msg = buf.slice(0, i); buf = buf.slice(i + 1);
        let m; try { m = JSON.parse(msg); } catch (e) { continue; }
        if (m.id && espera.has(m.id)) {
          const w = espera.get(m.id); espera.delete(m.id);
          if (m.error) w.rej(new Error(m.error.message || 'erro do Chrome')); else w.res(m.result || {});
        } else if (m.method) ouvintes.forEach(f => { try { f(m); } catch (e) {} });
      }
    });
    const morreu = () => { if (!vivo) return; vivo = false;
      espera.forEach(w => w.rej(new Error('o Chrome desta conta fechou (ou já estava aberto em outra janela)'))); espera.clear(); };
    ler.on('error', () => {}); escrever.on('error', () => {});
    ler.on('close', morreu); pr.on('exit', morreu); pr.on('error', e => { morreu(); reject(e); });
    const cdp = {
      pr, get vivo() { return vivo; },
      send(method, params, sessionId) {
        if (!vivo) return Promise.reject(new Error('o Chrome desta conta não está aberto'));
        return new Promise((res, rej) => {
          const n = ++id; espera.set(n, { res, rej });
          const m = { id:n, method, params: params || {} }; if (sessionId) m.sessionId = sessionId;
          try { escrever.write(JSON.stringify(m) + '\0'); } catch (e) { espera.delete(n); rej(e); }
        });
      },
      on(f) { ouvintes.push(f); },
      fechar() { try { cdp.send('Browser.close').catch(()=>{}); } catch (e) {} setTimeout(() => { try { pr.kill(); } catch (e) {} }, 3000); }
    };
    /* primeira conversa: se o perfil já estiver aberto noutra janela, o
       Chrome novo entrega o pedido para ela e sai — aí o cano fecha */
    cdp.send('Browser.getVersion').then(() => resolve(cdp))
      .catch(e => reject(new Error('o Chrome desta conta já está aberto — feche a janela dele e tente de novo')));
    setTimeout(() => { if (vivo && !id) {} }, 0);
  });
}

/* a página aberta vira um "webContents" de mentira, para reaproveitar
   anexar, escrever e clicar exatamente como na janela do JeV */
function comoWebContents(cdp, sid) {
  const tipo = { mouseMove:'mouseMoved', mouseDown:'mousePressed', mouseUp:'mouseReleased' };
  const wc = {
    _url: '',
    async executeJavaScript(expr) {
      const r = await cdp.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, sid);
      if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text || 'erro na página');
      return r.result ? r.result.value : undefined;
    },
    debugger: { isAttached: () => true, attach() {}, detach() {}, sendCommand: (m, p) => cdp.send(m, p, sid) },
    sendInputEvent(e) {
      cdp.send('Input.dispatchMouseEvent', { type: tipo[e.type] || 'mouseMoved', x: e.x, y: e.y,
        button: e.type === 'mouseMove' ? 'none' : 'left', clickCount: e.type === 'mouseMove' ? 0 : (e.clickCount || 1) }, sid).catch(() => {});
    },
    getURL() { return wc._url; }
  };
  return wc;
}

async function abrirPaginaChrome(cdp, url) {
  const alvos = await cdp.send('Target.getTargets');
  let t = (alvos.targetInfos || []).find(x => x.type === 'page');
  let targetId = t ? t.targetId : (await cdp.send('Target.createTarget', { url:'about:blank' })).targetId;
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten:true });
  await cdp.send('Page.enable', {}, sessionId).catch(() => {});
  await cdp.send('Page.bringToFront', {}, sessionId).catch(() => {});
  await cdp.send('Page.navigate', { url }, sessionId);
  const wc = comoWebContents(cdp, sessionId);
  wc._url = url;
  const fim = Date.now() + 60000;
  while (Date.now() < fim) {
    try { if (await wc.executeJavaScript('document.readyState') === 'complete') break; } catch (e) {}
    await esperar(800);
  }
  return wc;
}

async function publicarChrome(dados, cfg, texto) {
  let cdp;
  try { cdp = await abrirChromeControlado(dados.conta, ['--window-size=1200,900']); }
  catch (e) { return { ok:false, motivo: e.message }; }
  try {
    const wc = await abrirPaginaChrome(cdp, dados.url || cfg.url);
    return await fluxo(wc, dados, cfg, texto, () => cdp.fechar(), null);
  } catch (e) {
    return { ok:false, motivo: 'o Chrome desta conta parou: ' + e.message };
  }
}

/* logado? abre o perfil escondido, lê os biscoitos e fecha */
async function estadoChrome(dados, L) {
  let cdp;
  try { cdp = await abrirChromeControlado(dados.conta, ['--headless=new', 'about:blank']); }
  catch (e) { return { ok:true, logado:null, aberto:true, motivo:e.message }; }
  try {
    const r = await cdp.send('Storage.getCookies', {});
    const cs = r.cookies || [];
    const logado = cs.some(c => String(c.domain || '').replace(/^\./, '').endsWith(L.dom) &&
      L.ck.indexOf(c.name) >= 0 && c.value && c.value !== '0' && (!c.expires || c.expires < 0 || c.expires * 1000 > Date.now()));
    return { ok:true, logado, chrome:true };
  } catch (e) { return { ok:true, logado:null, motivo:e.message }; }
  finally { cdp.fechar(); }
}

/* ---------------------------------------------------------- as contas */
async function entrar(dados) {
  dados = dados || {};
  const L = LOGIN[dados.plataforma];
  const cfg = PLATAFORMAS[dados.plataforma];
  if (!L || !cfg) return { ok:false, motivo:'rede desconhecida: ' + dados.plataforma };
  if (dados.conta && acharChrome()) {
    /* Chrome comum, sem nenhum controle ligado: para o Google e o TikTok
       é um navegador normal, então "Continuar com o Google" funciona. */
    try {
      const pr = spawn(acharChrome(), ['--user-data-dir=' + perfilDir(dados.conta), '--no-first-run',
        '--no-default-browser-check', '--new-window'].concat(process.env.JEV_CHROME_ARGS ? process.env.JEV_CHROME_ARGS.split(' ') : []).concat([L.url]),
        { detached:true, stdio:'ignore' });
      pr.unref();
      return { ok:true, chrome:true };
    } catch (e) { /* sem Chrome que abra: cai na janela do JeV */ }
  }
  const j = abrirJanela(dados.plataforma + '|' + (dados.conta || '') + '|login',
    'JeV — entrar no ' + cfg.nome + (dados.contaNome ? ' · ' + dados.contaNome : ''), dados.conta);
  await j.loadURL(L.url).catch(() => {});
  return { ok:true };
}

async function estadoConta(dados) {
  dados = dados || {};
  const L = LOGIN[dados.plataforma];
  if (!L || !L.ck) return { ok:true, logado:null };
  if (dados.conta && acharChrome() && fs.existsSync(perfilDir(dados.conta))) return estadoChrome(dados, L);
  try {
    const cs = await sessao(dados.conta).cookies.get({});
    const logado = cs.some(c => String(c.domain || '').replace(/^\./, '').endsWith(L.dom) &&
      L.ck.indexOf(c.name) >= 0 && c.value && c.value !== '0' &&
      (!c.expirationDate || c.expirationDate * 1000 > Date.now()));
    return { ok:true, logado };
  } catch (e) { return { ok:false, logado:null, motivo:e.message }; }
}

async function sairConta(dados) {
  const c = (dados || {}).conta;
  if (c) { try { fs.rmSync(perfilDir(c), { recursive:true, force:true }); } catch (e) {} }
  try { await sessao(c).clearStorageData(); return true; } catch (e) { return false; }
}

async function publicar(dados) {
  dados = dados || {};
  const cfg = PLATAFORMAS[dados.plataforma];
  if (!cfg) return { ok:false, motivo:'plataforma desconhecida: ' + dados.plataforma };

  const texto = (dados.titulo ? dados.titulo + '\n\n' : '') + (dados.legenda || '');
  if (dados.conta && acharChrome()) return publicarChrome(dados, cfg, texto);

  /* uma janela por conta: reabrir não empilha janela em cima de janela */
  const chave = dados.plataforma + '|' + (dados.conta || '');
  const j = abrirJanela(chave, 'JeV — publicar no ' + cfg.nome +
    (dados.contaNome ? ' · ' + dados.contaNome : ''), dados.conta);

  const wc = j.webContents;
  await j.loadURL(dados.url || cfg.url).catch(() => {});
  return fluxo(wc, dados, cfg, texto, () => { try { if (!j.isDestroyed()) j.close(); } catch (e) {} }, j.id);
}

/* O caminho de sempre, igual na janela do JeV e no Chrome de verdade:
   anexar, escrever, e (se a conta pede) publicar sozinho. */
async function fluxo(wc, dados, cfg, texto, fechar, janelaId) {
  /* deixa o texto na área de transferência de qualquer jeito: se o preenchimento
     automático falhar, um Ctrl+V resolve sem você voltar ao sistema */
  const resultado = { plataforma: dados.plataforma, nome: cfg.nome, janelaId: janelaId || null,
                      anexou:false, escreveu:false, avisos:[] };

  const arq = await anexarArquivo(wc, dados.video);
  resultado.anexou = arq.ok;
  if (!arq.ok && dados.video) resultado.avisos.push('não anexei o vídeo (' + arq.motivo + ')');
  if (!dados.video) resultado.avisos.push('você não escolheu o arquivo do vídeo');

  /* depois de anexar, a página troca de tela e só então aparece a legenda */
  const txt = await escreverTexto(wc, texto, cfg.titulo ? 200 : 100);
  resultado.escreveu = !!(txt && txt.ok);
  if (!resultado.escreveu) resultado.avisos.push('não escrevi a legenda (' + (txt.motivo || 'a página recusou') + ')');

  /* deixa um atalho dentro da própria página para tentar de novo */
  await wc.executeJavaScript(
    `window.__jevColar = function(){ return (${ESCREVER})(${JSON.stringify(texto)}, 100); }; true;`, true
  ).catch(() => {});

  const tudo = resultado.anexou && resultado.escreveu;

  if (dados.autoPublicar && tudo) {
    await faixa(wc, { tudo:true, recado:'Vídeo anexado e legenda escrita. Publicando sozinho nesta conta — não feche esta janela.' });
    const pub = await clicarPublicar(wc, dados.plataforma);
    resultado.publicou = !!pub.publicou;
    resultado.talvez = !!pub.talvez;
    resultado.passos = pub.passos;
    if (!pub.publicou) resultado.avisos.push(pub.motivo);
    await faixa(wc, {
      tudo: pub.publicou,
      recado: pub.publicou ? 'Publicado pelo JeV. Esta janela fecha sozinha em alguns segundos.'
                           : 'Não terminei sozinho: ' + pub.motivo + '. Confira e publique você mesmo.'
    });
    if (pub.publicou) setTimeout(fechar, 12000);
    return Object.assign({ ok:true }, resultado);
  }

  await faixa(wc, {
    tudo,
    recado: tudo
      ? 'Vídeo anexado e legenda escrita. Confira e clique em publicar.'
      : 'Abri a página logada. ' + resultado.avisos.join(' · ') +
        '. Confira, ajuste o que faltar e publique você mesmo.'
  });

  return Object.assign({ ok:true }, resultado);
}

/* apaga a sessão salva — some com o login de todas as plataformas */
async function esquecerLogins() {
  const s = session.fromPartition(PARTICAO);
  await s.clearStorageData();
  return true;
}

function fecharTudo() {
  janelas.forEach(j => { if (j && !j.isDestroyed()) j.close(); });
  janelas.clear();
}

module.exports = { publicar, esquecerLogins, fecharTudo, entrar, estadoConta, sairConta, PLATAFORMAS, ROTEIRO, LOGIN,
  acharChrome, perfilDir, abrirChromeControlado, abrirPaginaChrome, comoWebContents, clicarPublicar, fluxo };

/* ============================================================
   64_midia_novo.js — MÍDIA, reconstruída (30/11/2026)

   Ao clicar em "Mídia" aparecem os CANAIS cadastrados, um cartão por canal.
   Hoje só existe um: YouTube · Canal Dark. Clicar no cartão abre a página do canal,
   com as três coisas que se faz nele: Vídeos (painel do Pipeline Canal Dark),
   Cenas 3D (Blender) e Publicar (Redes e motores).

   O módulo anterior (Redes Sociais: canais, pauta, receita, desempenho, garimpo...)
   NÃO foi apagado: continua inteiro, atrás do botão "Módulo anterior", e uma cópia
   dos arquivos está em arquivo/midia-antigo-2026-11-29 para reaproveitar.
   ============================================================ */
let MID2 = { tela:'hub', aba:'videos', canal:'canaldark', legado:false };
let MID2_REG = { id:null, canais:[] };

/* canais já cadastrados no dia 29/11: o primeiro é o Canal Dark do YouTube */
const MID2_SEMENTE = [
  { id:'canaldark', plataforma:'YouTube', nome:'Canal Dark',
    desc:'Vídeos feitos pelo Pipeline Canal Dark PRO: roteiro, voz, imagens, capa e publicação no YouTube.',
    motor:'canaldark' },
  { id:'instagram', plataforma:'Instagram', nome:'Instagram Reels',
    desc:'Reels enviados pela Postagem Automática: o que está pronto para postar, o que já saiu e as regras da conta.',
    motor:'postagem' },
  { id:'tiktok', plataforma:'TikTok', nome:'TikTok',
    desc:'Vídeos enviados pela Postagem Automática como rascunho: você publica pelo app do celular. O que está pronto, o que já saiu e as regras da conta.',
    motor:'postagem' },
  { id:'facebook', plataforma:'Facebook', nome:'Facebook Reels',
    desc:'Reels e vídeo na Página do Facebook: o que está pronto para enviar, o que já saiu e as regras da conta.',
    motor:'manual' },
  { id:'kwai', plataforma:'Kwai', nome:'Kwai',
    desc:'Sem API aberta de postagem: o JeV deixa o vídeo e o texto prontos, você envia pelo aplicativo e registra aqui.',
    motor:'manual' },
  { id:'x', plataforma:'X (Twitter)', nome:'X (Twitter)',
    desc:'Vídeo e texto para o X: kit pronto para colar, registro do que saiu e o custo da API se um dia automatizar.',
    motor:'manual' },
  /* 30/11/2026: canais para vender por afiliado. Vídeo: kit manual com o produto e o link. Texto: fila de ofertas. */
  { id:'youtubeshorts', plataforma:'YouTube Shorts', nome:'YouTube Shorts',
    desc:'Shorts para o YouTube: kit pronto com o produto de afiliado, o seu link e o aviso de publicidade. A Central de Canais também envia, se a conta Google estiver conectada.',
    motor:'manual' },
  { id:'shopeevideo', plataforma:'Shopee Vídeo', nome:'Shopee Vídeo',
    desc:'Vídeos curtos dentro do aplicativo da Shopee, ligados ao produto que você divulga como afiliado.',
    motor:'manual' },
  { id:'pinterest', plataforma:'Pinterest', nome:'Pinterest',
    desc:'Pins de vídeo com o link de afiliado no destino. O Pin continua rendendo visita por meses.',
    motor:'manual' },
  { id:'whatsapp', plataforma:'WhatsApp', nome:'Canal de WhatsApp',
    desc:'Ofertas de afiliado em texto: o JeV escolhe o produto da vez, escreve a mensagem com o seu link e o aviso de publicidade. Você cola no canal.',
    motor:'oferta' },
  { id:'telegram', plataforma:'Telegram', nome:'Canal do Telegram',
    desc:'Ofertas de afiliado em texto para o seu canal ou grupo do Telegram, com o seu link e o aviso de publicidade.',
    motor:'oferta' }
];
/* cada tipo de canal tem as suas abas; o id da aba é único no módulo todo */
const MID2_ABAS_POR_MOTOR = {
  canaldark: [
    { id:'videos', nome:'Vídeos',             ic:'ti-video',  tab:'videos' },
    { id:'cenas',  nome:'Cenas 3D (Blender)', ic:'ti-cube',   tab:'c3d' },
    { id:'redes',  nome:'Publicar nas redes', ic:'ti-send',   tab:'auto' }
  ],
  postagem: [
    { id:'igpostar', nome:'Para postar',    ic:'ti-send',  tab:'igp' },
    { id:'igpub',    nome:'Publicadas',     ic:'ti-list-check', tab:'igl' },
    { id:'igconta',  nome:'Conta e regras', ic:'ti-info-circle', tab:'igc' }
  ]
};
MID2_ABAS_POR_MOTOR.manual = [
  { id:'mpostar', nome:'Para enviar',    ic:'ti-send',  tab:'mp' },
  { id:'igpub',   nome:'Publicadas',     ic:'ti-list-check', tab:'igl' },
  { id:'igconta', nome:'Conta e regras', ic:'ti-info-circle', tab:'igc' }
];
/* canais de texto (WhatsApp, Telegram): o que se envia é a oferta, não um vídeo */
MID2_ABAS_POR_MOTOR.oferta = [
  { id:'opostar', nome:'Ofertas para enviar', ic:'ti-send',  tab:'op' },
  { id:'igpub',   nome:'Enviadas',            ic:'ti-list-check', tab:'igl' },
  { id:'igconta', nome:'Conta e regras',      ic:'ti-info-circle', tab:'igc' }
];
const MID2_ABAS = [].concat(MID2_ABAS_POR_MOTOR.canaldark, MID2_ABAS_POR_MOTOR.postagem, [MID2_ABAS_POR_MOTOR.manual[0], MID2_ABAS_POR_MOTOR.oferta[0]]);

async function mid2Carregar(){
  const reg = (await dbGetAll('config')).find(x=>x.chave==='midia_canais');
  if(reg){ MID2_REG = { id:reg.id, canais:reg.canais||[] }; }
  /* garante a semente: canal que faltar entra no fim, sem mexer nos que já existem */
  let mudou = !reg;
  MID2_SEMENTE.forEach(s=>{ if(!MID2_REG.canais.some(c=>c.id===s.id)){ MID2_REG.canais.push({...s}); mudou = true; } });
  if(mudou){
    const d = { chave:'midia_canais', canais:MID2_REG.canais };
    if(MID2_REG.id) await dbPut('config',{id:MID2_REG.id,...d}); else MID2_REG.id = await dbAdd('config',d);
  }
}

/* entrada pelo menu: sempre cai na lista de canais */
function midiaEntrar(){
  MID2.tela = 'hub'; MID2.legado = false; MID_TAB = 'hub';
  if(typeof cdkPara==='function') cdkPara();
  return midiaRender();
}

/* nome mantido: outras telas chamam midiaRender() para se redesenhar */
async function midiaRender(){
  const root = document.getElementById('midia-root');
  if(!root) return;
  if(MID2.legado){
    await midiaRenderLegado();
    root.insertAdjacentHTML('afterbegin',
      `<div class="al ai" style="margin-bottom:10px"><i class="ti ti-history"></i><div>
        <b>Módulo anterior (arquivado).</b> Tudo o que existia antes continua aqui, do jeito que estava.
        <button class="btn xs" style="margin-left:8px" onclick="mid2Voltar()"><i class="ti ti-arrow-left"></i>Voltar ao Mídia novo</button></div></div>`);
    return;
  }
  await mid2Carregar();
  if(MID2.tela==='canal') await mid2Canal(); else await mid2Hub();
}

function mid2Voltar(){ MID2.legado = false; MID2.tela = 'hub'; MID_TAB = 'hub'; midiaRender(); }
function mid2Legado(){ MID2.legado = true; MID_TAB = 'canais'; if(typeof cdkPara==='function') cdkPara(); midiaRender(); }
function mid2Abrir(id){
  const c = MID2_REG.canais.find(x=>x.id===id) || MID2_REG.canais[0];
  const a = MID2_ABAS_POR_MOTOR[c.motor][0];
  MID2.canal = c.id; MID2.tela = 'canal'; MID2.aba = a.id; MID_TAB = a.tab; midiaRender();
}
function mid2Aba(a){
  MID2.aba = a; MID2.tela = 'canal';
  MID_TAB = (MID2_ABAS.find(x=>x.id===a)||MID2_ABAS[0]).tab;
  midiaRender();
}

/* ---------- a lista de canais ---------- */
async function mid2Hub(){
  if(typeof cdkPara==='function') cdkPara();
  const root = document.getElementById('midia-root');
  let h = `<div class="ph" style="margin-bottom:14px"><div class="ic" style="background:#FBEAE8;color:#C0392B"><i class="ti ti-share"></i></div>
    <div><h1>Mídia</h1><p>Seus canais. Clique em um para trabalhar nele.</p></div></div>`;
  h += `<div class="mgrid">`;
  MID2_REG.canais.forEach(c=>{
    const pi = platInfo(c.plataforma);
    h += `<div class="ocard" onclick="mid2Abrir('${esc(c.id)}')">
      <div class="oh"><div class="oi" style="background:${pi.cor}1A;color:${pi.cor}"><i class="ti ${pi.ic}"></i></div>
        <div style="flex:1;min-width:0"><b style="display:block;font-size:14px">${esc(c.nome)}</b>
          <span class="tt" style="display:block">${esc(c.plataforma)}</span>
          <span class="tt mono" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="E-mail da conta">${c.email ? '@ '+esc(c.email) : '<i>e-mail não informado</i>'}</span></div>
        <span class="st s-nt" id="m2-st-${esc(c.id)}">verificando…</span></div>
      <div class="ob">
        <div class="tt" style="margin-bottom:8px">${esc(c.desc||'')}</div>
        <div id="m2-ct-${esc(c.id)}"></div>
        <div style="border-top:1px solid var(--bg3);margin-top:8px;padding-top:8px;text-align:right">
          <button class="btn xs gh" style="float:left" onclick="event.stopPropagation();mid2Editar('${esc(c.id)}')"><i class="ti ti-edit"></i>Editar</button>
          <span class="tt" style="color:var(--green)">Abrir canal <i class="ti ti-chevron-right"></i></span></div>
      </div></div>`;
  });
  h += `<div class="ocard" style="border-style:dashed;box-shadow:none" onclick="mid2Editar('')">
      <div class="oh"><div class="oi" style="background:var(--bg3);color:var(--text2)"><i class="ti ti-plus"></i></div>
        <div><b style="display:block;font-size:13.5px">Adicionar canal</b>
        <span class="tt">Outra conta de qualquer rede da lista</span></div></div>
      <div class="ob"><div class="tt">Cada conta é um canal, com o seu e-mail. Pode ter várias da mesma rede.</div></div></div>`;
  h += `</div>
    <div style="margin-top:22px;text-align:right"><button class="btn xs gh" onclick="mid2Legado()">
      <i class="ti ti-history"></i>Módulo anterior (arquivado)</button></div>`;
  root.innerHTML = h;
  mid2Resumos();
}

/* os números vêm da ponte do Canal Dark (vídeos e shorts) e do registro de publicações do próprio JeV */
async function mid2Resumos(){
  const lin = (nome,val,cor) => `<div class="row"><span>${nome}</span><b${cor?` style="color:${cor}"`:''}>${val}</b></div>`;
  let v = null;
  try{
    const ctl = new AbortController(); const t = setTimeout(()=>ctl.abort(), 2500);
    const s = await (await fetch(CDK_URL+'/saude', {cache:'no-store', signal:ctl.signal})).json();
    const canal = s.atual || (s.canais && s.canais[0] && s.canais[0].id) || '';
    const l = canal ? await (await fetch(CDK_URL+'/videos?canal='+encodeURIComponent(canal), {cache:'no-store', signal:ctl.signal})).json() : {videos:[]};
    clearTimeout(t); v = l.videos || [];
  }catch(e){ v = null; }

  /* Canal Dark */
  const st = document.getElementById('m2-st-canaldark'), ct = document.getElementById('m2-ct-canaldark');
  if(st && ct){
    if(v){
      const n = k => v.filter(x=>x.status===k).length;
      st.className = 'st s-ok'; st.textContent = 'Ponte ligada';
      ct.innerHTML = lin('Vídeos', v.length) + lin('Esperando OK', n('ok'), n('ok')?'#C28A00':'') +
        lin('Produzindo', n('produzindo')+n('imagens')) + lin('Agendados', n('agendado')) +
        lin('No ar', n('noar'), '#1F7A44') + (n('parado')?lin('Parados', n('parado'), '#C0392B'):'');
    }else{
      st.className = 'st s-nt'; st.textContent = 'Ponte desligada';
      ct.innerHTML = `<div class="tt"><i class="ti ti-plug"></i> Para ver os vídeos, abra o <span class="mono">INICIAR_PONTE.bat</span> da pasta canal-dark-ponte.</div>`;
    }
  }

  /* Instagram e TikTok (mesmo motor: Postagem Automática) */
  const nSh = v ? v.reduce((s,x)=>s+(x.shorts||[]).length,0) : null;
  const pubsTodas = await dbGetAll('publicacoes');
  const lim = new Date(Date.now()-30*86400000).toISOString().slice(0,10);
  const nProdLink = (await dbGetAll('programas')).filter(f=>f.ativo!==false && f.produto && f.url).length;
  MID2_REG.canais.forEach(c=>{
    const R = mid2RedeDe(c); if(!R) return;
    const si = document.getElementById('m2-st-'+c.id), ci = document.getElementById('m2-ct-'+c.id);
    if(!si || !ci) return;
    const pubs = mid2PubsDoCanal(c, pubsTodas);
    const recentes = pubs.filter(p=>String(p.dtPub||'')>=lim).length;
    if(R.oferta){
      si.className = 'st s-nt'; si.textContent = 'Manual';
      ci.innerHTML = lin('Motor', R.motor) + lin('Ofertas enviadas', pubs.length) + lin('Nos últimos 30 dias', recentes) +
        lin('Produtos com link', nProdLink) + (mid2OfLink(c,R) ? lin('Link do canal', 'guardado', '#1F7A44') : lin('Link do canal', 'falta guardar', '#C28A00'));
      return;
    }
    si.className = R.manual ? 'st s-nt' : 'st s-ok'; si.textContent = R.manual ? 'Manual' : (R.rascunho ? 'Rascunho' : 'Conectado');
    ci.innerHTML = lin('Motor', R.manual ? R.motor : 'Postagem Automática') +
      (R.rascunho ? lin('Modo', 'Rascunho (publica no celular)', '#C28A00') : '') +
      lin('Registrados como publicados', pubs.length) +
      lin('Nos últimos 30 dias', recentes) +
      lin('Shorts do Canal Dark prontos', nSh==null ? '—' : nSh) +
      (R.rascunho ? '' : lin('Token vence em', '28/01/2027', '#C28A00'));
  });
}

/* ---------- criar e editar canais (nome, e-mail da conta, rede) ---------- */
const MID2_REDES_NOVAS = [
  { k:'instagram', plataforma:'Instagram',   nome:'Instagram Reels', motor:'postagem' },
  { k:'tiktok',    plataforma:'TikTok',      nome:'TikTok',          motor:'postagem' },
  { k:'facebook',  plataforma:'Facebook',    nome:'Facebook Reels',  motor:'manual' },
  { k:'kwai',      plataforma:'Kwai',        nome:'Kwai',            motor:'manual' },
  { k:'x',         plataforma:'X (Twitter)', nome:'X (Twitter)',     motor:'manual' },
  { k:'youtubeshorts', plataforma:'YouTube Shorts', nome:'YouTube Shorts',     motor:'manual' },
  { k:'shopeevideo',   plataforma:'Shopee Vídeo',   nome:'Shopee Vídeo',       motor:'manual' },
  { k:'pinterest',     plataforma:'Pinterest',      nome:'Pinterest',          motor:'manual' },
  { k:'whatsapp',      plataforma:'WhatsApp',       nome:'Canal de WhatsApp',  motor:'oferta' },
  { k:'telegram',      plataforma:'Telegram',       nome:'Canal do Telegram',  motor:'oferta' }
];
function mid2Editar(id){
  const c = id ? MID2_REG.canais.find(x=>x.id===id) : null;
  if(id && !c) return;
  const semente = !!c && MID2_SEMENTE.some(x=>x.id===c.id);
  const rede = c ? '' : `<div class="fg"><label>Rede</label><select id="mc-rede">${MID2_REDES_NOVAS.map(r=>`<option value="${r.k}">${esc(r.plataforma)}</option>`).join('')}</select></div>`;
  modal(c ? 'Editar canal' : 'Adicionar canal', 'ti-edit', `${rede}
    <div class="fg"><label>Nome do canal</label><input id="mc-nome" value="${esc(c?c.nome:'')}" placeholder="Ex.: Instagram da loja"></div>
    <div class="fg"><label>E-mail da conta</label><input id="mc-email" type="email" value="${esc(c?c.email||'':'')}" placeholder="conta@exemplo.com"></div>
    <div class="tt">O e-mail serve para você saber de qual conta é cada canal. Nenhuma senha é guardada aqui.</div>`,
    `${c && !semente ? `<button class="btn gh" style="margin-right:auto;color:#C0392B" onclick="mid2Remover('${esc(c.id)}')"><i class="ti ti-x"></i>Remover canal</button>` : ''}
     <button class="btn gh" onclick="closeModal('mk-form')">Cancelar</button>
     <button class="btn gn" onclick="mid2Salvar('${c?esc(c.id):''}')">Salvar</button>`, 'sm');
}
async function mid2Salvar(id){
  const nome = val('mc-nome').trim(), email = val('mc-email').trim();
  if(email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ toast('Esse e-mail parece incompleto.','aw'); return; }
  await mid2Carregar();
  if(id){
    const c = MID2_REG.canais.find(x=>x.id===id); if(!c) return;
    if(nome) c.nome = nome; c.email = email;
  }else{
    const r = MID2_REDES_NOVAS.find(x=>x.k===val('mc-rede')) || MID2_REDES_NOVAS[0];
    MID2_REG.canais.push({ id:r.k+'-'+Date.now().toString(36), rede:r.k, plataforma:r.plataforma, nome:nome||r.nome, email,
      desc:'Outra conta de '+r.plataforma+', no mesmo modelo dos outros canais.', motor:r.motor });
  }
  await dbPut('config', { id:MID2_REG.id, chave:'midia_canais', canais:MID2_REG.canais });
  closeModal('mk-form'); toast(id ? 'Canal atualizado.' : 'Canal adicionado.','ag'); midiaRender();
}
function mid2Remover(id){
  closeModal('mk-form');
  confirmar('Remover canal','O canal sai da lista. Os vídeos já registrados como publicados continuam no JeV e nada é apagado na rede.', async()=>{
    MID2_REG.canais = MID2_REG.canais.filter(x=>x.id!==id);
    await dbPut('config', { id:MID2_REG.id, chave:'midia_canais', canais:MID2_REG.canais });
    if(MID2.canal===id){ MID2.tela = 'hub'; }
    toast('Canal removido.','aw'); midiaRender();
  });
}

/* ---------- a página de um canal ---------- */
async function mid2Canal(){
  const root = document.getElementById('midia-root');
  const c = MID2_REG.canais.find(x=>x.id===MID2.canal) || MID2_REG.canais[0];
  const pi = platInfo(c.plataforma);
  if(MID2.aba!=='videos' && typeof cdkPara==='function') cdkPara();
  if(!abasDoCanalOK(c)) MID2.aba = MID2_ABAS_POR_MOTOR[c.motor][0].id;
  const abasDoCanal = MID2_ABAS_POR_MOTOR[c.motor] || MID2_ABAS_POR_MOTOR.canaldark;
  const abas = abasDoCanal.map(a=>`<button class="chip${a.id===MID2.aba?' on':''}" style="margin:0 4px 0 0${a.id===MID2.aba?';background:var(--green);color:#fff':''}"
      onclick="mid2Aba('${a.id}')"><i class="ti ${a.ic}"></i> ${esc(a.nome)}</button>`).join('');
  root.innerHTML = `<div class="ph" style="margin-bottom:10px">
      <button class="btn sm gh" onclick="midiaEntrar()" title="Voltar para os canais"><i class="ti ti-arrow-left"></i>Canais</button>
      <div class="ic" style="background:${pi.cor}1A;color:${pi.cor};margin-left:8px"><i class="ti ${pi.ic}"></i></div>
      <div style="flex:1"><h1>${esc(c.nome)}</h1><p>${esc(c.plataforma)}${c.email ? ' · '+esc(c.email) : ' · e-mail não informado'}</p></div>
      <button class="btn sm gh" onclick="mid2Editar('${esc(c.id)}')"><i class="ti ti-edit"></i>Editar</button></div>
    <div style="margin-bottom:12px">${abas}</div><div id="mid-body"></div>`;
  if(MID2.aba==='videos') await midTabVideos([],[]);
  if(MID2.aba==='cenas')  await c3Tab();
  if(MID2.aba==='redes')  await midTabCentral();
  if(MID2.aba==='igpostar') await mid2IgPostar();
  if(MID2.aba==='mpostar')  await mid2ManPostar();
  if(MID2.aba==='opostar')  await mid2OfPostar();
  if(MID2.aba==='igpub')    await mid2IgPublicadas();
  if(MID2.aba==='igconta')  await mid2IgConta();
}
function abasDoCanalOK(c){ return (MID2_ABAS_POR_MOTOR[c.motor]||[]).some(a=>a.id===MID2.aba); }


/* =========================================================================
   CANAIS INSTAGRAM E TIKTOK (motor: Postagem Automática)
   O JeV não guarda a chave da rede e não posta sozinho: quem posta é a
   Postagem Automática, no PowerShell. Aqui ficam o que está pronto para
   postar, o comando certo para colar e o registro do que já saiu.
   ========================================================================= */
const MID2_REDES = {
  instagram:{ pid:'ig', cmd:'instagram', cen:'ig', nome:'Instagram', icone:'ti-brand-instagram', url:'https://www.instagram.com', rascunho:false },
  facebook: { pid:'fb',   cmd:'', cen:'fb',   nome:'Facebook', icone:'ti-brand-facebook', url:'https://business.facebook.com/latest/reels_composer', manual:true, motor:'Manual (ou Central de Canais)' },
  kwai:     { pid:'kwai', cmd:'', cen:'kwai', nome:'Kwai',     icone:'ti-video',          url:'https://www.kwai.com/creators', manual:true, motor:'Manual (pelo aplicativo)' },
  x:        { pid:'x',    cmd:'', cen:'x',    nome:'X',        icone:'ti-brand-x',        url:'https://x.com/compose/post', manual:true, motor:'Manual (pelo site ou app)' },
  tiktok:   { pid:'tt', cmd:'tiktok',    cen:'tt', nome:'TikTok',    icone:'ti-brand-tiktok',    url:'https://www.tiktok.com/tiktokstudio/upload', rascunho:true },
  /* canais de afiliado (30/11/2026). leg = limite de caracteres do texto; info = o que aparece em "Conta e regras" quando a Central de Canais não tem a rede */
  youtubeshorts:{ pid:'yts', cmd:'', cen:'yts', nome:'YouTube Shorts', icone:'ti-brand-youtube', url:'https://studio.youtube.com', manual:true,
    motor:'Manual (YouTube Studio) ou Central de Canais', leg:5000, nome2:'YouTube Shorts',
    dica:'No Short, o link na descrição não costuma ficar clicável (regra do YouTube que conheço; confira). O que leva à compra é o link no perfil do canal, a vitrine de produtos (a partir de 10 mil inscritos, no programa de parceria) ou o vídeo relacionado.' },
  shopeevideo:{ pid:'sv', cmd:'', cen:'sv', nome:'Shopee Vídeo', icone:'ti-shopping-cart', url:'https://affiliate.shopee.com.br/', manual:true,
    motor:'Manual (pelo aplicativo da Shopee)', nome2:'Shopee Vídeo',
    dica:'O envio é pelo aplicativo da Shopee. Em geral o produto é vinculado ali mesmo, no passo de publicar; confira na tela de envio. Mantenha o link da ficha para anotar o produto.',
    info:{ monet:'Comissão de afiliado sobre as vendas que o vídeo gera. O percentual varia por produto e campanha: confira no painel Shopee Afiliados.',
      como:'Manual: grave ou envie o MP4 no aplicativo da Shopee, vincule o produto e publique. O JeV deixa o texto e o produto prontos.',
      custo:'Sem custo por envio.',
      risco:'Vídeo com produto diferente do mostrado, preço falso ou promessa que o produto não cumpre pode tirar o vídeo do ar e a comissão.',
      passo:'Cadastre o produto na Vitrine de afiliados com o seu link, escolha-o no kit e marque como publicado depois de enviar.' } },
  pinterest:{ pid:'pin', cmd:'', cen:'pin', nome:'Pinterest', icone:'ti-brand-pinterest', url:'https://www.pinterest.com/pin-creation-tool/', manual:true,
    motor:'Manual (pelo site do Pinterest)', leg:500, nome2:'Pinterest',
    dica:'No Pinterest o link de afiliado vai no campo "Link de destino" do Pin. O título aceita até 100 caracteres e a descrição até 500. Use um Pin diferente para cada produto, em vez de repetir o mesmo.',
    info:{ monet:'Não paga por visualização. O valor está no tráfego que o Pin manda para a loja. Desde 23/09/2026 há parceria de afiliados Shopee x Pinterest no Brasil: criadores elegíveis conectam a conta do Shopee Afiliados ao Pinterest.',
      como:'Manual: crie o Pin no site com o MP4, o título, a descrição e o link de destino.',
      custo:'Sem custo por envio.',
      risco:'O Pinterest costuma penalizar o mesmo Pin repetido várias vezes (regra geral que conheço; confira nas diretrizes).',
      passo:'Escolha o produto no kit, copie o texto, cole no Pin e ponha o link no campo de destino.' } },
  whatsapp:{ pid:'wa', cmd:'', cen:'wa', nome:'WhatsApp', icone:'ti-brand-whatsapp', url:'https://web.whatsapp.com', manual:true, oferta:true,
    motor:'Manual (colar no canal)', nome2:'canal de WhatsApp',
    info:{ monet:'O canal em si não paga. A renda é a comissão dos seus links de afiliado.',
      como:'Nenhum programa cria o canal nem posta nele por você: a criação é no celular, e a API oficial de grupos da Meta não serve a um canal de promoções. O JeV escreve a oferta no formato do WhatsApp, você cola e envia.',
      custo:'Sem custo.',
      risco:'O aviso de publicidade vai em toda mensagem. Encher o canal de oferta repetida derruba a audiência.',
      passo:'Cole o link do seu canal (começa com whatsapp.com/channel/), envie a oferta da vez e marque como enviada.' } },
  telegram:{ pid:'tg', cmd:'', cen:'tg', nome:'Telegram', icone:'ti-send', url:'https://web.telegram.org', manual:true, oferta:true,
    motor:'Manual (colar no canal)', leg:4096, nome2:'canal do Telegram',
    info:{ monet:'O canal não paga por visualização. A renda é a comissão dos seus links de afiliado.',
      como:'Hoje: o JeV escreve a oferta, você cola no canal e marca como enviada. O Telegram tem API oficial de bots que posta em canal onde o bot é administrador (conhecimento meu, ainda não implementado aqui).',
      custo:'Sem custo.',
      risco:'O aviso de publicidade vai em toda mensagem. Mensagem acima de 4.096 caracteres é cortada pelo Telegram.',
      passo:'Cole o link do seu canal (t.me/...), envie a oferta da vez e marque como enviada.' } }
};
/* limites de texto das redes que já existiam */
MID2_REDES.facebook.leg = 2200; MID2_REDES.kwai.leg = 1000; MID2_REDES.x.leg = 280;
/* nome de cada rede como a Vitrine de afiliados a chama */
const MID2_NOME_VITRINE = { ig:'Instagram', tt:'TikTok', fb:'Facebook', kwai:'Kwai', x:'X (Twitter)', yts:'YouTube Shorts', sv:'Shopee Vídeo', pin:'Pinterest', wa:'WhatsApp', tg:'Telegram' };
function mid2NomeRede(pid){ return MID2_NOME_VITRINE[pid] || ''; }
function mid2RedeKey(c){ return (c && (c.rede || (MID2_REDES[c.id] ? c.id : ''))) || ''; }
function mid2RedeDe(c){ return MID2_REDES[mid2RedeKey(c)] || null; }
function mid2CanalAtual(){ return MID2_REG.canais.find(x=>x.id===MID2.canal) || null; }
function mid2Rede(){ return mid2RedeDe(mid2CanalAtual()) || MID2_REDES.instagram; }
/* vários canais da mesma rede: o registro novo leva o id do canal; o antigo (sem id) fica com o primeiro canal da rede */
function mid2PubsDoCanal(c, pubs){
  const R = mid2RedeDe(c); if(!R) return [];
  const primeiro = MID2_REG.canais.find(x=>mid2RedeKey(x)===mid2RedeKey(c));
  return pubs.filter(p=>p.plataforma===R.pid && (p.canalId ? p.canalId===c.id : !!primeiro && primeiro.id===c.id));
}
const IG_PS = s => "'" + String(s==null?'':s).replace(/'/g,"''") + "'";
async function igCopiar(t){
  try{ await navigator.clipboard.writeText(t); toast('Comando copiado.','ag'); }
  catch(e){ toast('Não consegui copiar. Selecione o texto e use Ctrl+C.','aw'); }
}
const IG_PRE = 'background:#0F1412;color:#D7F5E3;padding:11px 13px;border-radius:8px;font-size:12px;white-space:pre-wrap;word-break:break-all;margin:8px 0';

async function mid2IgPostar(){
  const R = mid2Rede();
  const body = document.getElementById('mid-body');
  await cdkCarregar();
  const sh = []; (CDK.videos||[]).forEach(v=>(v.shorts||[]).forEach(s=>sh.push({v,s})));
  let h = '';

  /* 1) shorts que o Canal Dark já produziu */
  h += `<div class="card"><div class="hd"><i class="ti ti-video"></i>Shorts do Canal Dark prontos para o ${R.nome}
      <span class="sp"></span><button class="btn sm gh" onclick="midiaRender()"><i class="ti ti-refresh"></i>Atualizar</button></div><div class="bd">`;
  if(CDK.off){
    h += `<div class="al aw"><i class="ti ti-plug"></i><div><b>A ponte do Canal Dark não está ligada.</b><br>
      Ligue a ponte (uma vez só: <span class="mono">INSTALAR_PONTE_AUTOMATICA.bat</span>, na pasta canal-dark-ponte) para ver os Shorts aqui.
      Enquanto isso, use o comando para qualquer vídeo, logo abaixo.</div></div>`;
  }else if(!sh.length){
    h += `<div class="empty"><i class="ti ti-video-off"></i><b>Nenhum short pronto</b>Quando o Canal Dark terminar um vídeo com shorts, eles aparecem aqui.</div>`;
  }else{
    h += `<div class="tt" style="margin-bottom:8px">Copie o comando, troque a data e cole no PowerShell da Postagem Automática. Nada é enviado daqui.</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px">` +
      sh.map(({v,s})=>`<div style="border:1px solid var(--border);border-radius:10px;overflow:hidden;background:var(--bg2)">
        ${s.capa?`<img src="${cdkArq(v,s.capa)}" style="width:100%;aspect-ratio:9/16;object-fit:cover;display:block;max-height:260px" loading="lazy">`:'<div style="height:120px;background:var(--bg3)"></div>'}
        <div style="padding:8px 10px"><b style="font-size:12.5px;display:block;margin-bottom:6px">${esc((s.titulo||v.titulo||'').replace(/\s*#shorts\s*$/i,''))}</b>
          <button class="btn xs gh" onclick="igCopiaShort('${esc(v.canal)}','${esc(v.id)}','${esc(s.id)}')"><i class="ti ti-copy"></i>Comando para o ${R.nome}</button></div></div>`).join('') + `</div>`;
  }
  h += `</div></div>`;

  /* 2) comando para qualquer vídeo */
  h += `<div class="card"><div class="hd"><i class="ti ti-send"></i>Mandar qualquer vídeo para o ${R.nome}</div><div class="bd">
    <div class="fr3">
      <div class="fg" style="grid-column:span 2"><label>Caminho do vídeo (MP4)</label>
        <input id="ig-arq" placeholder="C:\\JeV\\videos\\meu-video.mp4" oninput="igMontar()"></div>
      <div class="fg"><label>Quando</label><select id="ig-modo" onchange="igMontar()">
        <option value="agendar">Agendar</option><option value="agora">Postar agora</option></select></div>
    </div>
    <div class="fr3">
      <div class="fg" style="grid-column:span 2"><label>Legenda (quebras de linha viram espaço)</label>
        <textarea id="ig-leg" rows="3" style="width:100%;box-sizing:border-box" oninput="igMontar()"></textarea></div>
      <div class="fg" id="ig-quando-box"><label>Data e hora</label><input type="datetime-local" id="ig-quando" onchange="igMontar()"></div>
    </div>
    <div id="ig-aviso"></div>
    <pre id="ig-cmd" style="${IG_PRE}"></pre>
    <div class="brow"><button class="btn gn sm" onclick="igCopiar(document.getElementById('ig-cmd').textContent)"><i class="ti ti-copy"></i>Copiar comando</button></div>
  </div></div>`;
  body.innerHTML = h;
  igMontar();
}

function igCopiaShort(canal,id,sid){
  const v = (CDK.videos||[]).find(x=>x.canal===canal&&x.id===id); if(!v) return;
  const s = (v.shorts||[]).find(x=>x.id===sid); if(!s) return;
  const leg = (s.titulo||v.titulo||'').replace(/\s*#shorts\s*$/i,'').trim();
  igCopiar(`.\\postar.bat agendar ${IG_PS(s.caminho)} --legenda ${IG_PS(leg)} --redes ${mid2Rede().cmd} --quando 'AAAA-MM-DD HH:MM'`);
}

function igMontar(){
  const val2 = id => { const e=document.getElementById(id); return e ? e.value : ''; };
  const arq = val2('ig-arq').trim(), modo = val2('ig-modo') || 'agendar';
  const leg = val2('ig-leg').replace(/\s*\r?\n\s*/g,' ').trim(), quando = val2('ig-quando').replace('T',' ');
  const box = document.getElementById('ig-quando-box'); if(box) box.style.display = modo==='agendar' ? '' : 'none';
  const av = [];
  if(!arq) av.push('Falta o caminho do vídeo.'); else if(!/\.mp4$/i.test(arq)) av.push('A Postagem Automática posta MP4. O arquivo precisa terminar em .mp4.');
  if(modo==='agendar' && !quando) av.push('Escolha a data e a hora.');
  let cmd = '.\\postar.bat ' + modo + ' ' + IG_PS(arq || 'C:\\caminho\\video.mp4');
  if(leg) cmd += ' --legenda ' + IG_PS(leg);
  cmd += ' --redes ' + mid2Rede().cmd;
  if(modo==='agendar') cmd += ' --quando ' + IG_PS(quando || 'AAAA-MM-DD HH:MM');
  const alvo = document.getElementById('ig-cmd'); if(alvo) alvo.textContent = cmd;
  const a = document.getElementById('ig-aviso');
  if(a){
    let t = '';
    const R = mid2Rede();
    if(modo==='agora') t += R.rascunho
      ? `<div class="al ai" style="padding:8px 11px"><i class="ti ti-info-circle"></i><div><b>No TikTok o vídeo chega como rascunho</b> no app do celular assim que você executar o comando. Quem publica é você, por lá.</div></div>`
      : `<div class="al aw" style="padding:8px 11px"><i class="ti ti-alert-triangle"></i><div><b>Postar agora publica de verdade</b> no ${R.nome} assim que você executar o comando.</div></div>`;
    if(av.length) t += `<div class="al ae" style="padding:8px 11px"><i class="ti ti-alert-triangle"></i><div>${av.map(esc).join('<br>')}</div></div>`;
    a.innerHTML = t;
  }
}

/* ---------- canais manuais (Facebook, Kwai, X): kit pronto para enviar ---------- */
async function mid2ManPostar(){
  const R = mid2Rede();
  const body = document.getElementById('mid-body');
  await cdkCarregar();
  const sh = []; (CDK.videos||[]).forEach(v=>(v.shorts||[]).forEach(s=>sh.push({v,s})));
  const dica = R.dica || {
    fb:'Abra o Meta Business Suite, escolha Reel, envie o MP4 e cole o texto. A Página precisa ser a sua.',
    kwai:'Envie pelo aplicativo do Kwai no celular: passe o MP4 para o aparelho, abra o app, toque em + e cole o texto.',
    x:'Vídeo de mais de 140 segundos é recusado em contas sem a permissão específica. Link no texto reduz o alcance; ponha o link no primeiro comentário se quiser.'
  }[R.pid] || '';
  const fichas = (await dbGetAll('programas')).filter(f=>f.ativo!==false && f.produto)
    .sort((a,b)=>String(a.produto).localeCompare(String(b.produto)));
  const optsProd = fichas.map(f=>`<option value="${esc(f.id)}">${esc(f.produto)}${f.plataforma?' · '+esc(f.plataforma):''}${f.url?'':' (sem link)'}</option>`).join('');
  let h = `<div class="card"><div class="hd"><i class="ti ti-video"></i>Shorts do Canal Dark prontos para o ${R.nome}
      <span class="sp"></span><button class="btn sm gh" onclick="midiaRender()"><i class="ti ti-refresh"></i>Atualizar</button></div><div class="bd">`;
  if(CDK.off){
    h += `<div class="al aw"><i class="ti ti-plug"></i><div><b>A ponte do Canal Dark não está ligada.</b><br>Ligue a ponte (uma vez só: <span class="mono">INSTALAR_PONTE_AUTOMATICA.bat</span>, na pasta canal-dark-ponte) para ver os Shorts aqui. Enquanto isso, preencha o kit abaixo à mão.</div></div>`;
  }else if(!sh.length){
    h += `<div class="empty"><i class="ti ti-video-off"></i><b>Nenhum short pronto</b>Quando o Canal Dark terminar um vídeo com shorts, eles aparecem aqui.</div>`;
  }else{
    h += `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px">` +
      sh.map(({v,s})=>`<div style="border:1px solid var(--border);border-radius:10px;overflow:hidden;background:var(--bg2)">
        ${s.capa?`<img src="${cdkArq(v,s.capa)}" style="width:100%;aspect-ratio:9/16;object-fit:cover;display:block;max-height:260px" loading="lazy">`:'<div style="height:120px;background:var(--bg3)"></div>'}
        <div style="padding:8px 10px"><b style="font-size:12.5px;display:block;margin-bottom:6px">${esc((s.titulo||v.titulo||'').replace(/\s*#shorts\s*$/i,''))}</b>
          <button class="btn xs gh" onclick="manUsaShort('${esc(v.canal)}','${esc(v.id)}','${esc(s.id)}')"><i class="ti ti-copy"></i>Usar no kit</button></div></div>`).join('') + `</div>`;
  }
  h += `</div></div>`;
  h += `<div class="card"><div class="hd"><i class="ti ti-send"></i>Kit para enviar ao ${R.nome}</div><div class="bd">
    <div class="fg"><label>Arquivo do vídeo (MP4)</label><input id="mn-arq" placeholder="C:\\JeV\\videos\\meu-video.mp4" oninput="manMontar()"></div>
    <div class="fg"><label>Produto de afiliado (opcional)</label>
      <select id="mn-prod" onchange="manProduto()"><option value="">— nenhum —</option>${optsProd}</select>
      <div class="hint">${fichas.length ? 'Vem das suas fichas de afiliado. Preenche o texto com o produto, o seu link e o aviso de publicidade.'
        : 'Você ainda não tem produto de afiliado cadastrado. Cadastre em Produtos → Vitrine de afiliados.'}</div></div>
    <div class="fg"><label>Texto da publicação</label><textarea id="mn-leg" rows="3" style="width:100%;box-sizing:border-box" oninput="manMontar()"></textarea></div>
    <div class="tt" id="mn-info" style="margin:4px 0 8px"></div>
    ${dica?`<div class="al ai" style="padding:8px 11px;margin-bottom:8px"><i class="ti ti-info-circle"></i><div>${esc(dica)}</div></div>`:''}
    <div class="brow" style="flex-wrap:wrap">
      <button class="btn gh sm" onclick="manCopia('mn-leg','Texto copiado.')"><i class="ti ti-copy"></i>Copiar texto</button>
      <button class="btn gh sm" onclick="manCopia('mn-arq','Caminho copiado.')"><i class="ti ti-copy"></i>Copiar caminho do vídeo</button>
      <a class="btn gn sm" href="${esc(R.url)}" target="_blank" rel="noopener" onclick="abrirFora && abrirFora(this.href); return false"><i class="ti ti-external-link"></i>Abrir o ${R.nome}</a>
      <button class="btn sm" onclick="manMarcar()"><i class="ti ti-check"></i>Marcar como publicado</button></div>
  </div></div>`;
  body.innerHTML = h;
  manMontar();
}
function manUsaShort(canal,id,sid){
  const v = (CDK.videos||[]).find(x=>x.canal===canal&&x.id===id); if(!v) return;
  const s = (v.shorts||[]).find(x=>x.id===sid); if(!s) return;
  const a = document.getElementById('mn-arq'), l = document.getElementById('mn-leg');
  if(a) a.value = s.caminho || '';
  if(l) l.value = (s.titulo||v.titulo||'').replace(/\s*#shorts\s*$/i,'').trim();
  manMontar(); if(l) l.scrollIntoView({block:'center'});
}
function manMontar(){
  const a = document.getElementById('mn-arq'), l = document.getElementById('mn-leg'), i = document.getElementById('mn-info');
  if(!i) return;
  const av = [];
  if(!a || !a.value.trim()) av.push('falta o caminho do vídeo'); else if(!/\.mp4$/i.test(a.value.trim())) av.push('o arquivo precisa terminar em .mp4');
  if(!l || !l.value.trim()) av.push('falta o texto');
  const R = mid2Rede(), n = l ? l.value.length : 0;
  if(R.leg && n > R.leg) av.push('o texto passa do limite do ' + R.nome + ' (' + n + ' de ' + R.leg + ' caracteres)');
  i.textContent = (av.length ? 'Antes de enviar: ' + av.join('; ') + '.' : 'Kit pronto. Copie, abra a rede e envie.')
    + (R.leg ? '  [' + n + '/' + R.leg + ' caracteres]' : '');
}

/* qual programa de afiliado é a ficha (para o aviso de publicidade certo) */
function manProgId(plataforma){
  const p = String(plataforma||'').toLowerCase();
  if(/amazon/.test(p)) return 'amazon'; if(/shopee/.test(p)) return 'shopee';
  if(/mercado/.test(p)) return 'ml'; if(/tiktok/.test(p)) return 'tiktok';
  return '';
}
/* texto de vídeo para uma ficha de afiliado: produto, preço, benefício, o SEU link e o aviso.
   Se passar do limite da rede, o benefício encurta primeiro; o link e o aviso nunca saem. */
function mid2LegendaAfiliado(R, f){
  const prog = manProgId(f.plataforma);
  const nome = String(f.produto||'').trim(), preco = num(f.preco);
  const topo = nome + (preco ? ' — por ' + moeda(preco) : '');
  const base = (benef) => afilComAviso([topo, benef, f.url ? '👉 ' + f.url : ''].filter(Boolean).join('\n\n'), prog);
  let benef = String(f.beneficio||'').trim();
  let t = base(benef);
  if(R.leg && t.length > R.leg){
    const sobra = R.leg - base('').length - 2;
    benef = sobra >= 20 ? benef.slice(0, sobra - 1).trimEnd() + '…' : '';
    t = base(benef);
  }
  return t;
}
async function manProduto(){
  const sel = document.getElementById('mn-prod'), l = document.getElementById('mn-leg');
  if(!sel || !l || !sel.value) return;
  const f = await dbGet('programas', Number(sel.value));
  if(!f){ toast('Não achei esse produto.','aw'); return; }
  if(!f.url) toast('Esse produto ainda não tem link de afiliado. Sem link não há comissão.','aw');
  l.value = mid2LegendaAfiliado(mid2Rede(), f);
  manMontar();
}
async function manCopia(id, msg){
  const e = document.getElementById(id); if(!e || !e.value.trim()){ toast('Nada para copiar.','aw'); return; }
  try{ await navigator.clipboard.writeText(e.value); toast(msg,'ag'); }catch(x){ toast('Não consegui copiar. Selecione o texto e use Ctrl+C.','aw'); }
}
async function manMarcar(){
  const R = mid2Rede(), l = document.getElementById('mn-leg'), a = document.getElementById('mn-arq');
  const tit = l ? l.value.trim() : '';
  if(!tit){ toast('Escreva o texto antes de marcar como publicado.','aw'); return; }
  const sel = document.getElementById('mn-prod');
  const ficha = (sel && sel.value) ? await dbGet('programas', Number(sel.value)) : null;
  await dbAdd('publicacoes', {roteiroId:0, origem:'midia', produto:ficha?ficha.produto:'', fichaId:ficha?ficha.id:null,
    plataforma:R.pid, titulo:ficha?ficha.produto:tit, tituloPlat:ficha?ficha.produto:tit,
    texto:tit, arquivo:a?a.value.trim():'', canalId:MID2.canal, dtPub:hoje(), views:0, receita:0});
  toast(R.nome+' marcado como publicado.','ag');
  mid2Aba('igpub');
}

/* =========================================================================
   CANAIS DE TEXTO (WhatsApp, Telegram): fila de ofertas de afiliado
   O que se envia é a oferta, não um vídeo. A fila vem das fichas de afiliado
   (as mesmas da Vitrine); a mensagem leva o SEU link e o aviso de publicidade.
   Quem foi enviado há mais tempo (ou nunca) vem primeiro, para o canal não
   repetir o mesmo produto enquanto outros esperam. Nada é enviado daqui:
   copiar, colar e "marcar como enviada" é o caminho que as duas redes deixam.
   ========================================================================= */
let MID2_OF = { canal:'', i:0, editando:false, atual:null };
const nkOf = s => String(s||'').trim().toLowerCase();
function mid2OfLink(c, R){
  const l = (c && c.link) || '';
  if(l) return l;
  return (R.pid==='wa' && typeof zapCanal==='function') ? (zapCanal().link || '') : '';
}
function mid2OfLinkValido(R, u){
  u = String(u||'').trim();
  if(R.pid==='wa') return zapLinkValido(u);
  return /^https:\/\/t\.me\/(\+|joinchat\/)?[A-Za-z0-9_-]{4,}/.test(u);
}
function mid2OfTexto(R, f, prod){
  if(R.pid==='wa') return zapMensagem(f, prod, { loja:true });
  /* Telegram: texto simples, sem marcação, que cola igual em qualquer aparelho */
  const nome = f.produto || (prod && prod.n) || '';
  const preco = Number(f.preco) || Number(prod && prod.preco) || 0, de = Number(prod && prod.de) || 0;
  const gancho = (prod && prod.gancho) || f.beneficio || '';
  const nota = Number(prod && prod.nota) || 0, vend = Number(prod && prod.vend) || 0;
  let t = '🔥 ' + nome + '\n';
  if(de && de > preco) t += '\nDe ' + moeda(de) + ' por ' + moeda(preco); else if(preco) t += '\nPor ' + moeda(preco);
  const social = []; if(nota) social.push('⭐ ' + qtd(nota,1).replace('.',',')); if(vend) social.push(qtd(vend,0) + '+ vendidos');
  if(social.length) t += '\n' + social.join(' · ');
  if(f.plataforma) t += '\n🛒 ' + f.plataforma;
  if(gancho) t += '\n\n' + gancho;
  if(f.url) t += '\n\n👉 ' + f.url;
  t += '\n\nPublicidade — ganho comissão por venda.';
  return t;
}
async function mid2OfFila(c, R){
  const fila = await zapFila();
  const pubs = mid2PubsDoCanal(c, await dbGetAll('publicacoes'));
  const ultimo = {};
  pubs.forEach(p=>{ const k = nkOf(p.produto), t = String(p.em || p.dtPub || ''); if(k && t > (ultimo[k]||'')) ultimo[k] = t; });
  const prontos = fila.prontos.map(p=>({ ...p, texto: mid2OfTexto(R, p.ficha, p.produto), ultimo: ultimo[nkOf(p.nome)] || '' }))
    .sort((a,b)=> a.ultimo.localeCompare(b.ultimo) || String(a.nome).localeCompare(String(b.nome)));
  return { prontos, semLink: fila.semLink };
}
async function mid2OfPostar(){
  const R = mid2Rede(), c = mid2CanalAtual(), body = document.getElementById('mid-body');
  if(MID2_OF.canal !== c.id) MID2_OF = { canal:c.id, i:0, editando:false, atual:null };
  const link = mid2OfLink(c, R);
  const F = await mid2OfFila(c, R);
  if(MID2_OF.i >= F.prontos.length) MID2_OF.i = 0;
  const cur = F.prontos[MID2_OF.i] || null;
  MID2_OF.atual = cur ? { fichaId:cur.id, nome:cur.nome } : null;
  let h = `<div class="card"><div class="hd"><i class="ti ${R.icone}"></i>Endereço do ${esc(R.nome2||R.nome)}</div><div class="bd">`;
  if(link && !MID2_OF.editando){
    h += `<div class="tt mono" style="word-break:break-all;margin-bottom:8px">${esc(link)}</div>
      <div class="brow"><button class="btn gh sm" onclick="mid2OfAbrir()"><i class="ti ti-external-link"></i>Abrir o canal</button>
      <button class="btn gh sm" onclick="mid2OfEditarLink()"><i class="ti ti-edit"></i>Trocar o link</button></div>`;
  }else{
    h += `<div class="fg"><label>Link do canal</label><input id="mo-link" value="${esc(link)}" placeholder="${R.pid==='wa'?'https://whatsapp.com/channel/XXXXXXXX':'https://t.me/nomedocanal'}"></div>
      <div class="hint">${R.pid==='wa'
        ? 'O canal é criado no celular, na sua conta. O endereço dele começa com whatsapp.com/channel/. Link de grupo (chat.whatsapp.com) não serve aqui.'
        : 'Cole o endereço do seu canal ou grupo. Ele começa com t.me/.'}</div>
      <div class="brow"><button class="btn gn sm" onclick="mid2OfSalvarLink()"><i class="ti ti-device-floppy"></i>Guardar link</button></div>`;
  }
  h += `</div></div>`;

  h += `<div class="card"><div class="hd"><i class="ti ti-send"></i>Oferta da vez<span class="sp"></span>
      <span class="tt">${F.prontos.length} produto(s) com link de afiliado</span></div><div class="bd">`;
  if(!cur){
    h += `<div class="empty"><i class="ti ti-link"></i><b>Nenhum produto de afiliado com link</b>${F.semLink.length
      ? 'Sem link você não ganha comissão. Complete o link na ficha do produto.'
      : 'Cadastre os produtos em Produtos → Vitrine de afiliados. Eles aparecem aqui com a mensagem pronta.'}</div>`;
  }else{
    h += `<div class="tt" style="margin-bottom:6px"><b>${esc(cur.nome)}</b>${cur.ficha.plataforma?' · '+esc(cur.ficha.plataforma):''}
        · ${cur.ultimo ? 'último envio em '+esc(cur.ultimo.slice(0,10)) : 'ainda não enviado'}</div>
      <textarea id="mo-txt" rows="9" style="width:100%;box-sizing:border-box" oninput="mid2OfContar()">${esc(cur.texto)}</textarea>
      <div class="tt" id="mo-info" style="margin:4px 0 8px"></div>
      <div class="brow" style="flex-wrap:wrap">
        <button class="btn gn sm" onclick="mid2OfCopiar()"><i class="ti ti-copy"></i>Copiar mensagem</button>
        <button class="btn gh sm" onclick="mid2OfAbrir()"><i class="ti ti-external-link"></i>Abrir o ${esc(R.nome)}</button>
        <button class="btn sm" onclick="mid2OfMarcar()"><i class="ti ti-check"></i>Marcar como enviada</button>
        <button class="btn gh sm" onclick="mid2OfPular()"><i class="ti ti-chevron-right"></i>Pular para a próxima</button></div>`;
  }
  h += `</div></div>`;

  if(F.prontos.length > 1){
    h += `<div class="card"><div class="hd"><i class="ti ti-list-check"></i>Fila (do que está há mais tempo sem sair)</div><div class="bd">
      <table><thead><tr><th>Produto</th><th>Loja</th><th style="text-align:right">Comissão</th><th>Último envio</th><th></th></tr></thead><tbody>
      ${F.prontos.map((p,i)=>{ const g = num(p.ficha.preco)*num(p.ficha.comissao)/100;
        return `<tr><td>${esc(p.nome)}</td><td class="tt">${esc(p.ficha.plataforma||'')}</td>
        <td style="text-align:right">${num(p.ficha.comissao) ? num(p.ficha.comissao)+'%' : '—'}${g ? ' · '+moeda(g) : ''}</td>
        <td class="tt">${p.ultimo ? esc(p.ultimo.slice(0,10)) : 'nunca'}</td>
        <td style="text-align:right">${i===MID2_OF.i ? '<span class="tt">na vez</span>' : `<button class="btn xs gh" onclick="mid2OfUsar(${i})">Usar</button>`}</td></tr>`; }).join('')}
      </tbody></table></div></div>`;
  }
  if(F.semLink.length){
    h += `<div class="card"><div class="hd"><i class="ti ti-alert-triangle"></i>Sem link de afiliado (${F.semLink.length})</div><div class="bd">
      <div class="tt">${F.semLink.map(f=>esc(f.produto)).join(' · ')}</div>
      <div class="tt" style="margin-top:6px">Esses produtos ficam fora da fila até ganharem o link.</div></div></div>`;
  }
  body.innerHTML = h;
  mid2OfContar();
}
function mid2OfContar(){
  const t = document.getElementById('mo-txt'), i = document.getElementById('mo-info'); if(!t || !i) return;
  const R = mid2Rede(), n = t.value.length;
  i.textContent = n + (R.leg ? '/' + R.leg : '') + ' caracteres' + (R.leg && n > R.leg ? ' — passou do limite do ' + R.nome + '.' : '.');
}
async function mid2OfCopiar(){
  const t = document.getElementById('mo-txt'); if(!t || !t.value.trim()){ toast('Nada para copiar.','aw'); return; }
  try{ await navigator.clipboard.writeText(t.value); toast('Mensagem copiada. Cole no canal e envie.','ag'); }
  catch(e){ toast('Não consegui copiar. Selecione o texto e use Ctrl+C.','aw'); }
}
function mid2OfAbrir(){
  const R = mid2Rede(), l = mid2OfLink(mid2CanalAtual(), R) || R.url;
  if(typeof abrirFora==='function') abrirFora(l);
}
function mid2OfEditarLink(){ MID2_OF.editando = true; mid2OfPostar(); }
async function mid2OfSalvarLink(){
  const R = mid2Rede(), u = val('mo-link').trim();
  if(R.pid==='wa' && zapEhLinkDeGrupo(u)){ toast('Esse é o link de um GRUPO (chat.whatsapp.com). O do canal começa com whatsapp.com/channel/.','aw'); return; }
  if(!mid2OfLinkValido(R, u)){ toast(R.pid==='wa' ? 'O link do canal tem que ser assim: https://whatsapp.com/channel/XXXXXXXX' : 'O link tem que ser assim: https://t.me/nomedocanal','aw'); return; }
  await mid2Carregar();
  const c = MID2_REG.canais.find(x=>x.id===MID2.canal); if(!c) return;
  c.link = u;
  await dbPut('config', { id:MID2_REG.id, chave:'midia_canais', canais:MID2_REG.canais });
  MID2_OF.editando = false; toast('Link do canal guardado.','ag'); mid2OfPostar();
}
function mid2OfPular(){ MID2_OF.i++; mid2OfPostar(); }
function mid2OfUsar(i){ MID2_OF.i = i; mid2OfPostar(); }
async function mid2OfMarcar(){
  const R = mid2Rede(), t = document.getElementById('mo-txt'), a = MID2_OF.atual;
  if(!a || !t || !t.value.trim()){ toast('Não há oferta para marcar.','aw'); return; }
  await dbAdd('publicacoes', {roteiroId:0, origem:'midia', produto:a.nome, fichaId:a.fichaId, plataforma:R.pid,
    titulo:a.nome, tituloPlat:a.nome, texto:t.value.trim(), arquivo:'', canalId:MID2.canal,
    dtPub:hoje(), em:new Date().toISOString(), views:0, receita:0});
  MID2_OF.i = 0;
  toast('Oferta marcada como enviada: '+a.nome+'.','ag');
  mid2OfPostar();
}

async function mid2IgPublicadas(){
  const R = mid2Rede();
  const body = document.getElementById('mid-body');
  const pubs = mid2PubsDoCanal(mid2CanalAtual(), await dbGetAll('publicacoes'))
    .sort((a,b)=>String(b.dtPub||'').localeCompare(String(a.dtPub||'')));
  if(!pubs.length){
    body.innerHTML = `<div class="card"><div class="bd"><div class="empty"><i class="ti ti-list-check"></i><b>Nada registrado ainda</b>
      Os vídeos que você marcar como publicados no JeV (Garimpo, Pauta, Publicar um vídeo) aparecem aqui, com data e resultado.
      O que a Postagem Automática envia sozinha fica na fila dela: use <span class="mono">.\\postar.bat fila</span>.</div></div></div>`;
    return;
  }
  const tv = pubs.reduce((s,p)=>s+num(p.views),0), tr = pubs.reduce((s,p)=>s+num(p.receita)+num(p.comissao),0);
  body.innerHTML = `<div class="card"><div class="hd"><i class="ti ti-list-check"></i>${R.oferta ? 'Ofertas enviadas · ' + R.nome : 'Publicadas no ' + R.nome}
      <span class="sp"></span><span class="tt">${pubs.length} vídeo(s) · ${tv.toLocaleString('pt-BR')} views · ${moeda(tr)}</span></div>
    <div class="bd"><table><thead><tr><th>Data</th><th>Título</th><th>Origem</th><th style="text-align:right">Views</th><th style="text-align:right">Vendas</th></tr></thead><tbody>
    ${pubs.map(p=>`<tr><td>${esc(p.dtPub||'')}</td><td>${esc(p.tituloPlat||p.titulo||p.produto||'')}</td>
      <td class="tt">${esc(p.origem||'pauta')}</td><td style="text-align:right">${num(p.views).toLocaleString('pt-BR')}</td>
      <td style="text-align:right">${num(p.vendas)||0}</td></tr>`).join('')}</tbody></table></div></div>`;
}

async function mid2IgConta(){
  const R = mid2Rede();
  const body = document.getElementById('mid-body');
  const r = R.info || (typeof CEN_REDES!=='undefined' && CEN_REDES.find(x=>x.id===R.cen)) || {};
  const bloco = (ic,t,txt) => txt ? `<div style="margin-bottom:11px"><b style="font-size:12.5px"><i class="ti ${ic}"></i> ${t}</b>
    <div class="tt" style="margin-top:3px;line-height:1.5">${esc(txt)}</div></div>` : '';
  const cmd = (t,c) => `<div class="brow" style="margin-top:6px"><button class="btn gh sm" onclick="igCopiar(${esc(JSON.stringify(c))})"><i class="ti ti-copy"></i>${esc(t)}</button></div>`;
  body.innerHTML = `<div class="card"><div class="hd"><i class="ti ${R.icone}"></i>Conta e regras
      <span class="sp"></span><a class="btn sm gh" href="${esc(r.url||R.url)}" target="_blank" rel="noopener" onclick="abrirFora && abrirFora(this.href); return false"><i class="ti ti-external-link"></i>Abrir o ${R.nome}</a></div><div class="bd">
      <div class="al ai" style="margin-bottom:12px"><i class="ti ti-info-circle"></i><div>${R.oferta
        ? `<b>Sem envio automático por aqui.</b> O JeV escolhe a oferta da vez e escreve a mensagem com o seu link e o aviso de publicidade. Você cola no canal e marca como enviada na aba Enviadas.`
        : R.manual
        ? `<b>Sem envio automático por aqui.</b> O JeV prepara o vídeo e o texto, você envia pela própria rede e marca como publicado na aba Publicadas.${R.pid==='fb'?' A Central de Canais também publica na Página do Facebook, se você conectar a Página lá (aba Publicar nas redes do Canal Dark).':''}`
        : R.rascunho
        ? `<b>Situação anotada em 29/11/2026:</b> conta @juvenilwork conectada à Postagem Automática em <b>modo rascunho</b> (app próprio no modo Sandbox do TikTok),
        rotina ligada. O vídeo chega ao app do celular e você publica por lá.`
        : `<b>Situação anotada em 29/11/2026:</b> conta profissional ligada a uma Página do Facebook,
        conectada à Postagem Automática (app da Meta "Juvenil Work Postagem"), rotina de 15 minutos ligada e fila vazia.`}
        ${R.manual?'':' O JeV não consegue consultar isso sozinho: para ver o estado de agora, use "Ver status" abaixo.'}</div></div>
      ${bloco('ti-cash','Monetização',r.monet)}
      ${bloco('ti-plug','Como se posta',r.como)}
      ${bloco('ti-receipt','Custo',r.custo)}
      ${bloco('ti-alert-triangle','Atenção',r.risco)}
      ${bloco('ti-list-check','Próximo passo',r.passo)}
      ${R.manual ? '' : `      <div style="border-top:1px solid var(--bg3);padding-top:10px"><b style="font-size:12.5px">Comandos úteis (PowerShell, na pasta da Postagem Automática)</b>
        <div class="brow" style="margin-top:6px;flex-wrap:wrap">
          <button class="btn gh sm" onclick="igCopiar('.\\\\postar.bat status')"><i class="ti ti-list-check"></i>Ver status</button>
          <button class="btn gh sm" onclick="igCopiar('.\\\\postar.bat fila')"><i class="ti ti-clock"></i>Ver fila</button>
          <button class="btn gh sm" onclick="igCopiar('.\\\\postar.bat desligar ${R.cmd}')"><i class="ti ti-x"></i>Desligar o ${R.nome}</button></div></div>`}
    </div></div>`;
}

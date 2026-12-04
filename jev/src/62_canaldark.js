/* ============================================================
   62_canaldark.js — Mídias > Vídeos no modelo do Canal Dark
   Mostra os vídeos produzidos pelo Pipeline Canal Dark PRO (cartões por situação,
   gaveta com player, para postar, produção e roteiro, aprovar e pedir ajuste).
   Os dados vêm da "ponte" local (canal-dark-ponte\ponte.js, 127.0.0.1:3150), que só
   lê as pastas do canal e chama o canal.bat do próprio produto.
   O registro antigo de pauta e receita continua intacto, logo abaixo.
   ============================================================ */
const CDK_URL = 'http://127.0.0.1:3150';
const CDK_SIT = {
  produzindo:{ nome:'Produzindo',        cor:'#2563EB' },
  imagens:   { nome:'Esperando imagens', cor:'#B45309' },
  ok:        { nome:'Esperando OK',      cor:'#C28A00' },
  agendado:  { nome:'Agendado',          cor:'#7C3AED' },
  noar:      { nome:'No ar',             cor:'#1F7A44' },
  parado:    { nome:'Parado',            cor:'#C0392B' }
};
let CDK = { aba:'videos', filtro:'todos', canal:'', canais:[], videos:[], off:false, msg:'', timer:null, aberto:null, abaGav:'postar' };

async function cdkGet(rota){
  const r = await fetch(CDK_URL+rota, {cache:'no-store'});
  return r.json();
}
async function cdkPost(corpo){
  const r = await fetch(CDK_URL+'/acao', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(corpo)});
  return r.json();
}
const cdkArq = (v,rel)=> `${CDK_URL}/arq/${encodeURIComponent(v.canal)}/${encodeURIComponent(v.id)}/${rel.split('/').map(encodeURIComponent).join('/')}`;
const cdkDur = s => { s=Math.round(Number(s)||0); return s? Math.floor(s/60)+':'+String(s%60).padStart(2,'0') : ''; };

async function cdkCarregar(){
  try{
    const s = await cdkGet('/saude');
    if(!s.ok) throw new Error('ponte');
    CDK.canais = s.canais||[];
    if(!CDK.canal || !CDK.canais.some(c=>c.id===CDK.canal)) CDK.canal = s.atual || (CDK.canais[0]&&CDK.canais[0].id) || '';
    const l = CDK.canal ? await cdkGet('/videos?canal='+encodeURIComponent(CDK.canal)) : {ok:true,videos:[]};
    CDK.videos = l.videos||[]; CDK.off = false; CDK.msg = s.instalado ? '' : 'A ponte achou a pasta, mas não achou o canal.bat do Canal Dark.';
  }catch(e){ CDK.off = true; CDK.videos = []; }
}

/* canais do JeV que ainda não estão ligados ao Pipeline Canal Dark: mostra o formato e o setor da equipe */
function cdkInfoCanal(){
  const c = CDK.canais.find(x=>x.id===CDK.canal); if(!c || !c.extra) return '';
  return `<div class="al"><i class="ti ti-info-circle"></i><div><b>${esc(c.nome)}</b>${c.formato?' · '+esc(c.formato):''}<br>
    ${c.resumo?esc(c.resumo)+'<br>':''}${c.setor?'Equipe de agentes: setor <span class="mono">'+esc(c.setor)+'</span> na sede. ':''}
    Os vídeos deste canal aparecem aqui quando houver pastas em <span class="mono">C:\\JeV\\canais\\${esc(c.id)}\\videos</span>.</div></div>`;
}
function cdkPara(){ if(CDK.timer){ clearInterval(CDK.timer); CDK.timer=null; } }
function cdkLigaRelogio(){
  cdkPara();
  CDK.timer = setInterval(async ()=>{
    if(MID_TAB!=='videos' || !document.getElementById('cdk-raiz')){ cdkPara(); return; }
    if(document.querySelector('#mk-form.on, .modal.on')) return;   /* não mexe com a gaveta aberta */
    await cdkCarregar(); cdkDesenha();
  }, 6000);
}

async function midTabVideos(canais,videos){
  const body = document.getElementById('mid-body');
  /* no Mídia novo não há registro antigo embaixo: só o painel do Canal Dark */
  if(typeof MID2!=='undefined' && !MID2.legado){
    body.innerHTML = '<div id="cdk-raiz"></div>';
    await cdkCarregar(); cdkDesenha(); cdkLigaRelogio();
    return;
  }
  await midTabVideosLegado(canais,videos);
  const legado = body.innerHTML;
  body.innerHTML = `<div id="cdk-raiz"></div>
    <details class="cdk-leg" style="margin-top:14px"><summary class="tt" style="cursor:pointer;padding:6px 2px">
      <i class="ti ti-chart-bar"></i> Registro de pauta e receita (views, curtidas, RPM) — o que você já tinha</summary>${legado}</details>`;
  await cdkCarregar(); cdkDesenha(); cdkLigaRelogio();
}

function cdkEstilo(){
  return `<style>
  .cdk-chips{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}
  .cdk-chip{border:1px solid rgba(128,128,128,.35);border-radius:999px;padding:4px 12px;font-size:12.5px;cursor:pointer;background:transparent;color:inherit}
  .cdk-chip.on{background:#C0392B;border-color:#C0392B;color:#fff}
  .cdk-chip b{opacity:.75;margin-left:4px}
  .cdk-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
  .cdk-card{border:1px solid rgba(128,128,128,.3);border-radius:12px;overflow:hidden;background:rgba(128,128,128,.06);display:flex;flex-direction:column}
  .cdk-img{position:relative;aspect-ratio:16/9;background:rgba(128,128,128,.18);cursor:pointer;display:flex;align-items:center;justify-content:center;color:#888;font-size:12px}
  .cdk-img img{width:100%;height:100%;object-fit:cover;display:block}
  .cdk-st{position:absolute;left:8px;top:8px;color:#fff;font-size:11.5px;font-weight:600;border-radius:999px;padding:2px 9px}
  .cdk-du{position:absolute;right:8px;bottom:8px;background:rgba(0,0,0,.72);color:#fff;font-size:11.5px;border-radius:6px;padding:1px 6px}
  .cdk-ct{padding:10px 12px;flex:1}
  .cdk-ct b{display:block;line-height:1.25;margin-bottom:4px;cursor:pointer}
  .cdk-bar{height:4px;background:rgba(128,128,128,.25);border-radius:4px;overflow:hidden;margin-top:6px}
  .cdk-bar i{display:block;height:100%;background:#2563EB}
  .cdk-ac{display:flex;gap:8px;padding:0 12px 12px}
  .cdk-sh{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
  .cdk-sh video,.cdk-sh .cdk-cv{width:100%;aspect-ratio:9/16;object-fit:cover;border-radius:10px;background:#111}
  .cdk-gav{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:16px}
  @media(max-width:860px){.cdk-gav{grid-template-columns:1fr}}
  .cdk-gav video{width:100%;border-radius:10px;background:#000;max-height:46vh}
  .cdk-tabs{display:flex;gap:4px;margin:10px 0}
  .cdk-tabs button{border:1px solid rgba(128,128,128,.35);background:transparent;color:inherit;border-radius:8px;padding:5px 12px;cursor:pointer}
  .cdk-tabs button.on{background:rgba(128,128,128,.22);font-weight:600}
  .cdk-caixa{border:1px solid rgba(128,128,128,.3);border-radius:10px;padding:10px 12px;margin-bottom:10px}
  .cdk-pre{white-space:pre-wrap;font-size:13px;line-height:1.45;margin:4px 0 0}
  .cdk-capas{display:flex;gap:8px;flex-wrap:wrap}
  .cdk-capas img{width:150px;border-radius:8px;border:2px solid transparent}
  .cdk-capas img.on{border-color:#C0392B}
  </style>`;
}

function cdkFiltrados(){
  let l = CDK.videos;
  if(CDK.filtro!=='todos') l = l.filter(v=>v.status===CDK.filtro);
  return l;
}

function cdkDesenha(){
  const raiz = document.getElementById('cdk-raiz'); if(!raiz) return;
  if(CDK.off){
    raiz.innerHTML = cdkEstilo() + `<div class="card"><div class="hd"><i class="ti ti-video"></i>Vídeos do Canal Dark</div><div class="bd">
      <div class="al aw"><i class="ti ti-plug"></i><div><b>A ponte do Canal Dark não está ligada.</b><br>
      Se o computador acabou de ligar, espere alguns segundos e clique em Atualizar. Para ela ficar sempre ligada sozinha, dê dois cliques, uma única vez, em
      <span class="mono">C:\\JeV\\jev-empreendimentos\\canal-dark-ponte\\INSTALAR_PONTE_AUTOMATICA.bat</span>. Depois disso ela liga com o Windows, sem janela, e se religa se cair. Ela só lê as pastas do Canal Dark e chama o programa dele; nada sai do seu computador.</div></div>
      <div style="margin-top:10px"><button class="btn sm" onclick="cdkAtualizar()"><i class="ti ti-refresh"></i>Atualizar</button></div></div></div>`;
    return;
  }
  const cont = {todos:CDK.videos.length}; Object.keys(CDK_SIT).forEach(k=>cont[k]=CDK.videos.filter(v=>v.status===k).length);
  const nShorts = CDK.videos.reduce((s,v)=>s+v.shorts.length,0);
  let h = cdkEstilo() + `<div class="card"><div class="hd"><i class="ti ti-video"></i>Vídeos do Canal Dark<span class="sp"></span>
      ${CDK.canais.length>1?`<select class="sel" onchange="cdkTrocaCanal(this.value)">${CDK.canais.map(c=>`<option value="${esc(c.id)}" ${c.id===CDK.canal?'selected':''}>${esc(c.nome)}</option>`).join('')}</select>`:`<span class="tt">${esc((CDK.canais[0]||{}).nome||'')}</span>`}
      <button class="btn sm gh" onclick="cdkAtualizar()"><i class="ti ti-refresh"></i>Atualizar</button></div><div class="bd">
      ${CDK.msg?`<div class="al aw"><i class="ti ti-alert-circle"></i>${esc(CDK.msg)}</div>`:''}
      ${cdkInfoCanal()}
      <div class="cdk-tabs"><button class="${CDK.aba==='videos'?'on':''}" onclick="cdkAba('videos')">Vídeos ${CDK.videos.length}</button>
        <button class="${CDK.aba==='shorts'?'on':''}" onclick="cdkAba('shorts')">Shorts ${nShorts}</button></div>`;
  if(CDK.aba==='videos'){
    h += `<div class="cdk-chips"><button class="cdk-chip ${CDK.filtro==='todos'?'on':''}" onclick="cdkFiltro('todos')">Todos</button>
      ${Object.keys(CDK_SIT).map(k=>`<button class="cdk-chip ${CDK.filtro===k?'on':''}" onclick="cdkFiltro('${k}')">${CDK_SIT[k].nome}${cont[k]?`<b>${cont[k]}</b>`:''}</button>`).join('')}</div>`;
    const l = cdkFiltrados();
    if(!l.length) h += `<div class="empty"><i class="ti ti-video-off"></i><b>Nenhum vídeo ${CDK.filtro==='todos'?'ainda':'nesta situação'}</b>
      Para pedir um vídeo, abra o painel do Canal Dark (<span class="mono">ABRIR.bat</span>) e use a aba Conversa.</div>`;
    else h += `<div class="cdk-grade">${l.map(cdkCartao).join('')}</div>`;
  }else{
    const sh = []; CDK.videos.forEach(v=>v.shorts.forEach(s=>sh.push({v,s})));
    h += sh.length ? `<div class="cdk-sh">${sh.map(({v,s})=>`<div><video controls preload="none" ${s.capa?`poster="${cdkArq(v,s.capa)}"`:''} src="${cdkArq(v,s.arquivo)}"></video>
        <div class="tt" style="margin-top:4px">${esc(s.id)} · ${cdkDur(s.duracao)}<br>${esc(v.titulo)}</div>
        <button class="btn xs gh" onclick="cdkCopiaPostar('${esc(v.canal)}','${esc(v.id)}','${esc(s.id)}')"><i class="ti ti-copy"></i>Comando de postagem</button></div>`).join('')}</div>`
      : `<div class="empty"><i class="ti ti-video-off"></i><b>Nenhum short pronto</b>Os shorts aparecem aqui quando o vídeo termina de produzir.</div>`;
  }
  raiz.innerHTML = h + `</div></div>`;
}

function cdkCartao(v){
  const s = CDK_SIT[v.status]||CDK_SIT.parado;
  const p = v.progresso && v.status==='produzindo' ? v.progresso : null;
  const pct = p && p.total ? Math.min(100,Math.round(p.feito/p.total*100)) : 0;
  let linha = '';
  if(p) linha = `<span class="tt">${esc(p.mensagem||p.etapa||'produzindo')}</span><div class="cdk-bar"><i style="width:${pct}%"></i></div>`;
  else if(v.status==='parado') linha = `<span class="tt" style="color:#C0392B">${esc((v.detalhe||'parou').slice(0,110))}</span>`;
  else if(v.status==='ok' && v.etapa==='produzindo') linha = `<span class="tt">retocando · ${esc(v.detalhe||'')}</span>`;
  else if(v.reaprovar) linha = `<span class="tt">mudou depois da aprovação: aprove de novo</span>`;
  else linha = `<span class="tt">${v.legenda?'com legenda':''}${v.shorts.length?` · ${v.shorts.length} short(s)`:''}</span>`;
  const botoes = v.status==='ok'
    ? `<button class="btn sm gn" onclick="cdkAprovar('${esc(v.canal)}','${esc(v.id)}')"><i class="ti ti-check"></i>Aprovar</button>
       <button class="btn sm gh" onclick="cdkAjuste('${esc(v.canal)}','${esc(v.id)}')">Pedir ajuste</button>`
    : v.status==='parado'
    ? `<button class="btn sm gh" onclick="cdkRetomar('${esc(v.canal)}','${esc(v.id)}')"><i class="ti ti-refresh"></i>Retomar</button>
       <button class="btn sm gh" onclick="cdkAbrir('${esc(v.canal)}','${esc(v.id)}')">Detalhes</button>`
    : `<button class="btn sm gh" onclick="cdkAbrir('${esc(v.canal)}','${esc(v.id)}')">Detalhes</button>`;
  return `<div class="cdk-card"><div class="cdk-img" onclick="cdkAbrir('${esc(v.canal)}','${esc(v.id)}')">
      ${v.capa?`<img loading="lazy" src="${cdkArq(v,v.capa)}" alt="">`:'sem capa'}
      <span class="cdk-st" style="background:${s.cor}">${s.nome}</span>${v.duracao?`<span class="cdk-du">${cdkDur(v.duracao)}</span>`:''}</div>
    <div class="cdk-ct"><b onclick="cdkAbrir('${esc(v.canal)}','${esc(v.id)}')">${esc(v.titulo)}</b>${linha}</div>
    <div class="cdk-ac">${botoes}</div></div>`;
}

function cdkAba(a){ CDK.aba=a; cdkDesenha(); }
function cdkFiltro(f){ CDK.filtro=f; cdkDesenha(); }
async function cdkTrocaCanal(id){ CDK.canal=id; await cdkCarregar(); cdkDesenha(); }
async function cdkAtualizar(){ await cdkCarregar(); cdkDesenha(); toast(CDK.off?'A ponte continua desligada.':'Atualizado.', CDK.off?'aw':undefined); }

async function cdkAcao(canal,id,acao,texto,okMsg){
  try{
    const r = await cdkPost({canal,id,acao,texto});
    if(r.ok){ toast(okMsg||r.mensagem||'Feito.'); }
    else{ toast((r.erro||r.mensagem||'O Canal Dark recusou.').split('\n').slice(-2).join(' '),'aw'); }
    await cdkCarregar(); cdkDesenha(); return r;
  }catch(e){ toast('Não consegui falar com a ponte do Canal Dark.','aw'); return {ok:false}; }
}
function cdkAprovar(canal,id){
  confirmar('Aprovar e agendar','O Canal Dark confere as checagens e, estando tudo certo, o vídeo entra na agenda do YouTube na próxima publicação. Aprovar não publica na hora.',
    async()=>{ closeModal('mk-form'); await cdkAcao(canal,id,'aprovar','','Aprovado. Entra na agenda do YouTube.'); });
}
function cdkAjuste(canal,id){
  modal('Pedir ajuste','ti-edit',`<div class="fg"><label>O que mudar neste vídeo?</label>
    <textarea id="cdk-aj" placeholder="Ex.: trocar a capa, encurtar o short, mudar o título"></textarea></div>
    <div class="tt">O vídeo volta para ajuste e sai da agenda se ainda não subiu. Depois, peça a refação pela Conversa do painel do Canal Dark.</div>`,
    `<button class="btn gh" onclick="closeModal('mk-form')">Cancelar</button>
     <button class="btn gn" onclick="cdkAjusteOk('${esc(canal)}','${esc(id)}')">Pedir ajuste</button>`);
}
async function cdkAjusteOk(canal,id){
  const t = val('cdk-aj'); if(!t){ toast('Diga o que mudar.','aw'); return; }
  closeModal('mk-form'); await cdkAcao(canal,id,'ajuste',t,'Pedido de ajuste registrado.');
}
async function cdkRetomar(canal,id){ await cdkAcao(canal,id,'retomar','','Retomado: volta para a fila.'); }
async function cdkAbrirPasta(canal,id){ await cdkAcao(canal,id,'abrir-pasta','','Pasta aberta.'); }

function cdkCopiaPostar(canal,id,sid){
  const v = CDK.videos.find(x=>x.canal===canal&&x.id===id); if(!v) return;
  const s = v.shorts.find(x=>x.id===sid); if(!s) return;
  const q = t => "'"+String(t).replace(/'/g,"''")+"'";
  const leg = (s.titulo||v.titulo).replace(/\s*#shorts\s*$/i,'').trim();
  const cmd = `.\\postar.bat agendar ${q(s.caminho)} --legenda ${q(leg)} --redes instagram,tiktok --quando 'AAAA-MM-DD HH:MM'`;
  (navigator.clipboard?navigator.clipboard.writeText(cmd):Promise.reject()).then(
    ()=>toast('Comando copiado. Troque a data e cole no PowerShell da Postagem Automática.'),
    ()=>modal('Comando de postagem','ti-copy',`<textarea readonly style="width:100%;min-height:90px" onclick="this.select()">${esc(cmd)}</textarea>`,
      `<button class="btn gh" onclick="closeModal('mk-form')">Fechar</button>`));
}

async function cdkAbrir(canal,id){
  CDK.aberto = {canal,id}; CDK.abaGav='postar';
  let d; try{ d = (await cdkGet(`/video/${encodeURIComponent(canal)}/${encodeURIComponent(id)}`)).video; }catch(e){ d=null; }
  if(!d){ toast('Não consegui abrir este vídeo.','aw'); return; }
  CDK.det = d; cdkGaveta();
}
function cdkGavAba(a){ CDK.abaGav=a; cdkGaveta(true); }
function cdkGaveta(soMiolo){
  const d = CDK.det, s = CDK_SIT[d.status]||CDK_SIT.parado;
  const aba = CDK.abaGav;
  let m = '';
  if(aba==='postar'){
    m = (d.capas.length?`<div class="cdk-caixa"><b>Capas</b><div class="cdk-capas" style="margin-top:6px">${d.capas.map((c,i)=>`<img class="${i===0?'on':''}" src="${cdkArq(d,c)}" alt="">`).join('')}</div></div>`:'')
      + `<div class="cdk-caixa"><b>Título</b><p class="cdk-pre">${esc(d.titulo)}</p>${d.titulos_alt.length?`<div class="tt" style="margin-top:6px">Outras opções:<br>${d.titulos_alt.map(esc).join('<br>')}</div>`:''}</div>
         <div class="cdk-caixa"><b>Descrição</b><p class="cdk-pre">${esc(d.descricao)}</p></div>
         ${d.tags.length?`<div class="cdk-caixa"><b>Tags</b><p class="cdk-pre">${d.tags.map(esc).join(', ')}</p></div>`:''}
         ${d.para_criancas?`<div class="tt"><i class="ti ti-info-circle"></i> Marcado como feito para crianças.</div>`:''}`;
  }else if(aba==='producao'){
    m = (d.qa?`<div class="cdk-caixa"><b>Checagens (QA)</b> ${d.qa.ok?'<span style="color:#1F7A44">passou</span>':'<span style="color:#C0392B">não passou</span>'}
        ${d.qa.erros.map(e=>`<p class="cdk-pre" style="color:#C0392B">• ${esc(e)}</p>`).join('')}${d.qa.avisos.map(e=>`<p class="cdk-pre">• ${esc(e)}</p>`).join('')}</div>`:'')
      + `<div class="cdk-caixa"><b>Histórico</b>${d.historico.map(h=>`<div class="tt">${esc(h.quando)} · ${esc(h.etapa)} · ${esc((h.detalhe||'').slice(0,140))}</div>`).join('')}</div>`;
  }else{
    m = d.roteiro.length ? d.roteiro.map(b=>`<div class="cdk-caixa"><span class="tt">${esc(b.id)} ${esc(b.tipo)}</span><p class="cdk-pre">${esc(b.texto)}</p></div>`).join('')
      : `<div class="tt">O roteiro ainda não está pronto.</div>`;
  }
  const shorts = d.shorts.length ? `<div style="margin-top:12px"><b class="tt">SHORTS ${d.shorts.length}</b><div class="cdk-sh" style="margin-top:6px">${d.shorts.map(x=>`<div>
      <video controls preload="none" ${x.capa?`poster="${cdkArq(d,x.capa)}"`:''} src="${cdkArq(d,x.arquivo)}"></video>
      <div class="tt">${esc(x.id)} · ${cdkDur(x.duracao)}</div>
      <button class="btn xs gh" onclick="cdkCopiaPostar('${esc(d.canal)}','${esc(d.id)}','${esc(x.id)}')"><i class="ti ti-copy"></i>Comando de postagem</button></div>`).join('')}</div></div>` : '';
  const corpo = `<div class="cdk-gav"><div>
      ${d.final?`<video controls preload="metadata" ${d.capa?`poster="${cdkArq(d,d.capa)}"`:''} src="${cdkArq(d,'FINAL.mp4')}"></video>`:`<div class="empty"><i class="ti ti-video-off"></i>O vídeo final ainda não ficou pronto.</div>`}
      ${shorts}</div>
      <div><div class="cdk-caixa"><b style="color:${s.cor}">${s.nome}</b><div class="tt">${esc(d.progresso&&d.status==='produzindo'?(d.progresso.mensagem||''):(d.detalhe||''))}</div></div>
      <div class="cdk-tabs"><button class="${aba==='postar'?'on':''}" onclick="cdkGavAba('postar')">Para postar</button>
        <button class="${aba==='producao'?'on':''}" onclick="cdkGavAba('producao')">Produção</button>
        <button class="${aba==='roteiro'?'on':''}" onclick="cdkGavAba('roteiro')">Roteiro</button></div>${m}</div></div>`;
  const rodape = `<button class="btn gh" onclick="cdkAjuste('${esc(d.canal)}','${esc(d.id)}')">Pedir ajuste</button>
    <button class="btn gh" onclick="cdkAbrirPasta('${esc(d.canal)}','${esc(d.id)}')"><i class="ti ti-folder"></i>Abrir pasta</button>
    ${d.status==='ok'?`<button class="btn gn" onclick="cdkAprovar('${esc(d.canal)}','${esc(d.id)}')"><i class="ti ti-check"></i>Aprovar e agendar</button>`:''}`;
  if(soMiolo && document.getElementById('cdk-gav-corpo')){ document.getElementById('cdk-gav-corpo').innerHTML = corpo; return; }
  modal(d.titulo,'ti-video',`<div id="cdk-gav-corpo">${corpo}</div>`, rodape, 'lg');
}

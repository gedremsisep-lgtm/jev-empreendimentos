/* =========================================================================
   REDES E MOTORES — gestão de onde o vídeo vai, rede por rede

   O QUE É E O QUE NÃO É
   ---------------------
   O JeV é um arquivo que roda no navegador e guarda tudo no próprio
   computador. Por isso esta tela NÃO guarda senha nem chave de nenhuma rede,
   e NÃO posta por conta própria.

   Hoje existem DOIS motores que postam de verdade, e os dois podem escrever
   na mesma conta: a Central de Canais (da Fábrica de Reels, aba ao lado, com
   envio pronto para YouTube, Facebook, Instagram, TikTok e Pinterest) e a
   Postagem Automática (Instagram e TikTok). Esta tela existe para você
   escolher UM motor por rede e não postar o mesmo vídeo duas vezes.
   Ela faz quatro coisas:

   1. Mostra, rede por rede, como se posta, o que a rede exige para pagar e
      o que custa postar nela.
   2. Guarda a SUA decisão por rede: em uso, planejada ou descartada, e QUAL
      motor posta nela.
   3. Avisa quando a mesma rede está com dois motores.
   4. Monta o comando certo para a Postagem Automática, para você colar no
      PowerShell: postar agora, agendar ou vigiar a pasta dos vídeos.

   Levantado nas páginas oficiais e em fontes técnicas em 29/11/2026. Regra
   de plataforma muda: confira a data antes de decidir em cima de um número.
   ========================================================================= */

const CEN_DATA = '29/11/2026';

/* modo: auto = a Postagem Automática já posta · semi = o JeV abre a tela de
   envio e prepara o texto · manual = não vale automatizar */
const CEN_REDES = [
  { id:'yts', nome:'YouTube Shorts', ic:'ti-brand-youtube', cor:'#E74C3C', prio:1, modo:'auto',
    url:'https://studio.youtube.com',
    monet:'500 inscritos + 3 milhões de views de Shorts em 90 dias (fundos de fãs) · 1.000 + 10 milhões para anúncios',
    motores:['central'],
    como:'A Central de Canais já tem o envio ao YouTube pronto: sobe o vídeo na hora da aprovação e o YouTube publica no horário. Falta só conectar a conta Google em Conectores, dentro dela. A Postagem Automática não posta no YouTube.',
    custo:'Sem custo por envio. A cota padrão do projeto é de 10.000 unidades por dia; a documentação traz números diferentes de custo por envio (100 ou 1.600 unidades) — confira na página Cotas do seu projeto no Google.',
    risco:'Pela regra da API do Google, vídeos enviados por um projeto não auditado ficam PRIVADOS. Se os vídeos aparecerem privados no seu canal, é isso, e a saída é pedir a auditoria de conformidade do YouTube para o seu projeto.',
    passo:'Conectar a conta Google na Central de Canais. Se o envio sair privado, pedir a auditoria.' },
  { id:'tt', nome:'TikTok', ic:'ti-brand-tiktok', cor:'#111827', prio:2, modo:'auto',
    url:'https://www.tiktok.com/tiktokstudio/upload',
    monet:'10.000 seguidores + 100.000 views em 30 dias · vídeo precisa passar de 1 minuto para contar',
    motores:['postagem','central'],
    como:'Dois motores têm envio ao TikTok: a Postagem Automática (já conectada e ligada, em modo rascunho: o vídeo chega ao app do celular e você publica por lá) e a Central de Canais.',
    custo:'Sem custo de API.',
    risco:'Aplicativos sem auditoria do TikTok só conseguem postar em conta privada pela postagem direta. Por isso o modo é rascunho. Para postar público direto, o app precisa ser auditado pelo TikTok.',
    passo:'Escolher um motor só para o TikTok.' },
  { id:'fb', nome:'Facebook Reels', ic:'ti-brand-facebook', cor:'#1877F2', prio:3, modo:'auto',
    url:'https://business.facebook.com/latest/reels_composer',
    monet:'Programa unificado de monetização, em abertura gradual · paga também por foto e texto',
    motores:['central'],
    como:'A Central de Canais já publica Reels e vídeo na Página do Facebook (a própria rede agenda no horário). Conecte a Página em Conectores, dentro dela. A Postagem Automática não posta no Facebook.',
    custo:'Sem custo de API.',
    risco:'Se o app da Meta sair do modo de teste, a publicação na Página pode exigir revisão da Meta.',
    passo:'Conectar a Página na Central de Canais.' },
  { id:'kwai', nome:'Kwai', ic:'ti-video', cor:'#FF6B00', prio:4, modo:'manual',
    url:'https://www.kwai.com/creators',
    monet:'Cerca de 1.000 seguidores (a plataforma não publica o requisito) · saque por Pix',
    motores:['manual'],
    como:'Não encontrei API aberta de postagem para contas do Kwai no Brasil, e a Central de Canais chegou à mesma conclusão: deixa o vídeo "pronto para postar", com texto e arquivo, e avisa no horário. A plataforma da Kuaishou (China) tem permissão de publicar vídeo, mas não confirmei que sirva para o Kwai internacional.',
    custo:'Sem custo conhecido.',
    risco:'Automatizar por meios não oficiais (simular o aplicativo) pode derrubar a conta. O envio é pelo aplicativo do celular.',
    passo:'Manter manual. Rever se a Kwai abrir uma API de criadores.' },
  { id:'ig', nome:'Instagram Reels', ic:'ti-brand-instagram', cor:'#C13584', prio:5, modo:'auto',
    url:'https://www.instagram.com',
    monet:'Não paga por visualização no Brasil (bônus só por convite). Vale pela venda com link de afiliado.',
    motores:['postagem','central'],
    como:'Dois motores têm envio ao Instagram: a Postagem Automática (já conectada e ligada, com a conta profissional ligada a uma Página do Facebook) e a Central de Canais.',
    custo:'Sem custo de API.',
    risco:'O acesso (token) da Postagem Automática vence em 28/01/2027 e precisa ser gerado de novo no Depurador da Meta. O programa avisa antes.',
    passo:'Escolher um motor só para o Instagram.' },
  { id:'x', nome:'X (Twitter)', ic:'ti-world', cor:'#111111', prio:6, modo:'semi',
    url:'https://x.com/compose/post',
    monet:'Não pesquisei o requisito atual de pagamento aos criadores — confira antes de investir tempo.',
    motores:['manual'],
    como:'Nenhum dos dois motores posta no X. A API existe, só no modelo pago por uso: sem assinatura, você compra créditos.',
    custo:'Cada post custa US$ 0,015, mas um post COM LINK custa US$ 0,20 (cerca de 13 vezes mais). Para quem divulga link de afiliado, esse é o custo que pesa. O preço do envio de vídeo não consta na lista.',
    risco:'Vídeo de mais de 140 segundos é recusado em contas sem a permissão específica.',
    passo:'Só vale automatizar se o X for dar retorno; por ora, semiautomático.' },
  { id:'yt', nome:'YouTube (vídeo longo)', ic:'ti-brand-youtube', cor:'#C0392B', prio:2, modo:'auto',
    url:'https://studio.youtube.com',
    monet:'500 inscritos + 3.000 h de exibição (fundos de fãs) · 1.000 inscritos + 4.000 h para anúncios',
    motores:['central'],
    como:'Mesmo envio e mesma limitação do YouTube Shorts: pela Central de Canais, e privado até a auditoria se o projeto não for auditado.',
    custo:'Igual ao YouTube Shorts.',
    risco:'Igual ao YouTube Shorts.',
    passo:'Mesmo projeto do Google serve para Shorts e vídeo longo.' },
  { id:'bili', nome:'Bilibili', ic:'ti-video', cor:'#00A1D6', prio:7, modo:'manual',
    url:'https://member.bilibili.com/platform/upload/video/frame',
    monet:'Não vale para público brasileiro: foco na China e na Ásia.',
    motores:['manual'],
    como:'Nenhum dos dois motores posta no Bilibili. Não existe API oficial pública para desenvolvedores de fora da China; as ferramentas que existem usam o login da conta (cookie) por baixo dos panos.',
    custo:'Sem custo de API.',
    risco:'Ferramenta não oficial com o login da sua conta arrisca bloqueio e expõe a conta. Não recomendo automatizar.',
    passo:'Manter manual e deixar por último.' }
];

const CEN_MODOS = {
  auto:   { n:'Envio pronto',    cor:'#1F7A44', bg:'#E6F4EC' },
  semi:   { n:'Semiautomático', cor:'#B7791F', bg:'#FDF3DC' },
  manual: { n:'Manual',         cor:'#5B6260', bg:'#ECEFEE' }
};
const CEN_ESTADOS = { uso:'Em uso', plano:'Planejada', fora:'Descartada' };
const CEN_MOTORES = {
  central:  'Central de Canais',
  postagem: 'Postagem Automática',
  manual:   'Manual (eu posto)'
};

let CEN_CFG = null;   // {id:{estado,nota}}

async function cenCarregar(){
  const todos = await dbGetAll('config');
  const reg = todos.find(x=>x.chave==='central_redes');
  CEN_CFG = (reg && reg.redes) || {};
  CEN_CFG._reg = reg ? reg.id : null;
}
async function cenGravar(){
  const redes = {}; Object.keys(CEN_CFG).forEach(k=>{ if(k!=='_reg') redes[k] = CEN_CFG[k]; });
  if(CEN_CFG._reg){
    await dbPut('config', {id:CEN_CFG._reg, chave:'central_redes', redes});
  } else {
    CEN_CFG._reg = await dbAdd('config', {chave:'central_redes', redes});
  }
}
function cenMotorDe(r){
  const c = CEN_CFG[r.id];
  if(c && c.motor && (r.motores.includes(c.motor) || c.motor==='manual')) return c.motor;
  return r.motores[0];
}
function cenEstadoDe(r){
  const c = CEN_CFG[r.id];
  if(c && c.estado) return c.estado;
  return (r.modo==='auto') ? 'uso' : 'plano';
}

/* ---------------------------------------------------------------- tela */
async function midTabCentral(){
  const body = document.getElementById('mid-body');
  await cenCarregar();
  const pubs = await dbGetAll('publicacoes');
  const lim = new Date(Date.now()-30*86400000).toISOString().slice(0,10);
  const recentes = id => pubs.filter(p=>p.plataforma===id && String(p.dtPub||'')>=lim).length;

  const ordem = CEN_REDES.slice().sort((a,b)=>a.prio-b.prio);
  const nAuto = CEN_REDES.filter(r=>r.modo==='auto').length;

  let h = `<div class="al ai"><i class="ti ti-info-circle"></i><div>
    <b>Como funciona.</b> O JeV não guarda senha nem chave de rede nenhuma e não posta sozinho: quem posta é a
    <b>Central de Canais</b> (da Fábrica de Reels) ou a <b>Postagem Automática</b>, dois programas separados neste
    computador. Aqui você <b>decide e acompanha cada rede</b> e escolhe qual motor posta em cada uma.
    Levantamento de <b>${CEN_DATA}</b> — regra de plataforma muda, confira antes de decidir.</div></div>
    <div class="al aw"><i class="ti ti-alert-triangle"></i><div><b>Atenção a Instagram e TikTok:</b> os dois motores
    sabem postar nessas contas. Escolha <b>um só</b> para cada rede e deixe o outro desligado (na Postagem Automática:
    <code>.\\postar.bat desligar instagram</code>), senão o mesmo vídeo pode sair duas vezes.
    <button class="btn xs gh" style="margin-left:8px" onclick="midStab('ccan')"><i class="ti ti-send"></i>Abrir a Central de Canais</button></div></div>`;

  h += `<div class="kg" style="margin-bottom:14px">
    <div class="kc gn"><div class="lb"><i class="ti ti-send"></i>Com envio pronto</div><div class="vl">${nAuto}</div>
      <div class="sb">falta conectar a conta em cada motor</div></div>
    <div class="kc am"><div class="lb"><i class="ti ti-list-check"></i>Em uso</div>
      <div class="vl">${CEN_REDES.filter(r=>cenEstadoDe(r)==='uso').length}</div><div class="sb">redes em uso agora</div></div>
    <div class="kc bl"><div class="lb"><i class="ti ti-check"></i>Posts em 30 dias</div>
      <div class="vl">${CEN_REDES.reduce((s,r)=>s+recentes(r.id),0)}</div><div class="sb">registrados em Publicar um vídeo</div></div>
  </div>`;

  /* ---- redes, na ordem de prioridade para monetizar ---- */
  h += `<div class="card"><div class="hd"><i class="ti ti-world"></i>Redes, da que mais vale a pena para a menos
    <span class="tt" style="margin-left:8px">ordem pensada em monetização</span></div><div class="bd">`;
  ordem.forEach(r=>{
    const m = CEN_MODOS[r.modo], est = cenEstadoDe(r), nota = (CEN_CFG[r.id]&&CEN_CFG[r.id].nota)||'';
    h += `<div style="border:1px solid var(--bg3);border-left:4px solid ${r.cor};border-radius:8px;padding:11px 13px;margin-bottom:10px">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <i class="ti ${r.ic}" style="color:${r.cor};font-size:20px"></i><b style="font-size:14px">${esc(r.nome)}</b>
        <span class="st" style="background:${m.bg};color:${m.cor}">${m.n}</span>
        <span class="tt">${recentes(r.id)} post(s) em 30 dias</span>
        <span class="sp" style="flex:1"></span>
        <label class="tt" style="margin:0">Quem posta:</label>
        <select onchange="cenMotor('${r.id}',this.value)" style="font-size:12px">
          ${r.motores.concat(r.motores.includes('manual')?[]:['manual']).map(k=>`<option value="${k}" ${k===cenMotorDe(r)?'selected':''}>${CEN_MOTORES[k]}</option>`).join('')}</select>
        <select onchange="cenEstado('${r.id}',this.value)" style="font-size:12px">
          ${Object.keys(CEN_ESTADOS).map(k=>`<option value="${k}" ${k===est?'selected':''}>${CEN_ESTADOS[k]}</option>`).join('')}</select>
        <button class="btn xs gh" onclick="abrirFora('${r.url}')"><i class="ti ti-external-link"></i>Abrir envio</button>
      </div>
      ${r.motores.filter(k=>k!=='manual').length>1?`<div class="al aw" style="padding:6px 10px;margin:7px 0 0"><i class="ti ti-alert-triangle"></i><div>Dois motores postam aqui. Deixe ligado só o escolhido em "Quem posta".</div></div>`:''}
      <div style="font-size:12.5px;line-height:1.7;color:var(--text2);margin-top:7px">
        <b>Para monetizar:</b> ${esc(r.monet)}<br>
        <b>Como se posta:</b> ${esc(r.como)}<br>
        <b>Custo:</b> ${esc(r.custo)}<br>
        <b>Cuidado:</b> ${esc(r.risco)}
        ${r.passo?`<br><b>Próximo passo:</b> ${esc(r.passo)}`:''}
      </div>
      <input placeholder="Sua anotação sobre esta rede (opcional)" value="${esc(nota)}"
        onchange="cenNota('${r.id}',this.value)" style="width:100%;box-sizing:border-box;margin-top:7px;font-size:12px"></div>`;
  });
  h += `</div></div>`;

  /* ---- comando para a Postagem Automática ---- */
  h += `<div class="card"><div class="hd"><i class="ti ti-send"></i>Mandar um vídeo para a Postagem Automática</div><div class="bd">
    <div class="tt" style="margin-bottom:9px">Preencha e copie o comando. Cole no PowerShell, dentro da pasta da Postagem Automática.
      Nada é enviado daqui: o comando só vale quando você o executa.</div>
    <div class="fr3">
      <div class="fg" style="grid-column:span 2"><label>Caminho do vídeo (MP4)</label>
        <input id="cen-arq" placeholder="C:\\JeV\\videos\\meu-video.mp4" oninput="cenMontar()"></div>
      <div class="fg"><label>Quando</label>
        <select id="cen-modo" onchange="cenMontar()">
          <option value="agendar">Agendar</option><option value="agora">Postar agora</option></select></div>
    </div>
    <div class="fr3">
      <div class="fg" style="grid-column:span 2"><label>Legenda (quebras de linha viram espaço)</label>
        <textarea id="cen-leg" rows="3" style="width:100%;box-sizing:border-box" oninput="cenMontar()"></textarea></div>
      <div class="fg"><label>Redes</label>
        <label style="display:block"><input type="checkbox" id="cen-r-instagram" checked onchange="cenMontar()"> Instagram</label>
        <label style="display:block"><input type="checkbox" id="cen-r-tiktok" checked onchange="cenMontar()"> TikTok (rascunho)</label>
        <div id="cen-quando-box" style="margin-top:6px"><label style="font-size:11.5px">Data e hora</label>
          <input type="datetime-local" id="cen-quando" onchange="cenMontar()"></div></div>
    </div>
    <div id="cen-aviso"></div>
    <pre id="cen-cmd" style="background:#0F1412;color:#D7F5E3;padding:11px 13px;border-radius:8px;font-size:12px;white-space:pre-wrap;word-break:break-all;margin:8px 0"></pre>
    <div class="brow"><button class="btn gn sm" onclick="cenCopiar('cen-cmd')"><i class="ti ti-copy"></i>Copiar comando</button></div>
  </div></div>`;

  h += `<div class="card"><div class="hd"><i class="ti ti-folder"></i>Pasta vigiada: a fábrica entrega, a Postagem Automática enfileira</div><div class="bd">
    <div class="tt" style="margin-bottom:9px">Aponte a pasta onde a fábrica de vídeos deixa os MP4 prontos. A partir daí, cada vídeo novo
      entra na fila da Postagem Automática sozinho (vídeos que já estavam lá não entram). Rode uma vez.</div>
    <div class="fg"><label>Pasta</label><input id="cen-pasta" value="C:\\JeV\\videos" oninput="cenMontarPasta()"></div>
    <pre id="cen-cmd2" style="background:#0F1412;color:#D7F5E3;padding:11px 13px;border-radius:8px;font-size:12px;white-space:pre-wrap;word-break:break-all;margin:8px 0"></pre>
    <div class="brow"><button class="btn gn sm" onclick="cenCopiar('cen-cmd2')"><i class="ti ti-copy"></i>Copiar comando</button>
      <button class="btn gh sm" onclick="cenCopiarTexto('.\\\\postar.bat status')"><i class="ti ti-list-check"></i>Copiar: ver status</button>
      <button class="btn gh sm" onclick="cenCopiarTexto('.\\\\postar.bat fila')"><i class="ti ti-clock"></i>Copiar: ver fila</button></div>
  </div></div>`;

  body.innerHTML = h;
  cenMontar(); cenMontarPasta();
}

/* ---------------------------------------------------------------- ações */
async function cenEstado(id, v){
  CEN_CFG[id] = Object.assign({}, CEN_CFG[id], {estado:v});
  await cenGravar(); toast('Anotado.','ag'); midiaRender();
}
async function cenMotor(id, v){
  CEN_CFG[id] = Object.assign({}, CEN_CFG[id], {motor:v});
  await cenGravar(); toast('Motor anotado.','ag'); midiaRender();
}
async function cenNota(id, v){
  CEN_CFG[id] = Object.assign({}, CEN_CFG[id], {nota:v});
  await cenGravar(); toast('Anotação guardada.','ag');
}

/* PowerShell: entre aspas simples nada é interpretado; só a aspa simples
   precisa ser dobrada. É o jeito que não deixa a legenda virar comando. */
function cenPs(s){ return "'" + String(s==null?'':s).replace(/'/g,"''") + "'"; }

function cenMontar(){
  const arq = val('cen-arq');
  const modo = val('cen-modo') || 'agendar';
  const leg = val('cen-leg').replace(/\s*\r?\n\s*/g,' ');
  const redes = ['instagram','tiktok'].filter(r=>{ const e=document.getElementById('cen-r-'+r); return e && e.checked; });
  const quando = val('cen-quando').replace('T',' ');
  const box = document.getElementById('cen-quando-box'); if(box) box.style.display = modo==='agendar' ? '' : 'none';
  const av = [];
  if(!arq) av.push('Falta o caminho do vídeo.');
  else if(!/\.mp4$/i.test(arq)) av.push('A Postagem Automática posta MP4. O arquivo precisa terminar em .mp4.');
  if(!redes.length) av.push('Escolha pelo menos uma rede.');
  if(modo==='agendar' && !quando) av.push('Escolha a data e a hora.');
  let cmd = '.\\postar.bat ' + modo + ' ' + cenPs(arq || 'C:\\caminho\\video.mp4');
  if(leg) cmd += ' --legenda ' + cenPs(leg);
  if(redes.length) cmd += ' --redes ' + redes.join(',');
  if(modo==='agendar') cmd += ' --quando ' + cenPs(quando || 'AAAA-MM-DD HH:MM');
  const alvo = document.getElementById('cen-cmd'); if(alvo) alvo.textContent = cmd;
  const a = document.getElementById('cen-aviso');
  if(a){
    let t = '';
    if(modo==='agora') t += `<div class="al aw" style="padding:8px 11px"><i class="ti ti-alert-triangle"></i><div><b>Postar agora publica de verdade</b> nas redes marcadas, assim que você executar o comando. O TikTok recebe como rascunho e você publica pelo celular.</div></div>`;
    if(av.length) t += `<div class="al ae" style="padding:8px 11px"><i class="ti ti-alert-triangle"></i><div>${av.map(esc).join('<br>')}</div></div>`;
    a.innerHTML = t;
  }
}
function cenMontarPasta(){
  const p = val('cen-pasta') || 'C:\\JeV\\videos';
  const e = document.getElementById('cen-cmd2'); if(e) e.textContent = '.\\postar.bat vigiar ' + cenPs(p);
}
async function cenCopiarTexto(t){
  try{ await navigator.clipboard.writeText(t); toast('Comando copiado.','ag'); }
  catch(e){ toast('Não consegui copiar. Selecione o texto e use Ctrl+C.','aw'); }
}
function cenCopiar(id){ const e = document.getElementById(id); if(e) cenCopiarTexto(e.textContent); }

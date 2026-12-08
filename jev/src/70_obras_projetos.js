/* =========================================================================
   OBRAS — aba "Projetos"
   Um projeto é a obra antes de existir: proposta, estudo, orçamento para o
   cliente. Enquanto não é autorizado ele não entra na carteira de obras,
   não pesa nos totais nem aparece no seletor de obra ativa.
   Ao AUTORIZAR, o sistema cria a obra sozinho (com cronograma e orçamento
   estimado, igual a "Nova Obra") e o projeto fica marcado com o id dela.
   Tabela: 'obrasprojetos' (DB v13).
   ========================================================================= */
let OB_TAB = 'obras';        // 'obras' | 'projetos'
let OBP_FILTRO = 'abertos';  // 'abertos' | 'autorizados' | 'recusados' | 'todos'

const ST_PROJ = {
  'Em elaboração':'s-nt',
  'Aguardando autorização':'s-wn',
  'Autorizado':'s-ok',
  'Recusado':'s-nt'
};

function obTab(t){ OB_TAB = t; obrasRender(); }

async function obTabsHtml(){
  let pend = 0;
  try{ pend = (await dbGetAll('obrasprojetos')).filter(p=>p.status!=='Autorizado'&&p.status!=='Recusado').length; }catch(e){}
  return `<div class="tabs">
    <button class="tab ${OB_TAB==='obras'?'on':''}" onclick="obTab('obras')"><i class="ti ti-building-community"></i>Obras</button>
    <button class="tab ${OB_TAB==='projetos'?'on':''}" onclick="obTab('projetos')"><i class="ti ti-clipboard-list"></i>Projetos${pend?` (${pend})`:''}</button>
  </div>`;
}

function obpFiltro(f){ OBP_FILTRO = f; obProjRender(); }

async function obProjRender(){
  const root = document.getElementById('obras-root');
  const todos = await dbGetAll('obrasprojetos');
  const abertos = todos.filter(p=>p.status!=='Autorizado'&&p.status!=='Recusado');
  const aut = todos.filter(p=>p.status==='Autorizado');
  const rec = todos.filter(p=>p.status==='Recusado');
  const lista = OBP_FILTRO==='abertos'?abertos:OBP_FILTRO==='autorizados'?aut:OBP_FILTRO==='recusados'?rec:todos;
  const totAbertos = abertos.reduce((s,p)=>s+num(p.valor),0);

  let h = `<div class="ph"><div class="ic"><i class="ti ti-clipboard-list"></i></div>
    <div><h1>Obras</h1><p>Projetos e propostas — ao autorizar, o projeto vira obra sozinho</p></div>
    <div class="sp"></div>
    <button class="btn" onclick="obpForm()"><i class="ti ti-plus"></i>Novo projeto</button></div>`;
  h += await obTabsHtml();

  h += `<div class="kg">
    <div class="kc am"><div class="lb"><i class="ti ti-hourglass"></i>Em aberto</div><div class="vl">${abertos.length}</div>
      <div class="sb">${abertos.filter(p=>p.status==='Aguardando autorização').length} aguardando autorização</div></div>
    <div class="kc bl"><div class="lb"><i class="ti ti-cash"></i>Valor em aberto</div><div class="vl">${moedaK(totAbertos)}</div><div class="sb">soma dos projetos não decididos</div></div>
    <div class="kc gn"><div class="lb"><i class="ti ti-circle-check"></i>Autorizados</div><div class="vl">${aut.length}</div><div class="sb">já viraram obra</div></div>
    <div class="kc rd"><div class="lb"><i class="ti ti-ban"></i>Recusados</div><div class="vl">${rec.length}</div><div class="sb">guardados para consulta</div></div>
  </div>`;

  const chips = [['abertos','Em aberto',abertos.length],['autorizados','Autorizados',aut.length],['recusados','Recusados',rec.length],['todos','Todos',todos.length]];
  h += `<div class="brow" style="margin-bottom:12px">${chips.map(c=>
    `<button class="btn sm ${OBP_FILTRO===c[0]?'':'gh'}" onclick="obpFiltro('${c[0]}')">${c[1]} (${c[2]})</button>`).join('')}</div>`;

  if(!lista.length){
    h += `<div class="card"><div class="bd"><div class="empty"><i class="ti ti-clipboard-list"></i>
      <b>${todos.length?'Nada neste filtro':'Nenhum projeto cadastrado'}</b>
      Cadastre aqui a obra que ainda está em proposta ou em estudo. Quando o cliente fechar, clique em
      <b>Autorizar</b> e ela passa para a aba Obras já com cronograma e orçamento.
      <div class="brow" style="justify-content:center;margin-top:14px"><button class="btn" onclick="obpForm()"><i class="ti ti-plus"></i>Novo projeto</button></div></div></div></div>`;
  }else{
    h += `<div class="mgrid">${lista.sort((a,b)=>Number(b.id)-Number(a.id)).map(obpCartao).join('')}</div>`;
  }
  root.innerHTML = h;
}

function obpCartao(p){
  const ti = tipoInfo(p.tipo);
  const aberto = p.status!=='Autorizado' && p.status!=='Recusado';
  return `<div class="ocard" onclick="obpForm(${p.id})">
    <div class="oh"><div class="oi" style="background:${ti.cor}1A;color:${ti.cor}"><i class="ti ${ti.ic}"></i></div>
      <div style="flex:1;min-width:0"><b style="display:block;font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.nome)}</b>
        <span class="tt">${esc(p.cod||'')} · ${esc(p.tipo||'')}</span></div>
      <span class="st ${ST_PROJ[p.status]||'s-nt'}">${esc(p.status)}</span></div>
    <div class="ob">
      <div class="row"><span>Cliente</span><b>${esc((p.cliente||'—').slice(0,22))}</b></div>
      <div class="row"><span>Área</span><b>${qtd(p.area,0)} m²</b></div>
      <div class="row"><span>Valor</span><b>${moedaK(p.valor)}</b></div>
      <div class="row"><span>Início previsto</span><b>${dbr(p.dtInicio)}</b></div>
      ${p.status==='Autorizado'?`<div class="row"><span>Autorizado em</span><b>${dbr(p.dtAutorizado)}</b></div>`:''}
      <div class="brow" style="margin-top:10px;justify-content:flex-end" onclick="event.stopPropagation()">
        ${aberto?`<button class="btn sm gn" onclick="obpAutorizar(${p.id})"><i class="ti ti-circle-check"></i>Autorizar</button>`:''}
        ${p.status==='Autorizado'&&p.obraId?`<button class="btn sm gh" onclick="obpVerObra(${p.obraId})"><i class="ti ti-arrow-right"></i>Ver obra</button>`:''}
        <button class="btn sm rd" title="Excluir projeto" onclick="obpDel(${p.id})"><i class="ti ti-trash"></i></button>
      </div>
    </div></div>`;
}

async function obpProxCod(){
  const ps = await dbGetAll('obrasprojetos');
  return 'PJ-' + String(ps.reduce((m,x)=>Math.max(m,parseInt(String(x.cod||'').replace(/\D/g,''))||0),0)+1).padStart(3,'0');
}

async function obpForm(id){
  const p = id ? await dbGet('obrasprojetos',id) : null;
  const cod = p ? p.cod : await obpProxCod();
  const travado = p && p.status==='Autorizado';
  const b = `
   ${travado?`<div class="al ai"><i class="ti ti-circle-check"></i><div>Projeto autorizado em ${dbr(p.dtAutorizado)}${p.obraId?' — a obra já foi criada na aba Obras. Mudanças aqui não alteram a obra.':'.'}</div></div>`:''}
   <div class="fr3">
     <div class="fg"><label>Código</label><input id="pj-cod" value="${esc(cod)}" readonly></div>
     <div class="fg" style="grid-column:span 2"><label>Nome do projeto <span class="rq">*</span></label>
       <input id="pj-nome" placeholder="Ex.: Residência Silva — Jardim Itália" value="${esc(p?p.nome:'')}"></div>
   </div>
   <div class="fr3">
     <div class="fg"><label>Tipo <span class="rq">*</span></label><select id="pj-tipo">
       ${TIPOS_OBRA.map(t=>`<option ${p&&p.tipo===t.v?'selected':''}>${t.v}</option>`).join('')}</select></div>
     <div class="fg"><label>Situação</label><select id="pj-status">
       ${Object.keys(ST_PROJ).filter(s=>s!=='Autorizado'||travado).map(s=>`<option ${p&&p.status===s?'selected':''}>${s}</option>`).join('')}</select></div>
     <div class="fg"><label>Responsável técnico</label><input id="pj-resp" value="${esc(p?p.respTec:(CFG.respTec||''))}"></div>
   </div>
   <div class="fr3">
     <div class="fg"><label>Cliente / Proprietário</label><input id="pj-cli" value="${esc(p?p.cliente:'')}"></div>
     <div class="fg"><label>Telefone</label><input id="pj-tel" value="${esc(p?p.telefone:'')}" placeholder="(00) 00000-0000"></div>
     <div class="fg"><label>Cidade / UF</label><input id="pj-cid" value="${esc(p?p.cidade:'')}"></div>
   </div>
   <div class="fg"><label>Endereço</label><input id="pj-end" value="${esc(p?p.endereco:'')}" placeholder="Rua, nº, bairro / lote e quadra"></div>
   <div class="fr4">
     <div class="fg"><label>Área construída (m²) <span class="rq">*</span></label><input id="pj-area" type="number" step="0.01" value="${p?p.area:''}"></div>
     <div class="fg"><label>Área do terreno (m²)</label><input id="pj-terreno" type="number" step="0.01" value="${p?(p.terreno||''):''}"></div>
     <div class="fg"><label>Pavimentos</label><input id="pj-pav" type="number" min="1" value="${p?(p.pavimentos||1):1}"></div>
     <div class="fg"><label>Valor (R$)</label><input id="pj-valor" type="number" step="0.01" value="${p?(p.valor||''):''}"></div>
   </div>
   <div class="fr3">
     <div class="fg"><label>Início previsto</label><input id="pj-ini" type="date" value="${p?p.dtInicio:addDias(hoje(),30)}"></div>
     <div class="fg"><label>Prazo da obra (dias)</label><input id="pj-prazo" type="number" min="15" value="${p?(p.prazo||270):270}"></div>
     <div class="fg"><label>Conjunto (opcional)</label><input id="pj-conj" value="${esc(p?(p.conjunto||''):'')}" placeholder="Vazio = obra avulsa"></div>
   </div>
   <div class="fg"><label>Observações</label><textarea id="pj-obs" placeholder="Escopo, condições combinadas, o que falta para o cliente decidir...">${esc(p?p.obs:'')}</textarea></div>
   <div id="pj-err"></div>`;
  const aberto = !p || (p.status!=='Autorizado' && p.status!=='Recusado');
  const f = `<button class="btn gh" onclick="closeModal('mk-form')">Cancelar</button>
    ${id?`<button class="btn rd" onclick="obpDel(${id})"><i class="ti ti-trash"></i>Excluir</button>`:''}
    <button class="btn" onclick="obpSave(${id||'null'})"><i class="ti ti-device-floppy"></i>Salvar</button>
    ${aberto?`<button class="btn gn" onclick="obpSave(${id||'null'},true)"><i class="ti ti-circle-check"></i>Salvar e autorizar</button>`:''}`;
  modal(id?'Projeto '+cod:'Novo projeto','ti-clipboard-list',b,f);
}

async function obpSave(id, autorizar){
  const err = document.getElementById('pj-err');
  const nome = val('pj-nome'), area = num(val('pj-area'));
  if(!nome){ err.innerHTML = `<div class="al ae"><i class="ti ti-alert-circle"></i>Informe o nome do projeto.</div>`; return; }
  if(area<=0){ err.innerHTML = `<div class="al ae"><i class="ti ti-alert-circle"></i>Informe a área construída em m² (o orçamento da obra sai dela).</div>`; return; }
  const dados = {
    cod:val('pj-cod'), nome, tipo:val('pj-tipo'), status:val('pj-status')||'Em elaboração', respTec:val('pj-resp'),
    cliente:val('pj-cli'), telefone:val('pj-tel'), cidade:val('pj-cid'), endereco:val('pj-end'),
    area, terreno:num(val('pj-terreno')), pavimentos:num(val('pj-pav'))||1, valor:num(val('pj-valor')),
    dtInicio:val('pj-ini')||hoje(), prazo:Math.max(15, num(val('pj-prazo'))||270),
    conjunto:val('pj-conj'), obs:val('pj-obs')
  };
  let pid = id;
  if(id){
    const old = await dbGet('obrasprojetos',id);
    await dbPut('obrasprojetos',{...old,...dados, status: old.status==='Autorizado' ? 'Autorizado' : dados.status});
  }else{
    pid = await dbAdd('obrasprojetos',dados);
  }
  closeModal('mk-form');
  if(autorizar){ await obpAutorizar(pid); return; }
  toast(id?'Projeto atualizado.':'Projeto cadastrado.');
  obrasRender();
}

/* cria a obra a partir do projeto — usado pela autorização */
async function obpCriarObra(p){
  const obras = await dbGetAll('obras');
  const cod = 'OB-' + String(obras.reduce((m,x)=>Math.max(m,parseInt(String(x.cod||'').replace(/\D/g,''))||0),0)+1).padStart(3,'0');
  const ini = p.dtInicio || hoje();
  const fim = addDias(ini, Math.max(15, num(p.prazo)||270));
  const obraId = await dbAdd('obras',{
    cod, nome:p.nome, tipo:p.tipo, status:'Planejamento', respTec:p.respTec||'',
    cliente:p.cliente||'', telefone:p.telefone||'', art:'',
    endereco:p.endereco||'', cidade:p.cidade||'',
    area:num(p.area), terreno:num(p.terreno), pavimentos:num(p.pavimentos)||1, unidades:1,
    dtInicio:ini, dtPrevFim:fim, valorContrato:num(p.valor),
    obs:[p.obs, 'Criada a partir do projeto '+(p.cod||'')+'.'].filter(Boolean).join('\n'),
    conjunto:p.conjunto||'', modelo:'', variacao:'', espelhada:false,
    projetoId:p.id
  });
  await gerarCronograma(obraId, ini, fim);
  await gerarOrcamento(obraId, num(p.area));
  return obraId;
}

async function obpAutorizar(id){
  const p = await dbGet('obrasprojetos',id);
  if(!p) return;
  if(p.status==='Autorizado' && p.obraId && await dbGet('obras',p.obraId)){ toast('Este projeto já virou obra.','aw'); return; }
  if(num(p.area)<=0){ toast('Informe a área construída do projeto antes de autorizar.','aw'); obpForm(id); return; }
  confirmar('Autorizar projeto',
    `<b>${esc(p.nome)}</b> vai virar uma obra na aba Obras, com status <b>Planejamento</b>,
     cronograma das 14 etapas e orçamento estimado pela área (${qtd(p.area,0)} m²). Continuar?`,
    async ()=>{
      const obraId = await obpCriarObra(p);
      await dbPut('obrasprojetos',{...p, status:'Autorizado', dtAutorizado:hoje(), obraId});
      OBRA = obraId;
      toast('Projeto autorizado — a obra foi criada em Obras.');
      OB_TAB = 'obras';
      await refreshObraSelect();
      go('obras');
    });
}

function obpVerObra(obraId){ OB_TAB = 'obras'; go('obras'); setTimeout(()=>obraDetalhe(obraId),150); }

async function obpDel(id){
  const p = await dbGet('obrasprojetos',id);
  if(!p) return;
  confirmar('Excluir projeto',
    `O projeto <b>${esc(p.nome)}</b> será apagado.${p.obraId?' A obra que ele gerou <b>continua</b> na aba Obras (para apagá-la, use o botão de lixeira dela).':''} Deseja continuar?`,
    async ()=>{
      await dbDel('obrasprojetos',id);
      closeModal('mk-form');
      toast('Projeto excluído.','aw');
      obrasRender();
    });
}

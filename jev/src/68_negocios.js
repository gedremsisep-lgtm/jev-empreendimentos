
/* =========================================================================
   NEGÓCIOS — o registro de negócios do dia a dia

   Um lugar só para anotar os quatro tipos de negócio que o dono fecha:
     venda de produtos · compra de produtos · contratação de diária ·
     contratação de empreita de serviço.

   Cada negócio fica na tabela 'negocios' (sobe para a nuvem como as outras,
   porque NV_STORES pega todas as tabelas). Se a caixa "lançar no
   Financeiro" estiver marcada, o negócio gera UM lançamento no Financeiro
   (receita na venda, despesa nos outros três), ligado pelo campo negocioId:
   editar o negócio atualiza esse lançamento e excluir o negócio pergunta se
   apaga ele também.

   Mora fora de UNIDADES, como Escritório e Meta: quem percorre UNIDADES é o
   rateio do financeiro, e cada negócio já diz a qual frente pertence (campo
   un), então o dinheiro cai na frente certa sem contar duas vezes.
   ========================================================================= */
const NEGOCIOS = {
  id:'negocios', pg:'negocios', nome:'Registro de Negócios', curto:'Negócios',
  ic:'ti-briefcase', cor:'#8A5A12', bg:'#FAF0DC',
  desc:'Vendas, compras, diárias e empreitas',
  tabs:[['negocios','Registro de negócios','ti-briefcase']]
};

/* os quatro tipos. fin = como entra no Financeiro; cat = categoria padrão */
const NEG_TIPOS = [
  { id:'venda',    nome:'Venda de produtos',       curto:'Venda',    ic:'ti-shopping-cart', cor:'#1F7A44', bg:'#E7F4EC',
    fin:'receita', cat:'Venda de produtos',          pessoa:'Cliente (comprador)' },
  { id:'compra',   nome:'Compra de produtos',      curto:'Compra',   ic:'ti-package',       cor:'#1F5FA8', bg:'#E8F1FB',
    fin:'despesa', cat:'Custo do produto vendido',   pessoa:'Fornecedor (vendedor)' },
  { id:'diaria',   nome:'Contratação de diária',   curto:'Diária',   ic:'ti-calendar-time', cor:'#B0842B', bg:'#FBF2DF',
    fin:'despesa', cat:'Mão de obra e empreiteiros', pessoa:'Diarista contratado' },
  { id:'empreita', nome:'Contratação de empreita', curto:'Empreita', ic:'ti-tool',          cor:'#7B3FA0', bg:'#F2EAF9',
    fin:'despesa', cat:'Mão de obra e empreiteiros', pessoa:'Empreiteiro / prestador' }
];
const NEG_UNID = ['unidade','kg','saca','caixa','dúzia','litro','metro','m²','m³','cabeça','pacote','fardo'];
const NEG_FUNCOES = ['Servente','Pedreiro','Ajudante geral','Carpinteiro','Eletricista','Encanador','Pintor',
                     'Diarista de limpeza','Trabalhador rural','Tratorista','Motorista','Outro'];
const ST_EMPREITA = {'Combinada':'s-nt','Em andamento':'s-pd','Concluída':'s-ok','Cancelada':'s-bl'};

let NEG_TIPO = 'todos';      // filtro por tipo
let NEG_MES  = '';           // '' = todos os meses
let NEG_SIT  = 'todas';      // todas | pendente | pago
let NEG_BUSCA = '';

function negTipo(id){ return NEG_TIPOS.find(t=>t.id===id) || NEG_TIPOS[0]; }

/* o valor total do negócio, pelo tipo */
function negTotal(n){
  if(n.tipo==='venda' || n.tipo==='compra') return Math.round(num(n.qtd) * num(n.preco) * 100) / 100;
  if(n.tipo==='diaria') return Math.round(num(n.dias) * num(n.valorDia) * 100) / 100;
  return num(n.valor);
}
function negPago(n){ return n.status==='Pago'; }

/* filtro puro — usado pela tela e pelo teste */
function negFiltrar(lista, f){
  f = f || {};
  const q = String(f.busca||'').trim().toLowerCase();
  return lista.filter(n=>{
    if(f.tipo && f.tipo!=='todos' && n.tipo!==f.tipo) return false;
    if(f.mes && String(n.data||'').slice(0,7)!==f.mes) return false;
    if(f.sit==='pago' && !negPago(n)) return false;
    if(f.sit==='pendente' && negPago(n)) return false;
    if(q && !`${n.desc||''} ${n.pessoa||''} ${n.funcao||''} ${n.obs||''}`.toLowerCase().includes(q)) return false;
    return true;
  }).sort((a,b)=>String(b.data||'').localeCompare(String(a.data||'')) || num(b.id)-num(a.id));
}
/* somas por tipo de uma lista */
function negResumo(lista){
  const r = {venda:0, compra:0, diaria:0, empreita:0, n:{venda:0,compra:0,diaria:0,empreita:0}, aReceber:0, aPagar:0};
  lista.forEach(n=>{
    const v = negTotal(n);
    if(r[n.tipo]==null) return;
    r[n.tipo] += v; r.n[n.tipo]++;
    if(!negPago(n)){ if(n.tipo==='venda') r.aReceber += v; else r.aPagar += v; }
  });
  r.saidas = r.compra + r.diaria + r.empreita;
  r.saldo = r.venda - r.saidas;
  return r;
}

function negFiltro(k,v){
  if(k==='tipo') NEG_TIPO = v;
  if(k==='mes') NEG_MES = v;
  if(k==='sit') NEG_SIT = v;
  if(k==='busca') NEG_BUSCA = v;
  negociosRender();
}

async function negociosRender(){
  const root = document.getElementById('negocios-root');
  const todos = await dbGetAll('negocios');
  const mk = mesAtual();
  const doMes = negResumo(todos.filter(n=>String(n.data||'').slice(0,7)===mk));
  const lista = negFiltrar(todos, {tipo:NEG_TIPO, mes:NEG_MES, sit:NEG_SIT, busca:NEG_BUSCA});
  const sel = negResumo(lista);
  const u = NEGOCIOS;

  let h = `<div class="ph"><div class="ic" style="background:${u.bg};color:${u.cor}"><i class="ti ${u.ic}"></i></div>
    <div><h1>Registro de Negócios</h1><p>Vendas e compras de produtos, diárias e empreitas contratadas</p></div>
    <div class="sp"></div>
    ${NEG_TIPOS.map(t=>`<button class="btn ${t.id==='venda'?'pu':'gh'}" onclick="negForm(null,'${t.id}')"><i class="ti ${t.ic}"></i>Nova ${esc(t.curto.toLowerCase())}</button>`).join('')}
  </div>`;

  h += `<div class="kg" style="margin-bottom:16px">
    <div class="kc gn"><div class="lb"><i class="ti ti-shopping-cart"></i>Vendas do mês</div><div class="vl">${moedaK(doMes.venda)}</div>
      <div class="sb">${doMes.n.venda} venda(s) · ${dmesL(mk)}</div></div>
    <div class="kc bl"><div class="lb"><i class="ti ti-package"></i>Compras do mês</div><div class="vl">${moedaK(doMes.compra)}</div>
      <div class="sb">${doMes.n.compra} compra(s)</div></div>
    <div class="kc am"><div class="lb"><i class="ti ti-calendar-time"></i>Diárias do mês</div><div class="vl">${moedaK(doMes.diaria)}</div>
      <div class="sb">${doMes.n.diaria} contratação(ões)</div></div>
    <div class="kc pu"><div class="lb"><i class="ti ti-tool"></i>Empreitas do mês</div><div class="vl">${moedaK(doMes.empreita)}</div>
      <div class="sb">${doMes.n.empreita} empreita(s)</div></div>
    <div class="kc ${doMes.saldo>=0?'tl':'rd'}"><div class="lb"><i class="ti ti-currency-real"></i>Saldo do mês</div><div class="vl">${moedaK(doMes.saldo)}</div>
      <div class="sb">vendas menos compras, diárias e empreitas</div></div>
  </div>`;

  /* filtros: abas por tipo + mês, situação e busca */
  const cont = t => t==='todos' ? todos.length : todos.filter(n=>n.tipo===t).length;
  h += `<div class="tabs">
    <button class="tab ${NEG_TIPO==='todos'?'on':''}" onclick="negFiltro('tipo','todos')"><i class="ti ti-briefcase"></i>Todos (${cont('todos')})</button>
    ${NEG_TIPOS.map(t=>`<button class="tab ${NEG_TIPO===t.id?'on':''}" onclick="negFiltro('tipo','${t.id}')"><i class="ti ${t.ic}"></i>${esc(t.curto)}s (${cont(t.id)})</button>`).join('')}
  </div>
  <div class="sbar">
    <div class="fg" style="max-width:200px"><label>Mês</label>
      <input type="month" id="neg-mes" value="${NEG_MES}" onchange="negFiltro('mes',this.value)"></div>
    <div class="fg" style="max-width:190px"><label>Situação</label>
      <select id="neg-sit" onchange="negFiltro('sit',this.value)">
        <option value="todas" ${NEG_SIT==='todas'?'selected':''}>Todas</option>
        <option value="pendente" ${NEG_SIT==='pendente'?'selected':''}>A pagar / a receber</option>
        <option value="pago" ${NEG_SIT==='pago'?'selected':''}>Pagas / recebidas</option></select></div>
    <div class="fg" style="max-width:260px"><label>Buscar</label>
      <input id="neg-busca" value="${esc(NEG_BUSCA)}" placeholder="produto, serviço ou pessoa" onchange="negFiltro('busca',this.value)"></div>
    ${NEG_MES||NEG_SIT!=='todas'||NEG_BUSCA?`<button class="btn gh sm" onclick="NEG_MES='';NEG_SIT='todas';NEG_BUSCA='';negociosRender()"><i class="ti ti-x"></i>Limpar filtros</button>`:''}
    <div style="flex:1"></div>
    ${lista.length?`<button class="btn gh sm" onclick="negExportar()"><i class="ti ti-file-spreadsheet"></i>Exportar</button>`:''}
  </div>`;

  if(!todos.length){
    h += `<div class="card"><div class="bd"><div class="empty"><i class="ti ti-briefcase"></i>
      <b>Nenhum negócio registrado ainda</b>Anote aqui cada venda ou compra de produto, cada diária e cada empreita que você contratar.
      Se quiser, o sistema já lança o valor no Financeiro.
      <div class="brow" style="justify-content:center;margin-top:14px">
      ${NEG_TIPOS.map(t=>`<button class="btn gh" onclick="negForm(null,'${t.id}')"><i class="ti ${t.ic}"></i>${esc(t.nome)}</button>`).join('')}</div></div></div></div>`;
  }else if(!lista.length){
    h += `<div class="card"><div class="bd"><div class="empty"><i class="ti ti-search"></i>
      <b>Nada encontrado com esses filtros</b>Troque o tipo, o mês ou a busca.</div></div></div>`;
  }else{
    h += `<div class="card tw"><div class="bd"><table>
      <thead><tr><th class="c">Data</th><th>Tipo</th><th>O quê</th><th>Com quem</th><th class="r">Detalhe</th>
        <th class="c">Situação</th><th class="r">Valor</th><th class="c no-print"></th></tr></thead><tbody>
      ${lista.map(n=>{
        const t = negTipo(n.tipo), v = negTotal(n);
        const det = (n.tipo==='venda'||n.tipo==='compra') ? `${qtd(n.qtd, num(n.qtd)%1?2:0)} ${esc(n.und||'')} × ${moeda(n.preco)}`
                  : n.tipo==='diaria' ? `${qtd(n.dias,num(n.dias)%1?1:0)} dia(s) × ${moeda(n.valorDia)}`
                  : `<span class="st ${ST_EMPREITA[n.andamento]||'s-nt'}">${esc(n.andamento||'Combinada')}</span>`;
        const pago = negPago(n);
        return `<tr style="cursor:pointer" onclick="negForm(${n.id})">
          <td class="c n">${dbr(n.data)}</td>
          <td><span style="display:inline-flex;align-items:center;gap:6px;color:${t.cor};font-weight:700"><i class="ti ${t.ic}"></i>${esc(t.curto)}</span></td>
          <td><b>${esc(n.desc||'—')}</b>${n.tipo==='diaria'&&n.funcao?`<br><span class="tt">${esc(n.funcao)}</span>`:''}</td>
          <td>${esc(n.pessoa||'—')}</td>
          <td class="r">${det}</td>
          <td class="c"><span class="st ${pago?'s-ok':'s-wn'}">${pago?(t.fin==='receita'?'Recebido':'Pago'):(t.fin==='receita'?'A receber':'A pagar')}</span></td>
          <td class="r n"><b style="color:${t.fin==='receita'?'var(--green)':'var(--red)'}">${t.fin==='receita'?'':'− '}${moeda(v)}</b></td>
          <td class="c no-print" onclick="event.stopPropagation()">
            ${!pago?`<button class="ib gn" title="${t.fin==='receita'?'Marcar como recebido':'Marcar como pago'}" onclick="negBaixar(${n.id})"><i class="ti ti-circle-check"></i></button>`:''}
            <button class="ib bl" title="Editar" onclick="negForm(${n.id})"><i class="ti ti-edit"></i></button></td></tr>`;
      }).join('')}
      </tbody><tfoot><tr><td colspan="6">${lista.length} negócio(s) · entradas ${moeda(sel.venda)} · saídas ${moeda(sel.saidas)}</td>
        <td class="r n"><b>${moeda(sel.saldo)}</b></td><td class="no-print"></td></tr></tfoot></table></div></div>`;
    if(sel.aReceber || sel.aPagar)
      h += `<div class="al aw" style="margin-top:12px"><i class="ti ti-alert-triangle"></i><div>
        Nesta lista: <b>${moeda(sel.aReceber)}</b> a receber e <b>${moeda(sel.aPagar)}</b> a pagar.</div></div>`;
  }
  root.innerHTML = h;
}

/* ------------------------------------------------------------------ cadastro / edição */
async function negForm(id, tipoNovo){
  const n = id ? await dbGet('negocios', id) : null;
  const tipo = n ? n.tipo : (tipoNovo || 'venda');
  const t = negTipo(tipo);
  const pessoas = await dbGetAll('pessoas');
  const unSel = n ? n.un : (tipo==='venda'||tipo==='compra' ? 'produtos' : 'geral');
  const pago = n ? negPago(n) : tipo!=='empreita';   /* empreita costuma ser paga no fim */
  const cats = t.fin==='receita' ? CAT_REC : CAT_DESP;

  let esp = '';
  if(tipo==='venda' || tipo==='compra'){
    esp = `<div class="fr4">
      <div class="fg" style="grid-column:span 2"><label>Produto <span class="rq">*</span></label>
        <input id="ng-desc" value="${esc(n?n.desc:'')}" placeholder="Ex.: milho, peça 3D, caixa de ovos"></div>
      <div class="fg"><label>Quantidade</label><input id="ng-qtd" type="number" step="0.01" value="${n?num(n.qtd):1}" oninput="negCalc()"></div>
      <div class="fg"><label>Unidade</label><select id="ng-und">${NEG_UNID.map(x=>`<option ${n&&n.und===x?'selected':''}>${x}</option>`).join('')}</select></div></div>
     <div class="fr3">
      <div class="fg"><label>Preço por unidade (R$) <span class="rq">*</span></label><input id="ng-preco" type="number" step="0.01" value="${n?num(n.preco):''}" oninput="negCalc()"></div>
      <div class="fg"><label>Total</label><div id="ng-total" class="vl" style="font-size:20px;font-weight:800;padding-top:6px">—</div></div>
      <div class="fg"></div></div>`;
  }else if(tipo==='diaria'){
    esp = `<div class="fr3">
      <div class="fg"><label>Serviço / onde vai trabalhar <span class="rq">*</span></label>
        <input id="ng-desc" value="${esc(n?n.desc:'')}" placeholder="Ex.: limpeza do terreno da chácara"></div>
      <div class="fg"><label>Função</label><input id="ng-funcao" list="ng-funcs" value="${esc(n?n.funcao||'':'')}">
        <datalist id="ng-funcs">${NEG_FUNCOES.map(f=>`<option value="${esc(f)}">`).join('')}</datalist></div>
      <div class="fg"></div></div>
     <div class="fr3">
      <div class="fg"><label>Quantos dias <span class="rq">*</span></label><input id="ng-dias" type="number" step="0.5" value="${n?num(n.dias):1}" oninput="negCalc()"></div>
      <div class="fg"><label>Valor da diária (R$) <span class="rq">*</span></label><input id="ng-vdia" type="number" step="0.01" value="${n?num(n.valorDia):''}" oninput="negCalc()"></div>
      <div class="fg"><label>Total</label><div id="ng-total" class="vl" style="font-size:20px;font-weight:800;padding-top:6px">—</div></div></div>`;
  }else{
    esp = `<div class="fg"><label>Serviço contratado <span class="rq">*</span></label>
        <input id="ng-desc" value="${esc(n?n.desc:'')}" placeholder="Ex.: reboco da casa 2, cerca de 200 m"></div>
     <div class="fr4">
      <div class="fg"><label>Valor fechado (R$) <span class="rq">*</span></label><input id="ng-valor" type="number" step="0.01" value="${n?num(n.valor):''}"></div>
      <div class="fg"><label>Início</label><input id="ng-ini" type="date" value="${n?(n.inicio||''):hoje()}"></div>
      <div class="fg"><label>Previsão de término</label><input id="ng-fim" type="date" value="${n?(n.fim||''):''}"></div>
      <div class="fg"><label>Andamento</label><select id="ng-and">${Object.keys(ST_EMPREITA).map(s=>`<option ${n&&n.andamento===s?'selected':''}>${s}</option>`).join('')}</select></div></div>`;
  }

  const b = `<div class="al ai" style="margin-bottom:12px;background:${t.bg};color:${t.cor};border-color:${t.cor}33">
      <i class="ti ${t.ic}"></i><div><b>${esc(t.nome)}</b> — entra no Financeiro como <b>${t.fin}</b>.</div></div>
    <div class="fr3">
      <div class="fg"><label>Data <span class="rq">*</span></label><input id="ng-data" type="date" value="${n?(n.data||hoje()):hoje()}"${n?'':` onchange="document.getElementById('ng-venc').value=this.value"`}></div>
      <div class="fg"><label>${esc(t.pessoa)}</label><input id="ng-pessoa" list="ng-pl" value="${esc(n?n.pessoa||'':'')}">
        <datalist id="ng-pl">${pessoas.map(p=>`<option value="${esc(p.nome)}">`).join('')}</datalist></div>
      <div class="fg"><label>Frente do negócio</label><select id="ng-un">
        ${[...UNIDADES, UN_GERAL].map(x=>`<option value="${x.id}" ${unSel===x.id?'selected':''}>${esc(x.curto)}</option>`).join('')}</select></div></div>
    ${esp}
    <div class="fr4">
      <div class="fg"><label>Situação</label><select id="ng-status">
        <option value="Pago" ${pago?'selected':''}>${t.fin==='receita'?'Recebido':'Pago'}</option>
        <option value="Pendente" ${!pago?'selected':''}>${t.fin==='receita'?'A receber':'A pagar'}</option></select></div>
      <div class="fg"><label>Vencimento</label><input id="ng-venc" type="date" value="${n?(n.venc||n.data||''):hoje()}"></div>
      <div class="fg"><label>Forma de pagamento</label><select id="ng-forma">${FORMAS.map(x=>`<option ${n&&n.forma===x?'selected':''}>${x}</option>`).join('')}</select></div>
      <div class="fg"><label>Categoria no Financeiro</label><select id="ng-cat">
        ${cats.map(c=>`<option ${(n?n.cat:t.cat)===c?'selected':''}>${esc(c)}</option>`).join('')}</select></div></div>
    <div class="fg"><label>Observações</label><input id="ng-obs" value="${esc(n?n.obs||'':'')}"></div>
    <label style="display:flex;gap:9px;align-items:flex-start;font-size:13px;cursor:pointer;margin-top:6px">
      <input type="checkbox" id="ng-fin" style="margin-top:3px;width:16px;height:16px" ${!n||n.lancarFin!==false?'checked':''}>
      <span><b>Lançar no Financeiro</b><br><span class="tt">Cria (ou atualiza) o lançamento de ${t.fin} deste negócio, na frente escolhida.</span></span></label>
    <div id="ng-err"></div>`;

  modal((n?'Editar — ':'Nova — ') + t.nome, t.ic, b,
    `<button class="btn gh" onclick="closeModal('mk-form')">Cancelar</button>
     ${id?`<button class="btn rd" onclick="negDel(${id})"><i class="ti ti-trash"></i>Excluir</button>`:''}
     <button class="btn pu" onclick="negSave(${id||'null'},'${tipo}')"><i class="ti ti-device-floppy"></i>Salvar</button>`);
  negCalc();
}
function negCalc(){
  const el = document.getElementById('ng-total'); if(!el) return;
  let v = 0;
  if(document.getElementById('ng-preco')) v = num(val('ng-qtd')) * num(val('ng-preco'));
  else if(document.getElementById('ng-vdia')) v = num(val('ng-dias')) * num(val('ng-vdia'));
  el.textContent = moeda(v);
}

/* lê o formulário e devolve o registro (sem salvar) ou {erro} */
function negLerForm(tipo){
  const d = {tipo, data:val('ng-data'), pessoa:val('ng-pessoa'), un:val('ng-un')||'geral',
             desc:val('ng-desc'), status:val('ng-status')==='Pendente'?'Pendente':'Pago',
             venc:val('ng-venc'), forma:val('ng-forma'), cat:val('ng-cat'), obs:val('ng-obs'),
             lancarFin: chk('ng-fin')};
  if(!d.data) return {erro:'Informe a data.'};
  if(!d.desc) return {erro: tipo==='venda'||tipo==='compra' ? 'Informe o produto.' : 'Informe o serviço.'};
  if(tipo==='venda' || tipo==='compra'){ d.qtd = num(val('ng-qtd')); d.und = val('ng-und'); d.preco = num(val('ng-preco')); }
  else if(tipo==='diaria'){ d.funcao = val('ng-funcao'); d.dias = num(val('ng-dias')); d.valorDia = num(val('ng-vdia')); }
  else { d.valor = num(val('ng-valor')); d.inicio = val('ng-ini'); d.fim = val('ng-fim'); d.andamento = val('ng-and'); }
  d.total = negTotal(d);
  if(d.total <= 0) return {erro:'O valor do negócio precisa ser maior que zero.'};
  return d;
}

/* o lançamento do Financeiro que espelha o negócio */
function negParaFin(n){
  const t = negTipo(n.tipo);
  const desc = n.tipo==='venda' ? `Venda: ${n.desc}` : n.tipo==='compra' ? `Compra: ${n.desc}`
             : n.tipo==='diaria' ? `Diária${n.funcao?' ('+n.funcao+')':''}: ${n.desc}` : `Empreita: ${n.desc}`;
  return {tipo:t.fin, desc, valor:negTotal(n), un:n.un||'geral', cat:n.cat||t.cat,
          data:n.data, venc:n.venc||n.data, status:n.status, dtPag:n.status==='Pago'?(n.dtPag||n.data):'',
          forma:n.forma||'', pessoa:n.pessoa||'', obs:n.obs||'',
          refTipo:'negocio', refId:n.id, refNome:t.curto+' — '+n.desc,
          negocioId:n.id, origem:'Registro de negócios'};
}
async function negSincFin(n){
  await finLoad();
  const ligados = FIN.filter(l=>Number(l.negocioId)===Number(n.id));
  if(n.lancarFin === false){
    for(const l of ligados) await dbDel('financeiro', l.id);
  }else if(ligados.length){
    await dbPut('financeiro', {...ligados[0], ...negParaFin(n)});
    for(const l of ligados.slice(1)) await dbDel('financeiro', l.id);
  }else{
    await dbAdd('financeiro', {contaId:CFG.contaPadrao||null, doc:'', ...negParaFin(n)});
  }
  await finLoad();
}

async function negSave(id, tipo){
  const d = negLerForm(tipo);
  if(d.erro){ document.getElementById('ng-err').innerHTML = `<div class="al ae"><i class="ti ti-alert-circle"></i>${esc(d.erro)}</div>`; return; }
  let reg;
  if(id){ const old = await dbGet('negocios', id); reg = {...old, ...d}; await dbPut('negocios', reg); }
  else { const nid = await dbAdd('negocios', d); reg = {...d, id:nid}; }
  try{ await negSincFin(reg); }catch(e){ console.error('negócio → financeiro', e); toast('Negócio salvo, mas o Financeiro não foi atualizado.','aw'); }
  closeModal('mk-form');
  toast(id ? 'Negócio atualizado.' : 'Negócio registrado.');
  negociosRender();
}

async function negBaixar(id){
  const n = await dbGet('negocios', id); if(!n) return;
  const reg = {...n, status:'Pago', dtPag:hoje()};
  await dbPut('negocios', reg);
  try{ await negSincFin(reg); }catch(e){ console.error(e); }
  toast(negTipo(n.tipo).fin==='receita' ? 'Marcado como recebido.' : 'Marcado como pago.');
  negociosRender();
}

function negDel(id){
  confirmar('Excluir negócio','O negócio sai do registro e o lançamento dele no Financeiro também é apagado.',
    async()=>{
      await finLoad();
      await finDelPor('negocioId', id);
      await dbDel('negocios', id);
      closeModal('mk-form'); toast('Negócio excluído.','aw'); negociosRender();
    });
}

async function negExportar(){
  const lista = negFiltrar(await dbGetAll('negocios'), {tipo:NEG_TIPO, mes:NEG_MES, sit:NEG_SIT, busca:NEG_BUSCA});
  const linhas = [['Data','Tipo','Produto / serviço','Pessoa','Frente','Quantidade','Unidade','Preço unit.','Dias','Diária','Situação','Valor']];
  lista.forEach(n=>linhas.push([dbr(n.data), negTipo(n.tipo).nome, n.desc, n.pessoa||'', unInfo(n.un).curto,
    n.qtd!=null?qtd(n.qtd):'', n.und||'', n.preco!=null?qtd(n.preco):'', n.dias!=null?qtd(n.dias,1):'',
    n.valorDia!=null?qtd(n.valorDia):'', negPago(n)?'Pago':'Pendente', qtd(negTotal(n))]));
  exportCSV(linhas, 'negocios.csv');
}

/* ------------------------------------------------------------------ card no painel */
async function negCardHub(){
  const u = NEGOCIOS;
  let r = {venda:0, saidas:0, saldo:0, n:{venda:0,compra:0,diaria:0,empreita:0}};
  try{ r = negResumo((await dbGetAll('negocios')).filter(n=>String(n.data||'').slice(0,7)===mesAtual())); }catch(e){}
  const total = r.n.venda + r.n.compra + r.n.diaria + r.n.empreita;
  return `<div class="ucard" style="--uc:${u.cor};--ucb:${u.bg}" onclick="go('${u.pg}')">
      <div class="bar"></div>
      <div class="top2"><div class="ico"><i class="ti ${u.ic}"></i></div>
        <div style="flex:1;min-width:0"><h3>${esc(u.curto)}</h3><div class="sub">${esc(u.desc)}</div></div></div>
      <div class="body">
        <div class="kv"><span>Negócios no mês</span><b>${total}</b></div>
        <div class="kv"><span>Vendas do mês</span><b style="color:var(--green)">${moedaK(r.venda)}</b></div>
        <div class="kv"><span>Compras, diárias e empreitas</span><b style="color:var(--red)">${moedaK(r.saidas)}</b></div>
        <div class="foot">
          <div><div class="tt">Saldo do mês</div>
            <div class="res" style="color:${r.saldo>=0?'var(--green)':'var(--red)'}">${moedaK(r.saldo)}</div></div>
          <div class="go">Abrir <i class="ti ti-arrow-right"></i></div></div>
      </div></div>`;
}

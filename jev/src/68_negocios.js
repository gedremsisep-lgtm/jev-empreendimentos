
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
/* parcelas: [{valor, venc, dtPag}] — dtPag vazio = ainda não pago */
/* parcela em atraso: não paga e (vencimento já passou OU tem observação —
   pedido dele: escreveu observação e não pagou, é atraso) */
function negParcAtraso(p, ref){
  if(!p || p.dtPag) return false;
  return !!((p.venc && p.venc < (ref||hoje())) || String(p.obs||'').trim());
}
/* selo de uma parcela: [texto, classe] */
function negParcSeloInfo(p, rec){
  if(p.dtPag) return [rec ? 'Recebida' : 'Paga', 's-ok'];
  if(negParcAtraso(p)) return ['Em atraso', 's-bl'];
  return ['Em aberto', 's-wn'];
}
function negParcelado(n){ return Array.isArray(n.parcelas) && n.parcelas.length > 1; }
function negEmAberto(n){
  if(negParcelado(n)) return n.parcelas.filter(p=>!p.dtPag).reduce((s,p)=>s+num(p.valor),0);
  return negPago(n) ? 0 : negTotal(n);
}
/* divide o total em n parcelas mensais; a última absorve o arredondamento.
   Mantém a data de pagamento das parcelas que já existiam. */
function negGerarParcelas(total, n, venc1, antigas){
  n = Math.max(1, Math.min(60, Math.round(num(n)||1)));
  const base = Math.floor(num(total) / n * 100) / 100;
  const out = [];
  for(let i=0;i<n;i++){
    const valor = i < n-1 ? base : Math.round((num(total) - base*(n-1)) * 100) / 100;
    const venc = venc1 ? (i ? addMeses(venc1, i) : venc1) : '';
    const a = (antigas && antigas[i]) || {};
    out.push({valor, venc, dtPag: a.dtPag || '', obs: a.obs || ''});
  }
  return out;
}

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
    const ab = negEmAberto(n);
    if(ab){ if(n.tipo==='venda') r.aReceber += ab; else r.aPagar += ab; }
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
        const atraso = pago ? 0 : negParcelado(n) ? n.parcelas.filter(p=>negParcAtraso(p)).length
                     : (negParcAtraso({venc:n.venc, obs:''}) ? 1 : 0);
        return `<tr style="cursor:pointer" onclick="negForm(${n.id})">
          <td class="c n">${dbr(n.data)}</td>
          <td><span style="display:inline-flex;align-items:center;gap:6px;color:${t.cor};font-weight:700"><i class="ti ${t.ic}"></i>${esc(t.curto)}</span></td>
          <td><b>${esc(n.desc||'—')}</b>${n.tipo==='diaria'&&n.funcao?`<br><span class="tt">${esc(n.funcao)}</span>`:''}</td>
          <td>${esc(n.pessoa||'—')}</td>
          <td class="r">${det}</td>
          <td class="c"><span class="st ${pago?'s-ok':atraso?'s-bl':'s-wn'}">${pago?(t.fin==='receita'?'Recebido':'Pago'):atraso?`Em atraso${atraso>1?` (${atraso})`:''}`:(t.fin==='receita'?'A receber':'A pagar')}</span>${negParcelado(n)?`<br><span class="tt">${n.parcelas.filter(p=>p.dtPag).length} de ${n.parcelas.length} parcelas ${t.fin==='receita'?'recebidas':'pagas'}</span>`:''}</td>
          <td class="r n"><b style="color:${t.fin==='receita'?'var(--green)':'var(--red)'}">${t.fin==='receita'?'':'− '}${moeda(v)}</b></td>
          <td class="c no-print" onclick="event.stopPropagation()">
            ${!pago?`<button class="ib gn" title="${negParcelado(n)?'Dar baixa na próxima parcela':(t.fin==='receita'?'Marcar como recebido':'Marcar como pago')}" onclick="negBaixar(${n.id})"><i class="ti ti-circle-check"></i></button>`:''}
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
  const refs = await refsDaUnidade(unSel);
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
      <div class="fg"><label>Valor fechado (R$) <span class="rq">*</span></label><input id="ng-valor" type="number" step="0.01" value="${n?num(n.valor):''}" oninput="negCalc()"></div>
      <div class="fg"><label>Início</label><input id="ng-ini" type="date" value="${n?(n.inicio||''):hoje()}"></div>
      <div class="fg"><label>Previsão de término</label><input id="ng-fim" type="date" value="${n?(n.fim||''):''}"></div>
      <div class="fg"><label>Andamento</label><select id="ng-and">${Object.keys(ST_EMPREITA).map(s=>`<option ${n&&n.andamento===s?'selected':''}>${s}</option>`).join('')}</select></div></div>`;
  }

  const b = `<div class="al ai" style="margin-bottom:12px;background:${t.bg};color:${t.cor};border-color:${t.cor}33">
      <i class="ti ${t.ic}"></i><div><b>${esc(t.nome)}</b> — entra no Financeiro como <b>${t.fin}</b>.</div></div>
    <div class="fr3">
      <div class="fg"><label>Data <span class="rq">*</span></label><input id="ng-data" type="date" value="${n?(n.data||hoje()):hoje()}"${n?'':` onchange="document.getElementById('ng-venc').value=this.value;if(num(val('ng-np'))>1)negParcGerar()"`}></div>
      <div class="fg"><label>${esc(t.pessoa)}</label><input id="ng-pessoa" list="ng-pl" value="${esc(n?n.pessoa||'':'')}">
        <datalist id="ng-pl">${pessoas.map(p=>`<option value="${esc(p.nome)}">`).join('')}</datalist></div>
      <div class="fg"><label>Frente do negócio</label><select id="ng-un" onchange="negTrocarUn(this.value)">
        ${[...UNIDADES, UN_GERAL].map(x=>`<option value="${x.id}" ${unSel===x.id?'selected':''}>${esc(x.curto)}</option>`).join('')}</select></div></div>
    <div class="fr3"><div class="fg" style="grid-column:span 2"><label>Vinculado a</label><select id="ng-ref">
        <option value="">— nada específico —</option>
        ${refs.map(r=>`<option value="${r.tipo}:${r.id}" ${n&&n.refTipo===r.tipo&&Number(n.refId)===Number(r.id)?'selected':''}>${esc(r.nome)}</option>`).join('')}</select>
      <span class="hint">Escolha o veículo, imóvel, obra ou produto deste negócio. Só ele recebe o lançamento na ficha.</span></div><div class="fg"></div></div>
    ${esp}
    <div class="fr4">
      <div class="fg"><label>Situação</label><select id="ng-status" onchange="negParcDesenhar()">
        <option value="Pago" ${pago?'selected':''}>${t.fin==='receita'?'Recebido':'Pago'}</option>
        <option value="Pendente" ${!pago?'selected':''}>${t.fin==='receita'?'A receber':'A pagar'}</option></select></div>
      <div class="fg"><label>Vencimento</label><input id="ng-venc" type="date" value="${n?(negParcelado(n)?n.parcelas[0].venc:(n.venc||n.data||'')):hoje()}" onchange="negParcGerar()"></div>
      <div class="fg"><label>Forma de pagamento</label><select id="ng-forma">${FORMAS.map(x=>`<option ${n&&n.forma===x?'selected':''}>${x}</option>`).join('')}</select></div>
      <div class="fg"><label>Categoria no Financeiro</label><select id="ng-cat">
        ${cats.map(c=>`<option ${(n?n.cat:t.cat)===c?'selected':''}>${esc(c)}</option>`).join('')}</select></div></div>
    <div class="fr4">
      <div class="fg"><label>Parcelas</label><input id="ng-np" type="number" min="1" max="60" step="1" value="${n&&negParcelado(n)?n.parcelas.length:1}" oninput="negParcGerar()"></div>
      <div class="fg" style="grid-column:span 3"><label>&nbsp;</label><div class="tt" style="padding-top:9px">1 = à vista. Com 2 ou mais, cada parcela vence um mês depois da outra e tem o seu campo de data do pagamento.</div></div></div>
    <div id="ng-parcs"></div>
    <div class="fg"><label>Observações</label><input id="ng-obs" value="${esc(n?n.obs||'':'')}"></div>
    <label style="display:flex;gap:9px;align-items:flex-start;font-size:13px;cursor:pointer;margin-top:6px">
      <input type="checkbox" id="ng-fin" style="margin-top:3px;width:16px;height:16px" ${!n||n.lancarFin!==false?'checked':''}>
      <span><b>Lançar no Financeiro</b><br><span class="tt">Cria (ou atualiza) o lançamento de ${t.fin} deste negócio, na frente escolhida.</span></span></label>
    <div id="ng-err"></div>`;

  NEG_PARC = n && negParcelado(n) ? n.parcelas.map(p=>({...p})) : [];
  NEG_FIN = t.fin;
  modal((n?'Editar — ':'Nova — ') + t.nome, t.ic, b,
    `<button class="btn gh" onclick="closeModal('mk-form')">Cancelar</button>
     ${id?`<button class="btn rd" onclick="negDel(${id})"><i class="ti ti-trash"></i>Excluir</button>`:''}
     <button class="btn pu" onclick="negSave(${id||'null'},'${tipo}')"><i class="ti ti-device-floppy"></i>Salvar</button>`);
  const tot = document.getElementById('ng-total'); if(tot) tot.textContent = moeda(negTotalForm());
  negParcDesenhar();   // mostra as parcelas como foram salvas, sem redividir
}
function negTotalForm(){
  if(document.getElementById('ng-preco')) return Math.round(num(val('ng-qtd')) * num(val('ng-preco')) * 100) / 100;
  if(document.getElementById('ng-vdia')) return Math.round(num(val('ng-dias')) * num(val('ng-vdia')) * 100) / 100;
  return num(val('ng-valor'));
}
function negCalc(){
  const el = document.getElementById('ng-total');
  if(el) el.textContent = moeda(negTotalForm());
  /* com parcelas, o total novo é redividido (as datas de pagamento ficam) */
  if(num(val('ng-np')) > 1) negParcGerar(); else negParcDesenhar();
}

/* ---- parcelas no formulário ---- */
let NEG_PARC = [];   // parcelas em edição
let NEG_FIN = 'receita';
function negParcGerar(){
  const np = Math.round(num(val('ng-np')) || 1);
  const v1 = val('ng-venc') || val('ng-data');
  if(np > 1 && v1 && !negDataOk(v1)) return;   // ainda digitando o ano
  NEG_PARC = np > 1 ? negGerarParcelas(negTotalForm(), np, val('ng-venc') || val('ng-data'), NEG_PARC) : [];
  negParcDesenhar();
}
/* uma data só vale com ano de verdade: enquanto ele digita o ano, o Chrome
   já entrega "0002-07-05" no primeiro dígito — isso NÃO conta como pago */
function negDataOk(d){ return /^\d{4}-\d{2}-\d{2}$/.test(d||'') && Number(String(d).slice(0,4)) >= 1900; }
function negParcLer(){
  NEG_PARC = NEG_PARC.map((p,i)=>{
    const pp = val('ng-pp'+i), pd = val('ng-pd'+i);
    return { valor: num(val('ng-pv'+i)), venc: negDataOk(pd) ? pd : (p.venc||''),
             dtPag: negDataOk(pp) ? pp : (pp ? (p.dtPag||'') : ''),
             obs: document.getElementById('ng-po'+i) ? val('ng-po'+i) : (p.obs||'') };
  });
}
/* atualiza só o selo da linha e o rodapé, sem recriar os campos (o foco fica onde está) */
function negParcSelo(i){
  const p = NEG_PARC[i]; const el = document.getElementById('ng-ps'+i); if(!p || !el) return;
  const [tx, cl] = negParcSeloInfo(p, NEG_FIN==='receita');
  el.className = 'st ' + cl; el.textContent = tx;
  const b = document.getElementById('ng-ph'+i); if(b) b.style.display = p.dtPag ? 'none' : '';
  const c = document.getElementById('ng-pcont');
  if(c) c.textContent = `${NEG_PARC.filter(x=>x.dtPag).length} de ${NEG_PARC.length} ${NEG_FIN==='receita'?'recebida':'paga'}s`;
  const st = document.getElementById('ng-status');
  if(st) st.value = NEG_PARC.every(x=>x.dtPag) ? 'Pago' : 'Pendente';
}
function negParcHoje(i){ const e = document.getElementById('ng-pp'+i); if(e){ e.value = hoje(); negParcLer(); negParcSelo(i); } }
function negParcDesenhar(){
  const box = document.getElementById('ng-parcs'); if(!box) return;
  const st = document.getElementById('ng-status');
  if(NEG_PARC.length < 2){
    box.innerHTML = '';
    if(st) st.disabled = false;
    return;
  }
  if(st){ st.disabled = true; st.value = NEG_PARC.every(p=>p.dtPag) ? 'Pago' : 'Pendente'; }   // a situação sai das parcelas
  const pagas = NEG_PARC.filter(p=>p.dtPag).length;
  const soma = Math.round(NEG_PARC.reduce((s,p)=>s+num(p.valor),0)*100)/100;
  const total = negTotalForm();
  const verbo = NEG_FIN==='receita' ? 'recebida' : 'paga';
  box.innerHTML = `<div class="card tw" style="margin:4px 0 10px"><div class="bd"><table>
    <thead><tr><th class="c">Parcela</th><th class="r">Valor (R$)</th><th class="c">Vencimento</th>
      <th class="c">Data do pagamento</th><th>Observação</th><th class="c">Situação</th></tr></thead><tbody>
    ${NEG_PARC.map((p,i)=>`<tr>
      <td class="c n"><b>${i+1}/${NEG_PARC.length}</b></td>
      <td class="r"><input id="ng-pv${i}" type="number" step="0.01" value="${num(p.valor)}" style="max-width:130px;text-align:right" oninput="negParcLer();negParcSoma()"></td>
      <td class="c"><input id="ng-pd${i}" type="date" min="1900-01-01" max="2199-12-31" value="${esc(p.venc||'')}" onchange="negParcLer()"></td>
      <td class="c"><div style="display:flex;gap:6px;justify-content:center;align-items:center">
        <input id="ng-pp${i}" type="date" min="1900-01-01" max="2199-12-31" value="${esc(p.dtPag||'')}" oninput="negParcLer();negParcSelo(${i})" onchange="negParcLer();negParcSelo(${i})">
        <button id="ng-ph${i}" class="btn gh sm" type="button" onclick="negParcHoje(${i})" style="${p.dtPag?'display:none':''}">Hoje</button></div></td>
      <td><input id="ng-po${i}" value="${esc(p.obs||'')}" placeholder="ex.: pago em dinheiro" style="min-width:150px" oninput="negParcLer();negParcSelo(${i})"></td>
      <td class="c"><span id="ng-ps${i}" class="st ${negParcSeloInfo(p,NEG_FIN==='receita')[1]}">${negParcSeloInfo(p,NEG_FIN==='receita')[0]}</span></td></tr>`).join('')}
    </tbody><tfoot><tr><td class="c" id="ng-pcont">${pagas} de ${NEG_PARC.length} ${verbo}s</td>
      <td class="r n" id="ng-psoma" style="color:${Math.abs(soma-total)>0.009?'var(--red)':''}">${moeda(soma)}</td>
      <td colspan="4" class="tt">Deixe a data do pagamento vazia enquanto a parcela não for ${verbo}.</td></tr></tfoot></table></div></div>`;
}
function negParcSoma(){
  const el = document.getElementById('ng-psoma'); if(!el) return;
  const soma = Math.round(NEG_PARC.reduce((s,p)=>s+num(p.valor),0)*100)/100;
  el.textContent = moeda(soma);
  el.style.color = Math.abs(soma - negTotalForm()) > 0.009 ? 'var(--red)' : '';
}

/* lê o formulário e devolve o registro (sem salvar) ou {erro} */
function negLerForm(tipo){
  const ref = val('ng-ref'); let refTipo = '', refId = null, refNome = '';
  if(ref){ const [rt, ri] = ref.split(':'); refTipo = rt; refId = Number(ri);
    const o = document.querySelector(`#ng-ref option[value="${ref}"]`); refNome = o ? o.textContent : ''; }
  const d = {tipo, data:val('ng-data'), pessoa:val('ng-pessoa'), un:val('ng-un')||'geral', refTipo, refId, refNome,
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
  if(NEG_PARC.length > 1){
    negParcLer();
    const soma = Math.round(NEG_PARC.reduce((s,p)=>s+num(p.valor),0)*100)/100;
    if(Math.abs(soma - d.total) > 0.009) return {erro:`A soma das parcelas (${moeda(soma)}) não bate com o total (${moeda(d.total)}).`};
    if(NEG_PARC.some(p=>!p.venc)) return {erro:'Informe o vencimento de todas as parcelas.'};
    const ruim = [...document.querySelectorAll('[id^="ng-pp"],[id^="ng-pd"]')].find(e=>e.value && !negDataOk(e.value));
    if(ruim) return {erro:'Tem uma data de parcela com o ano incompleto. Confira as datas antes de salvar.'};
    d.parcelas = NEG_PARC.map(p=>({valor:num(p.valor), venc:p.venc, dtPag:p.dtPag||'', obs:p.obs||''}));
    const aberta = d.parcelas.find(p=>!p.dtPag);
    d.status = aberta ? 'Pendente' : 'Pago';
    d.venc = aberta ? aberta.venc : d.parcelas[d.parcelas.length-1].venc;
    d.dtPag = aberta ? '' : d.parcelas.map(p=>p.dtPag).sort().pop();
  }else{
    d.parcelas = null;
  }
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
          /* refId é o id do veículo/imóvel/obra escolhido — NUNCA o id do negócio:
             as fichas filtram por frente + refId, e o id do negócio batia com o
             id de um veículo (a venda do Celta aparecia no caminhão) */
          refTipo:n.refTipo||'', refId:n.refId||null, refNome:n.refNome||'',
          negocioId:n.id, origem:'Registro de negócios'};
}
/* um lançamento por parcela (ou um só, à vista) */
function negParaFinLista(n){
  const base = negParaFin(n);
  if(!negParcelado(n)) return [{...base, parcela:1}];
  const N = n.parcelas.length;
  return n.parcelas.map((p,i)=>({...base, desc:`${base.desc} — parcela ${i+1}/${N}`, valor:num(p.valor),
    data:p.venc||n.data, venc:p.venc||n.data, status:p.dtPag?'Pago':'Pendente', dtPag:p.dtPag||'',
    obs:[n.obs, p.obs].filter(Boolean).join(' · '),
    parcela:i+1, origem:`Registro de negócios — parcela ${i+1}/${N}`}));
}
async function negSincFin(n){
  await finLoad();
  const ligados = FIN.filter(l=>Number(l.negocioId)===Number(n.id))
                     .sort((a,b)=>(num(a.parcela)||1)-(num(b.parcela)||1));
  if(n.lancarFin === false){
    for(const l of ligados) await dbDel('financeiro', l.id);
  }else{
    const lista = negParaFinLista(n);
    for(let i=0;i<lista.length;i++){
      if(ligados[i]) await dbPut('financeiro', {...ligados[i], ...lista[i]});
      else await dbAdd('financeiro', {contaId:CFG.contaPadrao||null, doc:'', ...lista[i]});
    }
    for(const l of ligados.slice(lista.length)) await dbDel('financeiro', l.id);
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
  const rec = negTipo(n.tipo).fin==='receita';
  let reg, msg;
  if(negParcelado(n)){
    /* dá baixa só na próxima parcela em aberto */
    const parcelas = n.parcelas.map(p=>({...p}));
    const i = parcelas.findIndex(p=>!p.dtPag); if(i < 0) return;
    parcelas[i].dtPag = hoje();
    const aberta = parcelas.find(p=>!p.dtPag);
    reg = {...n, parcelas, status:aberta?'Pendente':'Pago', venc:aberta?aberta.venc:n.venc, dtPag:aberta?'':hoje()};
    msg = `Parcela ${i+1}/${parcelas.length} marcada como ${rec?'recebida':'paga'}.`;
  }else{
    reg = {...n, status:'Pago', dtPag:hoje()};
    msg = rec ? 'Marcado como recebido.' : 'Marcado como pago.';
  }
  await dbPut('negocios', reg);
  try{ await negSincFin(reg); }catch(e){ console.error(e); }
  toast(msg);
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
  const linhas = [['Data','Tipo','Produto / serviço','Pessoa','Frente','Quantidade','Unidade','Preço unit.','Dias','Diária','Parcelas','Situação','Valor']];
  lista.forEach(n=>linhas.push([dbr(n.data), negTipo(n.tipo).nome, n.desc, n.pessoa||'', unInfo(n.un).curto,
    n.qtd!=null?qtd(n.qtd):'', n.und||'', n.preco!=null?qtd(n.preco):'', n.dias!=null?qtd(n.dias,1):'',
    n.valorDia!=null?qtd(n.valorDia):'', negParcelado(n)?`${n.parcelas.filter(p=>p.dtPag).length}/${n.parcelas.length} pagas`:'à vista',
    negPago(n)?'Pago':'Pendente', qtd(negTotal(n))]));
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

/* ------------------------------------------------------------------ vínculo e conserto */
async function negTrocarUn(un){
  const refs = await refsDaUnidade(un);
  const s = document.getElementById('ng-ref');
  if(s) s.innerHTML = `<option value="">— nada específico —</option>` +
    refs.map(r=>`<option value="${r.tipo}:${r.id}">${esc(r.nome)}</option>`).join('');
}
/* Até a 1.0.64 o lançamento gerado pelo Negócios (e pelas Despesas) levava o
   id do PRÓPRIO negócio em refId. A ficha do veículo/imóvel/obra filtra por
   frente + refId, então o negócio nº 1 caía no veículo nº 1. Este conserto
   roda uma vez por sessão e põe em refId o vínculo certo (ou nenhum). */
let NEG_REFS_OK = false;
async function negCorrigirRefs(){
  if(NEG_REFS_OK) return 0;
  NEG_REFS_OK = true;
  try{ return await negCorrigirRefsAgora(); }catch(e){ console.error('conserto dos vínculos', e); return 0; }
}
async function negCorrigirRefsAgora(){
  await finLoad();
  const errados = FIN.filter(l=>(l.negocioId && l.refTipo==='negocio') || (l.despesaId && l.refTipo==='despesa'));
  if(!errados.length) return 0;
  const negs = {}, dps = {};
  (await dbGetAll('negocios')).forEach(n=>negs[n.id]=n);
  (await dbGetAll('despesas')).forEach(d=>dps[d.id]=d);
  for(const l of errados){
    const o = l.negocioId ? negs[l.negocioId] : dps[l.despesaId];
    await dbPut('financeiro', {...l, refTipo:(o&&o.refTipo)||'', refId:(o&&o.refId)||null, refNome:(o&&o.refNome)||''});
  }
  await finLoad();
  return errados.length;
}
/* editar a partir de uma lista de movimentos: abre a origem (negócio ou
   despesa) quando houver, senão o próprio lançamento do Financeiro */
async function finEditarOrigem(lid){
  const l = await dbGet('financeiro', lid); if(!l) return;
  if(l.negocioId && await dbGet('negocios', l.negocioId)) return negForm(l.negocioId);
  if(l.despesaId && typeof dpForm==='function' && await dbGet('despesas', l.despesaId)) return dpForm(l.despesaId);
  return finLancForm(lid);
}

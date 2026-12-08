
/* =========================================================================
   DESPESAS PESSOAIS — as contas da casa e da família

   Água, energia, aluguel, compra do mês, cartão de crédito, financiamento,
   negociação de dívida… Cada despesa tem uma ou mais parcelas, e cada
   parcela tem vencimento, data do pagamento e observação. A tela que mais
   se usa é "Contas do mês": o que vence no mês, o que já foi pago e o que
   está atrasado.

   Tabela 'despesas' (sobe para a nuvem como as outras). Por padrão NÃO entra
   no Financeiro da empresa — conta de casa não é custo de negócio. Se a
   caixa "Lançar no Financeiro" for marcada, cada parcela vira uma despesa no
   Financeiro (frente Geral, ligada pelo campo despesaId).

   Usa negGerarParcelas e negDataOk do 68_negocios.js.
   ========================================================================= */
const DESPESAS = {
  id:'despesas', pg:'despesas', nome:'Despesas pessoais', curto:'Despesas pessoais',
  ic:'ti-report-money', cor:'#A23B3B', bg:'#FBEAEA',
  desc:'Contas da casa, cartão, financiamentos e dívidas',
  tabs:[['despesas','Despesas pessoais','ti-report-money']]
};
const DP_CATS = [
  { id:'agua',      nome:'Água',                     ic:'ti-cloud-rain' },
  { id:'energia',   nome:'Energia elétrica',         ic:'ti-bulb' },
  { id:'aluguel',   nome:'Aluguel',                  ic:'ti-home' },
  { id:'condominio',nome:'Condomínio',               ic:'ti-building' },
  { id:'internet',  nome:'Internet e telefone',      ic:'ti-device-mobile' },
  { id:'mercado',   nome:'Compra do mês (mercado)',  ic:'ti-shopping-cart' },
  { id:'cartao',    nome:'Cartão de crédito',        ic:'ti-wallet' },
  { id:'financ',    nome:'Financiamento',            ic:'ti-building-bank' },
  { id:'emprestimo',nome:'Empréstimo',               ic:'ti-cash-banknote' },
  { id:'consorcio', nome:'Consórcio',                ic:'ti-users-group' },
  { id:'negociacao',nome:'Negociação de dívida',     ic:'ti-arrows-exchange' },
  { id:'saude',     nome:'Saúde e plano',            ic:'ti-shield-check' },
  { id:'educacao',  nome:'Escola e cursos',          ic:'ti-notebook' },
  { id:'transporte',nome:'Combustível e transporte', ic:'ti-gas-station' },
  { id:'impostos',  nome:'Impostos (IPTU, IPVA…)',   ic:'ti-file-dollar' },
  { id:'lazer',     nome:'Lazer',                    ic:'ti-ticket' },
  { id:'outros',    nome:'Outras',                   ic:'ti-dots' }
];
const DP_FORMAS = [...FORMAS, 'Débito automático', 'Carnê'];

let DP_ABA = 'fixas';        // fixas | var | mes | todas | cat
let DP_MES = '';             // '' = mês atual
let DP_CAT = '';             // filtro de categoria
let DP_SIT = 'todas';        // todas | aberto | pago
let DP_BUSCA = '';
let DP_PARC = [];            // parcelas em edição

function dpCat(id){ return DP_CATS.find(c=>c.id===id) || DP_CATS[DP_CATS.length-1]; }
function dpMes(){ return DP_MES || mesAtual(); }
function dpTotal(d){ return Math.round((d.parcelas||[]).reduce((s,p)=>s+num(p.valor),0)*100)/100; }
function dpAberto(d){ return Math.round((d.parcelas||[]).filter(p=>!p.dtPag).reduce((s,p)=>s+num(p.valor),0)*100)/100; }
function dpQuitada(d){ return (d.parcelas||[]).length > 0 && d.parcelas.every(p=>p.dtPag); }

/* todas as parcelas de todas as despesas, uma linha cada — base da tela do mês */
function dpItens(lista){
  const out = [];
  lista.forEach(d=>(d.parcelas||[]).forEach((p,i)=>out.push({
    d, i, n:d.parcelas.length, valor:num(p.valor), venc:p.venc||'', dtPag:p.dtPag||'', obs:p.obs||''
  })));
  return out;
}
/* situação de uma parcela em relação a hoje */
function dpSituacao(it, ref){
  ref = ref || hoje();
  if(it.dtPag) return {t:'Paga em '+dbr(it.dtPag), c:'s-ok', k:'pago'};
  if(!it.venc) return {t:'Sem vencimento', c:'s-nt', k:'aberto'};
  const dias = diasEntre(ref, it.venc);
  if(dias < 0) return {t:`Em atraso · ${-dias} dia${dias===-1?'':'s'}`, c:'s-bl', k:'atrasado'};
  if(String(it.obs||'').trim()) return {t:'Em atraso', c:'s-bl', k:'atrasado'};
  if(dias === 0) return {t:'Vence hoje', c:'s-wn', k:'aberto'};
  return {t:`Vence em ${dias} dia${dias===1?'':'s'}`, c:'s-wn', k:'aberto'};
}
/* resumo do mês (pela data de vencimento das parcelas) */
function dpResumo(lista, mk, ref){
  ref = ref || hoje();
  const it = dpItens(lista);
  const doMes = it.filter(x=>String(x.venc).slice(0,7)===mk);
  const r = {total:0, pago:0, aberto:0, atrasado:0, atrasadoN:0, prox7:0, prox7N:0, n:doMes.length};
  doMes.forEach(x=>{ r.total += x.valor; if(x.dtPag) r.pago += x.valor; else r.aberto += x.valor; });
  it.forEach(x=>{
    if(x.dtPag || !x.venc) return;
    const dias = diasEntre(ref, x.venc);
    if(dias < 0){ r.atrasado += x.valor; r.atrasadoN++; }
    else if(dias <= 7){ r.prox7 += x.valor; r.prox7N++; }
  });
  ['total','pago','aberto','atrasado','prox7'].forEach(k=>r[k]=Math.round(r[k]*100)/100);
  return r;
}
function dpFiltro(k,v){
  if(k==='aba') DP_ABA = v;
  if(k==='mes') DP_MES = v;
  if(k==='cat') DP_CAT = v;
  if(k==='sit') DP_SIT = v;
  if(k==='busca') DP_BUSCA = v;
  despesasRender();
}
function dpBate(d){
  if(DP_CAT && d.cat !== DP_CAT) return false;
  const q = DP_BUSCA.trim().toLowerCase();
  if(q && !`${d.desc||''} ${d.credor||''} ${d.obs||''} ${dpCat(d.cat).nome}`.toLowerCase().includes(q)) return false;
  return true;
}

async function despesasRender(){
  const root = document.getElementById('despesas-root');
  let todas = await dbGetAll('despesas');
  if(await dpFixasGarantir(todas)) todas = await dbGetAll('despesas');
  const mk = dpMes();
  const R = dpResumo(todas, mk);
  const u = DESPESAS;

  let h = `<div class="ph"><div class="ic" style="background:${u.bg};color:${u.cor}"><i class="ti ${u.ic}"></i></div>
    <div><h1>Despesas pessoais</h1><p>Água, energia, aluguel, mercado, cartão, financiamentos e negociações</p></div>
    <div class="sp"></div>
    <button class="btn pu" onclick="dpForm()"><i class="ti ti-plus"></i>Nova despesa</button></div>`;

  h += `<div class="kg" style="margin-bottom:16px">
    <div class="kc br"><div class="lb"><i class="ti ti-calendar"></i>Contas de ${esc(dmesL(mk))}</div><div class="vl">${moedaK(R.total)}</div>
      <div class="sb">${R.n} conta(s) e parcela(s)</div></div>
    <div class="kc gn"><div class="lb"><i class="ti ti-circle-check"></i>Já pago no mês</div><div class="vl">${moedaK(R.pago)}</div>
      <div class="sb">${R.total?Math.round(R.pago/R.total*100):0}% do mês</div></div>
    <div class="kc am"><div class="lb"><i class="ti ti-clock"></i>Falta pagar no mês</div><div class="vl">${moedaK(R.aberto)}</div>
      <div class="sb">vencimentos de ${esc(dmesL(mk))}</div></div>
    <div class="kc ${R.atrasadoN?'rd':'tl'}"><div class="lb"><i class="ti ti-alert-triangle"></i>Atrasadas</div><div class="vl">${moedaK(R.atrasado)}</div>
      <div class="sb">${R.atrasadoN} conta(s) vencida(s) sem pagamento</div></div>
    <div class="kc pu"><div class="lb"><i class="ti ti-clock-exclamation"></i>Próximos 7 dias</div><div class="vl">${moedaK(R.prox7)}</div>
      <div class="sb">${R.prox7N} conta(s) para pagar</div></div>
  </div>`;

  const abas = [['fixas','Contas fixas','ti-calendar-repeat'],['var','Contas variáveis','ti-wallet'],['mes','Contas do mês','ti-calendar'],['todas','Todas as despesas','ti-list'],['cat','Por categoria','ti-chart-pie']];
  h += `<div class="tabs">${abas.map(a=>`<button class="tab ${DP_ABA===a[0]?'on':''}" onclick="dpFiltro('aba','${a[0]}')"><i class="ti ${a[2]}"></i>${a[1]}</button>`).join('')}</div>
  <div class="sbar">
    ${DP_ABA!=='todas'&&DP_ABA!=='fixas'&&DP_ABA!=='var'?`<div class="fg" style="max-width:200px"><label>Mês</label>
      <input type="month" id="dp-mes" value="${mk}" onchange="if(this.value)dpFiltro('mes',this.value)"></div>`:''}
    <div class="fg" style="max-width:230px"><label>Categoria</label><select id="dp-fcat" onchange="dpFiltro('cat',this.value)">
      <option value="">Todas</option>${DP_CATS.map(c=>`<option value="${c.id}" ${DP_CAT===c.id?'selected':''}>${esc(c.nome)}</option>`).join('')}</select></div>
    ${DP_ABA!=='cat'&&DP_ABA!=='fixas'&&DP_ABA!=='var'?`<div class="fg" style="max-width:190px"><label>Situação</label><select id="dp-fsit" onchange="dpFiltro('sit',this.value)">
      <option value="todas" ${DP_SIT==='todas'?'selected':''}>Todas</option>
      <option value="aberto" ${DP_SIT==='aberto'?'selected':''}>Em aberto</option>
      <option value="pago" ${DP_SIT==='pago'?'selected':''}>Pagas</option></select></div>
    <div class="fg" style="max-width:240px"><label>Buscar</label>
      <input id="dp-busca" value="${esc(DP_BUSCA)}" placeholder="conta ou credor" onchange="dpFiltro('busca',this.value)"></div>`:''}
    ${DP_CAT||DP_SIT!=='todas'||DP_BUSCA?`<button class="btn gh sm" onclick="DP_CAT='';DP_SIT='todas';DP_BUSCA='';despesasRender()"><i class="ti ti-x"></i>Limpar filtros</button>`:''}
  </div><div id="dp-body"></div>`;
  root.innerHTML = h;

  const body = document.getElementById('dp-body');
  if(!todas.length){
    body.innerHTML = `<div class="card"><div class="bd"><div class="empty"><i class="ti ti-report-money"></i>
      <b>Nenhuma despesa registrada ainda</b>Lance aqui as contas da casa: água, energia, aluguel, compra do mês,
      fatura do cartão, parcelas de financiamento e acordos de dívida. Cada parcela tem a sua data de pagamento.
      <div class="brow" style="justify-content:center;margin-top:14px">
      <button class="btn pu" onclick="dpForm()"><i class="ti ti-plus"></i>Lançar a primeira despesa</button></div></div></div></div>`;
    return;
  }
  const lista = todas.filter(dpBate);
  if(DP_ABA==='fixas') body.innerHTML = dpHTMLFixas(lista, todas, mk);
  else if(DP_ABA==='var') body.innerHTML = dpHTMLVar(lista, todas);
  else if(DP_ABA==='mes') body.innerHTML = dpHTMLMes(lista, mk);
  else if(DP_ABA==='todas') body.innerHTML = dpHTMLTodas(lista);
  else body.innerHTML = dpHTMLCat(lista, mk);
}

function dpLinhaItem(x){
  const c = dpCat(x.d.cat), s = dpSituacao(x);
  return `<tr style="cursor:pointer" onclick="dpForm(${x.d.id})">
    <td class="c n">${dbr(x.venc)}</td>
    <td><b>${esc(x.d.desc)}</b>${x.d.fixa?' <span class="st s-pu">todo mês</span>':x.d.variavel?' <span class="st s-pu">fatura</span>':(x.n>1?` <span class="tt">· parcela ${x.i+1}/${x.n}</span>`:'')}${x.obs?`<br><span class="tt">${esc(x.obs)}</span>`:''}</td>
    <td><span style="display:inline-flex;align-items:center;gap:6px"><i class="ti ${c.ic}"></i>${esc(c.nome)}</span></td>
    <td>${esc(x.d.credor||'—')}</td>
    <td class="c"><span class="st ${s.c}">${esc(s.t)}</span></td>
    <td class="r n"><b>${moeda(x.valor)}</b></td>
    <td class="c no-print" onclick="event.stopPropagation()">
      ${x.dtPag?'':`<button class="ib gn" title="Marcar como paga hoje" onclick="dpPagar(${x.d.id},${x.i})"><i class="ti ti-circle-check"></i></button>`}
      <button class="ib bl" title="Editar" onclick="dpForm(${x.d.id})"><i class="ti ti-edit"></i></button></td></tr>`;
}
function dpTabela(itens, titulo, cor){
  if(!itens.length) return '';
  const tot = itens.reduce((s,x)=>s+x.valor,0);
  return `<div class="sh" style="${cor?`color:${cor}`:''}">${titulo}</div>
  <div class="card tw" style="margin-bottom:14px"><div class="bd"><table>
    <thead><tr><th class="c">Vencimento</th><th>Conta</th><th>Categoria</th><th>Credor</th><th class="c">Situação</th><th class="r">Valor</th><th class="c no-print"></th></tr></thead>
    <tbody>${itens.map(dpLinhaItem).join('')}</tbody>
    <tfoot><tr><td colspan="5">${itens.length} item(ns)</td><td class="r n"><b>${moeda(tot)}</b></td><td class="no-print"></td></tr></tfoot></table></div></div>`;
}
function dpHTMLMes(lista, mk){
  const it = dpItens(lista).sort((a,b)=>String(a.venc).localeCompare(String(b.venc)));
  const filtraSit = x => DP_SIT==='todas' || (DP_SIT==='pago' ? !!x.dtPag : !x.dtPag);
  const atras = it.filter(x=>!x.dtPag && x.venc && x.venc < hoje() && String(x.venc).slice(0,7) < mk && filtraSit(x));
  const doMes = it.filter(x=>String(x.venc).slice(0,7)===mk && filtraSit(x));
  let h = '';
  if(atras.length) h += dpTabela(atras, `<i class="ti ti-alert-triangle"></i>Atrasadas de meses anteriores`, 'var(--red)');
  h += doMes.length ? dpTabela(doMes, `<i class="ti ti-calendar"></i>Vencimentos de ${esc(dmesL(mk))}`)
    : `<div class="card"><div class="bd"><div class="empty"><i class="ti ti-calendar-check"></i>
       <b>Nenhuma conta vencendo em ${esc(dmesL(mk))}</b>Troque o mês ou lance uma despesa nova.</div></div></div>`;
  return h;
}
function dpHTMLTodas(lista){
  const sel = lista.filter(d=> DP_SIT==='todas' || (DP_SIT==='pago' ? dpQuitada(d) : !dpQuitada(d)))
                   .sort((a,b)=>String(b.data||'').localeCompare(String(a.data||'')) || num(b.id)-num(a.id));
  if(!sel.length) return `<div class="card"><div class="bd"><div class="empty"><i class="ti ti-search"></i>
    <b>Nada encontrado com esses filtros</b>Troque a categoria, a situação ou a busca.</div></div></div>`;
  const tot = sel.reduce((s,d)=>s+dpTotal(d),0), ab = sel.reduce((s,d)=>s+dpAberto(d),0);
  return `<div class="card tw"><div class="bd"><table>
    <thead><tr><th class="c">Data</th><th>Despesa</th><th>Categoria</th><th>Credor</th><th class="c">Parcelas</th>
      <th class="r">Total</th><th class="r">Em aberto</th><th class="c no-print"></th></tr></thead><tbody>
    ${sel.map(d=>{ const c = dpCat(d.cat), N = (d.parcelas||[]).length, pg = (d.parcelas||[]).filter(p=>p.dtPag).length;
      return `<tr style="cursor:pointer" onclick="dpForm(${d.id})">
        <td class="c n">${dbr(d.data)}</td>
        <td><b>${esc(d.desc)}</b>${d.fixa?' <span class="st s-pu">todo mês</span>':(d.variavel?' <span class="st s-pu">fatura do mês</span>':'')}</td>
        <td><span style="display:inline-flex;align-items:center;gap:6px"><i class="ti ${c.ic}"></i>${esc(c.nome)}</span></td>
        <td>${esc(d.credor||'—')}</td>
        <td class="c"><span class="st ${pg===N?'s-ok':'s-wn'}">${d.fixa||d.variavel?`${pg} de ${N} meses pagos`:(N>1?`${pg} de ${N} pagas`:(pg?'Paga':'Em aberto'))}</span></td>
        <td class="r n">${moeda(dpTotal(d))}</td>
        <td class="r n"><b style="color:${dpAberto(d)?'var(--red)':'var(--green)'}">${moeda(dpAberto(d))}</b></td>
        <td class="c no-print" onclick="event.stopPropagation()">
          ${d.fixa||d.variavel?'':`<button class="ib" title="Lançar de novo no mês seguinte" onclick="dpRepetir(${d.id})"><i class="ti ti-repeat"></i></button>`}
          <button class="ib bl" title="Editar" onclick="dpForm(${d.id})"><i class="ti ti-edit"></i></button></td></tr>`; }).join('')}
    </tbody><tfoot><tr><td colspan="5">${sel.length} despesa(s)</td><td class="r n">${moeda(tot)}</td>
      <td class="r n"><b>${moeda(ab)}</b></td><td class="no-print"></td></tr></tfoot></table></div></div>`;
}
function dpHTMLCat(lista, mk){
  const it = dpItens(lista).filter(x=>String(x.venc).slice(0,7)===mk);
  const tot = it.reduce((s,x)=>s+x.valor,0);
  if(!it.length) return `<div class="card"><div class="bd"><div class="empty"><i class="ti ti-chart-pie"></i>
    <b>Nada vencendo em ${esc(dmesL(mk))}</b></div></div></div>`;
  const por = DP_CATS.map(c=>{ const xs = it.filter(x=>x.d.cat===c.id);
    return {c, v:xs.reduce((s,x)=>s+x.valor,0), pg:xs.filter(x=>x.dtPag).reduce((s,x)=>s+x.valor,0), n:xs.length}; })
    .filter(x=>x.n).sort((a,b)=>b.v-a.v);
  return `<div class="card tw"><div class="bd"><table>
    <thead><tr><th>Categoria</th><th style="width:40%"></th><th class="r">Pago</th><th class="r">Total do mês</th><th class="r">%</th></tr></thead><tbody>
    ${por.map(x=>`<tr style="cursor:pointer" onclick="DP_CAT='${x.c.id}';DP_ABA='mes';despesasRender()">
      <td><span style="display:inline-flex;align-items:center;gap:6px"><i class="ti ${x.c.ic}"></i><b>${esc(x.c.nome)}</b></span> <span class="tt">(${x.n})</span></td>
      <td><div style="height:9px;border-radius:6px;background:var(--bg3);overflow:hidden"><div style="height:100%;width:${(x.v/tot*100).toFixed(1)}%;background:${DESPESAS.cor}"></div></div></td>
      <td class="r n">${moeda(x.pg)}</td><td class="r n"><b>${moeda(x.v)}</b></td><td class="r n">${(x.v/tot*100).toFixed(0)}%</td></tr>`).join('')}
    </tbody><tfoot><tr><td colspan="3">Total de ${esc(dmesL(mk))}</td><td class="r n"><b>${moeda(tot)}</b></td><td></td></tr></tfoot></table></div></div>`;
}

/* ------------------------------------------------------------------ CONTAS FIXAS
   Conta fixa = uma despesa só (d.fixa, d.dia) em que cada parcela é um mês.
   Energia, água, aluguel, internet, mercado… Uma linha por conta; o valor de
   cada mês pode mudar (consumo) e o pagamento se marca com um clique. Ao
   pagar, o mês seguinte já fica criado com o mesmo valor, para ajustar
   quando a conta chegar. */
let DP_FMES = '';                         // mês aberto na aba Contas fixas
const DP_NAO_FIXA = ['cartao','financ','emprestimo','negociacao','consorcio','impostos'];
function dpFMes(){ return DP_FMES || mesAtual(); }
function dpMk(mk, n){ return addMeses(mk+'-01', n).slice(0,7); }
function dpVencNoMes(mk, dia){
  const [y,m] = mk.split('-').map(Number);
  const ult = new Date(y, m, 0).getDate();
  return `${mk}-${String(Math.min(Math.max(1, Number(dia)||10), ult)).padStart(2,'0')}`;
}
function dpFixaDia(d){
  if(d.dia) return Number(d.dia);
  const ps = (d.parcelas||[]).filter(p=>p.venc);
  return ps.length ? Number(String(ps[ps.length-1].venc).slice(8,10)) : 10;
}
function dpFixaIdx(d, mk){ return (d.parcelas||[]).findIndex(p=>String(p.venc||'').slice(0,7)===mk); }
/* valor sugerido para um mês que ainda não existe: o do último mês antes dele */
function dpFixaValorBase(d, mk){
  const ant = (d.parcelas||[]).filter(p=>p.venc && String(p.venc).slice(0,7) <= mk)
              .sort((a,b)=>String(a.venc).localeCompare(String(b.venc)));
  const ref = ant.length ? ant[ant.length-1] : (d.parcelas||[])[0];
  return ref ? num(ref.valor) : 0;
}
/* garante a parcela do mês (cria com o valor do mês anterior); devolve a cópia das parcelas e o índice */
function dpFixaComMes(d, mk){
  const parcelas = (d.parcelas||[]).map(p=>({...p}));
  let i = parcelas.findIndex(p=>String(p.venc||'').slice(0,7)===mk);
  if(i < 0){
    parcelas.push({valor:dpFixaValorBase(d, mk), venc:dpVencNoMes(mk, dpFixaDia(d)), dtPag:'', obs:''});
    parcelas.sort((a,b)=>String(a.venc).localeCompare(String(b.venc)));
    i = parcelas.findIndex(p=>String(p.venc||'').slice(0,7)===mk);
  }
  return {parcelas, i};
}
/* toda conta fixa tem o mês atual criado (do último mês dela até hoje) */
async function dpFixasGarantir(todas){
  const mk = mesAtual(); let mudou = false;
  for(const d of todas){
    if(!d.fixa || !(d.parcelas||[]).length) continue;
    const ult = d.parcelas.map(p=>String(p.venc||'').slice(0,7)).filter(Boolean).sort().pop();
    if(!ult || ult >= mk) continue;
    let reg = d, m = dpMk(ult, 1), guarda = 0;
    while(m <= mk && guarda++ < 24){ reg = {...reg, parcelas:dpFixaComMes(reg, m).parcelas}; m = dpMk(m, 1); }
    await dbPut('despesas', reg);
    try{ await dpSincFin(reg); }catch(e){ console.error(e); }
    mudou = true;
  }
  return mudou;
}
async function dpFixaGravar(reg, msg){
  await dbPut('despesas', reg);
  try{ await dpSincFin(reg); }catch(e){ console.error('conta fixa → financeiro', e); }
  if(msg) toast(msg);
  despesasRender();
}
async function dpFixaValor(id, mk, v){
  const d = await dbGet('despesas', id); if(!d) return;
  const {parcelas, i} = dpFixaComMes(d, mk);
  parcelas[i].valor = Math.round(num(v)*100)/100;
  await dpFixaGravar({...d, parcelas}, `${d.desc}: ${dmesL(mk)} = ${moeda(parcelas[i].valor)}`);
}
async function dpFixaPagar(id, mk){
  const d = await dbGet('despesas', id); if(!d) return;
  const inp = document.getElementById('dpf-v'+id);
  let {parcelas, i} = dpFixaComMes(d, mk);
  if(inp && inp.value !== '') parcelas[i].valor = Math.round(num(inp.value)*100)/100;
  parcelas[i].dtPag = hoje();
  const prox = dpMk(mk, 1);
  const reg = {...d, parcelas};
  if(!d.variavel) reg.parcelas = dpFixaComMes(reg, prox).parcelas;   // conta fixa: o mês seguinte já fica criado
  await dpFixaGravar(reg, `${d.desc}: ${dmesL(mk)} paga.`);
}
async function dpFixaDesfazer(id, mk){
  const d = await dbGet('despesas', id); if(!d) return;
  const i = dpFixaIdx(d, mk); if(i < 0) return;
  const parcelas = d.parcelas.map(p=>({...p})); parcelas[i].dtPag = '';
  await dpFixaGravar({...d, parcelas}, `${d.desc}: ${dmesL(mk)} voltou para em aberto.`);
}
function dpFixaMesIr(n){ DP_FMES = n ? dpMk(dpFMes(), n) : ''; despesasRender(); }

/* selo de um mês de uma conta fixa */
function dpFixaSelo(p, mk){
  if(!p) return {t:'—', c:'s-nt', k:'sem'};
  return dpSituacao({venc:p.venc, dtPag:p.dtPag, obs:p.obs});
}
function dpHTMLFixas(lista, todas, mk0){
  const mk = dpFMes();
  const fixas = lista.filter(d=>d.fixa).sort((a,b)=>dpFixaDia(a)-dpFixaDia(b) || String(a.desc).localeCompare(String(b.desc)));
  const cand = dpFixaCandidatas(todas);
  const aviso = cand.length ? `<div class="al ai" style="margin-bottom:14px;display:flex;align-items:center;gap:10px">
      <i class="ti ti-transform"></i><div style="flex:1">${cand.length} despesa(s) lançada(s) como avulsa(s) parece(m) conta de todo mês
      (${cand.slice(0,4).map(g=>esc(g[0].desc)).join(', ')}${cand.length>4?'…':''}).</div>
      <button class="btn pu sm" onclick="dpFixaConverterForm()"><i class="ti ti-calendar-repeat"></i>Transformar em contas fixas</button></div>` : '';
  if(!fixas.length) return aviso + `<div class="card"><div class="bd"><div class="empty"><i class="ti ti-calendar-repeat"></i>
      <b>Nenhuma conta fixa ainda</b>Contas de todo mês (energia, água, aluguel, internet, mercado) ficam aqui numa linha só:
      você ajusta o valor do mês e marca como paga com um clique.
      <div class="brow" style="justify-content:center;margin-top:14px">
      ${cand.length?`<button class="btn pu" onclick="dpFixaConverterForm()"><i class="ti ti-transform"></i>Transformar as que já lancei</button>`:''}
      <button class="btn ${cand.length?'gh':'pu'}" onclick="dpForm(null,{fixa:true,cat:'energia',parcelas:[{valor:0,venc:hoje(),dtPag:'',obs:''}]})"><i class="ti ti-plus"></i>Nova conta fixa</button></div></div></div></div>`;

  const meses = [-4,-3,-2,-1].map(n=>dpMk(mk, n));
  let tot = 0, pago = 0, nPago = 0;
  const linhas = fixas.map(d=>{
    const i = dpFixaIdx(d, mk), p = i>=0 ? d.parcelas[i] : null;
    const valor = p ? num(p.valor) : dpFixaValorBase(d, mk);
    const s = p ? dpFixaSelo(p, mk) : {t:'A lançar', c:'s-nt', k:'sem'};
    tot += valor; if(p && p.dtPag){ pago += valor; nPago++; }
    const c = dpCat(d.cat);
    const hist = meses.map(m=>{ const j = dpFixaIdx(d, m), q = j>=0 ? d.parcelas[j] : null;
      if(!q) return `<td class="c dpf-h"><span class="tt">—</span></td>`;
      const sq = dpFixaSelo(q, m);
      return `<td class="c dpf-h" title="${esc(dmesL(m))}: ${esc(sq.t)}" style="cursor:pointer" onclick="DP_FMES='${m}';despesasRender()">
        <span class="n" style="color:${q.dtPag?'var(--green)':(sq.k==='atrasado'?'var(--red)':'var(--text2)')}">${moeda(q.valor)}</span><br>
        <i class="ti ${q.dtPag?'ti-circle-check':(sq.k==='atrasado'?'ti-alert-triangle':'ti-clock')}" style="color:${q.dtPag?'var(--green)':(sq.k==='atrasado'?'var(--red)':'var(--amber)')}"></i></td>`; }).join('');
    return `<tr id="dpf-l${d.id}" style="${p&&p.dtPag?'background:var(--green-bg)':''}">
      <td><span style="display:inline-flex;align-items:center;gap:8px"><i class="ti ${c.ic}" style="font-size:18px;color:${DESPESAS.cor}"></i>
        <span><b>${esc(d.desc)}</b><br><span class="tt">${esc(d.credor||c.nome)} · vence dia ${dpFixaDia(d)}</span></span></span></td>
      ${hist}
      <td class="r"><input id="dpf-v${d.id}" type="number" step="0.01" min="0" value="${valor}" ${p&&p.dtPag?'disabled':''}
        style="width:120px;text-align:right;font-weight:700;padding:7px 10px;border:1px solid var(--border2);border-radius:var(--radius-sm);font-size:14px;background:${p&&p.dtPag?'var(--bg3)':'#fff'}" title="Valor de ${esc(dmesL(mk))}"
        onchange="dpFixaValor(${d.id},'${mk}',this.value)"></td>
      <td class="c"><span class="st ${s.c}">${esc(s.t)}</span>${p&&p.obs?`<br><span class="tt">${esc(p.obs)}</span>`:''}</td>
      <td class="c no-print" style="white-space:nowrap">
        ${p&&p.dtPag
          ? `<button class="btn gh sm" title="Desmarcar o pagamento" onclick="dpFixaDesfazer(${d.id},'${mk}')"><i class="ti ti-arrow-back-up"></i>Desfazer</button>`
          : `<button class="btn gn sm" title="Marcar ${esc(dmesL(mk))} como paga hoje" onclick="dpFixaPagar(${d.id},'${mk}')"><i class="ti ti-circle-check"></i>Pagar</button>`}
        <button class="ib bl" title="Editar a conta e os meses" onclick="dpForm(${d.id})"><i class="ti ti-edit"></i></button></td></tr>`;
  }).join('');
  tot = Math.round(tot*100)/100; pago = Math.round(pago*100)/100;
  const pct = tot ? Math.round(pago/tot*100) : 0;
  return aviso + `<div class="card" style="margin-bottom:14px"><div class="bd" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
      <button class="ib" title="Mês anterior" onclick="dpFixaMesIr(-1)"><i class="ti ti-chevron-left"></i></button>
      <div style="min-width:170px;text-align:center"><div style="font-size:18px;font-weight:800">${esc(dmesL(mk))}</div>
        ${mk!==mesAtual()?`<a href="#" class="tt" onclick="event.preventDefault();dpFixaMesIr(0)">voltar para o mês atual</a>`:'<span class="tt">mês atual</span>'}</div>
      <button class="ib" title="Próximo mês" onclick="dpFixaMesIr(1)"><i class="ti ti-chevron-right"></i></button>
      <div style="flex:1;min-width:220px">
        <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px">
          <span id="dpf-cont"><b>${nPago} de ${fixas.length}</b> pagas</span><span><b style="color:var(--green)">${moeda(pago)}</b> de ${moeda(tot)}</span></div>
        <div style="height:10px;border-radius:6px;background:var(--bg3);overflow:hidden"><div style="height:100%;width:${pct}%;background:var(--green)"></div></div></div>
      <div style="text-align:right"><div class="tt">Falta pagar</div><div style="font-size:18px;font-weight:800;color:${tot-pago>0.009?'var(--red)':'var(--green)'}">${moeda(tot-pago)}</div></div>
      <button class="btn gh sm" onclick="dpForm(null,{fixa:true,cat:'energia',parcelas:[{valor:0,venc:dpVencNoMes('${mk}',10),dtPag:'',obs:''}]})"><i class="ti ti-plus"></i>Nova conta fixa</button>
    </div></div>
    <div class="card tw"><div class="bd"><table id="dpf-tab">
      <thead><tr><th>Conta</th>${meses.map(m=>`<th class="c dpf-h">${esc(dmes(m+'-01'))}</th>`).join('')}
        <th class="r">${esc(dmes(mk+'-01'))} · valor</th><th class="c">Situação</th><th class="c no-print"></th></tr></thead>
      <tbody>${linhas}</tbody>
      <tfoot><tr><td>${fixas.length} conta(s) fixa(s)</td><td colspan="4" class="tt">Clique num mês antigo para abrir.</td>
        <td class="r n"><b>${moeda(tot)}</b></td><td colspan="2"></td></tr></tfoot></table></div></div>`;
}

/* despesas avulsas que parecem de todo mês, agrupadas por nome (a mesma conta lançada em meses diferentes vira uma só) */
function dpFixaCandidatas(todas){
  const grupos = {};
  todas.filter(d=>!d.fixa && !d.variavel && (d.parcelas||[]).length===1 && !DP_NAO_FIXA.includes(d.cat)).forEach(d=>{
    const k = (d.cat||'')+'|'+String(d.desc||'').trim().toLowerCase();
    (grupos[k] = grupos[k] || []).push(d);
  });
  return Object.values(grupos).filter(g=>new Set(g.map(d=>String(d.parcelas[0].venc||'').slice(0,7))).size===g.length);
}
async function dpFixaConverterForm(){
  const cand = dpFixaCandidatas(await dbGetAll('despesas'));
  if(!cand.length){ toast('Nenhuma despesa avulsa para transformar.','aw'); return; }
  const b = `<p class="tt" style="margin-top:0">Cada conta marcada passa para "Contas fixas": fica numa linha só, com um mês por pagamento.
    Os valores e pagamentos que já existem continuam iguais. Lançamentos da mesma conta em meses diferentes viram uma conta só.</p>
    <div class="card tw"><div class="bd"><table><thead><tr><th class="c"></th><th>Conta</th><th>Categoria</th><th class="c">Meses</th><th class="r">Último valor</th></tr></thead><tbody>
    ${cand.map((g,k)=>`<tr><td class="c"><input type="checkbox" id="dpc-${k}" checked style="width:16px;height:16px"></td>
      <td><b>${esc(g[0].desc)}</b><br><span class="tt">${esc(g[0].credor||'')}</span></td><td>${esc(dpCat(g[0].cat).nome)}</td>
      <td class="c">${g.map(d=>esc(dmes(d.parcelas[0].venc))).join(', ')}</td>
      <td class="r n">${moeda(g.map(d=>d.parcelas[0]).sort((a,b)=>String(a.venc).localeCompare(String(b.venc))).pop().valor)}</td></tr>`).join('')}
    </tbody></table></div></div>`;
  modal('Transformar em contas fixas', 'ti-calendar-repeat', b,
    `<button class="btn gh" onclick="closeModal('mk-form')">Cancelar</button>
     <button class="btn pu" onclick="dpFixaConverter()"><i class="ti ti-check"></i>Transformar</button>`, 'lg');
}
async function dpFixaConverter(){
  const cand = dpFixaCandidatas(await dbGetAll('despesas'));
  let n = 0;
  for(let k=0;k<cand.length;k++){
    const e = document.getElementById('dpc-'+k); if(e && !e.checked) continue;
    const g = cand[k].slice().sort((a,b)=>String(a.parcelas[0].venc).localeCompare(String(b.parcelas[0].venc)));
    const base = g[g.length-1];
    const parcelas = g.map(d=>({...d.parcelas[0]})).sort((a,b)=>String(a.venc).localeCompare(String(b.venc)));
    const reg = {...base, fixa:true, dia:Number(String(base.parcelas[0].venc||'').slice(8,10))||10, parcelas,
                 lancarFin:g.some(d=>d.lancarFin)};
    for(const d of g) if(d.id !== base.id){ await finLoad(); await finDelPor('despesaId', d.id); await dbDel('despesas', d.id); }
    await dbPut('despesas', reg);
    try{ await dpSincFin(reg); }catch(err){ console.error(err); }
    n++;
  }
  closeModal('mk-form');
  DP_ABA = 'fixas';
  toast(`${n} conta(s) agora são fixas.`);
  despesasRender();
}

/* ------------------------------------------------------------------ CONTAS VARIÁVEIS
   Duas famílias, na mesma aba:
   1) Cartões e contas que podem ou não vir no mês (d.variavel): um mês por
      parcela, como a conta fixa, mas nada é criado sozinho. Digitou o valor
      da fatura, o mês existe; apagou (0) e não estava paga, o mês some.
   2) Contratos parcelados — financiamento, consórcio, empréstimo,
      renegociação (qualquer despesa não fixa com mais de uma parcela, ou
      dessas categorias): parcela do mês, pagas/restantes, saldo devedor e
      quando termina, com Pagar e Desfazer. */
const DP_CONTRATO = ['financ','consorcio','emprestimo','negociacao'];
function dpEhContrato(d){ return !d.fixa && !d.variavel && ((d.parcelas||[]).length > 1 || DP_CONTRATO.includes(d.cat)); }
function dpContratoInfo(d, mk){
  const ps = (d.parcelas||[]).map((p,i)=>({...p, i})).sort((a,b)=>String(a.venc).localeCompare(String(b.venc)));
  const N = ps.length, pagas = ps.filter(p=>p.dtPag);
  const prox = ps.find(p=>!p.dtPag) || null;
  const doMes = ps.filter(p=>String(p.venc||'').slice(0,7)===mk);
  const ultPaga = pagas.slice().sort((a,b)=>String(a.dtPag).localeCompare(String(b.dtPag)) || a.i-b.i).pop() || null;
  return {N, nPagas:pagas.length, rest:N-pagas.length, saldo:dpAberto(d), total:dpTotal(d),
    pagoV:Math.round(pagas.reduce((s,p)=>s+num(p.valor),0)*100)/100,
    fim: ps.length ? ps[ps.length-1].venc : '', prox, doMes, ultPaga, ps};
}
async function dpVarValor(id, mk, v){
  const d = await dbGet('despesas', id); if(!d) return;
  const valor = Math.round(num(v)*100)/100;
  const i = dpFixaIdx(d, mk);
  let parcelas = (d.parcelas||[]).map(p=>({...p}));
  if(valor <= 0){
    if(i < 0 || parcelas[i].dtPag){ despesasRender(); return; }
    parcelas.splice(i, 1);
    await dpFixaGravar({...d, parcelas}, `${d.desc}: sem fatura em ${dmesL(mk)}.`);
    return;
  }
  const r = dpFixaComMes(d, mk); parcelas = r.parcelas; parcelas[r.i].valor = valor;
  await dpFixaGravar({...d, parcelas}, `${d.desc}: fatura de ${dmesL(mk)} = ${moeda(valor)}`);
}
async function dpVarPagar(id, mk){
  const inp = document.getElementById('dpv-v'+id);
  if(inp && !(num(inp.value) > 0)){ toast('Digite o valor da fatura antes de pagar.','aw'); return; }
  return dpFixaPagar(id, mk);
}
async function dpContratoPagar(id, i){ return dpPagar(id, i); }
async function dpContratoDesfazer(id, i){
  const d = await dbGet('despesas', id); if(!d || !d.parcelas[i]) return;
  const parcelas = d.parcelas.map(p=>({...p})); parcelas[i].dtPag = '';
  await dpFixaGravar({...d, parcelas}, `${d.desc}: pagamento da parcela ${i+1}/${parcelas.length} desfeito.`);
}
function dpNovoCartao(mk){
  dpForm(null, {cat:'cartao', variavel:true, forma:'Boleto', parcelas:[{valor:0, venc:dpVencNoMes(mk||mesAtual(), 10), dtPag:'', obs:''}]});
}
function dpNovoContrato(cat){
  dpForm(null, {cat:cat||'financ', parcelas:[{valor:0, venc:hoje(), dtPag:'', obs:''}]});
  setTimeout(()=>{ const e = document.getElementById('dp-np'); if(e){ e.value = 12; } }, 0);
}
/* cartões lançados como avulsos (uma fatura por despesa) → um cartão só */
function dpVarCandidatas(todas){
  const grupos = {};
  todas.filter(d=>!d.fixa && !d.variavel && (d.parcelas||[]).length===1 && d.cat==='cartao').forEach(d=>{
    const k = String(d.desc||'').trim().toLowerCase() + '|' + String(d.credor||'').trim().toLowerCase();
    (grupos[k] = grupos[k] || []).push(d);
  });
  return Object.values(grupos).filter(g=>new Set(g.map(d=>String(d.parcelas[0].venc||'').slice(0,7))).size===g.length);
}
async function dpVarConverter(){
  const cand = dpVarCandidatas(await dbGetAll('despesas'));
  for(const g0 of cand){
    const g = g0.slice().sort((a,b)=>String(a.parcelas[0].venc).localeCompare(String(b.parcelas[0].venc)));
    const base = g[g.length-1];
    const reg = {...base, variavel:true, fixa:false, dia:Number(String(base.parcelas[0].venc||'').slice(8,10))||10,
      parcelas:g.map(d=>({...d.parcelas[0]})), lancarFin:g.some(d=>d.lancarFin)};
    for(const d of g) if(d.id !== base.id){ await finLoad(); await finDelPor('despesaId', d.id); await dbDel('despesas', d.id); }
    await dbPut('despesas', reg);
    try{ await dpSincFin(reg); }catch(e){ console.error(e); }
  }
  toast(`${cand.length} cartão(ões) agora têm a fatura mês a mês.`);
  despesasRender();
}

function dpHTMLVar(lista, todas){
  const mk = dpFMes();
  const cartoes = lista.filter(d=>d.variavel).sort((a,b)=>dpFixaDia(a)-dpFixaDia(b) || String(a.desc).localeCompare(String(b.desc)));
  const contratos = lista.filter(dpEhContrato).map(d=>({d, x:dpContratoInfo(d, mk)}));
  const ativos = contratos.filter(c=>c.x.rest > 0).sort((a,b)=>String(a.x.prox.venc).localeCompare(String(b.x.prox.venc)));
  const quitados = contratos.filter(c=>c.x.rest === 0);
  const cand = dpVarCandidatas(todas);

  /* números do mês */
  let tot = 0, pago = 0;
  cartoes.forEach(d=>{ const i = dpFixaIdx(d, mk); if(i>=0){ tot += num(d.parcelas[i].valor); if(d.parcelas[i].dtPag) pago += num(d.parcelas[i].valor); } });
  ativos.concat(quitados).forEach(c=>c.x.doMes.forEach(p=>{ tot += num(p.valor); if(p.dtPag) pago += num(p.valor); }));
  tot = Math.round(tot*100)/100; pago = Math.round(pago*100)/100;
  const saldo = Math.round(ativos.reduce((s,c)=>s+c.x.saldo,0)*100)/100;

  let h = `<div class="card" style="margin-bottom:14px"><div class="bd" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
      <button class="ib" title="Mês anterior" onclick="dpFixaMesIr(-1)"><i class="ti ti-chevron-left"></i></button>
      <div style="min-width:170px;text-align:center"><div style="font-size:18px;font-weight:800">${esc(dmesL(mk))}</div>
        ${mk!==mesAtual()?`<a href="#" class="tt" onclick="event.preventDefault();dpFixaMesIr(0)">voltar para o mês atual</a>`:'<span class="tt">mês atual</span>'}</div>
      <button class="ib" title="Próximo mês" onclick="dpFixaMesIr(1)"><i class="ti ti-chevron-right"></i></button>
      <div style="flex:1;min-width:200px"><div class="tt">Faturas e parcelas do mês</div>
        <div id="dpv-resumo" style="font-size:14px"><b style="color:var(--green)">${moeda(pago)}</b> pagos de <b>${moeda(tot)}</b> ·
          falta <b style="color:${tot-pago>0.009?'var(--red)':'var(--green)'}">${moeda(tot-pago)}</b></div></div>
      <div style="text-align:right"><div class="tt">Saldo devedor dos contratos</div><div id="dpv-saldo" style="font-size:18px;font-weight:800;color:var(--red)">${moeda(saldo)}</div></div>
    </div></div>`;

  /* --- cartões --- */
  const meses = [-4,-3,-2,-1].map(n=>dpMk(mk, n));
  h += `<div class="sh" style="display:flex;align-items:center;gap:10px"><span><i class="ti ti-wallet"></i>Cartões e contas que podem vir ou não no mês</span>
      <span class="sp" style="flex:1"></span>
      <button class="btn gh sm" onclick="dpNovoCartao('${mk}')"><i class="ti ti-plus"></i>Novo cartão</button></div>`;
  if(cand.length) h += `<div class="al ai" style="display:flex;align-items:center;gap:10px"><i class="ti ti-transform"></i>
      <div style="flex:1">${cand.length} cartão(ões) lançado(s) como despesa avulsa (${cand.slice(0,3).map(g=>esc(g[0].desc)).join(', ')}). Junte as faturas numa linha por cartão.</div>
      <button class="btn pu sm" onclick="dpVarConverter()"><i class="ti ti-wallet"></i>Organizar por cartão</button></div>`;
  if(!cartoes.length) h += `<div class="card" style="margin-bottom:14px"><div class="bd"><div class="empty" style="padding:18px"><i class="ti ti-wallet"></i>
      <b>Nenhum cartão cadastrado</b>Cadastre o cartão uma vez; a cada mês você digita o valor da fatura (ou deixa em branco se não veio) e marca como paga.</div></div></div>`;
  else h += `<div class="card tw" style="margin-bottom:16px"><div class="bd"><table id="dpv-cart">
    <thead><tr><th>Cartão / conta</th>${meses.map(m=>`<th class="c dpf-h">${esc(dmes(m+'-01'))}</th>`).join('')}
      <th class="r">Fatura de ${esc(dmes(mk+'-01'))}</th><th class="c">Situação</th><th class="c no-print"></th></tr></thead><tbody>
    ${cartoes.map(d=>{
      const i = dpFixaIdx(d, mk), p = i>=0 ? d.parcelas[i] : null, c = dpCat(d.cat);
      const s = p ? dpFixaSelo(p, mk) : {t:'Sem fatura', c:'s-nt'};
      const hist = meses.map(m=>{ const j = dpFixaIdx(d, m), q = j>=0 ? d.parcelas[j] : null;
        if(!q) return `<td class="c dpf-h"><span class="tt">sem fatura</span></td>`;
        const sq = dpFixaSelo(q, m);
        return `<td class="c dpf-h" title="${esc(dmesL(m))}: ${esc(sq.t)}" style="cursor:pointer" onclick="DP_FMES='${m}';despesasRender()">
          <span class="n" style="color:${q.dtPag?'var(--green)':(sq.k==='atrasado'?'var(--red)':'var(--text2)')}">${moeda(q.valor)}</span><br>
          <i class="ti ${q.dtPag?'ti-circle-check':(sq.k==='atrasado'?'ti-alert-triangle':'ti-clock')}" style="color:${q.dtPag?'var(--green)':(sq.k==='atrasado'?'var(--red)':'var(--amber)')}"></i></td>`; }).join('');
      return `<tr id="dpv-l${d.id}" style="${p&&p.dtPag?'background:var(--green-bg)':''}">
        <td><span style="display:inline-flex;align-items:center;gap:8px"><i class="ti ${c.ic}" style="font-size:18px;color:${DESPESAS.cor}"></i>
          <span><b>${esc(d.desc)}</b><br><span class="tt">${esc(d.credor||c.nome)} · vence dia ${dpFixaDia(d)}</span></span></span></td>
        ${hist}
        <td class="r"><input id="dpv-v${d.id}" type="number" step="0.01" min="0" value="${p?num(p.valor):''}" placeholder="sem fatura" ${p&&p.dtPag?'disabled':''}
          style="width:120px;text-align:right;font-weight:700;padding:7px 10px;border:1px solid var(--border2);border-radius:var(--radius-sm);font-size:14px;background:${p&&p.dtPag?'var(--bg3)':'#fff'}"
          onchange="dpVarValor(${d.id},'${mk}',this.value)"></td>
        <td class="c"><span class="st ${s.c}">${esc(s.t)}</span></td>
        <td class="c no-print" style="white-space:nowrap">
          ${p&&p.dtPag
            ? `<button class="btn gh sm" onclick="dpFixaDesfazer(${d.id},'${mk}')"><i class="ti ti-arrow-back-up"></i>Desfazer</button>`
            : `<button class="btn gn sm" title="Marcar a fatura de ${esc(dmesL(mk))} como paga hoje" onclick="dpVarPagar(${d.id},'${mk}')"><i class="ti ti-circle-check"></i>Pagar</button>`}
          <button class="ib bl" title="Editar o cartão e as faturas" onclick="dpForm(${d.id})"><i class="ti ti-edit"></i></button></td></tr>`;
    }).join('')}</tbody></table></div></div>`;

  /* --- contratos --- */
  h += `<div class="sh" style="display:flex;align-items:center;gap:10px"><span><i class="ti ti-building-bank"></i>Financiamentos, consórcios, empréstimos e renegociações</span>
      <span class="sp" style="flex:1"></span>
      <button class="btn gh sm" onclick="dpNovoContrato('financ')"><i class="ti ti-plus"></i>Financiamento</button>
      <button class="btn gh sm" onclick="dpNovoContrato('consorcio')"><i class="ti ti-plus"></i>Consórcio</button>
      <button class="btn gh sm" onclick="dpNovoContrato('negociacao')"><i class="ti ti-plus"></i>Renegociação</button></div>`;
  if(!ativos.length) h += `<div class="card"><div class="bd"><div class="empty" style="padding:18px"><i class="ti ti-building-bank"></i>
      <b>Nenhum contrato em aberto</b>Lance o financiamento, o consórcio ou o acordo com o número de parcelas: aqui aparece a parcela do mês,
      quantas faltam, o saldo devedor e quando termina.</div></div></div>`;
  else h += `<div class="card tw"><div class="bd"><table id="dpv-contr">
    <thead><tr><th>Contrato</th><th style="min-width:160px">Pagas</th><th class="r">Parcela do mês</th><th class="r">Saldo devedor</th>
      <th class="c">Termina em</th><th class="c">Situação</th><th class="c no-print"></th></tr></thead><tbody>
    ${ativos.map(({d, x})=>{
      const c = dpCat(d.cat);
      const pm = x.doMes.find(p=>!p.dtPag) || x.doMes[0] || null;      // a parcela deste mês
      const alvo = (pm && !pm.dtPag) ? pm : x.prox;                     // o que o botão paga
      const s = dpSituacao({venc:alvo.venc, dtPag:'', obs:alvo.obs});
      const pct = x.N ? Math.round(x.nPagas/x.N*100) : 0;
      return `<tr id="dpc-l${d.id}">
        <td><span style="display:inline-flex;align-items:center;gap:8px"><i class="ti ${c.ic}" style="font-size:18px;color:${DESPESAS.cor}"></i>
          <span><b>${esc(d.desc)}</b><br><span class="tt">${esc(c.nome)}${d.credor?' · '+esc(d.credor):''} · total ${moeda(x.total)}</span></span></span></td>
        <td><div style="font-size:12.5px;margin-bottom:4px"><b>${x.nPagas} de ${x.N}</b> · faltam ${x.rest}</div>
          <div style="height:8px;border-radius:6px;background:var(--bg3);overflow:hidden"><div style="height:100%;width:${pct}%;background:var(--green)"></div></div></td>
        <td class="r n">${pm?`<b>${moeda(pm.valor)}</b><br><span class="tt">${pm.i+1}/${x.N} · vence ${dbr(pm.venc)}${pm.dtPag?' · paga':''}</span>`
                          :`<span class="tt">nenhuma em ${esc(dmes(mk+'-01'))}</span><br><span class="tt">próxima ${alvo.i+1}/${x.N} em ${dbr(alvo.venc)}</span>`}</td>
        <td class="r n"><b style="color:var(--red)">${moeda(x.saldo)}</b><br><span class="tt">pago ${moeda(x.pagoV)}</span></td>
        <td class="c n">${esc(dmes(x.fim))}</td>
        <td class="c"><span class="st ${s.c}">${esc(s.t)}</span></td>
        <td class="c no-print" style="white-space:nowrap">
          <button class="btn gn sm" title="Marcar a parcela ${alvo.i+1}/${x.N} como paga hoje" onclick="dpContratoPagar(${d.id},${alvo.i})"><i class="ti ti-circle-check"></i>Pagar ${alvo.i+1}/${x.N}</button>
          ${x.ultPaga?`<button class="ib" title="Desfazer o último pagamento (parcela ${x.ultPaga.i+1})" onclick="dpContratoDesfazer(${d.id},${x.ultPaga.i})"><i class="ti ti-arrow-back-up"></i></button>`:''}
          <button class="ib bl" title="Editar o contrato e as parcelas" onclick="dpForm(${d.id})"><i class="ti ti-edit"></i></button></td></tr>`;
    }).join('')}</tbody></table></div></div>`;
  if(quitados.length) h += `<div class="tt" style="margin-top:10px"><i class="ti ti-circle-check" style="color:var(--green)"></i>
      Quitados: ${quitados.map(({d})=>`<a href="#" onclick="event.preventDefault();dpForm(${d.id})">${esc(d.desc)}</a>`).join(', ')}</div>`;
  return h;
}

/* ------------------------------------------------------------------ cadastro / edição */
let DP_FORM_VAR = false;     // a despesa aberta no formulário é cartão / conta variável (um mês por linha)
function dpFormMensal(){ return chk('dp-fixa') || DP_FORM_VAR; }
async function dpForm(id, pre){
  const d = id ? await dbGet('despesas', id) : (pre || null);
  DP_FORM_VAR = !!(d && d.variavel);
  const pessoas = await dbGetAll('pessoas');
  DP_PARC = d && d.parcelas && d.parcelas.length ? d.parcelas.map(p=>({...p}))
          : [{valor:0, venc:hoje(), dtPag:'', obs:''}];
  const N = DP_PARC.length;
  const b = `<div class="fr3">
      <div class="fg" style="grid-column:span 2"><label>Despesa <span class="rq">*</span></label>
        <input id="dp-desc" value="${esc(d?d.desc:'')}" placeholder="Ex.: conta de energia, fatura do cartão, parcela do carro"></div>
      <div class="fg"><label>Categoria</label><select id="dp-cat">
        ${DP_CATS.map(c=>`<option value="${c.id}" ${(d?d.cat:'outros')===c.id?'selected':''}>${esc(c.nome)}</option>`).join('')}</select></div></div>
    <div class="fr4">
      <div class="fg"><label>Credor / empresa</label><input id="dp-credor" list="dp-pl" value="${esc(d?d.credor||'':'')}" placeholder="Ex.: Energisa, banco, loja">
        <datalist id="dp-pl">${pessoas.map(p=>`<option value="${esc(p.nome)}">`).join('')}</datalist></div>
      <div class="fg"><label>Data da compra / conta</label><input id="dp-data" type="date" value="${esc(d?d.data||hoje():hoje())}"></div>
      <div class="fg"><label>Valor total (R$) <span class="rq">*</span></label><input id="dp-valor" type="number" step="0.01" value="${d?dpTotal(d)||'':''}" oninput="dpParcGerar()"></div>
      <div class="fg"><label>Forma de pagamento</label><select id="dp-forma">${DP_FORMAS.map(x=>`<option ${d&&d.forma===x?'selected':''}>${x}</option>`).join('')}</select></div></div>
    <div class="fr4">
      <div class="fg"><label>Parcelas</label><input id="dp-np" type="number" min="1" max="120" step="1" value="${N}" oninput="dpParcGerar()"></div>
      <div class="fg"><label>1º vencimento</label><input id="dp-venc1" type="date" value="${esc(DP_PARC[0].venc||hoje())}" onchange="dpParcGerar()"></div>
      <div class="fg" style="grid-column:span 2"><label>&nbsp;</label><div class="tt" style="padding-top:9px">1 = à vista. Com mais, cada parcela vence um mês depois da outra. Você pode mudar valor e data de cada uma.</div></div></div>
    <div id="dp-parcs"></div>
    <div class="fg"><label>Observações</label><input id="dp-obs" value="${esc(d?d.obs||'':'')}" placeholder="Ex.: acordo feito por telefone, protocolo 123"></div>
    <label style="display:flex;gap:9px;align-items:flex-start;font-size:13px;cursor:pointer;margin-top:6px">
      <input type="checkbox" id="dp-fixa" style="margin-top:3px;width:16px;height:16px" ${d&&d.fixa?'checked':''} onchange="dpParcDesenhar()">
      <span><b>Conta fixa (todo mês)</b><br><span class="tt">Vai para a aba "Contas fixas": uma linha por conta, o valor de cada mês pode mudar e o pagamento se marca com um clique. O mês seguinte já fica criado.</span></span></label>
    <label style="display:flex;gap:9px;align-items:flex-start;font-size:13px;cursor:pointer;margin-top:6px">
      <input type="checkbox" id="dp-fin" style="margin-top:3px;width:16px;height:16px" ${d&&d.lancarFin?'checked':''}>
      <span><b>Lançar também no Financeiro da empresa</b><br><span class="tt">Deixe desmarcado para conta só de casa. Marcado, cada parcela vira uma despesa no Financeiro (Geral · Pró-labore e retiradas).</span></span></label>
    <div id="dp-err"></div>`;
  modal(id ? 'Editar despesa' : 'Nova despesa pessoal', 'ti-report-money', b,
    `<button class="btn gh" onclick="closeModal('mk-form')">Cancelar</button>
     ${id?`<button class="btn rd" onclick="dpDel(${id})"><i class="ti ti-trash"></i>Excluir</button>`:''}
     <button class="btn pu" onclick="dpSave(${id||'null'})"><i class="ti ti-device-floppy"></i>Salvar</button>`, 'lg');
  dpParcDesenhar();
}

function dpParcGerar(){
  const n = Math.max(1, Math.min(120, Math.round(num(val('dp-np')) || 1)));
  const v1 = val('dp-venc1');
  if(v1 && !negDataOk(v1)) return;           // ainda digitando o ano
  DP_PARC = negGerarParcelas(num(val('dp-valor')), n, v1 || hoje(), DP_PARC);
  dpParcDesenhar();
}
function dpParcLer(){
  DP_PARC = DP_PARC.map((p,i)=>{
    const pp = val('dp-pp'+i), pd = val('dp-pd'+i);
    return { valor: num(val('dp-pv'+i)), venc: negDataOk(pd) ? pd : (p.venc||''),
             dtPag: negDataOk(pp) ? pp : (pp ? (p.dtPag||'') : ''), obs: val('dp-po'+i) };
  });
}
function dpParcSelo(i){
  const p = DP_PARC[i], el = document.getElementById('dp-ps'+i); if(!p || !el) return;
  const [tx, cl] = negParcSeloInfo(p, false); el.className = 'st ' + cl; el.textContent = tx;
  const b = document.getElementById('dp-ph'+i); if(b) b.style.display = p.dtPag ? 'none' : '';
  const c = document.getElementById('dp-pcont'); if(c) c.textContent = `${DP_PARC.filter(x=>x.dtPag).length} de ${DP_PARC.length} pagas`;
}
function dpParcHoje(i){ const e = document.getElementById('dp-pp'+i); if(e){ e.value = hoje(); dpParcLer(); dpParcSelo(i); } }
function dpParcSoma(){
  const el = document.getElementById('dp-psoma'); if(!el) return;
  const soma = Math.round(DP_PARC.reduce((s,p)=>s+num(p.valor),0)*100)/100;
  el.textContent = moeda(soma);
  el.style.color = Math.abs(soma - num(val('dp-valor'))) > 0.009 ? 'var(--red)' : '';
}
/* conta fixa com vários meses: o total é a soma dos meses (não reparte) */
function dpFixaTotalForm(){
  if(!dpFormMensal() || DP_PARC.length < 2) return;
  const e = document.getElementById('dp-valor'); if(e) e.value = Math.round(DP_PARC.reduce((s,p)=>s+num(p.valor),0)*100)/100;
}
function dpParcDesenhar(){
  const box = document.getElementById('dp-parcs'); if(!box) return;
  const N = DP_PARC.length;
  const fixa = dpFormMensal();
  ['dp-np','dp-valor','dp-venc1'].forEach(k=>{ const e = document.getElementById(k); if(e) e.readOnly = fixa && N>1; });
  box.innerHTML = `<div class="card tw" style="margin:4px 0 10px"><div class="bd"><table>
    <thead><tr><th class="c">${fixa?'Mês':(N>1?'Parcela':'Pagamento')}</th><th class="r">Valor (R$)</th><th class="c">Vencimento</th>
      <th class="c">Data do pagamento</th><th>Observação</th><th class="c">Situação</th></tr></thead><tbody>
    ${DP_PARC.map((p,i)=>`<tr>
      <td class="c n"><b>${fixa&&p.venc?esc(dmes(p.venc)):(N>1?`${i+1}/${N}`:'à vista')}</b></td>
      <td class="r"><input id="dp-pv${i}" type="number" step="0.01" value="${num(p.valor)}" style="max-width:120px;text-align:right" oninput="dpParcLer();dpFixaTotalForm();dpParcSoma()"></td>
      <td class="c"><input id="dp-pd${i}" type="date" min="1900-01-01" max="2199-12-31" value="${esc(p.venc||'')}" onchange="dpParcLer()"></td>
      <td class="c"><div style="display:flex;gap:6px;justify-content:center;align-items:center">
        <input id="dp-pp${i}" type="date" min="1900-01-01" max="2199-12-31" value="${esc(p.dtPag||'')}" oninput="dpParcLer();dpParcSelo(${i})" onchange="dpParcLer();dpParcSelo(${i})">
        <button id="dp-ph${i}" class="btn gh sm" type="button" onclick="dpParcHoje(${i})" style="${p.dtPag?'display:none':''}">Hoje</button></div></td>
      <td><input id="dp-po${i}" value="${esc(p.obs||'')}" placeholder="ex.: pago no Pix" style="min-width:140px" oninput="dpParcLer();dpParcSelo(${i})"></td>
      <td class="c"><span id="dp-ps${i}" class="st ${negParcSeloInfo(p,false)[1]}">${negParcSeloInfo(p,false)[0]}</span></td></tr>`).join('')}
    </tbody><tfoot><tr><td class="c" id="dp-pcont">${DP_PARC.filter(x=>x.dtPag).length} de ${N} pagas</td>
      <td class="r n" id="dp-psoma">${moeda(DP_PARC.reduce((s,p)=>s+num(p.valor),0))}</td>
      <td colspan="4" class="tt">Deixe a data do pagamento vazia enquanto não pagar.</td></tr></tfoot></table></div></div>`;
  dpParcSoma();
}

function dpLerForm(){
  dpParcLer();
  const d = {desc:val('dp-desc'), cat:val('dp-cat')||'outros', credor:val('dp-credor'), data:val('dp-data'),
             forma:val('dp-forma'), obs:val('dp-obs'), fixa:chk('dp-fixa'), lancarFin:chk('dp-fin')};
  if(!d.desc) return {erro:'Informe a despesa (ex.: conta de energia).'};
  const total = num(val('dp-valor'));
  if(DP_FORM_VAR && !d.fixa && total <= 0){            // cartão cadastrado sem fatura ainda
    const v1 = val('dp-venc1') || (DP_PARC[0]&&DP_PARC[0].venc) || hoje();
    return {...d, variavel:true, dia:Number(String(v1).slice(8,10))||10, parcelas:[]};
  }
  if(total <= 0) return {erro:'Informe o valor total.'};
  const soma = Math.round(DP_PARC.reduce((s,p)=>s+num(p.valor),0)*100)/100;
  if(Math.abs(soma - total) > 0.009) return {erro:`A soma das parcelas (${moeda(soma)}) não bate com o total (${moeda(total)}).`};
  if(DP_PARC.some(p=>!p.venc)) return {erro:'Informe o vencimento de todas as parcelas.'};
  const ruim = [...document.querySelectorAll('[id^="dp-pp"],[id^="dp-pd"],#dp-data,#dp-venc1')].find(e=>e.value && !negDataOk(e.value));
  if(ruim) return {erro:'Tem uma data com o ano incompleto. Confira as datas antes de salvar.'};
  d.parcelas = DP_PARC.map(p=>({valor:num(p.valor), venc:p.venc, dtPag:p.dtPag||'', obs:p.obs||''}));
  d.variavel = DP_FORM_VAR && !d.fixa;
  if(d.fixa || d.variavel){
    d.parcelas.sort((a,b)=>String(a.venc).localeCompare(String(b.venc)));
    d.dia = Number(String(d.parcelas[d.parcelas.length-1].venc).slice(8,10)) || 10;
  }
  return d;
}

/* cada parcela → uma despesa no Financeiro (só se a caixa estiver marcada) */
function dpParaFin(d){
  const N = d.parcelas.length;
  return d.parcelas.map((p,i)=>({tipo:'despesa', un:'geral', cat:'Pró-labore e retiradas',
    desc:`Despesa pessoal: ${d.desc}${(d.fixa||d.variavel)&&p.venc?` — ${dmes(p.venc)}`:(N>1?` — parcela ${i+1}/${N}`:'')}`, valor:num(p.valor),
    data:p.venc||d.data, venc:p.venc||d.data, status:p.dtPag?'Pago':'Pendente', dtPag:p.dtPag||'',
    forma:d.forma||'', pessoa:d.credor||'', obs:[d.obs,p.obs].filter(Boolean).join(' · '),
    refTipo:'', refId:null, refNome:'Despesa pessoal — '+d.desc,
    despesaId:d.id, parcela:i+1, origem:'Despesas pessoais'}));
}
async function dpSincFin(d){
  await finLoad();
  const ligados = FIN.filter(l=>Number(l.despesaId)===Number(d.id)).sort((a,b)=>(num(a.parcela)||1)-(num(b.parcela)||1));
  const lista = d.lancarFin ? dpParaFin(d) : [];
  for(let i=0;i<lista.length;i++){
    if(ligados[i]) await dbPut('financeiro', {...ligados[i], ...lista[i]});
    else await dbAdd('financeiro', {contaId:CFG.contaPadrao||null, doc:'', ...lista[i]});
  }
  for(const l of ligados.slice(lista.length)) await dbDel('financeiro', l.id);
  await finLoad();
}

async function dpSave(id){
  const d = dpLerForm();
  if(d.erro){ document.getElementById('dp-err').innerHTML = `<div class="al ae"><i class="ti ti-alert-circle"></i>${esc(d.erro)}</div>`; return; }
  let reg;
  if(id){ const old = await dbGet('despesas', id); reg = {...old, ...d}; await dbPut('despesas', reg); }
  else { const nid = await dbAdd('despesas', d); reg = {...d, id:nid}; }
  try{ await dpSincFin(reg); }catch(e){ console.error('despesa → financeiro', e); toast('Despesa salva, mas o Financeiro não foi atualizado.','aw'); }
  closeModal('mk-form');
  toast(id ? 'Despesa atualizada.' : 'Despesa registrada.');
  despesasRender();
}

async function dpPagar(id, i){
  const d = await dbGet('despesas', id); if(!d || !d.parcelas[i]) return;
  const parcelas = d.parcelas.map(p=>({...p}));
  parcelas[i].dtPag = hoje();
  const reg = {...d, parcelas};
  await dbPut('despesas', reg);
  try{ await dpSincFin(reg); }catch(e){ console.error(e); }
  toast(parcelas.length>1 ? `Parcela ${i+1}/${parcelas.length} marcada como paga.` : 'Conta marcada como paga.');
  despesasRender();
}

/* lançar de novo no mês seguinte: mesma conta, mesmos valores, nada pago */
async function dpRepetir(id){
  const d = await dbGet('despesas', id); if(!d) return;
  const novo = {desc:d.desc, cat:d.cat, credor:d.credor, forma:d.forma, obs:d.obs, fixa:d.fixa, lancarFin:d.lancarFin,
    data:addMeses(d.data||hoje(),1),
    parcelas:(d.parcelas||[]).map(p=>({valor:num(p.valor), venc:p.venc?addMeses(p.venc,1):'', dtPag:'', obs:''}))};
  dpForm(null, novo);
}

function dpDel(id){
  confirmar('Excluir despesa','A despesa e todas as parcelas saem do registro (e do Financeiro, se estavam lá).',
    async()=>{
      await finLoad();
      await finDelPor('despesaId', id);
      await dbDel('despesas', id);
      closeModal('mk-form'); toast('Despesa excluída.','aw'); despesasRender();
    });
}

/* ------------------------------------------------------------------ card no painel */
async function dpCardHub(){
  const u = DESPESAS;
  let R = {total:0, pago:0, aberto:0, atrasado:0, atrasadoN:0, prox7:0, prox7N:0};
  try{ R = dpResumo(await dbGetAll('despesas'), mesAtual()); }catch(e){}
  return `<div class="ucard" style="--uc:${u.cor};--ucb:${u.bg}" onclick="go('${u.pg}')">
      <div class="bar"></div>
      <div class="top2"><div class="ico"><i class="ti ${u.ic}"></i></div>
        <div style="flex:1;min-width:0"><h3>${esc(u.curto)}</h3><div class="sub">${esc(u.desc)}</div></div></div>
      <div class="body">
        <div class="kv"><span>Contas do mês</span><b>${moedaK(R.total)}</b></div>
        <div class="kv"><span>Já pago</span><b style="color:var(--green)">${moedaK(R.pago)}</b></div>
        <div class="kv"><span>Próximos 7 dias</span><b>${moedaK(R.prox7)}</b></div>
        <div class="foot">
          <div><div class="tt">Atrasadas</div>
            <div class="res" style="color:${R.atrasadoN?'var(--red)':'var(--green)'}">${moedaK(R.atrasado)}</div></div>
          <div class="go">Abrir <i class="ti ti-arrow-right"></i></div></div>
      </div></div>`;
}

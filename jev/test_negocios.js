/* =========================================================================
   REGISTRO DE NEGÓCIOS — o campo "Negócios" (com parcelas)

   O que este teste protege: os quatro tipos (venda, compra, diária, empreita)
   abrem, calculam o total, salvam no banco, aparecem na lista, filtram por
   tipo, viram UM lançamento no Financeiro (receita na venda, despesa no
   resto), a edição atualiza esse lançamento e a exclusão apaga os dois.

   Rodar:  node test_negocios.js   (precisa do playwright)
   ========================================================================= */
const { chromium } = require('playwright');
const ARQ = process.argv[2] || (__dirname + '/jev_empreendimentos.html');

let falhas = 0;
const erros = [];
const ok = (t, v) => {
  if (v === true) { console.log('  OK    ' + t); return; }
  falhas++; console.log(' FALHA  ' + t + '  → ' + JSON.stringify(v).slice(0, 240));
};

(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const page = await b.newPage({ viewport: { width: 1400, height: 900 } });
  page.on('pageerror', e => erros.push(String(e.message)));
  const shot_ = n => page.screenshot({ path: (process.env.SHOT_DIR || __dirname) + '/' + n });
  await page.goto('file://' + ARQ);
  await page.waitForTimeout(2500);

  console.log('\n1) o campo existe e abre');
  ok('banco na versão 11 ou mais com a tabela negocios', await page.evaluate(() => DB_VERSION >= 11 && db.objectStoreNames.contains('negocios')));
  ok('Gestão e Operação podem entrar; Campo não', await page.evaluate(() => PERMS.g.includes('negocios') && PERMS.o.includes('negocios') && !PERMS.c.includes('negocios')));
  ok('aparece no menu Negócios', await page.evaluate(() => { menuNegocios(document.getElementById('mn-neg')); const t = document.getElementById('dropneg').innerText; fecharDrops(); return t.includes('Registro de Negócios'); }));
  await page.evaluate(() => go('hub')); await page.waitForTimeout(600);
  ok('tem card no painel', await page.evaluate(() => document.getElementById('hub-root') ? document.body.innerText.includes('Vendas, compras, diárias e empreitas') : true));
  await page.evaluate(() => go('negocios')); await page.waitForTimeout(500);
  ok('tela abre vazia com os 4 botões', await page.evaluate(() => { const t = document.getElementById('negocios-root').innerText;
    return t.includes('Nenhum negócio registrado') && ['Venda de produtos','Compra de produtos','Contratação de diária','Contratação de empreita'].every(x => t.includes(x)); }));

  console.log('\n2) cadastrar os quatro tipos pelo formulário');
  async function preencher(tipo, campos) {
    await page.evaluate(t => negForm(null, t), tipo); await page.waitForTimeout(300);
    for (const [id, v] of Object.entries(campos)) await page.fill('#' + id, String(v));
    await page.evaluate(() => negCalc());
  }
  await preencher('venda', { 'ng-desc': 'Milho verde', 'ng-qtd': 10, 'ng-preco': 25, 'ng-pessoa': 'Mercado do Zé', 'ng-data': '2026-12-05' });
  ok('venda calcula total 10 × 25', await page.evaluate(() => document.getElementById('ng-total').textContent.includes('250,00')));
  await page.evaluate(() => negSave(null, 'venda')); await page.waitForTimeout(500);

  await preencher('compra', { 'ng-desc': 'Filamento PLA', 'ng-qtd': 3, 'ng-preco': 89.9, 'ng-data': '2026-12-06' });
  await page.selectOption('#ng-status', 'Pendente');
  await page.evaluate(() => negSave(null, 'compra')); await page.waitForTimeout(500);

  await preencher('diaria', { 'ng-desc': 'Limpeza do terreno', 'ng-funcao': 'Servente', 'ng-dias': 2, 'ng-vdia': 150, 'ng-pessoa': 'João', 'ng-data': '2026-12-06' });
  ok('diária calcula total 2 × 150', await page.evaluate(() => document.getElementById('ng-total').textContent.includes('300,00')));
  await page.evaluate(() => negSave(null, 'diaria')); await page.waitForTimeout(500);

  await preencher('empreita', { 'ng-desc': 'Cerca de 200 m', 'ng-valor': 4000, 'ng-pessoa': 'Pedro Cercas', 'ng-data': '2026-12-07' });
  await page.selectOption('#ng-and', 'Em andamento');
  ok('empreita nova começa como A pagar', await page.evaluate(() => val('ng-status') === 'Pendente'));
  await page.selectOption('#ng-status', 'Pago');
  await page.evaluate(() => negSave(null, 'empreita')); await page.waitForTimeout(500);

  /* sem valor não salva */
  await preencher('venda', { 'ng-desc': 'Nada', 'ng-preco': 0 });
  await page.evaluate(() => negSave(null, 'venda')); await page.waitForTimeout(300);
  ok('valor zero é recusado com aviso', await page.evaluate(() => document.getElementById('ng-err').innerText.includes('maior que zero')));
  await page.evaluate(() => closeModal('mk-form'));

  const regs = await page.evaluate(async () => (await dbGetAll('negocios')).map(n => [n.tipo, negTotal(n), n.status]));
  ok('4 negócios no banco', regs.length === 4 ? true : regs);
  ok('totais certos', JSON.stringify(regs.map(r => r[1]).sort((a, b) => a - b)) === JSON.stringify([250, 269.7, 300, 4000]) ? true : regs);

  console.log('\n3) Financeiro');
  const fin = await page.evaluate(async () => { await finLoad(); return FIN.filter(l => l.negocioId).map(l => [l.tipo, l.valor, l.un, l.cat, l.status]); });
  ok('4 lançamentos ligados', fin.length === 4 ? true : fin);
  ok('venda virou receita em Produtos', fin.some(f => f[0] === 'receita' && f[1] === 250 && f[2] === 'produtos') ? true : fin);
  ok('diária virou despesa de mão de obra', fin.some(f => f[0] === 'despesa' && f[1] === 300 && f[3] === 'Mão de obra e empreiteiros') ? true : fin);
  ok('compra pendente ficou pendente', fin.some(f => f[1] === 269.7 && f[4] === 'Pendente') ? true : fin);

  console.log('\n4) lista e filtros');
  await page.evaluate(() => { NEG_TIPO = 'todos'; negociosRender(); }); await page.waitForTimeout(400);
  ok('lista mostra os 4', await page.evaluate(() => document.querySelectorAll('#negocios-root tbody tr').length === 4));
  await page.evaluate(() => negFiltro('tipo', 'diaria')); await page.waitForTimeout(300);
  ok('filtro Diárias mostra 1', await page.evaluate(() => document.querySelectorAll('#negocios-root tbody tr').length === 1 && document.querySelector('#negocios-root tbody').innerText.includes('Limpeza')));
  await page.evaluate(() => { NEG_TIPO = 'todos'; negFiltro('sit', 'pendente'); }); await page.waitForTimeout(300);
  ok('filtro A pagar mostra só a compra', await page.evaluate(() => { const r = document.querySelectorAll('#negocios-root tbody tr'); return r.length === 1 && r[0].innerText.includes('Filamento'); }));
  await page.evaluate(() => { NEG_SIT = 'todas'; negFiltro('busca', 'pedro'); }); await page.waitForTimeout(300);
  ok('busca por pessoa acha a empreita', await page.evaluate(() => { const r = document.querySelectorAll('#negocios-root tbody tr'); return r.length === 1 && r[0].innerText.includes('Cerca'); }));
  await page.evaluate(() => negFiltro('busca', '')); await page.waitForTimeout(300);
  await page.screenshot({ path: (process.env.SHOT_DIR || __dirname) + '/negocios-lista.png' });

  console.log('\n5) editar, dar baixa e excluir');
  const idCompra = await page.evaluate(async () => (await dbGetAll('negocios')).find(n => n.tipo === 'compra').id);
  await page.evaluate(id => negBaixar(id), idCompra); await page.waitForTimeout(400);
  ok('baixa marca negócio e financeiro como pagos', await page.evaluate(async id => (await dbGet('negocios', id)).status === 'Pago' && FIN.find(l => l.negocioId === id).status === 'Pago', idCompra));
  const idVenda = await page.evaluate(async () => (await dbGetAll('negocios')).find(n => n.tipo === 'venda').id);
  await page.evaluate(id => negForm(id), idVenda); await page.waitForTimeout(300);
  await page.fill('#ng-qtd', '12');
  await page.screenshot({ path: (process.env.SHOT_DIR || __dirname) + '/negocios-form.png' });
  await page.evaluate(id => negSave(id, 'venda'), idVenda); await page.waitForTimeout(400);
  ok('edição atualiza o mesmo lançamento (300, sem duplicar)', await page.evaluate(id => { const l = FIN.filter(x => x.negocioId === id); return l.length === 1 && l[0].valor === 300; }, idVenda));
  await page.evaluate(id => negDel(id), idVenda); await page.waitForTimeout(200);
  await page.evaluate(() => document.getElementById('mkc-ok').click()); await page.waitForTimeout(500);
  ok('excluir apaga negócio e lançamento', await page.evaluate(async id => !(await dbGet('negocios', id)) && !FIN.some(l => l.negocioId === id), idVenda));

  console.log('\n6) venda parcelada, com a data de pagamento de cada parcela');
  await preencher('venda', { 'ng-desc': 'Celta 2004', 'ng-qtd': 1, 'ng-preco': 12000, 'ng-pessoa': 'Julio Cesar', 'ng-data': '2025-05-17' });
  await page.fill('#ng-venc', '2025-05-17');
  await page.fill('#ng-np', '3'); await page.evaluate(() => negParcGerar());
  ok('3 parcelas de 4.000 com vencimento mês a mês', await page.evaluate(() =>
    NEG_PARC.length === 3 && NEG_PARC.every(p => p.valor === 4000) &&
    NEG_PARC.map(p => p.venc).join() === '2025-05-17,2025-06-17,2025-07-17' ? true : NEG_PARC));
  ok('situação fica automática', await page.evaluate(() => document.getElementById('ng-status').disabled));
  await page.fill('#ng-pp0', '2025-05-17'); await page.evaluate(() => { negParcLer(); negParcSelo(0); });
  /* digitar a data com o teclado: o ano não pode travar no primeiro dígito */
  const el1 = await page.$('#ng-pp1');
  await page.evaluate(() => { window._pp1 = document.getElementById('ng-pp1'); });
  await page.click('#ng-pp1'); await page.keyboard.press('Home');
  await page.keyboard.type('06202025', { delay: 60 });
  ok('digitando o ano a data fica 2025 e o campo não é recriado', await page.evaluate(() =>
    document.getElementById('ng-pp1') === window._pp1 && val('ng-pp1') === '2025-06-20' ? true : val('ng-pp1')));
  ok('no meio da digitação ano 0002 não contou como pago', await page.evaluate(() => negDataOk('0002-06-20') === false));
  await page.fill('#ng-pp1', ''); await page.evaluate(() => { negParcLer(); negParcSelo(1); });
  await page.fill('#ng-po0', 'entrada em dinheiro'); await page.evaluate(() => negParcLer());
  await page.fill('#ng-po2', 'Sem Pagamento');
  ok('observação sem pagamento fica vermelha "Em atraso"', await page.evaluate(() => { const e = document.getElementById('ng-ps2'); return e.textContent === 'Em atraso' && e.classList.contains('s-bl'); }));
  await page.fill('#ng-po2', '');
  ok('vencida sem pagamento (07/2025) também fica "Em atraso"', await page.evaluate(() => document.getElementById('ng-ps2').textContent === 'Em atraso'));
  await page.screenshot({ path: (process.env.SHOT_DIR || __dirname) + '/negocios-parcelas.png' });
  await page.evaluate(() => negSave(null, 'venda')); await page.waitForTimeout(500);
  const idCelta = await page.evaluate(async () => (await dbGetAll('negocios')).find(n => n.desc === 'Celta 2004').id);
  ok('salvo com 1 de 3 pagas e situação a receber', await page.evaluate(async id => { const n = await dbGet('negocios', id);
    return n.parcelas.length === 3 && n.parcelas[0].dtPag === '2025-05-17' && !n.parcelas[1].dtPag && n.status === 'Pendente' && n.venc === '2025-06-17' ? true : n; }, idCelta));
  ok('observação da parcela foi salva e foi para o Financeiro', await page.evaluate(async id => (await dbGet('negocios', id)).parcelas[0].obs === 'entrada em dinheiro' &&
    FIN.find(x => x.negocioId === id && x.parcela === 1).obs.includes('entrada em dinheiro'), idCelta));
  ok('Financeiro ganhou 3 lançamentos, 1 pago', await page.evaluate(id => { const l = FIN.filter(x => x.negocioId === id).sort((a, b) => a.parcela - b.parcela);
    return l.length === 3 && l.every(x => x.valor === 4000) && l[0].status === 'Pago' && l[0].dtPag === '2025-05-17' && l[1].status === 'Pendente' && l[2].venc === '2025-07-17' && /parcela 3\/3/.test(l[2].desc) ? true : l; }, idCelta));
  await page.evaluate(() => { NEG_TIPO = 'venda'; NEG_SIT = 'todas'; NEG_BUSCA = 'celta'; negociosRender(); }); await page.waitForTimeout(400);
  ok('lista mostra o negócio "Em atraso" (2 parcelas vencidas)', await page.evaluate(() => /Em atraso \(2\)/.test(document.querySelector('#negocios-root tbody').innerText)));
  ok('lista mostra "1 de 3 parcelas recebidas"', await page.evaluate(() => document.querySelector('#negocios-root tbody').innerText.includes('1 de 3 parcelas recebidas')));
  await page.evaluate(id => negBaixar(id), idCelta); await page.waitForTimeout(400);
  ok('baixa marca só a parcela 2', await page.evaluate(async id => { const n = await dbGet('negocios', id);
    return !!n.parcelas[1].dtPag && !n.parcelas[2].dtPag && n.status === 'Pendente' && FIN.filter(x => x.negocioId === id && x.status === 'Pago').length === 2 ? true : n; }, idCelta));
  /* editar: abre do jeito que foi salvo, sem redividir; parcela com valor errado é recusada */
  await page.evaluate(id => negForm(id), idCelta); await page.waitForTimeout(300);
  ok('edição abre com as 3 parcelas e as datas pagas', await page.evaluate(() => NEG_PARC.length === 3 && !!val('ng-pp0') && !!val('ng-pp1') && !val('ng-pp2')));
  await page.fill('#ng-pv2', '3000'); await page.evaluate(() => negParcLer());
  await page.evaluate(id => negSave(id, 'venda'), idCelta); await page.waitForTimeout(300);
  ok('soma diferente do total é recusada', await page.evaluate(() => document.getElementById('ng-err').innerText.includes('não bate')));
  await page.fill('#ng-pv2', '4000'); await page.fill('#ng-pp2', '2025-07-20'); await page.evaluate(() => negParcLer());
  await page.evaluate(id => negSave(id, 'venda'), idCelta); await page.waitForTimeout(400);
  ok('com a última paga, o negócio fica recebido', await page.evaluate(async id => { const n = await dbGet('negocios', id);
    return n.status === 'Pago' && FIN.filter(x => x.negocioId === id).every(x => x.status === 'Pago') && FIN.filter(x => x.negocioId === id).length === 3 ? true : n; }, idCelta));
  await page.evaluate(id => negForm(id), idCelta); await page.waitForTimeout(300);
  await page.fill('#ng-np', '1'); await page.evaluate(() => negParcGerar());
  await page.evaluate(id => negSave(id, 'venda'), idCelta); await page.waitForTimeout(400);
  ok('voltar para à vista deixa 1 lançamento só', await page.evaluate(id => FIN.filter(x => x.negocioId === id).length === 1 && FIN.find(x => x.negocioId === id).valor === 12000, idCelta));

  console.log('\n7) a venda de um negócio não aparece no veículo errado');
  const vid = await page.evaluate(async () => dbAdd('veiculos', {placa:'CAM-1113', modelo:'Caminhão Mercedes 1113', tipo:'Caminhão', status:'Locado'}));
  /* um lançamento gravado do jeito antigo: refId = id do negócio, que bate com o do caminhão */
  await page.evaluate(async v => { await dbAdd('financeiro', {tipo:'receita', desc:'Venda: Celta 2004 — parcela 24/24', valor:500, un:'veiculos',
    cat:'Venda de produtos', data:'2026-01-01', status:'Pago', refTipo:'negocio', refId:v, negocioId:v, parcela:24}); }, vid);
  await page.evaluate(async () => { NEG_REFS_OK = false; await finLoad(); });
  ok('o conserto tirou o vínculo errado', await page.evaluate(() => FIN.filter(l => l.refTipo === 'negocio').length === 0));
  await page.evaluate(v => veicDetalhe(v), vid); await page.waitForTimeout(400);
  ok('a ficha do caminhão não mostra mais a venda do Celta', await page.evaluate(() => !document.getElementById('mkf-body').innerText.includes('Celta')));
  await page.evaluate(() => closeModal('mk-form'));
  /* negócio novo vinculado ao caminhão: aparece só nele */
  await preencher('compra', { 'ng-desc': 'Pneus do caminhão', 'ng-qtd': 2, 'ng-preco': 900, 'ng-data': '2026-12-01' });
  await page.selectOption('#ng-un', 'veiculos'); await page.evaluate(() => negTrocarUn('veiculos')); await page.waitForTimeout(300);
  await page.selectOption('#ng-ref', 'veiculo:' + vid);
  await page.evaluate(() => negSave(null, 'compra')); await page.waitForTimeout(500);
  await page.evaluate(v => veicDetalhe(v), vid); await page.waitForTimeout(400);
  ok('compra vinculada aparece na ficha do caminhão', await page.evaluate(() => document.getElementById('mkf-body').innerText.includes('Pneus do caminhão')));
  ok('a ficha tem botão de editar no movimento', await page.evaluate(() => document.querySelectorAll('#mkf-body button[onclick^="finEditarOrigem"]').length === 1));
  await shot_('negocios-veiculo.png');
  await page.evaluate(() => document.querySelector('#mkf-body button[onclick^="finEditarOrigem"]').click()); await page.waitForTimeout(500);
  ok('editar abre o negócio de origem', await page.evaluate(() => /Compra de produtos/.test(document.getElementById('mkf-title').textContent) && val('ng-desc') === 'Pneus do caminhão' && val('ng-ref').startsWith('veiculo:')));
  await page.evaluate(() => closeModal('mk-form'));

  ok('nenhum erro de página', erros.length === 0 ? true : erros);
  await b.close();
  console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})();

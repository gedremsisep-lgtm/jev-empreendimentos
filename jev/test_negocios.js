/* =========================================================================
   REGISTRO DE NEGÓCIOS — o campo "Negócios"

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
  await page.goto('file://' + ARQ);
  await page.waitForTimeout(2500);

  console.log('\n1) o campo existe e abre');
  ok('banco na versão 11 com a tabela negocios', await page.evaluate(() => DB_VERSION === 11 && db.objectStoreNames.contains('negocios')));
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

  ok('nenhum erro de página', erros.length === 0 ? true : erros);
  await b.close();
  console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})();

/* =========================================================================
   DESPESAS PESSOAIS — contas da casa, cartão, financiamentos e dívidas

   Protege: o módulo abre (só no perfil Gestão), a despesa à vista e a
   parcelada salvam, cada parcela tem vencimento/data do pagamento/observação,
   a tela "Contas do mês" mostra o mês e as atrasadas, "Pagar" marca só uma
   parcela, digitar o ano não trava, "lançar de novo" sugere o mês seguinte,
   o Financeiro só recebe quando a caixa é marcada, e excluir limpa tudo.

   Rodar:  node test_despesas.js [caminho do html]
   ========================================================================= */
const { chromium } = require('playwright');
const ARQ = process.argv[2] || (__dirname + '/jev_empreendimentos.html');
let falhas = 0; const erros = [];
const ok = (t, v) => { if (v === true) { console.log('  OK    ' + t); return; }
  falhas++; console.log(' FALHA  ' + t + '  → ' + JSON.stringify(v).slice(0, 240)); };

(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const page = await b.newPage({ viewport: { width: 1400, height: 950 } });
  page.on('pageerror', e => erros.push(String(e.message)));
  await page.goto('file://' + ARQ);
  await page.waitForTimeout(2500);
  const shot = n => page.screenshot({ path: (process.env.SHOT_DIR || __dirname) + '/' + n });

  console.log('\n1) o módulo existe');
  ok('banco v12 com a tabela despesas', await page.evaluate(() => DB_VERSION === 12 && db.objectStoreNames.contains('despesas')));
  ok('só o perfil Gestão entra', await page.evaluate(() => PERMS.g.includes('despesas') && !PERMS.o.includes('despesas') && !PERMS.c.includes('despesas')));
  ok('aparece no menu Negócios', await page.evaluate(() => { menuNegocios(document.getElementById('mn-neg')); const t = document.getElementById('dropneg').innerText; fecharDrops(); return t.includes('Despesas pessoais'); }));
  await page.evaluate(() => go('hub')); await page.waitForTimeout(600);
  ok('card no painel', await page.evaluate(() => document.body.innerText.includes('Contas da casa, cartão, financiamentos e dívidas')));
  await page.evaluate(() => go('despesas')); await page.waitForTimeout(500);
  ok('abre vazio com o botão', await page.evaluate(() => document.getElementById('despesas-root').innerText.includes('Nenhuma despesa registrada')));

  const hj = await page.evaluate(() => hoje());
  const mk = hj.slice(0, 7);
  console.log('\n2) conta à vista (energia) e parcelada (financiamento)');
  await page.evaluate(() => dpForm()); await page.waitForTimeout(300);
  await page.fill('#dp-desc', 'Conta de energia'); await page.selectOption('#dp-cat', 'energia');
  await page.fill('#dp-credor', 'Energisa'); await page.fill('#dp-valor', '287.40');
  await page.evaluate(() => dpParcGerar());
  await page.fill('#dp-venc1', hj); await page.evaluate(() => dpParcGerar());
  await page.check('#dp-fixa');
  await page.evaluate(() => dpSave(null)); await page.waitForTimeout(400);

  await page.evaluate(() => dpForm()); await page.waitForTimeout(300);
  await page.fill('#dp-desc', 'Financiamento do carro'); await page.selectOption('#dp-cat', 'financ');
  await page.fill('#dp-credor', 'Banco X'); await page.fill('#dp-valor', '1000');
  const venc1 = await page.evaluate(h => addMeses(h, -1), hj);   // 1ª parcela no mês passado
  await page.fill('#dp-venc1', venc1); await page.fill('#dp-np', '3'); await page.evaluate(() => dpParcGerar());
  ok('3 parcelas: 333,33 + 333,33 + 333,34', await page.evaluate(() => DP_PARC.map(p => p.valor).join() === '333.33,333.33,333.34' ? true : DP_PARC));
  /* digitar o ano pelo teclado na parcela 2 */
  await page.evaluate(() => { window._el = document.getElementById('dp-pp1'); });
  await page.click('#dp-pp1'); await page.keyboard.press('Home'); await page.keyboard.type('01152026', { delay: 50 });
  ok('digitar o ano não recria o campo', await page.evaluate(() => document.getElementById('dp-pp1') === window._el && val('dp-pp1') === '2026-01-15' ? true : val('dp-pp1')));
  await page.fill('#dp-pp1', ''); await page.evaluate(() => { dpParcLer(); dpParcSelo(1); });
  ok('parcela 1 (vencida, sem pagamento) já está vermelha "Em atraso"', await page.evaluate(() => { const e = document.getElementById('dp-ps0'); return e.textContent === 'Em atraso' && e.classList.contains('s-bl'); }));
  await page.fill('#dp-po2', 'Sem Pagamento');
  ok('observação sem pagamento deixa a parcela 3 vermelha "Em atraso"', await page.evaluate(() => { const e = document.getElementById('dp-ps2'); return e.textContent === 'Em atraso' && e.classList.contains('s-bl'); }));
  await page.fill('#dp-po2', '');
  ok('sem observação e sem vencer volta para "Em aberto"', await page.evaluate(() => document.getElementById('dp-ps2').textContent === 'Em aberto'));
  await page.fill('#dp-po0', 'acordo com o gerente');
  await shot('despesas-form.png');
  await page.evaluate(() => dpSave(null)); await page.waitForTimeout(400);
  const regs = await page.evaluate(async () => (await dbGetAll('despesas')).map(d => [d.desc, d.parcelas.length, dpTotal(d)]));
  ok('2 despesas salvas', regs.length === 2 && regs.some(r => r[1] === 3 && r[2] === 1000) ? true : regs);
  ok('sem caixa marcada, nada no Financeiro', await page.evaluate(async () => { await finLoad(); return !FIN.some(l => l.despesaId); }));

  console.log('\n3) contas do mês e atrasadas');
  await page.evaluate(() => { DP_ABA = 'mes'; DP_MES = ''; despesasRender(); }); await page.waitForTimeout(400);
  const txt = await page.evaluate(() => document.getElementById('despesas-root').innerText);
  ok('a parcela do mês passado aparece como atrasada', /atrasadas de meses anteriores/i.test(txt) && /Em atraso · \d+ dias?/.test(txt) ? true : txt.slice(0, 300));
  ok('a energia aparece no mês, vencendo hoje', txt.includes('Conta de energia') && txt.includes('Vence hoje'));
  ok('a parcela 2/3 vence este mês', txt.includes('parcela 2/3'));
  await shot('despesas-mes.png');
  const id = await page.evaluate(async () => (await dbGetAll('despesas')).find(d => d.desc === 'Conta de energia').id);
  await page.evaluate(i => dpPagar(i, 0), id); await page.waitForTimeout(400);
  ok('pagar marca a energia como paga hoje', await page.evaluate(async i => (await dbGet('despesas', i)).parcelas[0].dtPag === hoje(), id));
  const idF = await page.evaluate(async () => (await dbGetAll('despesas')).find(d => d.desc.startsWith('Financ')).id);
  ok('resumo: atrasado = 333,33', await page.evaluate(async () => dpResumo(await dbGetAll('despesas'), mesAtual()).atrasado === 333.33));

  console.log('\n4) filtros, categoria e repetir');
  await page.evaluate(() => { dpFiltro('cat', 'energia'); }); await page.waitForTimeout(300);
  ok('filtro categoria Energia esconde o financiamento', await page.evaluate(() => { const t = document.getElementById('dp-body').innerText; return t.includes('energia') && !t.includes('Financiamento'); }));
  await page.evaluate(() => { DP_CAT = ''; dpFiltro('aba', 'cat'); }); await page.waitForTimeout(300);
  ok('aba Por categoria mostra as duas', await page.evaluate(() => { const t = document.getElementById('dp-body').innerText; return t.includes('Energia elétrica') && t.includes('Financiamento'); }));
  await page.evaluate(() => dpFiltro('aba', 'todas')); await page.waitForTimeout(300);
  ok('aba Todas mostra "0 de 3 pagas" no financiamento', await page.evaluate(() => document.getElementById('dp-body').innerText.includes('0 de 3 pagas')));
  await page.evaluate(i => dpRepetir(i), id); await page.waitForTimeout(300);
  ok('lançar de novo sugere o mês seguinte, sem pagamento', await page.evaluate(h => DP_PARC.length === 1 && DP_PARC[0].venc === addMeses(h, 1) && !DP_PARC[0].dtPag && val('dp-desc') === 'Conta de energia', hj));
  await page.evaluate(() => dpSave(null)); await page.waitForTimeout(400);

  console.log('\n5) Financeiro quando marcado, e exclusão');
  await page.evaluate(i => dpForm(i), idF); await page.waitForTimeout(300);
  await page.check('#dp-fin'); await page.evaluate(i => dpSave(i), idF); await page.waitForTimeout(400);
  ok('3 despesas no Financeiro (Geral), valores certos', await page.evaluate(i => { const l = FIN.filter(x => x.despesaId === i);
    return l.length === 3 && l.every(x => x.tipo === 'despesa' && x.un === 'geral') && Math.round(l.reduce((s, x) => s + x.valor, 0) * 100) / 100 === 1000 && l.find(x => x.parcela === 1).obs.includes('acordo') ? true : l; }, idF));
  await page.evaluate(i => dpForm(i), idF); await page.waitForTimeout(300);
  await page.fill('#dp-pv2', '100'); await page.evaluate(() => dpParcLer());
  await page.evaluate(i => dpSave(i), idF); await page.waitForTimeout(300);
  ok('soma errada é recusada', await page.evaluate(() => document.getElementById('dp-err').innerText.includes('não bate')));
  await page.evaluate(() => closeModal('mk-form'));
  await page.evaluate(i => dpDel(i), idF); await page.waitForTimeout(200);
  await page.evaluate(() => document.getElementById('mkc-ok').click()); await page.waitForTimeout(500);
  ok('excluir apaga a despesa e os lançamentos', await page.evaluate(async i => !(await dbGet('despesas', i)) && !FIN.some(l => l.despesaId === i), idF));

  ok('nenhum erro de página', erros.length === 0 ? true : erros);
  await b.close();
  console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})();

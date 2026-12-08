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
  ok('banco v12 com a tabela despesas', await page.evaluate(() => DB_VERSION >= 12 && db.objectStoreNames.contains('despesas')));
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

  console.log('\n6) contas fixas: uma linha por conta, valor do mês e pagar com um clique');
  await page.evaluate(async () => { for (const d of await dbGetAll('despesas')) await dbDel('despesas', d.id); });
  const mesPas = await page.evaluate(h => addMeses(h, -1), hj);
  await page.evaluate(async ([h, mp]) => {
    const av = (desc, cat, credor, valor, venc, dtPag) => dbAdd('despesas', {desc, cat, credor, data:venc, forma:'Pix', obs:'', fixa:false, lancarFin:false,
      parcelas:[{valor, venc, dtPag:dtPag||'', obs:''}]});
    await av('Energia - Casa', 'energia', 'Energisa', 700, h);
    await av('Energia - Casa', 'energia', 'Energisa', 640, mp, mp);          // a mesma conta no mês passado, já paga
    await av('Água - Casa', 'agua', 'Águas Guariroba', 200, h);
    await av('Alimentação', 'outros', '', 2250, h);
    await av('Fatura do cartão', 'cartao', 'Nubank', 900, h);               // cartão não é conta fixa
  }, [hj, mesPas]);
  await page.evaluate(() => { DP_ABA = 'fixas'; DP_FMES = ''; go('despesas'); }); await page.waitForTimeout(500);
  ok('a aba Contas fixas abre primeiro', await page.evaluate(() => DP_ABA === 'fixas' && document.querySelector('.tab.on').innerText.includes('Contas fixas')));
  ok('avisa das despesas avulsas que parecem fixas (sem o cartão)', await page.evaluate(() => { const g = dpFixaCandidatas([]); const t = document.getElementById('dp-body').innerText;
    return t.includes('3 despesa(s)') && t.includes('Transformar em contas fixas') && !t.includes('Fatura do cartão'); }));
  await page.evaluate(() => dpFixaConverterForm()); await page.waitForTimeout(300);
  await page.evaluate(() => dpFixaConverter()); await page.waitForTimeout(700);
  const fx = await page.evaluate(async () => (await dbGetAll('despesas')).filter(d => d.fixa).map(d => ({desc:d.desc, n:d.parcelas.length, id:d.id})));
  ok('viraram 3 contas fixas e a energia dos dois meses virou uma só', fx.length === 3 && fx.find(d => d.desc === 'Energia - Casa').n >= 2 ? true : fx);
  ok('o cartão continua avulso', await page.evaluate(async () => (await dbGetAll('despesas')).some(d => d.cat === 'cartao' && !d.fixa)));
  ok('uma linha por conta na tela', await page.evaluate(() => document.querySelectorAll('#dpf-tab tbody tr').length === 3));
  const idE = fx.find(d => d.desc === 'Energia - Casa').id;
  ok('o mês passado aparece pago na coluna do histórico', await page.evaluate(i => { const c = document.querySelector(`#dpf-l${i} .dpf-h:nth-child(5)`); return !!c && c.innerText.includes('640') && !!c.querySelector('.ti-circle-check'); }, idE));
  /* a conta chegou com outro valor */
  await page.fill(`#dpf-v${idE}`, '812.35'); await page.dispatchEvent(`#dpf-v${idE}`, 'change'); await page.waitForTimeout(500);
  ok('mudar o valor do mês grava só aquele mês', await page.evaluate(async ([i, mk]) => { const d = await dbGet('despesas', i);
    return d.parcelas.find(p => p.venc.slice(0, 7) === mk).valor === 812.35 && d.parcelas.some(p => p.valor === 640); }, [idE, mk]));
  await shot('despesas-fixas.png');
  await page.evaluate(i => document.querySelector(`#dpf-l${i} button.btn.gn`).click(), idE); await page.waitForTimeout(600);
  const proxMk = await page.evaluate(m => dpMk(m, 1), mk);
  ok('Pagar marca o mês como pago hoje', await page.evaluate(async ([i, mk]) => (await dbGet('despesas', i)).parcelas.find(p => p.venc.slice(0, 7) === mk).dtPag === hoje(), [idE, mk]));
  ok('o mês seguinte já fica criado com o mesmo valor', await page.evaluate(async ([i, m]) => { const p = (await dbGet('despesas', i)).parcelas.find(p => p.venc.slice(0, 7) === m);
    return !!p && p.valor === 812.35 && !p.dtPag; }, [idE, proxMk]));
  ok('a linha mostra "Paga em" e o botão Desfazer', await page.evaluate(i => { const t = document.getElementById('dpf-l' + i).innerText; return t.includes('Paga em') && t.includes('Desfazer'); }, idE));
  ok('o topo conta 1 de 3 pagas', await page.evaluate(() => document.getElementById('dpf-cont').innerText.includes('1 de 3')));
  await page.waitForTimeout(4500); await shot('despesas-fixas-pago.png');
  await page.evaluate(([i, m]) => dpFixaDesfazer(i, m), [idE, mk]); await page.waitForTimeout(500);
  ok('Desfazer volta para em aberto', await page.evaluate(async ([i, mk]) => (await dbGet('despesas', i)).parcelas.find(p => p.venc.slice(0, 7) === mk).dtPag === '', [idE, mk]));
  await page.evaluate(() => dpFixaMesIr(1)); await page.waitForTimeout(400);
  ok('a seta leva ao mês seguinte', await page.evaluate(m => dpFMes() === m && document.getElementById('dp-body').innerText.includes(dmesL(m)), proxMk));
  await page.evaluate(() => dpFixaMesIr(0)); await page.waitForTimeout(300);
  /* conta fixa antiga: o mês atual aparece sozinho */
  const idV = await page.evaluate(async () => dbAdd('despesas', {desc:'Internet - Chácara', cat:'internet', credor:'Starlink', fixa:true, dia:5, lancarFin:false,
    parcelas:[{valor:200, venc:addMeses(hoje(), -3).slice(0, 8) + '05', dtPag:addMeses(hoje(), -3), obs:''}]}));
  await page.evaluate(() => despesasRender()); await page.waitForTimeout(600);
  ok('conta fixa antiga ganha os meses até o atual', await page.evaluate(async ([i, mk]) => { const d = await dbGet('despesas', i);
    return d.parcelas.length === 4 && d.parcelas.some(p => p.venc === mk + '-05' && p.valor === 200 && !p.dtPag); }, [idV, mk]));
  ok('na tela Contas do mês a conta fixa não aparece como "parcela x/N"', await page.evaluate(() => { DP_ABA = 'mes'; return true; }) && await page.evaluate(async () => { await despesasRender(); const t = document.getElementById('dp-body').innerText; return t.includes('Internet - Chácara') && !/parcela \d+\/\d+/.test(t); }));
  await page.evaluate(i => dpForm(i), idE); await page.waitForTimeout(300);
  ok('a edição mostra um mês por linha e o total sem repartir', await page.evaluate(() => document.querySelector('#dp-parcs thead th').innerText.toLowerCase().includes('mês') && document.getElementById('dp-np').readOnly));
  await page.fill('#dp-pv0', '650'); await page.dispatchEvent('#dp-pv0', 'input');
  await page.evaluate(i => dpSave(i), idE); await page.waitForTimeout(400);
  ok('salvar a edição de um mês não mexe nos outros', await page.evaluate(async ([i, mk]) => { const d = await dbGet('despesas', i);
    return d.parcelas[0].valor === 650 && d.parcelas.find(p => p.venc.slice(0, 7) === mk).valor === 812.35 ? true : d.parcelas; }, [idE, mk]));
  await page.evaluate(() => { DP_ABA = 'fixas'; despesasRender(); }); await page.waitForTimeout(300);

  console.log('\n7) contas variáveis: cartão (fatura pode vir ou não) e contratos parcelados');
  await page.evaluate(() => { DP_ABA = 'var'; DP_FMES = ''; despesasRender(); }); await page.waitForTimeout(500);
  ok('aba Contas variáveis existe', await page.evaluate(() => document.querySelector('.tab.on').innerText.includes('Contas variáveis')));
  ok('consórcio é categoria', await page.evaluate(() => dpCat('consorcio').nome === 'Consórcio'));
  ok('o cartão avulso de antes aparece para organizar', await page.evaluate(() => document.getElementById('dp-body').innerText.includes('Organizar por cartão')));
  await page.evaluate(() => dpVarConverter()); await page.waitForTimeout(600);
  const idC = await page.evaluate(async () => (await dbGetAll('despesas')).find(d => d.variavel && d.cat === 'cartao').id);
  ok('o cartão virou "fatura do mês", numa linha', await page.evaluate(i => !!document.getElementById('dpv-l' + i), idC));
  /* cartão novo cadastrado sem fatura */
  await page.evaluate(() => dpNovoCartao()); await page.waitForTimeout(300);
  await page.fill('#dp-desc', 'Cartão Inter'); await page.fill('#dp-credor', 'Inter');
  await page.evaluate(() => dpSave(null)); await page.waitForTimeout(500);
  const idI = await page.evaluate(async () => (await dbGetAll('despesas')).find(d => d.desc === 'Cartão Inter').id);
  ok('cartão novo pode ficar sem fatura', await page.evaluate(async i => { const d = await dbGet('despesas', i); return d.variavel && d.parcelas.length === 0 && document.getElementById('dpv-l' + i).innerText.includes('Sem fatura'); }, idI));
  await page.evaluate(i => dpVarPagar(i, mesAtual()), idI); await page.waitForTimeout(300);
  ok('Pagar sem valor avisa e não marca nada', await page.evaluate(async i => (await dbGet('despesas', i)).parcelas.length === 0, idI));
  await page.fill(`#dpv-v${idI}`, '1534.90'); await page.dispatchEvent(`#dpv-v${idI}`, 'change'); await page.waitForTimeout(500);
  ok('digitar o valor cria a fatura do mês', await page.evaluate(async ([i, mk]) => { const d = await dbGet('despesas', i); return d.parcelas.length === 1 && d.parcelas[0].valor === 1534.9 && d.parcelas[0].venc.slice(0, 7) === mk; }, [idI, mk]));
  await page.evaluate(i => document.querySelector(`#dpv-l${i} button.btn.gn`).click(), idI); await page.waitForTimeout(500);
  ok('pagar a fatura NÃO cria o mês seguinte', await page.evaluate(async i => { const d = await dbGet('despesas', i); return d.parcelas.length === 1 && d.parcelas[0].dtPag === hoje(); }, idI));
  await page.evaluate(() => dpFixaMesIr(1)); await page.waitForTimeout(400);
  ok('no mês seguinte o cartão aparece "Sem fatura"', await page.evaluate(i => document.getElementById('dpv-l' + i).innerText.includes('Sem fatura'), idI));
  await page.evaluate(() => dpFixaMesIr(0)); await page.waitForTimeout(300);
  /* fatura digitada por engano: apagar (0) tira o mês */
  await page.fill(`#dpv-v${idC}`, '0'); await page.dispatchEvent(`#dpv-v${idC}`, 'change'); await page.waitForTimeout(500);
  ok('zerar uma fatura não paga tira o mês', await page.evaluate(async ([i, mk]) => (await dbGet('despesas', i)).parcelas.every(p => p.venc.slice(0, 7) !== mk), [idC, mk]));

  /* financiamento de 36x com 2 já pagas, consórcio de 60x */
  await page.evaluate(async () => {
    const mk = mesAtual(); const h = hoje();
    const parc = (n, v, ini, pagas) => Array.from({length:n}, (_, i) => ({valor:v, venc:addMeses(ini, i), dtPag:i < pagas ? addMeses(ini, i) : '', obs:''}));
    await dbAdd('despesas', {desc:'Financiamento do carro', cat:'financ', credor:'Banco X', data:h, forma:'Boleto', fixa:false, lancarFin:false, parcelas:parc(36, 1250, addMeses(h, -2), 2)});
    await dbAdd('despesas', {desc:'Consórcio da casa', cat:'consorcio', credor:'Porto', data:h, forma:'Boleto', fixa:false, lancarFin:false, parcelas:parc(60, 480, addMeses(h, 1), 0)});
  });
  await page.evaluate(() => despesasRender()); await page.waitForTimeout(500);
  const idF2 = await page.evaluate(async () => (await dbGetAll('despesas')).find(d => d.desc === 'Financiamento do carro').id);
  const idCs = await page.evaluate(async () => (await dbGetAll('despesas')).find(d => d.desc === 'Consórcio da casa').id);
  ok('contrato mostra pagas, parcela do mês, saldo e término', await page.evaluate(([i]) => { const t = document.getElementById('dpc-l' + i).innerText;
    return t.includes('2 de 36') && t.includes('faltam 34') && t.includes('3/36') && t.includes('42.500,00') && t.includes('Pagar 3/36'); }, [idF2]));
  ok('consórcio sem parcela no mês mostra a próxima', await page.evaluate(i => { const t = document.getElementById('dpc-l' + i).innerText; return t.includes('nenhuma em') && t.includes('próxima 1/60') && t.includes('28.800,00'); }, idCs));
  ok('saldo devedor do topo soma os contratos', await page.evaluate(() => document.getElementById('dpv-saldo').innerText.includes('71.300,00')));
  await page.waitForTimeout(4000); await shot('despesas-variaveis.png');
  await page.evaluate(i => document.querySelector(`#dpc-l${i} button.btn.gn`).click(), idF2); await page.waitForTimeout(500);
  ok('Pagar marca a parcela do mês', await page.evaluate(async i => { const d = await dbGet('despesas', i); return d.parcelas[2].dtPag === hoje() && d.parcelas.filter(p => p.dtPag).length === 3; }, idF2));
  ok('o saldo cai e o botão passa para a próxima', await page.evaluate(i => { const t = document.getElementById('dpc-l' + i).innerText; return t.includes('41.250,00') && t.includes('Pagar 4/36') && t.includes('3 de 36'); }, idF2));
  await page.evaluate(i => document.querySelector(`#dpc-l${i} button[title^="Desfazer"]`).click(), idF2); await page.waitForTimeout(500);
  ok('Desfazer devolve a última parcela paga', await page.evaluate(async i => { const d = await dbGet('despesas', i); return !d.parcelas[2].dtPag && d.parcelas.filter(p => p.dtPag).length === 2; }, idF2));
  ok('contratos não entram nas contas fixas nem viram candidatos', await page.evaluate(async () => dpFixaCandidatas(await dbGetAll('despesas')).every(g => !['financ', 'consorcio', 'cartao'].includes(g[0].cat))));
  await page.evaluate(i => dpForm(i), idC); await page.waitForTimeout(300);
  ok('editar o cartão mostra uma fatura por mês', await page.evaluate(() => document.querySelector('#dp-parcs thead th').innerText.toLowerCase().includes('mês')));
  await page.evaluate(() => closeModal('mk-form'));

  ok('nenhum erro de página', erros.length === 0 ? true : erros);
  await b.close();
  console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})();

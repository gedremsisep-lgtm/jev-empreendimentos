/* =========================================================================
   OBRAS — excluir obra e aba Projetos

   Protege: a obra tem lixeira no cartão e "Excluir" na ficha, excluir apaga
   a obra e tudo dela (etapas, orçamento); a aba Projetos existe, o projeto
   salva sem virar obra, "Autorizar" cria a obra com cronograma e orçamento
   e leva os dados do projeto, não autoriza duas vezes, e excluir o projeto
   não apaga a obra gerada.

   Rodar:  node test_obras_projetos.js [caminho do html]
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
  const confirma = async () => { await page.evaluate(() => document.getElementById('mkc-ok').click()); await page.waitForTimeout(700); };

  console.log('\n1) banco e abas');
  ok('banco v13 com a tabela obrasprojetos', await page.evaluate(() => DB_VERSION >= 13 && db.objectStoreNames.contains('obrasprojetos')));
  ok('a tabela nova sobe para a nuvem', await page.evaluate(() => NV_STORES.includes('obrasprojetos')));
  await page.evaluate(() => go('obras')); await page.waitForTimeout(500);
  ok('aba Obras e aba Projetos aparecem', await page.evaluate(() => { const t = document.querySelector('#obras-root .tabs').innerText; return t.includes('Obras') && t.includes('Projetos'); }));

  console.log('\n2) excluir obra');
  await page.evaluate(() => obraForm()); await page.waitForTimeout(300);
  await page.fill('#ob-nome', 'Obra para apagar'); await page.fill('#ob-area', '80');
  await page.evaluate(() => obraSave(null)); await page.waitForTimeout(1200);
  const idA = await page.evaluate(async () => (await dbGetAll('obras')).find(o => o.nome === 'Obra para apagar').id);
  ok('obra criada com etapas e orçamento', await page.evaluate(async i => (await dbByObra('etapas', i)).length === 14 && (await dbByObra('orcamento', i)).length > 0, idA));
  ok('cartão tem botão de lixeira', await page.evaluate(() => !!document.querySelector('#obras-root .ocard button[title="Excluir obra"]')));
  await shot('obras-lixeira.png');
  await page.evaluate(i => obraDetalhe(i), idA); await page.waitForTimeout(400);
  ok('ficha da obra tem Excluir', await page.evaluate(() => document.getElementById('mkf-foot').innerText.includes('Excluir')));
  await page.evaluate(() => closeModal('mk-form'));
  await page.click('#obras-root .ocard button[title="Excluir obra"]'); await page.waitForTimeout(300);
  ok('lixeira pede confirmação com o nome (e não abre a ficha)', await page.evaluate(() => document.getElementById('mkc-body').innerText.includes('Obra para apagar') && !document.getElementById('mk-form').classList.contains('on')));
  await confirma();
  ok('obra, etapas e orçamento apagados', await page.evaluate(async i => !(await dbGet('obras', i)) && (await dbByObra('etapas', i)).length === 0 && (await dbByObra('orcamento', i)).length === 0, idA));

  console.log('\n3) projetos');
  await page.evaluate(() => obTab('projetos')); await page.waitForTimeout(400);
  ok('aba Projetos abre vazia', await page.evaluate(() => document.getElementById('obras-root').innerText.includes('Nenhum projeto cadastrado')));
  await page.evaluate(() => obpForm()); await page.waitForTimeout(300);
  ok('código sugerido PJ-001', await page.evaluate(() => val('pj-cod') === 'PJ-001'));
  await page.fill('#pj-nome', 'Residência Silva');
  await page.evaluate(() => obpSave(null)); await page.waitForTimeout(300);
  ok('sem área não salva', await page.evaluate(() => document.getElementById('pj-err').innerText.includes('área')));
  await page.fill('#pj-area', '120'); await page.fill('#pj-cli', 'João Silva'); await page.fill('#pj-valor', '350000');
  await page.fill('#pj-ini', '2027-02-01'); await page.fill('#pj-prazo', '200');
  await page.selectOption('#pj-status', 'Aguardando autorização');
  const nObras0 = await page.evaluate(async () => (await dbGetAll('obras')).length);
  await page.evaluate(() => obpSave(null)); await page.waitForTimeout(500);
  const idP = await page.evaluate(async () => (await dbGetAll('obrasprojetos'))[0].id);
  ok('projeto salvo não vira obra', await page.evaluate(async n => (await dbGetAll('obras')).length === n, nObras0));
  ok('cartão do projeto com Autorizar', await page.evaluate(() => document.getElementById('obras-root').innerText.includes('Residência Silva') && document.getElementById('obras-root').innerText.includes('Autorizar')));
  ok('aba mostra (1) em aberto', await page.evaluate(() => document.querySelector('#obras-root .tabs').innerText.includes('Projetos (1)')));
  await shot('obras-projetos.png');

  console.log('\n4) autorizar');
  await page.evaluate(i => obpAutorizar(i), idP); await page.waitForTimeout(300);
  await confirma();
  const ob = await page.evaluate(async () => (await dbGetAll('obras')).find(o => o.nome === 'Residência Silva'));
  ok('obra criada com os dados do projeto', ob && ob.cliente === 'João Silva' && ob.area === 120 && ob.valorContrato === 350000 && ob.status === 'Planejamento' && ob.dtInicio === '2027-02-01' ? true : ob);
  ok('prazo de 200 dias respeitado', await page.evaluate(o => diasEntre(o.dtInicio, o.dtPrevFim) === 200, ob));
  ok('obra já tem cronograma e orçamento', await page.evaluate(async i => (await dbByObra('etapas', i)).length === 14 && (await dbByObra('orcamento', i)).length > 0, ob.id));
  ok('projeto marcado Autorizado com o id da obra', await page.evaluate(async (a) => { const p = await dbGet('obrasprojetos', a[0]); return p.status === 'Autorizado' && p.obraId === a[1] && !!p.dtAutorizado; }, [idP, ob.id]));
  ok('voltou para a aba Obras com a obra na carteira', await page.evaluate(() => OB_TAB === 'obras' && document.getElementById('obras-root').innerText.includes('Residência Silva')));
  await page.evaluate(i => obpAutorizar(i), idP); await page.waitForTimeout(300);
  ok('não autoriza duas vezes', await page.evaluate(async () => (await dbGetAll('obras')).filter(o => o.nome === 'Residência Silva').length === 1));

  console.log('\n5) "Salvar e autorizar" direto do formulário');
  await page.evaluate(() => obTab('projetos')); await page.waitForTimeout(300);
  await page.evaluate(() => obpForm()); await page.waitForTimeout(300);
  await page.fill('#pj-nome', 'Galpão Norte'); await page.fill('#pj-area', '400'); await page.selectOption('#pj-tipo', 'Galpão / Comercial');
  await page.evaluate(() => obpSave(null, true)); await page.waitForTimeout(400);
  await confirma();
  ok('Galpão Norte virou obra', await page.evaluate(async () => (await dbGetAll('obras')).some(o => o.nome === 'Galpão Norte' && o.tipo === 'Galpão / Comercial')));

  console.log('\n6) exclusões cruzadas');
  await page.evaluate(() => { obTab('projetos'); obpFiltro('autorizados'); }); await page.waitForTimeout(400);
  ok('filtro Autorizados lista os dois', await page.evaluate(() => { const t = document.getElementById('obras-root').innerText; return t.includes('Residência Silva') && t.includes('Galpão Norte') && t.includes('Ver obra'); }));
  await page.evaluate(i => obpDel(i), idP); await page.waitForTimeout(300); await confirma();
  ok('excluir o projeto mantém a obra', await page.evaluate(async a => !(await dbGet('obrasprojetos', a[0])) && !!(await dbGet('obras', a[1])), [idP, ob.id]));
  const g = await page.evaluate(async () => { const o = (await dbGetAll('obras')).find(o => o.nome === 'Galpão Norte'); const p = (await dbGetAll('obrasprojetos')).find(p => p.nome === 'Galpão Norte'); return [o.id, p.id]; });
  await page.evaluate(i => obraDel(i), g[0]); await page.waitForTimeout(300); await confirma();
  ok('excluir a obra mantém o projeto e solta o vínculo', await page.evaluate(async a => { const p = await dbGet('obrasprojetos', a[1]); return !(await dbGet('obras', a[0])) && p && p.obraId === null; }, g));

  ok('nenhum erro de página', erros.length === 0 ? true : erros);
  await b.close();
  console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})();

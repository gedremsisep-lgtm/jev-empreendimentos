/* Mídias > Vídeos no modelo do Canal Dark. Rodar com a ponte ligada numa pasta de mentira:
   CANALDARK_PASTA=/tmp/cdk node ../entrega/canal-dark/ponte.js &   depois   node test_canaldark.js [--sem-ponte] */
const { chromium } = require('playwright');
let falhas = 0; const erros = [];
const ok = (t, v) => { if (v === true) { console.log('  OK    ' + t); return; } falhas++; console.log(' FALHA  ' + t + '  → ' + JSON.stringify(v).slice(0, 300)); };
const semPonte = process.argv.includes('--sem-ponte');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const page = await b.newPage();
  page.on('pageerror', e => erros.push(String(e.message)));
  await page.goto('file://' + __dirname + '/jev_empreendimentos.html'); await page.waitForTimeout(2500);
  await page.evaluate(() => { window.__copiado = []; if (!navigator.clipboard) navigator.clipboard = {}; navigator.clipboard.writeText = async t => { window.__copiado.push(t); }; });
  const abrir = () => page.evaluate(async () => { go('midia'); await new Promise(r => setTimeout(r, 400)); await midStab('videos'); await new Promise(r => setTimeout(r, 1200)); });
  await abrir();
  if (semPonte) {
    console.log('\nPonte desligada');
    ok('mostra o aviso de ponte desligada', await page.evaluate(() => /ponte do Canal Dark não está ligada/.test(document.getElementById('cdk-raiz').innerText)));
    ok('o registro antigo continua na tela', await page.evaluate(() => !!document.querySelector('details.cdk-leg')));
  } else {
    console.log('\n1) cartões');
    ok('2 cartões', await page.evaluate(() => document.querySelectorAll('.cdk-card').length === 2));
    ok('Esperando OK tem Aprovar', await page.evaluate(() => /Aprovar/.test(document.querySelector('.cdk-card .cdk-ac').innerText + [...document.querySelectorAll('.cdk-ac')].map(x=>x.innerText).join(''))));
    ok('parado tem Retomar', await page.evaluate(() => /Retomar/.test(document.getElementById('cdk-raiz').innerText)));
    ok('imagem da capa aponta para a ponte', await page.evaluate(() => /127\.0\.0\.1:3150\/arq\/meu-canal\/2026-11-29_arca-de-noe\/THUMBNAIL\.jpg/.test(document.querySelector('.cdk-img img').src)));
    console.log('\n2) filtros');
    await page.evaluate(() => cdkFiltro('parado'));
    ok('filtro parado = 1', await page.evaluate(() => document.querySelectorAll('.cdk-card').length === 1));
    await page.evaluate(() => cdkFiltro('noar'));
    ok('filtro no ar vazio', await page.evaluate(() => /Nenhum vídeo nesta situação/.test(document.getElementById('cdk-raiz').innerText)));
    await page.evaluate(() => cdkFiltro('todos'));
    console.log('\n3) gaveta');
    await page.evaluate(async () => { await cdkAbrir('meu-canal', '2026-11-29_arca-de-noe'); });
    await page.waitForTimeout(300);
    const g = await page.evaluate(() => document.getElementById('cdk-gav-corpo') ? document.getElementById('cdk-gav-corpo').innerText : '');
    ok('gaveta mostra título e descrição', /Arca de Noé: música/.test(g) && /desc/.test(g));
    ok('gaveta tem player do FINAL', await page.evaluate(() => /FINAL\.mp4/.test(document.querySelector('#cdk-gav-corpo video').src)));
    await page.evaluate(() => cdkGavAba('producao')); ok('aba Produção mostra o erro do QA', await page.evaluate(() => /voz ruim/.test(document.getElementById('cdk-gav-corpo').innerText)));
    await page.evaluate(() => cdkGavAba('roteiro')); ok('aba Roteiro mostra o texto', await page.evaluate(() => /Era uma vez/.test(document.getElementById('cdk-gav-corpo').innerText)));
    console.log('\n4) shorts e postagem');
    await page.evaluate(() => closeModal('mk-form')); await page.evaluate(() => cdkAba('shorts'));
    ok('lista 1 short', await page.evaluate(() => document.querySelectorAll('#cdk-raiz .cdk-sh video').length === 1));
    await page.evaluate(() => cdkCopiaPostar('meu-canal', '2026-11-29_arca-de-noe', 'S01')); await page.waitForTimeout(200);
    const c = await page.evaluate(() => window.__copiado[0] || '');
    ok('comando de postagem com arquivo e redes', /postar\.bat agendar '.*S01\.mp4' --legenda 't' --redes instagram,tiktok/.test(c));
    console.log('\n5) no Mídia novo o registro antigo sai de baixo e fica no módulo arquivado');
    ok('sem details do registro antigo', await page.evaluate(() => !document.querySelector('details.cdk-leg')));
    await page.evaluate(async () => { mid2Legado(); await new Promise(r => setTimeout(r, 1200)); await midStab('videos'); await new Promise(r => setTimeout(r, 1500)); });
    ok('no módulo arquivado o details antigo continua lá', await page.evaluate(() => !!document.querySelector('details.cdk-leg') && document.querySelector('details.cdk-leg').innerHTML.length > 300));
    await page.evaluate(() => mid2Voltar());
    ok('relógio não vaza ao sair da aba', await page.evaluate(async () => { await midStab('plat'); await new Promise(r => setTimeout(r, 6500)); return CDK.timer === null; }));
  }
  ok('sem erro de script', erros.length === 0 ? true : erros);
  await b.close();
  console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTUDO CERTO');
  process.exit(falhas ? 1 : 0);
})();

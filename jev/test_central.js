/* =========================================================================
   A CENTRAL DE REDES: o painel que decide, e o comando que não mente.

   O que este teste protege:
     1. a aba abre e mostra as 8 redes, sem erro de script
     2. a Postagem Automática aparece como automática só em Instagram e TikTok
     3. o estado escolhido por rede é gravado e continua depois de recarregar a tela
     4. o comando de agendar leva arquivo, legenda, redes e data
     5. a legenda com aspa simples, cifrão e crase NÃO escapa do texto no PowerShell
     6. "postar agora" não leva --quando e mostra o aviso de que publica de verdade
     7. arquivo que não é .mp4 e campos vazios geram aviso
     8. NADA é aberto ou publicado pelo programa (só copia texto)
     9. as telas antigas de Mídias continuam abrindo (canais, publicar, plataformas)

   Rodar:  node test_central.js
   ========================================================================= */
const { chromium } = require('playwright');

let falhas = 0;
const erros = [];
const ok = (t, v) => {
  if (v === true) { console.log('  OK    ' + t); return; }
  falhas++; console.log(' FALHA  ' + t + '  → ' + JSON.stringify(v).slice(0, 300));
};

(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const page = await b.newPage();
  page.on('pageerror', e => erros.push(String(e.message)));
  await page.goto('file://' + __dirname + '/jev_empreendimentos.html');
  await page.waitForTimeout(2500);

  await page.evaluate(() => {
    window.__abertas = [];
    window.open = (u) => { window.__abertas.push(u); return { closed: false }; };
    if (!navigator.clipboard) navigator.clipboard = {};
    window.__copiado = [];
    navigator.clipboard.writeText = async t => { window.__copiado.push(t); };
  });

  const abrir = async () => {
    await page.evaluate(async () => { go('midia'); await new Promise(r => setTimeout(r, 400)); await midStab('auto'); await new Promise(r => setTimeout(r, 600)); });
  };

  console.log('\n1) a aba abre com as oito redes');
  await abrir();
  const r1 = await page.evaluate(() => ({
    cards: document.querySelectorAll('#mid-body select[onchange^="cenEstado"]').length,
    texto: document.getElementById('mid-body').innerText,
    aba: MID_TAB }));
  ok('aba "auto" ativa', r1.aba === 'auto' ? true : r1.aba);
  ok('oito redes na tela', r1.cards === 8 ? true : r1.cards);
  ok('menciona Bilibili, Kwai, X e YouTube',
     ['Bilibili', 'Kwai', 'X (Twitter)', 'YouTube Shorts'].every(n => r1.texto.includes(n)) ? true : r1.texto.slice(0, 200));

  console.log('\n2) quem tem envio pronto e quem é manual');
  const r2 = await page.evaluate(() => CEN_REDES.filter(r => r.modo === 'auto').map(r => r.id).sort());
  ok('envio pronto = fb, ig, tt, yt, yts', JSON.stringify(r2) === '["fb","ig","tt","yt","yts"]' ? true : r2);
  const r2b = await page.evaluate(() => CEN_REDES.filter(r => r.motores.length === 1 && r.motores[0] === 'manual').map(r => r.id).sort());
  ok('Kwai, X e Bilibili sem motor (manual)', JSON.stringify(r2b) === '["bili","kwai","x"]' ? true : r2b);
  const r2c = await page.evaluate(() => CEN_REDES.filter(r => r.motores.filter(k => k !== 'manual').length > 1).map(r => r.id).sort());
  ok('só Instagram e TikTok têm dois motores', JSON.stringify(r2c) === '["ig","tt"]' ? true : r2c);
  const r2d = await page.evaluate(() => document.getElementById('mid-body').innerText);
  ok('o aviso de postagem em duplicidade aparece', /mesmo vídeo pode sair duas vezes/.test(r2d) ? true : r2d.slice(0, 300));

  console.log('\n2b) o motor escolhido é gravado');
  await page.evaluate(async () => { await cenMotor('ig', 'central'); await new Promise(r => setTimeout(r, 400)); });
  const m1 = await page.evaluate(async () => { await cenCarregar(); return cenMotorDe(CEN_REDES.find(r => r.id === 'ig')); });
  ok('Instagram passou para a Central de Canais', m1 === 'central' ? true : m1);
  const m2 = await page.evaluate(async () => { await cenMotor('kwai', 'postagem'); await cenCarregar(); return cenMotorDe(CEN_REDES.find(r => r.id === 'kwai')); });
  ok('motor que a rede não tem é recusado (Kwai segue manual)', m2 === 'manual' ? true : m2);

  console.log('\n3) o estado escolhido fica gravado');
  await page.evaluate(async () => { await cenEstado('x', 'fora'); await new Promise(r => setTimeout(r, 500)); });
  await abrir();
  const r3 = await page.evaluate(async () => { await cenCarregar(); return CEN_CFG.x && CEN_CFG.x.estado; });
  ok('X ficou "fora" depois de reabrir', r3 === 'fora' ? true : r3);
  await page.evaluate(async () => { await cenNota('x', 'custa caro com link'); });
  const r3b = await page.evaluate(async () => { await cenCarregar(); return CEN_CFG.x.nota; });
  ok('a anotação ficou', r3b === 'custa caro com link' ? true : r3b);
  const r3c = await page.evaluate(async () => (await dbGetAll('config')).filter(x => x.chave === 'central_redes').length);
  ok('um único registro de configuração (não duplica)', r3c === 1 ? true : r3c);

  console.log('\n4) comando de agendar');
  await abrir();
  await page.evaluate(() => {
    document.getElementById('cen-arq').value = 'C:\\JeV\\videos\\teste.mp4';
    document.getElementById('cen-leg').value = 'Oferta do dia #achadinhos';
    document.getElementById('cen-modo').value = 'agendar';
    document.getElementById('cen-quando').value = '2026-12-01T19:30';
    cenMontar();
  });
  const c4 = await page.evaluate(() => document.getElementById('cen-cmd').textContent);
  ok('comando completo',
     c4 === ".\\postar.bat agendar 'C:\\JeV\\videos\\teste.mp4' --legenda 'Oferta do dia #achadinhos' --redes instagram,tiktok --quando '2026-12-01 19:30'"
       ? true : c4);

  console.log('\n5) legenda perigosa não escapa do texto');
  await page.evaluate(() => {
    document.getElementById('cen-leg').value = "Cuidado: 'aspas' $(Remove-Item x) `tick; calc.exe\nsegunda linha";
    cenMontar();
  });
  const c5 = await page.evaluate(() => document.getElementById('cen-cmd').textContent);
  ok('aspa simples dobrada', c5.includes("''aspas''") ? true : c5);
  ok('quebra de linha virou espaço', !/\n/.test(c5) ? true : c5);
  const m5 = c5.match(/--legenda ('(?:[^']|'')*')/);
  ok('a legenda inteira cabe em UM texto entre aspas simples',
     m5 && m5[1].includes('$(Remove-Item x)') && m5[1].includes('calc.exe') ? true : c5);

  console.log('\n6) postar agora');
  await page.evaluate(() => { document.getElementById('cen-modo').value = 'agora'; cenMontar(); });
  const c6 = await page.evaluate(() => ({ cmd: document.getElementById('cen-cmd').textContent, aviso: document.getElementById('cen-aviso').innerText }));
  ok('sem --quando', !c6.cmd.includes('--quando') && c6.cmd.includes(' agora ') ? true : c6.cmd);
  ok('aviso de que publica de verdade', /publica de verdade/i.test(c6.aviso) ? true : c6.aviso);

  console.log('\n7) avisos de preenchimento');
  await page.evaluate(() => {
    document.getElementById('cen-modo').value = 'agendar';
    document.getElementById('cen-arq').value = 'C:\\JeV\\videos\\foto.png';
    document.getElementById('cen-quando').value = '';
    document.getElementById('cen-r-instagram').checked = false;
    document.getElementById('cen-r-tiktok').checked = false;
    cenMontar();
  });
  const a7 = await page.evaluate(() => document.getElementById('cen-aviso').innerText);
  ok('avisa que não é mp4', /mp4/i.test(a7) ? true : a7);
  ok('avisa que falta rede', /pelo menos uma rede/i.test(a7) ? true : a7);
  ok('avisa que falta data', /data e a hora/i.test(a7) ? true : a7);

  console.log('\n8) pasta vigiada e cópia');
  await page.evaluate(() => { document.getElementById('cen-pasta').value = "C:\\JeV\\vídeos d'ouro"; cenMontarPasta(); });
  const c8 = await page.evaluate(() => document.getElementById('cen-cmd2').textContent);
  ok('comando vigiar com aspa dobrada', c8 === ".\\postar.bat vigiar 'C:\\JeV\\vídeos d''ouro'" ? true : c8);
  await page.evaluate(async () => { cenCopiar('cen-cmd2'); await new Promise(r => setTimeout(r, 200)); });
  const cop = await page.evaluate(() => window.__copiado.slice());
  ok('copiou o comando', cop.length === 1 && cop[0].startsWith('.\\postar.bat vigiar') ? true : cop);
  ok('nada foi aberto nem publicado', (await page.evaluate(() => window.__abertas.length)) === 0 ? true : 'abriu aba');

  console.log('\n9) telas antigas de Mídias continuam abrindo');
  for (const aba of ['canais', 'pub', 'plat', 'videos', 'des']) {
    const r = await page.evaluate(async (a) => {
      try { await midStab(a); await new Promise(r => setTimeout(r, 500)); return document.getElementById('mid-body').innerHTML.length; }
      catch (e) { return 'erro: ' + e.message; }
    }, aba);
    ok('aba ' + aba + ' renderiza', typeof r === 'number' && r > 50 ? true : r);
  }
  const barra = await page.evaluate(async () => { midStab('auto'); await new Promise(r => setTimeout(r, 700)); return [...document.querySelectorAll('#midia-root .chip')].map(e => e.innerText).join('|'); });
  ok('a aba "Publicar nas redes" está na barra do canal (Mídia novo)', /Publicar nas redes/.test(barra) ? true : barra);
  const cc = await page.evaluate(async () => { try { await midStab('ccan'); await new Promise(r => setTimeout(r, 500)); return MID_TAB; } catch (e) { return 'erro ' + e.message; } });
  ok('o botão para a Central de Canais leva à aba dela', cc === 'ccan' ? true : cc);

  console.log('\n10) sem erro de script');
  ok('nenhum erro de página', erros.length === 0 ? true : erros);

  await b.close();
  console.log('\n' + (falhas ? falhas + ' FALHA(S)' : 'TUDO CERTO'));
  process.exit(falhas ? 1 : 0);
})();

/* Mídias > Cenas 3D (Blender): abre, guarda o que foi feito, monta o pedido e o comando, e não executa nada. */
const { chromium } = require('playwright');
let falhas = 0; const erros = [];
const ok = (t, v) => { if (v === true) { console.log('  OK    ' + t); return; } falhas++; console.log(' FALHA  ' + t + '  → ' + JSON.stringify(v).slice(0, 300)); };
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const page = await b.newPage(); page.on('pageerror', e => erros.push(String(e.message)));
  await page.goto('file://' + __dirname + '/jev_empreendimentos.html'); await page.waitForTimeout(2500);
  await page.evaluate(() => { window.__ab = []; window.open = u => { window.__ab.push(u); return {closed:false}; }; window.__cp = []; if (!navigator.clipboard) navigator.clipboard = {}; navigator.clipboard.writeText = async t => { window.__cp.push(t); }; });
  const abrir = () => page.evaluate(async () => { go('midia'); await new Promise(r => setTimeout(r, 400)); await midStab('c3d'); await new Promise(r => setTimeout(r, 600)); });
  await abrir();
  ok('mostra os 9 passos', await page.evaluate(() => document.querySelectorAll('#mid-body input[type=checkbox]').length === 9));
  ok('chip da aba no menu', await page.evaluate(() => /Cenas 3D/.test(document.getElementById('midia-root').innerText)));
  await page.evaluate(() => c3Marca('req', true)); await page.waitForTimeout(200);
  await abrir();
  ok('passo marcado continua depois de reabrir', await page.evaluate(() => document.querySelector('#mid-body input[type=checkbox]').checked === true));
  const p = await page.evaluate(() => { c3Campo('ambiente', 'cidade abandonada'); c3Campo('pasta', 'C:\\3d\\obj'); c3Campo('formato', 'v'); return c3Pedido(); });
  ok('pedido leva ambiente, pasta, Eevee e vertical', /cidade abandonada/.test(p) && /C:\\3d\\obj/.test(p) && /Eevee/.test(p) && /1080x1920/.test(p));
  ok('pedido manda salvar o .blend e mostrar plano antes', /salve o \.blend/.test(p) && /plano curto/.test(p));
  const c = await page.evaluate(() => { document.getElementById('c3-vid').value = "v'ideo"; document.getElementById('c3-arq').value = 'seg/b01.mp4'; document.getElementById('c3-mp4').value = 'C:\\x\\a.mp4'; return c3Comando(); });
  ok('comando escapa aspa simples', /baixar-midia 'v''ideo' 'seg\/b01\.mp4' 'C:\\x\\a\.mp4'/.test(c));
  ok('comando usa o canal.bat do Canal Dark', /^\.\\canal\.bat --canal meu-canal baixar-midia/.test(c));
  await page.evaluate(() => c3Copia(c3Pedido())); await page.waitForTimeout(150);
  ok('copiar só copia texto', await page.evaluate(() => window.__cp.length === 1 && window.__ab.length === 0));
  ok('telas antigas ainda abrem (pia, videos, auto)', await page.evaluate(async () => { for (const t of ['pia','videos','auto']) { await midStab(t); await new Promise(r => setTimeout(r, 500)); if (!document.getElementById('mid-body').innerHTML.length) return t; } return true; }));
  ok('sem erro de script', erros.length === 0 ? true : erros);
  await b.close(); console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTUDO CERTO'); process.exit(falhas ? 1 : 0);
})();

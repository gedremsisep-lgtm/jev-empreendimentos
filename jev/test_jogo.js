/* =========================================================================
   test_jogo.js — Jogo · JeVórtice (módulo + jogo de navegador)
     node test_jogo.js
   Abre o JeV montado, entra no módulo, passa por todas as abas, mexe no
   roadmap e na receita, e joga: escolhe a criatura, anda, luta, captura,
   entra no Refúgio, faz selo, vê anúncio (modo teste) e vence o chefe.
   ========================================================================= */
const { chromium } = require('playwright');
const path = require('path');
const html = path.join(__dirname, 'jev_empreendimentos.html');
let ok=0, fail=0; const t=(n,c,x)=>{ if(c){ok++;console.log('  ok   '+n);} else {fail++;console.log('  FALHA '+n+(x?' -> '+x:''));} };
(async()=>{
  const b = await chromium.launch();
  const pg = await b.newPage({viewport:{width:1400,height:900}});
  const errs=[]; pg.on('pageerror', e=>errs.push(e.message));
  await pg.goto('file://'+html);
  await pg.waitForFunction(()=>typeof db!=='undefined'&&db!==null,{timeout:30000});
  await pg.waitForTimeout(800);

  t('motor do jogo carregou', await pg.evaluate(()=>!!window.JVX && Object.keys(JVX.DADOS.ESPECIES).length>=15));
  t('card no painel inicial', await pg.evaluate(()=>{ go('hub'); return document.body.innerHTML.includes('JeVórtice'); }));
  await pg.evaluate(()=>go('jogo')); await pg.waitForTimeout(300);
  t('página do módulo abre', await pg.evaluate(()=>document.getElementById('pg-jogo').classList.contains('on') && document.getElementById('jogo-root').innerHTML.includes('Painel')));
  for (const a of ['painel','criaturas','ilhas','itens','roadmap','dinheiro']){
    await pg.evaluate(a=>jogoAba(a), a); await pg.waitForTimeout(120);
    t('aba '+a, await pg.evaluate(()=>!document.getElementById('jogo-root').innerHTML.includes('Não foi possível')));
  }
  await pg.evaluate(()=>jogoAba('criaturas'));
  t('fichas desenhadas', await pg.evaluate(()=>{ const c=document.querySelectorAll('canvas.jogo-ficha'); if(c.length<15) return false;
     const d=c[0].getContext('2d').getImageData(0,0,120,120).data; let n=0; for(let i=3;i<d.length;i+=4) if(d[i]) n++; return n>500; }));
  t('nenhum nome de outra franquia', await pg.evaluate(()=>!/pok[eé]mon|pikachu|naruto|goku|luffy|digimon|palworld|chakra|kamehameha/i.test(JSON.stringify(JVX.DADOS)+document.getElementById('jogo-root').innerText)));

  await pg.evaluate(()=>jogoAba('roadmap'));
  await pg.fill('#jogo-rt','Criatura nova de gelo'); await pg.evaluate(()=>jogoRoadAdd()); await pg.waitForTimeout(200);
  t('roadmap: item novo salvo em CFG.jogo', await pg.evaluate(()=>CFG.jogo.roadmap.some(r=>r.t==='Criatura nova de gelo')));
  await pg.evaluate(()=>jogoAba('dinheiro'));
  await pg.fill('#jogo-rvl','123.45'); await pg.evaluate(()=>jogoRecAdd()); await pg.waitForTimeout(200);
  t('dinheiro: receita registrada', await pg.evaluate(()=>CFG.jogo.receitas.length===1 && document.getElementById('jogo-root').innerText.includes('123,45')));

  // ---- jogar ----
  await pg.evaluate(()=>{ localStorage.removeItem('jevortice_jev_v1'); jogoAba('jogar'); }); await pg.waitForTimeout(400);
  t('tela inicial do jogo', await pg.evaluate(()=>document.getElementById('jogo-tela').innerText.includes('Escolha sua primeira criatura')));
  await pg.click('#jogo-tela >> text=Escolher'); await pg.waitForTimeout(200);
  const st = () => pg.evaluate(()=>JOGO_RODANDO.estado());
  let S = await st();
  t('começou com 1 criatura e 5 selos', S && S.equipe.length===1 && S.mochila.selo===5);
  const x0 = S.x; await pg.keyboard.down('ArrowRight'); await pg.waitForTimeout(400); await pg.keyboard.up('ArrowRight');
  t('herói anda com o teclado', (await st()).x > x0);
  // Refúgio: herói está do lado da casinha
  await pg.evaluate(()=>{ const s=JOGO_RODANDO.estado(); s.x=32*32+16; s.y=33*32+16; s.mochila.pedra=4; s.mochila.fibra=2; });
  await pg.keyboard.press('KeyE'); await pg.waitForTimeout(150);
  t('Refúgio abre', await pg.evaluate(()=>document.getElementById('jogo-tela').innerText.includes('Oficina')));
  await pg.click('#jogo-tela >> text=Fazer selo'); await pg.waitForTimeout(100);
  t('oficina faz selo', (await st()).mochila.selo===6);
  await pg.click('#jogo-tela >> text=Fechar');
  // loja + anúncio modo teste
  await pg.click('#jogo-tela >> text=Loja'); await pg.click('#jogo-tela >> text=Ver anúncio'); await pg.waitForTimeout(100);
  t('anúncio (modo teste) dá 3 selos', (await st()).mochila.selo===9);
  await pg.click('#jogo-tela >> text=Fechar');
  // luta e captura: põe um selvagem fraco colado no herói
  await pg.evaluate(()=>{ const s=JOGO_RODANDO.estado(); s.x=30*32; s.y=30*32; s.equipe[0].nv=10; s.equipe[0].hpA=999; });
  // chama a luta direto pelo caminho de colisão: andando até um selvagem é aleatório, então injetamos um no lugar
  await pg.evaluate(()=>{ const s=JOGO_RODANDO.estado(), w=JOGO_RODANDO.selvagens()[0]; w.nv=2; s.x=w.x+40; s.y=w.y; w.dx=w.dy=0; w.muda=1e15; });
  await pg.keyboard.down('ArrowLeft'); await pg.waitForTimeout(500); await pg.keyboard.up('ArrowLeft');
  const lutou = await pg.evaluate(()=>document.getElementById('jogo-tela').innerText.includes('Golpe'));
  t('encontra criatura selvagem andando', lutou);
  if (lutou){
    for (let k=0;k<25;k++){ const fim = await pg.evaluate(()=>document.getElementById('jogo-tela').innerText.includes('Continuar')); if (fim) break;
      const capt = await pg.evaluate(()=>{ const b=[...document.querySelectorAll('#jogo-tela .batalha button')].find(b=>b.textContent.startsWith('Selo')); return b && !b.disabled; });
      await pg.click(k>=1 && capt ? '#jogo-tela .batalha button:text-matches("^Selo")' : '#jogo-tela .batalha button:text-is("Golpe")'); await pg.waitForTimeout(900); }
    const txt = await pg.evaluate(()=>document.querySelector('#jogo-tela .batalha .log').textContent);
    t('luta termina (captura ou vitória)', /Laço feito|caiu|selo quebrou/.test(txt), txt);
    const cont = await pg.$('#jogo-tela >> text=Continuar'); if (cont) await cont.click();
  }
  // chefe
  await pg.evaluate(()=>{ const s=JOGO_RODANDO.estado(); s.x=32*32+16; s.y=11*32+16; s.equipe[0].nv=30; s.equipe[0].hpA=9999; });
  await pg.keyboard.press('KeyE'); await pg.waitForTimeout(150);
  t('chefe aceita o desafio', await pg.evaluate(()=>document.getElementById('jogo-tela').innerText.includes('Tormentar')));
  for (let k=0;k<20;k++){ if (await pg.evaluate(()=>document.getElementById('jogo-tela').innerText.includes('Continuar'))) break; await pg.click('#jogo-tela .batalha button:text-is("Golpe")'); await pg.waitForTimeout(900); }
  t('vence o chefe e ganha gemas', await pg.evaluate(()=>JOGO_RODANDO.estado().chefe===true && JOGO_RODANDO.estado().mochila.gema>=10));
  // sair do módulo para o jogo
  await pg.evaluate(()=>go('hub')); await pg.waitForTimeout(100);
  t('jogo para ao sair da página', await pg.evaluate(()=>JOGO_RODANDO===null));
  t('salvou o progresso', await pg.evaluate(()=>{ const s=JSON.parse(localStorage.getItem('jevortice_jev_v1')); return s && s.chefe===true; }));
  t('sem erro de página', errs.length===0, errs.join(' | '));
  await b.close();
  console.log(`\n${ok} ok, ${fail} falha(s)`); process.exit(fail?1:0);
})();

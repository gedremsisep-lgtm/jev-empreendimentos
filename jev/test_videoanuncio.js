/* =========================================================================
   test_videoanuncio.js — Produtos → Vídeos de anúncio
   O caminho inteiro: escolhas, kit, passo a passo, personagem, perfil,
   plano, vídeo do dia em 1 clique, destinos (Shopee, Mercado Livre, Amazon,
   TikTok Shop, venda direta), aprovar e postar, lote e piloto automático.
     node test_videoanuncio.js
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
  await pg.evaluate(async()=>{
    await dbAdd('programas',{produto:'Percarbonato Puro Tira Manchas Roupas Brancas',plataforma:'Shopee',url:'https://s.shopee.com.br/abc',comissao:9,preco:16.49,nicho:'Casa',beneficio:'Tira mancha de roupa branca e colorida sem esfregar',ativo:true});
    await dbAdd('programas',{produto:'Protetor Solar Facial FPS 70 Toque Seco',plataforma:'Mercado Livre',url:'',comissao:8,preco:56,nicho:'Beleza',beneficio:'',ativo:true});
    await dbAdd('produtos',{nome:'Chaveiro 3D Personalizado',tipo:'Produto 3D',cat:'Outros',preco:25,custo:6,taxaPerc:10,ativo:true});
  });
  await pg.evaluate(()=>go('produtos')); await pg.waitForTimeout(800);
  t('aba aparece em Produtos', await pg.locator('button.tab:has-text("Vídeos de anúncio")').count()===1);
  await pg.click('button.tab:has-text("Vídeos de anúncio")'); await pg.waitForTimeout(600);
  t('escolhas aparecem', await pg.locator('text=Quem aparece').count()>0);
  t('8 estilos', await pg.evaluate(()=>VA_ESTILOS.length)===8);
  await pg.screenshot({path:'/tmp/va-1-escolhas.png'});
  // produtos
  await pg.evaluate(()=>vaIr('produtos')); await pg.waitForTimeout(500);
  t('vitrine lista 3 produtos', await pg.locator('button:has-text("Gerar vídeo")').count()===3);
  await pg.screenshot({path:'/tmp/va-2-produtos.png'});
  await pg.evaluate(()=>vaSet('preco',50)); await pg.waitForTimeout(300);
  t('filtro de preço', await pg.locator('button:has-text("Gerar vídeo")').count()===2);
  await pg.evaluate(()=>vaSet('preco',0));
  await pg.locator('button:has-text("Gerar vídeo")').first().click(); await pg.waitForTimeout(500);
  await pg.evaluate(()=>vaSet('estilo','hook'));
  await pg.click('button:has-text("Gerar meu kit")'); await pg.waitForTimeout(800);
  const k = await pg.evaluate(()=>vaKit());
  t('kit criado', !!k);
  t('kit tem gancho/fala/prompts', k && k.gancho && k.fala && k.imagem.includes('reference photo') && k.video.includes('Brazilian Portuguese'), JSON.stringify(k&&{g:k.gancho,f:k.fala}));
  t('legenda certa para o destino', k && (k.destino==='proprio' ? !k.hashtags.includes('#publi') : (/afiliado/i.test(k.legenda) && k.hashtags.includes('#publi'))), k&&k.legenda);
  t('kit salvo no CFG', await pg.evaluate(async()=>{ const c=(await dbGetAll('config'))[0]; return c && c.va && c.va.kits.length===1; }));
  await pg.screenshot({path:'/tmp/va-3-passo1.png', fullPage:false});
  await pg.click('button:has-text("Salvei, usar esta imagem")'); await pg.waitForTimeout(400);
  t('passo 2 travado sem conferir', await pg.locator('button:has-text("Sim, a imagem está pronta")').isDisabled());
  for (let i=0;i<5;i++){ await pg.evaluate(i=>vaConfere(i,true), i); await pg.waitForTimeout(150); }
  t('passo 2 libera', !(await pg.locator('button:has-text("Sim, a imagem está pronta")').isDisabled()));
  await pg.click('button:has-text("Sim, a imagem está pronta")'); await pg.waitForTimeout(400);
  const g1 = await pg.evaluate(()=>vaKit().gancho);
  await pg.click('button:has-text("Quero outro gancho")'); await pg.waitForTimeout(500);
  const k2 = await pg.evaluate(()=>vaKit());
  t('outro gancho troca e refaz o texto do vídeo', k2.gancho!==g1 && k2.video.includes(k2.fala));
  await pg.screenshot({path:'/tmp/va-4-passo3.png'});
  await pg.click('button:has-text("Já fiz o vídeo")'); await pg.waitForTimeout(400);
  await pg.click('button:has-text("Postei este vídeo")'); await pg.waitForTimeout(400);
  t('postado marca sequência', await pg.evaluate(()=>vaDados().ativos.length===1 && vaSequencia(vaDados().ativos)===1));
  await pg.screenshot({path:'/tmp/va-5-passo4.png'});
  // personagem
  await pg.evaluate(()=>vaIr('pers')); await pg.waitForTimeout(300);
  await pg.click('button:has-text("Ver a pessoa")'); await pg.waitForTimeout(300);
  await pg.click('button:has-text("Salvar personagem")'); await pg.waitForTimeout(400);
  t('personagem salvo', await pg.evaluate(()=>vaDados().personagens.length===1));
  await pg.screenshot({path:'/tmp/va-6-personagem.png'});
  const pid = await pg.evaluate(()=>vaDados().personagens[0].id);
  await pg.evaluate(pid=>{ VA.quem='pessoa'; VA.persId=pid; VA.kitId=null; VA.aba='gerar'; }, pid);
  await pg.evaluate(()=>vaGerarKit()); await pg.waitForTimeout(500);
  t('kit usa o personagem salvo', await pg.evaluate(()=>{ const k=vaKit(); const p=vaDados().personagens[0]; return k.video.includes(p.en) && k.persNome===p.nome; }));
  // perfil
  await pg.evaluate(()=>vaIr('perfil')); await pg.waitForTimeout(300);
  await pg.click('button:has-text("Montar meu perfil")'); await pg.waitForTimeout(400);
  t('perfil montado', await pg.evaluate(()=>{ const p=vaDados().perfil; return p && p.arrobas.length===5 && p.bio.includes('afiliado'); }));
  await pg.screenshot({path:'/tmp/va-7-perfil.png'});
  // plano
  await pg.evaluate(()=>vaIr('plano')); await pg.waitForTimeout(300);
  await pg.click('button:has-text("Começar hoje")'); await pg.waitForTimeout(400);
  t('plano começa no dia 1', await pg.locator('text=Dia 1 · hoje').count()===1);
  await pg.click('button:has-text("Fazer o vídeo de hoje")'); await pg.waitForTimeout(600);
  t('vídeo do dia vira kit do plano', await pg.evaluate(()=>vaKit().planoDia===1));
  await pg.screenshot({path:'/tmp/va-8-plano-kit.png'});
  // todos os estilos x quem geram sem erro
  const comb = await pg.evaluate(async()=>{ const ps=await vaProdutos(); let n=0; for(const e of VA_ESTILOS) for(const q of VA_QUEM){ const r=vaMontarKit(ps[0],{quem:q.id,persId:'aleatorio',estilo:e.id,dur:10,detalhe:'na cozinha'},3); if(r.video&&r.imagem&&r.frase) n++; } return n; });
  t('32 combinações estilo × quem', comb===32, comb);
  await pg.evaluate(()=>vaIr('kits')); await pg.waitForTimeout(300);
  t('meus kits lista', await pg.locator('text=Meus kits (').count()===1);
  t('sem erro de página', errs.length===0, errs.join(' | '));

  console.log('\n— versão 2: automático e plataformas —');
  await pg.evaluate(async()=>{ await dbAdd('programas',{produto:'Fone Bluetooth Gamer XYZ',plataforma:'Amazon',url:'https://www.amazon.com.br/dp/B0ABCDEF12',comissao:4,preco:120,nicho:'Tecnologia',ativo:true});
    CFG.afiliado = Object.assign({}, CFG.afiliado||{}, {amazon:'jevteste-20'}); await cfgSalvar();
    await dbAdd('canais',{nome:'TikTok achados',plataforma:'TikTok',finalidade:'afiliado'}); });
  await pg.evaluate(()=>{ VA.kitId=null; VA.ajustar=false; vaIr('gerar'); }); await pg.waitForTimeout(500);
  t('card Vídeo do dia', await pg.locator('text=Vídeo do dia · 1 clique').count()===1);
  t('escolhas recolhidas', await pg.locator('text=Ajustar as escolhas').count()===1);
  await pg.screenshot({path:'/tmp/va-9-dodia.png'});
  await pg.click('button:has-text("Fazer o vídeo de hoje")'); await pg.waitForTimeout(700);
  const kd = await pg.evaluate(()=>({k:vaKit(), pid:vaDados().personagens[0].id}));
  t('1 clique gera kit com personagem padrão', kd.k && kd.k.persId===kd.pid && kd.k.destino, kd.k && kd.k.destino);
  // destinos
  const amz = await pg.evaluate(async()=>{ const ps=await vaProdutos(); const p=ps.find(x=>/Fone/.test(x.nome)); return {d:vaDestinoPadrao(p), l:vaLinkFinal(p,'amazon')}; });
  t('produto Amazon vai para destino amazon', amz.d==='amazon');
  t('link Amazon montado com a tag', amz.l==='https://www.amazon.com.br/dp/B0ABCDEF12?tag=jevteste-20', amz.l);
  await pg.evaluate(()=>vaTrocarDestino('tiktok')); await pg.waitForTimeout(400);
  const kt = await pg.evaluate(()=>vaKit());
  t('TikTok Shop: fala chama pro carrinho', /carrinho/.test(kt.fala) && kt.hashtags.includes('#tiktokshop'), kt.fala);
  await pg.evaluate(()=>vaPasso(4)); await pg.waitForTimeout(500); t('TikTok Shop: rótulos de IA aparecem no passo 4', await pg.evaluate(()=>document.body.innerText.includes('Conteúdo gerado por IA')));
  await pg.evaluate(()=>vaTrocarDestino('ml')); await pg.waitForTimeout(300);
  t('Mercado Livre: legenda com aviso de publicidade', await pg.evaluate(()=>/Publicidade|afiliado/i.test(vaKit().legenda) && /bio/.test(vaKit().legenda)));
  await pg.evaluate(()=>vaTrocarDestino('proprio')); await pg.waitForTimeout(300);
  t('Venda direta: sem #publi', await pg.evaluate(()=>!vaKit().hashtags.includes('#publi')));
  await pg.screenshot({path:'/tmp/va-10-passo4-destino.png'});
  // aprovar e postar
  const post = await pg.evaluate(async()=>{ const k=vaKit(); k.videoPath='C:\\JeV\\teste\\video.mp4'; k.destino='tiktok'; await vaSalvar(); await vaPostar(); return {canal:POST.canalId, leg:POST.legenda, vid:POST.video&&POST.video.caminho}; });
  t('Aprovar e postar abre o publicador no canal TikTok com vídeo e legenda', post.canal && post.vid && /carrinho|aqui embaixo|bio|direct/.test(post.leg), JSON.stringify(post));
  await pg.evaluate(()=>{ try{closeModal('mk-form')}catch(e){} });
  // lote
  await pg.evaluate(()=>{ VA.kitId=null; vaIr('plano'); }); await pg.waitForTimeout(400);
  const antes = await pg.evaluate(()=>vaDados().kits.length);
  await pg.click('button:has-text("Preparar os próximos 7 dias")'); await pg.waitForTimeout(900);
  const depois = await pg.evaluate(()=>({n:vaDados().kits.length, lote:vaLoteKits().length, dias:vaLoteKits().map(k=>k.planoDia).sort((a,b)=>a-b).join(',')}));
  t('lote cria 7 kits', depois.lote===7 && depois.n===antes+7, JSON.stringify(depois));
  await pg.click('button:has-text("Preparar os próximos 7 dias")'); await pg.waitForTimeout(600);
  t('lote não duplica', await pg.evaluate(()=>vaLoteKits().length)===7);
  await pg.screenshot({path:'/tmp/va-11-lote.png', fullPage:true});
  // piloto
  const pil = await pg.evaluate(async()=>{ const P=vaPiloto(); P.ligado=true; P.hora='00:00'; P.ultimo=null; await vaSalvar(); const n0=vaDados().kits.length; await vaPilotoChecar(); const n1=vaDados().kits.length; await vaPilotoChecar(); const n2=vaDados().kits.length; return {n0,n1,n2,auto:vaDados().kits[0].auto}; });
  t('piloto monta 1 kit por dia e não repete', pil.n1===pil.n0+1 && pil.n2===pil.n1 && pil.auto, JSON.stringify(pil));
  await pg.evaluate(()=>{ VA.kitId=null; vaIr('gerar'); }); await pg.waitForTimeout(400);
  t('fila Para aprovar aparece', await pg.locator('text=Para aprovar (').count()===1);
  t('sem erro de página (v2)', errs.length===0, errs.join(' | '));
  console.log('\n'+ok+' ok, '+fail+' falhas'); await b.close(); process.exit(fail?1:0);
})();

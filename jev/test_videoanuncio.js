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
  t('abre nas Contas, com as ferramentas manuais guardadas', await pg.locator('text=Minhas contas nas redes').count()===1 && await pg.locator('.chip:has-text("Gerar vídeo")').count()===0);
  await pg.click('.chip:has-text("Mais ferramentas")'); await pg.waitForTimeout(300);
  await pg.evaluate(()=>vaIr('gerar')); await pg.waitForTimeout(600);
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
  // contas e postagem (com um aplicativo de mentira no lugar do Windows)
  await pg.evaluate(()=>{ window.__pub=[]; window.__chave=null; window.JeVDesktop = Object.assign(window.JeVDesktop||{}, {
    hgEstado: async()=> window.__chave ? {ok:true,temChave:true,pronto:true,chave:'ab12'} : {ok:true,temChave:false,recado:'Nenhuma chave do Higgsfield está configurada neste computador.'},
    hgGuardarChave: async(i,s)=>{ window.__chave={i,s}; return {ok:true}; },
    hgEsquecerChave: async()=>{ window.__chave=null; return true; },
    pubEntrar: async(d)=>{ window.__entrou=d; return {ok:true}; },
    pubContaEstado: async(d)=>({ok:true, logado: d.conta!==window.__semLogin}),
    pubContaSair: async()=>true,
    pubPublicar: async(d)=>{ window.__pub.push(d); return {ok:true, anexou:true, escreveu:true, publicou:true}; },
    avisar: ()=>{}, ehAplicativo:true }); VA._hgEstEm=0; VA.hgEst=null; vaDados().motor='higgsfield'; });
  await pg.evaluate(()=>vaIr('contas')); await pg.waitForTimeout(700);
  t('aba Contas e postagem aparece', await pg.locator('text=Minhas contas nas redes').count()===1);
  t('sem chave: mostra o campo para colar a chave', await pg.locator('#va-hg-id').count()===1);
  await pg.fill('#va-hg-id','ID123'); await pg.fill('#va-hg-seg','SEG456');
  await pg.click('button:has-text("Guardar a chave")'); await pg.waitForTimeout(600);
  t('guardar a chave chama o aplicativo e mostra funcionando', await pg.evaluate(()=>window.__chave&&window.__chave.i==='ID123') && await pg.locator('text=Chave funcionando').count()===1);
  await pg.selectOption('#va-ct-rede','tt'); await pg.fill('#va-ct-nome','@achadinhos'); await pg.click('button:has-text("Adicionar conta")'); await pg.waitForTimeout(500);
  await pg.selectOption('#va-ct-rede','ig'); await pg.fill('#va-ct-nome','@casa.ig'); await pg.click('button:has-text("Adicionar conta")'); await pg.waitForTimeout(500);
  t('duas contas na lista', await pg.evaluate(()=>vaDados().contas.length)===2);
  await pg.click('td button:has(.ti-login) >> nth=0'); await pg.waitForTimeout(300);
  t('Entrar abre a janela da rede na sessão daquela conta', await pg.evaluate(()=>window.__entrou && window.__entrou.plataforma==='tt' && !!window.__entrou.conta));
  await pg.screenshot({path:'/tmp/va-12-contas.png', fullPage:true});
  // postar sozinho: kit da TikTok Shop só vai para o TikTok
  const ps = await pg.evaluate(async()=>{ const k=vaDados().kits.find(x=>!x.postadoEm) || vaDados().kits[0]; k.postadoEm=null; k.posts=[]; k.videoPath='C:\\JeV\\teste\\v.mp4'; k.destino='tiktok'; VA.kitId=k.id; await vaSalvar(); const r=await vaPostarNasContas(k); return {r, pub:window.__pub.map(x=>x.plataforma+':'+x.autoPublicar), post:k.postadoEm, posts:k.posts.length}; });
  t('postar sozinho: só a conta do TikTok recebe, com autoPublicar', ps.r.ok && ps.pub.join()==='tt:true' && ps.post && ps.posts===1, JSON.stringify(ps));
  const ps2 = await pg.evaluate(async()=>{ window.__pub=[]; const k=vaKit(); k.postadoEm=null; k.destino='shopee'; window.__semLogin=vaDados().contas[1].id; const r=await vaPostarNasContas(k); return {r, pub:window.__pub.map(x=>x.plataforma)}; });
  t('conta sem login é pulada e avisada', ps2.pub.join()==='tt' && /falta entrar/.test(ps2.r.resumo), JSON.stringify(ps2));
  const lim = await pg.evaluate(async()=>{ window.__pub=[]; const d=vaDados(); d.postAuto.porDia=2; const k=vaKit(); k.postadoEm=null; const r=await vaPostarNasContas(k); return {r, n:window.__pub.length}; });
  t('respeita o limite por dia', lim.n===0 && !lim.r.ok, JSON.stringify(lim));
  await pg.evaluate(()=>{ vaDados().postAuto.porDia=5; window.__semLogin=null; vaAbrirKit(vaKit().id, 4); }); await pg.waitForTimeout(600);
  t('passo 4 mostra Aprovar e postar sozinho', await pg.locator('button:has-text("Aprovar e postar sozinho")').count()===1);
  t('passo 4 mostra onde foi postado', await pg.locator('text=Onde este vídeo foi postado').count()===1);
  await pg.screenshot({path:'/tmp/va-13-passo4-auto.png', fullPage:true});
  // piloto + postagem sozinha
  const pa = await pg.evaluate(async()=>{ window.__pub=[]; window.JeVDesktop.hgOrcar=async()=>({ok:true,orcamento:{creditos:10,usd:0.5},teto:5,passouDoTeto:false,qualidade:'barato'}); window.JeVDesktop.hgGerar=async()=>({ok:true,arquivos:[{caminho:'C:\\JeV\\v2.mp4'}],recado:'ok'}); const d=vaDados(); d.postAuto.ligado=true; const P=vaPiloto(); P.ligado=true; P.video=true; P.tetoDiaUsd=3; P.hora='00:00'; P.ultimo=null; d.contas.forEach(c=>c.auto=true); await vaSalvar(); await vaPilotoChecar(); const k=vaDados().kits.find(x=>x.auto&&x.videoPath==='C:\\JeV\\v2.mp4'); return {pub:window.__pub.length, kit:!!k, posted:k&&k.postadoEm}; });
  t('piloto faz o vídeo e posta sozinho quando ligado', pa.kit && pa.pub>=1 && pa.posted, JSON.stringify(pa));
  // produtos do dia na entrada de Produtos
  await pg.evaluate(async()=>{ for(let i=0;i<14;i++) await dbAdd('programas',{produto:'Produto teste '+i,plataforma:i%2?'Shopee':'Mercado Livre',url:'https://x/'+i,comissao:5+i,preco:50+i,ativo:true}); vaDados().doDia=null; VA_DD.custo={usd:0.4,creditos:8}; VA_DD.custoEm=Date.now(); window.JeVDesktop.mlEstado=async()=>({conectado:false}); });
  await pg.evaluate(()=>{ PRD_TAB['produtos']='cat'; go('produtos'); }); await pg.waitForTimeout(1200);
  t('Produtos do dia aparece no Catálogo', await pg.locator('text=Produtos do dia · 10 sugestões').count()===1);
  t('10 botões Publicar com a loja e o custo', await pg.locator('button:has-text("Publicar ·")').count()===10 && await pg.locator('button:has-text("Publicar · Mercado Livre")').count()>0 && await pg.locator('button:has-text("US$ 0,4")').count()>0);
  const mesma = await pg.evaluate(async()=>{ const a=(await vaDoDiaLista(false)).map(p=>p.key).join(); const b=(await vaDoDiaLista(false)).map(p=>p.key).join(); return a===b; });
  t('a lista do dia não muda no mesmo dia', mesma);
  await pg.screenshot({path:'/tmp/va-14-dodia.png'});
  const um = await pg.evaluate(async()=>{ window.__pub=[]; const d=vaDados(); d.postAuto.porDia=50; d.contas.forEach(c=>c.auto=true); window.__semLogin=null; const k0=(await vaDoDiaLista(false)).find(p=>p.plataforma==='Shopee'); await vaPublicarDoDia(k0.key); const k=d.kits.find(x=>x.prodKey===k0.key&&x.doDia); return {pub:window.__pub.map(x=>x.plataforma), destino:k&&k.destino, video:k&&k.videoPath, posted:k&&k.postadoEm, st:VA_DD.estado[k0.key]}; });
  t('um clique: roteiro + vídeo + postagem (Shopee vai para TikTok e Instagram)', um.destino==='shopee' && um.video && um.posted && um.pub.includes('tt') && um.pub.includes('ig'), JSON.stringify(um));
  await pg.waitForTimeout(500);
  t('linha mostra postado', await pg.locator('[data-va-dodia] >> text=postado').count()>=1);
  const caro = await pg.evaluate(async()=>{ window.JeVDesktop.hgOrcar=async()=>({ok:true,orcamento:{creditos:500,usd:9},teto:5,passouDoTeto:true,qualidade:'barato'}); let gerou=false; window.JeVDesktop.hgGerar=async()=>{gerou=true;return {ok:true,arquivos:[{caminho:'x.mp4'}]}}; const p=(await vaDoDiaLista(false)).find(x=>!vaDados().kits.some(k=>k.prodKey===x.key&&k.doDia)); await vaPublicarDoDia(p.key); return {gerou, st:VA_DD.estado[p.key]}; });
  t('acima do teto: pergunta antes de gastar', !caro.gerou && /acima do seu teto/.test(caro.st.recado) && await pg.locator('text=Fazer o vídeo mesmo assim?').count()===1, JSON.stringify(caro));
  await pg.evaluate(()=>{ try{closeModal('mk-form')}catch(e){} });
  t('sem erro de página (v2)', errs.length===0, errs.join(' | '));

  // lojas de afiliado e Kwai só pelo celular (1.0.56)
  await pg.evaluate(()=>vaIr('lojas')); await pg.waitForTimeout(500);
  t('aba Lojas de afiliado aparece com 8 lojas', await pg.locator('#va-corpo tbody tr').count()===8);
  t('botão Cadastrar em cada loja', await pg.locator('#va-corpo button:has-text("Cadastrar")').count()===8);
  await pg.fill('#af-magalu','lojajev'); await pg.evaluate(()=>afilSalvarCodigos()); await pg.waitForTimeout(500);
  t('código do Magalu guardado sem apagar a tag da Amazon', await pg.evaluate(()=>CFG.afiliado.magalu==='lojajev' && CFG.afiliado.amazon==='jevteste-20'));
  t('Magalu aparece como cadastrado', await pg.locator('#va-corpo tr:has-text("Parceiro Magalu") >> text=cadastrado').count()===1);
  await pg.screenshot({path:'/tmp/va-20-lojas.png', fullPage:true});
  t('novos destinos no Gerar vídeo', await pg.evaluate(()=>['magalu','aliexpress','shein','temu'].every(id=>VA_DESTINOS.some(d=>d.id===id))));
  t('Magalu vira destino pela plataforma', await pg.evaluate(()=>vaDestinoPadrao({origem:'afiliado',plataforma:'Magalu'})==='magalu'));
  const kw = await pg.evaluate(async()=>{ const d=vaDados(); d.contas.push({id:'ckw',rede:'kwai',nome:'kwai teste',auto:true}); await vaSalvar(); const k=vaKit()||{destino:'proprio'}; return { auto: vaContasAuto().some(c=>c.id==='ckw'), para: vaContasPara({destino:'proprio'}).some(c=>c.id==='ckw') }; });
  t('Kwai fora da postagem sozinha', !kw.auto && !kw.para, JSON.stringify(kw));
  await pg.evaluate(()=>vaIr('contas')); await pg.waitForTimeout(600);
  t('Kwai mostra "só pelo celular"', await pg.locator('#va-corpo >> text=só pelo celular').count()>=1);

  // 1.0.57: Produzir / Assistir / Publicar, sem passo a passo; detalhe da conta
  await pg.evaluate(()=>{ vaDados().motor='higgsfield'; VA_DD.estado={}; closeModal('mk-conf'); window.JeVDesktop.hgOrcar=async()=>({ok:true,orcamento:{creditos:10,usd:0.5},teto:5,passouDoTeto:false,qualidade:'barato'}); }); await pg.evaluate(()=>prdStab(vaDoDiaUn(),'cat')); await pg.waitForTimeout(800);
  t('linha tem Produzir e Publicar, sem o olho', await pg.locator('[data-va-dodia] button:has-text("Produzir")').count()>=1 && await pg.locator('[data-va-dodia] .ti-eye').count()===0);
  const pz = await pg.evaluate(async()=>{ window.__pub=[]; const lista=await vaDoDiaLista(false); const alvo=lista.find(p=>!vaDoDiaKit(p.key)); window.JeVDesktop.hgGerar=async()=>({ok:true,arquivos:[{caminho:'C:\\JeV\\v3.mp4'}],recado:'ok'}); const k=await vaProduzirDoDia(alvo.key); return {video:k&&k.videoPath, pub:window.__pub.length, modal:document.getElementById('mk-form').classList.contains('on'), key:alvo.key}; });
  t('Produzir faz o vídeo, não posta e abre o vídeo para assistir', pz.video==='C:\\JeV\\v3.mp4' && pz.pub===0 && pz.modal, JSON.stringify(pz));
  await pg.evaluate(()=>closeModal('mk-form')); await pg.evaluate(()=>vaDoDiaRedesenhar()); await pg.waitForTimeout(600);
  await pg.locator('[data-va-dodia]').screenshot({path:'/tmp/va-30-dodia.png'});
  t('depois de produzir aparece Assistir', await pg.locator('[data-va-dodia] button:has-text("Assistir")').count()>=1);
  const er = await pg.evaluate(async()=>{ const lista=await vaDoDiaLista(false); const alvo=lista.find(p=>!vaDoDiaKit(p.key)); window.JeVDesktop.hgGerar=async()=>({ok:false,motivo:'O Higgsfield recusou a chave. (Invalid credentials)'}); await vaProduzirDoDia(alvo.key); return VA_DD.estado[alvo.key]; });
  t('chave recusada vira frase curta com o caminho', er && er.chave && /Cole a chave nova/.test(er.recado), JSON.stringify(er));
  await pg.evaluate(()=>{ prdStab(vaDoDiaUn(),'va'); }); await pg.waitForTimeout(400); await pg.evaluate(()=>vaIr('contas')); await pg.waitForTimeout(600);
  await pg.click('td button:has-text("Detalhes") >> nth=0'); await pg.waitForTimeout(400);
  await pg.screenshot({path:'/tmp/va-31-conta.png', fullPage:true});
  t('detalhe da conta mostra postados e a lista', await pg.locator('text=Últimos 7 dias').count()===1);

  // 1.0.58: a Shopee acha os produtos e já traz o link
  const shp = await pg.evaluate(async()=>{
    window.JeVDesktop.shEstado=async()=>({ok:true,temChave:true,valendo:true});
    window.JeVDesktop.shOfertas=async(o)=>({ok:true,itens:[{id:'9'+o.ordem,nome:'Mop Giratório '+o.ordem,preco:45,comissao:12,ganho:5.4,vendas:5000,nota:4.8,capa:'https://cf.shopee/img.jpg',url:'https://shopee.com.br/p-i.1.9',link:'https://s.shopee.com.br/abc'+o.ordem}]});
    await vaGarimpoDoDia(true);
    const f=(await dbGetAll('programas')).filter(x=>x.plataforma==='Shopee' && /Mop/.test(x.produto));
    const lista=await vaDoDiaLista(false);
    return { fichas:f.length, link:f[0]&&f[0].url, capa:f[0]&&f[0].capa, noTopo: (await vaProdutos()).some(p=>/Mop/.test(p.nome) && /s\.shopee/.test(p.link) && p.capa) };
  });
  t('Buscar produtos traz os da Shopee com o seu link e a foto', shp.fichas===2 && /s\.shopee/.test(shp.link) && !!shp.capa, JSON.stringify(shp));
  t('e entram nos produtos do vídeo, com link e foto', shp.noTopo, JSON.stringify(shp));
  await pg.evaluate(()=>{ VA.shEst=null; prdStab(vaDoDiaUn(),'va'); }); await pg.waitForTimeout(400); await pg.evaluate(()=>vaIr('lojas')); await pg.waitForTimeout(700);
  t('Lojas mostra a chave da Shopee funcionando', await pg.locator('text=Chave funcionando: os produtos da Shopee').count()===1);

  // 1.0.58: vídeo e imagens grátis, no computador (padrão)
  const gr = await pg.evaluate(async()=>{
    closeModal('mk-form'); await vaMotorMudar('gratis'); VA_DD.estado={};
    const J=window.JeVDesktop; const chamadas={hg:0,inst:0,img:null,criar:null};
    J.hgGerar=async()=>{chamadas.hg++; return {ok:false,motivo:'não devia'};};
    J.estEstado=async()=>({pronto:false}); J.estInstalar=async()=>{chamadas.inst++; return {ok:true};};
    J.estMidiaBaixar=async()=>({ok:true,arquivos:[{caminho:'C:\\JeV\\foto.jpg'}]});
    J.vaImagens=async(d)=>{chamadas.img=d; return {ok:true,pasta:'C:\\JeV\\anuncios\\x',arquivos:['feed_1x1','feed_4x5','story_9x16','facebook_1200x628','pinterest_2x3','amazon_branco'].map(p=>({caminho:'C:\\JeV\\anuncios\\x\\'+p+'.jpg',peca:p,uso:p}))};};
    J.estCriar=async(d)=>{chamadas.criar=d; return {ok:true,arquivos:[{caminho:'C:\\JeV\\v-vertical.mp4',formato:'9:16'},{caminho:'C:\\JeV\\v-horizontal.mp4',formato:'16:9'},{caminho:'C:\\JeV\\v-quadrado.mp4',formato:'1:1'}]};};
    const lista=await vaDoDiaLista(false); const alvo=lista.find(p=>!vaDoDiaKit(p.key));
    const k=await vaProduzirDoDia(alvo.key);
    return { video:k&&k.videoPath, videos:k&&(k.videos||[]).length, imgs:k&&(k.imagens||[]).length, hg:chamadas.hg, inst:chamadas.inst,
             fotoImg:chamadas.img&&chamadas.img.foto, primeiraCena:chamadas.criar&&chamadas.criar.arquivos[0], cenas:chamadas.criar&&chamadas.criar.roteiro.cenas.length,
             modalImgs:document.querySelectorAll('#mk-form img').length, modal:document.getElementById('mk-form').classList.contains('on') };
  });
  t('grátis: instala na 1ª vez, faz imagens e vídeo sem Higgsfield', gr.video==='C:\\JeV\\v-vertical.mp4' && gr.videos===3 && gr.imgs===6 && gr.hg===0 && gr.inst===1 && gr.fotoImg==='C:\\JeV\\foto.jpg', JSON.stringify(gr));
  t('grátis: a imagem do Stories abre o vídeo e o roteiro tem cenas', /story_9x16/.test(gr.primeiraCena||'') && gr.cenas>=2, JSON.stringify(gr));
  t('grátis: Assistir mostra as 6 imagens do anúncio', gr.modal && gr.modalImgs===6, JSON.stringify(gr));
  await pg.screenshot({path:'/tmp/va-40-gratis.png', fullPage:true});
  await pg.evaluate(()=>{ closeModal('mk-form'); prdStab(vaDoDiaUn(),'cat'); }); await pg.waitForTimeout(700);
  t('grátis: sem aviso de chave do Higgsfield na lista', await pg.locator('[data-va-dodia] >> text=falta a chave do Higgsfield').count()===0 && await pg.locator('[data-va-dodia] >> text=de graça').count()>=1);
  await pg.evaluate(()=>{ prdStab(vaDoDiaUn(),'va'); }); await pg.waitForTimeout(400); await pg.evaluate(()=>vaIr('contas')); await pg.waitForTimeout(600);
  t('Contas mostra a escolha Grátis / Higgsfield', await pg.locator('#va-corpo button:has-text("Grátis, no seu computador")').count()===1);

  // sem anúncio: busca as fotos na internet e faz o carrossel de 5 + vídeo
  const sa = await pg.evaluate(async()=>{
    closeModal('mk-form'); VA_DD.estado={};
    const J=window.JeVDesktop; const ch={busca:null,img:null,criar:null};
    J.estEstado=async()=>({pronto:true});
    J.estMidiaBaixar=async()=>({ok:false,arquivos:[],motivo:'este produto não tem o endereço do anúncio guardado'});
    J.vaBuscarFotos=async(d)=>{ ch.busca=d; return {ok:true,arquivos:[1,2,3,4,5].map(i=>'C:\\JeV\\busca\\foto-0'+i+'.jpg')}; };
    J.vaImagens=async(d)=>{ ch.img=d; return {ok:true,pasta:'C:\\JeV\\anuncios\\y',arquivos:['feed_1x1','story_9x16','carrossel_1','carrossel_2','carrossel_3','carrossel_4','carrossel_5'].map(p=>({caminho:'C:\\JeV\\anuncios\\y\\'+p+'.jpg',peca:p,uso:p}))}; };
    J.estCriar=async(d)=>{ ch.criar=d; return {ok:true,arquivos:[{caminho:'C:\\JeV\\w-vertical.mp4',formato:'9:16'}]}; };
    const lista=await vaDoDiaLista(false); const alvo=lista.find(p=>!vaDoDiaKit(p.key));
    const k=await vaProduzirDoDia(alvo.key);
    return { busca: ch.busca && ch.busca.n, fotosImg: ch.img && (ch.img.fotos||[]).length, cenas: ch.criar && ch.criar.arquivos.length,
             video: k && k.videoPath, recado: VA_DD.estado[alvo.key].recado };
  });
  t('sem anúncio: busca 5 fotos na internet, faz carrossel e vídeo', sa.busca===5 && sa.fotosImg===5 && sa.cenas===6 && sa.video==='C:\\JeV\\w-vertical.mp4' && /carrossel de 5/.test(sa.recado) && /internet/.test(sa.recado), JSON.stringify(sa));

  // roteiro de 20 s nos produtos do dia
  const r20 = await pg.evaluate(async()=>{
    const p={nome:'Kit Organizador de Geladeira com 6 Potes',preco:49.9,benef:'Deixa a geladeira organizada em 5 minutos',vendas:12500,cat:'Casa'};
    const est=VA_ESTILOS.find(e=>e.id==='ugc');
    const f=vaFala20(est,p,vaGancho(est,p,0),'pessoa',VA_DESTINOS[0]);
    const palavras=f.split(/\s+/).length;
    const k=vaDados().kits.find(x=>x.doDia);
    const rot=vaRoteiroGratis({fala:f,prodNome:p.nome,preco:p.preco});
    const kit=vaMontarKit(p,{quem:'pessoa',estilo:'ugc',dur:20,destino:'ml'},0);
    return {f, palavras, cenas:rot.cenas.length, mil:/12 mil/.test(f), preco:/49,90/.test(f), kitLonga: kit.fala.split(/\s+/).length, promptCurto: /10 seconds/.test(kit.video) };
  });
  t('roteiro de 20 s: 5 blocos, ~40-60 palavras, prova e preço', r20.palavras>=38 && r20.palavras<=62 && r20.mil && r20.preco && r20.cenas>=5, JSON.stringify(r20));
  t('kit de 20 s: fala longa no vídeo grátis, prompt de 10 s na IA paga', r20.kitLonga>=38 && r20.promptCurto, JSON.stringify(r20));

  // a apresentadora: instala na 1ª vez e o vídeo dela vira o principal
  const ap = await pg.evaluate(async()=>{
    closeModal('mk-form'); VA_DD.estado={};
    const J=window.JeVDesktop; const ch={inst:0,criar:null};
    let pronto=false;
    J.estEstado=async()=>({pronto:true});
    J.estMidiaBaixar=async()=>({ok:true,arquivos:[{caminho:'C:\\JeV\\foto.jpg'}]});
    J.vaBuscarFotos=async(d)=>({ok:true,arquivos:['C:\\JeV\\b1.jpg','C:\\JeV\\b2.jpg']});
    J.vaImagens=async(d)=>({ok:true,pasta:'C:\\JeV\\a',arquivos:[{caminho:'C:\\JeV\\a\\story_9x16.jpg',peca:'story_9x16',uso:'s'}]});
    J.estCriar=async(d)=>({ok:true,arquivos:[{caminho:'C:\\JeV\\z-vertical.mp4',formato:'9:16'},{caminho:'C:\\JeV\\z-horizontal.mp4',formato:'16:9'}]});
    J.aprEstado=async()=>({pronto, pode_instalar:true});
    J.aprInstalar=async()=>{ ch.inst++; pronto=true; return {ok:true,estado:{pronto:true}}; };
    J.aprCriar=async(d)=>{ ch.criar=d; return {ok:true,sincronia:true,arquivos:[{caminho:'C:\\JeV\\apr.mp4',formato:'9:16',sincronia:true}]}; };
    const lista=await vaDoDiaLista(false); const alvo=lista.find(p=>!vaDoDiaKit(p.key));
    const k=await vaProduzirDoDia(alvo.key);
    return { inst:ch.inst, video:k&&k.videoPath, videos:k&&k.videos.length, apr:k&&k.apresentadora, cenas:ch.criar&&ch.criar.cenas.length,
             fotos:ch.criar&&ch.criar.fotos.length, desc:!!(ch.criar&&ch.criar.descricao), dur:k&&k.dur, recado:VA_DD.estado[alvo.key].recado };
  });
  t('apresentadora: instala uma vez e o vídeo dela vira o principal', ap.inst===1 && ap.video==='C:\\JeV\\apr.mp4' && ap.apr && ap.videos===3 && /apresentadora/.test(ap.recado), JSON.stringify(ap));
  t('apresentadora: recebe o roteiro de 20 s, as fotos e o rosto', ap.cenas>=5 && ap.fotos===3 && ap.desc && ap.dur===20, JSON.stringify(ap));
  const ap2 = await pg.evaluate(async()=>{
    closeModal('mk-form'); VA_DD.estado={};
    const J=window.JeVDesktop; J.aprEstado=async()=>({pronto:false,pode_instalar:false,motivo:'precisa de placa de vídeo NVIDIA'});
    const lista=await vaDoDiaLista(false); const alvo=lista.find(p=>!vaDoDiaKit(p.key));
    const k=await vaProduzirDoDia(alvo.key); return { video:k&&k.videoPath, motivo:k&&k.aprMotivo };
  });
  t('sem placa NVIDIA: sai o vídeo com as fotos, sem travar', ap2.video==='C:\\JeV\\z-vertical.mp4' && /NVIDIA/.test(ap2.motivo||''), JSON.stringify(ap2));
  await pg.evaluate(()=>{ closeModal('mk-form'); prdStab(vaDoDiaUn(),'va'); }); await pg.waitForTimeout(400); await pg.evaluate(()=>vaIr('contas')); await pg.waitForTimeout(600);
  t('Contas mostra a chave da apresentadora', await pg.locator('#va-corpo >> text=Apresentadora falando do produto').count()===1);
  /* ---- Gemini/ChatGPT: fotos do produto de verdade + molde ---- */
  const ia = await pg.evaluate(async()=>{
    closeModal('mk-form'); VA_DD.estado={}; VA._iaEm=0;
    const J=window.JeVDesktop; const ch={};
    J.aprEstado=async()=>({pronto:true});
    J.iaEstado=async()=>({ok:true,preferida:'gemini',gemini:{tem:true,final:'abcd'},chatgpt:{tem:false},molde:{cenas:4,segundos:15,tom:'animado'},usdPorImagem:{gemini:0.04}});
    J.iaCarrossel=async(d)=>{ ch.car=d; return {ok:true,usd:0.2,arquivos:['C:\\ia\\1.png','C:\\ia\\2.png','C:\\ia\\3.png','C:\\ia\\4.png','C:\\ia\\5.png']}; };
    J.iaRoteiro=async(p)=>{ ch.rot=p; return {ok:true,cenas:[{fala:'Olha isso.'},{fala:'Resolve rápido.'},{fala:'Custa pouco.'},{fala:'Link na bio.'}]}; };
    const vi=J.vaImagens; J.vaImagens=async(d)=>{ ch.img=d; return vi(d); };
    const ec=J.estCriar; J.estCriar=async(d)=>{ ch.est=d; return ec(d); };
    J.aprCriar=async(d)=>{ ch.apr=d; return {ok:true,sincronia:true,iaUsd:0.04,comProduto:true,arquivos:[{caminho:'C:\\JeV\\apr2.mp4',formato:'9:16',sincronia:true}]}; };
    const lista=await vaDoDiaLista(false); const alvo=lista.find(p=>!vaDoDiaKit(p.key));
    const k=await vaProduzirDoDia(alvo.key);
    return { carFoto:!!(ch.car&&ch.car.fotos&&ch.car.fotos.length), imgFotos:ch.img&&ch.img.fotos, imgFoto:ch.img&&ch.img.foto,
             aprCom:ch.apr&&ch.apr.comProduto, aprReal:ch.apr&&ch.apr.fotoReal, aprCenas:ch.apr&&ch.apr.cenas.map(c=>c.fala),
             estCenas:ch.est&&ch.est.roteiro.cenas.length, estArq:ch.est&&ch.est.arquivos, usd:k&&k.iaUsd, video:k&&k.videoPath,
             recado:VA_DD.estado[alvo.key].recado };
  });
  t('IA: o carrossel parte da foto real do produto', ia.carFoto && ia.imgFotos && ia.imgFotos[0]==='C:\\ia\\1.png' && ia.imgFoto && !/^C:\\ia/.test(ia.imgFoto), JSON.stringify(ia));
  t('IA: a apresentadora recebe a foto real e vem segurando o produto', ia.aprCom===true && !!ia.aprReal && ia.video==='C:\\JeV\\apr2.mp4', JSON.stringify(ia));
  t('IA: a fala segue o anúncio modelo', ia.aprCenas && ia.aprCenas[0]==='Olha isso.' && ia.estCenas===4, JSON.stringify(ia));
  t('IA: o vídeo usa as fotos da IA e o recado mostra o custo', ia.estArq && ia.estArq.includes('C:\\ia\\2.png') && Math.abs(ia.usd-0.24)<0.001 && /segurando o produto/.test(ia.recado) && /US\$ 0,24/.test(ia.recado) && /ritmo do anúncio modelo/.test(ia.recado), JSON.stringify(ia));
  const ia2 = await pg.evaluate(async()=>{
    closeModal('mk-form'); VA_DD.estado={}; VA._iaEm=0;
    const J=window.JeVDesktop;
    J.iaEstado=async()=>({ok:true,gemini:{tem:true},chatgpt:{tem:false},molde:null});
    J.iaCarrossel=async()=>({ok:false,motivo:'a conta está sem saldo ou no limite (confira o faturamento)'});
    let pediuRoteiro=false; J.iaRoteiro=async()=>{ pediuRoteiro=true; return {ok:false}; };
    const lista=await vaDoDiaLista(false); const alvo=lista.find(p=>!vaDoDiaKit(p.key));
    const k=await vaProduzirDoDia(alvo.key);
    return { video:k&&k.videoPath, pediuRoteiro, recado:VA_DD.estado[alvo.key].recado };
  });
  t('IA sem saldo: o vídeo sai mesmo assim e avisa', !!ia2.video && /não respondeu/.test(ia2.recado) && !ia2.pediuRoteiro, JSON.stringify(ia2));
  await pg.evaluate(()=>{ closeModal('mk-form'); prdStab(vaDoDiaUn(),'va'); }); await pg.waitForTimeout(400); await pg.evaluate(()=>vaIr('contas')); await pg.waitForTimeout(800);
  t('Contas mostra Gemini/ChatGPT e o anúncio modelo', await pg.locator('#va-corpo >> text=Gemini e ChatGPT (fotos do produto de verdade)').count()===1 && await pg.locator('#va-corpo >> text=Anúncio modelo').count()===1);
  console.log('\n'+ok+' ok, '+fail+' falhas'); await b.close(); process.exit(fail?1:0);
})();

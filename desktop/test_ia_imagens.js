/* Testes do ia_imagens.js contra um Gemini e um ChatGPT de mentira (servidor
   local). Não gasta nada e não precisa de chave de verdade.
   node desktop/test_ia_imagens.js */
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'jev-ia-'));
process.env.JEV_DADOS = tmp;
const PNG = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000' + '1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082', 'hex');
const GRANDE = Buffer.concat([PNG, Buffer.alloc(30000, 7)]);
const pedidos = [];
let geminiRecusa = false;

const srv = http.createServer((req, res) => {
  let b = []; req.on('data', c => b.push(c)); req.on('end', () => {
    const corpo = Buffer.concat(b).toString('utf8');
    pedidos.push({ url: req.url, metodo: req.method, cab: req.headers, corpo });
    const json = (st, o) => { res.writeHead(st, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (req.url.startsWith('/g/models?')) {
      if (req.headers['x-goog-api-key'] !== 'G-OK-123456789') return json(400, { error: { message: 'API key not valid. Please pass a valid API key.' } });
      return json(200, { models: ['models/gemini-2.5-flash', 'models/gemini-2.5-flash-image', 'models/gemini-3.1-flash-image-preview', 'models/text-embedding-004'].map(name => ({ name })) });
    }
    if (req.url.startsWith('/g/models/gemini-2.5-flash-image:generateContent')) {
      if (geminiRecusa) return json(429, { error: { message: 'Quota exceeded' } });
      return json(200, { candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: GRANDE.toString('base64') } }] } }] });
    }
    if (req.url.startsWith('/g/models/gemini-2.5-flash:generateContent')) {
      const j = JSON.parse(corpo);
      const txt = j.contents[0].parts.map(p => p.text || '').join('');
      if (/STRUCTURE/.test(txt)) return json(200, { candidates: [{ content: { parts: [{ text: '```json\n{"duracao":15,"tom":"animado","estilo_visual":"bright kitchen","cenas":[{"ini":0,"fim":3,"tipo":"gancho","mostra":"pessoa segura o produto","fala_exemplo":"Olha isso!"},{"ini":3,"fim":15,"tipo":"cta","mostra":"preço","fala_exemplo":"Link na bio"}]}\n```' }] } }] });
      return json(200, { candidates: [{ content: { parts: [{ text: '{"cenas":[{"fala":"Olha esse achado!","mostra":"produto"},{"fala":"Link na bio.","mostra":"preço"}]}' }] } }] });
    }
    if (req.url === '/o/models') {
      if (req.headers.authorization !== 'Bearer O-OK-987654321') return json(401, { error: { message: 'Incorrect API key provided' } });
      return json(200, { data: [{ id: 'gpt-4o' }, { id: 'gpt-image-1' }, { id: 'gpt-image-1-mini' }] });
    }
    if (req.url === '/o/images/edits') return json(200, { data: [{ b64_json: GRANDE.toString('base64') }] });
    json(404, { error: { message: 'nada aqui: ' + req.url } });
  });
});

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const porta = srv.address().port;
  process.env.JEV_GEMINI_BASE = 'http://127.0.0.1:' + porta + '/g';
  process.env.JEV_OPENAI_BASE = 'http://127.0.0.1:' + porta + '/o';
  const ia = require('./ia_imagens');
  let ok = 0, falha = 0;
  const t = async (nome, f) => { try { await f(); ok++; console.log('  ok   ' + nome); } catch (e) { falha++; console.log('  FALHA ' + nome + ': ' + e.message); } };

  const foto = path.join(tmp, 'produto.jpg'); fs.writeFileSync(foto, GRANDE);
  const rosto = path.join(tmp, 'rosto.jpg'); fs.writeFileSync(rosto, GRANDE);

  await t('sem chave: estado diz que não tem', async () => {
    const e = await ia.estado(false);
    assert.strictEqual(e.gemini.tem, false); assert.strictEqual(e.chatgpt.tem, false);
  });
  await t('sem chave: carrossel explica o que falta', async () => {
    const r = await ia.carrossel({ nome: 'Garrafa', fotos: [foto] });
    assert.strictEqual(r.ok, false); assert.match(r.motivo, /chave/);
  });
  await t('escolhe o modelo de imagem estável e mais barato', () => {
    assert.strictEqual(ia.escolherGemImagem(['gemini-3.1-flash-image-preview', 'gemini-2.5-flash-image']), 'gemini-2.5-flash-image');
    assert.strictEqual(ia.escolherOaiImagem(['gpt-image-1', 'gpt-image-1-mini']), 'gpt-image-1-mini');
    assert.strictEqual(ia.escolherGemTexto(['gemini-2.5-flash', 'gemini-2.5-flash-image']), 'gemini-2.5-flash');
  });
  await t('chave do Gemini errada vira "recusada"', async () => {
    ia.guardarChave('gemini', 'ERRADA');
    const e = await ia.estado(true);
    assert.strictEqual(e.gemini.valendo, false); assert.match(e.gemini.recado, /recusada/);
  });
  await t('chave do Gemini certa: acha o modelo e não mostra a chave inteira', async () => {
    ia.guardarChave('gemini', 'G-OK-123456789');
    const e = await ia.estado(true);
    assert.strictEqual(e.gemini.valendo, true); assert.strictEqual(e.gemini.modelo, 'gemini-2.5-flash-image');
    assert.strictEqual(e.gemini.final, 'G-OK-123456789'.slice(-4)); assert.ok(!JSON.stringify(e).includes('"G-OK-123456789"'));
  });
  await t('a chave vai no cabeçalho, nunca no endereço', () => {
    assert.ok(pedidos.every(p => !/key=/.test(p.url)));
  });
  await t('carrossel: 5 fotos, foto real anexada, pede produto fiel e sem texto', async () => {
    const antes = pedidos.length;
    const r = await ia.carrossel({ nome: 'Garrafa térmica 1L', fotos: [foto] });
    assert.strictEqual(r.ok, true, r.motivo); assert.strictEqual(r.arquivos.length, 5);
    assert.ok(r.arquivos.every(a => fs.statSync(a).size > 20000));
    const gs = pedidos.slice(antes).filter(p => /flash-image:generateContent/.test(p.url));
    assert.strictEqual(gs.length, 5);
    const j = JSON.parse(gs[0].corpo);
    assert.ok(j.contents[0].parts.some(p => p.inline_data), 'foto anexada');
    assert.match(j.contents[0].parts[0].text, /EXACTLY the one in the reference/);
    assert.match(j.contents[0].parts[0].text, /No text/);
    assert.strictEqual(j.generationConfig.imageConfig.aspectRatio, '4:5');
    assert.ok(Math.abs(r.usd - 0.2) < 0.001);
  });
  await t('carrossel de novo: reaproveita, não paga outra vez', async () => {
    const antes = pedidos.length;
    const r = await ia.carrossel({ nome: 'Garrafa térmica 1L', fotos: [foto] });
    assert.strictEqual(r.arquivos.length, 5); assert.strictEqual(r.usd, 0);
    assert.strictEqual(pedidos.length, antes);
  });
  await t('apresentadora segurando o produto: manda foto + rosto, 9:16', async () => {
    const antes = pedidos.length;
    const r = await ia.apresentadoraComProduto({ nome: 'Garrafa térmica 1L', fotos: [foto], rosto });
    assert.strictEqual(r.ok, true, r.motivo);
    const j = JSON.parse(pedidos.slice(antes).find(p => /flash-image/.test(p.url)).corpo);
    assert.strictEqual(j.contents[0].parts.filter(p => p.inline_data).length, 2);
    assert.match(j.contents[0].parts[0].text, /same woman/);
    assert.strictEqual(j.generationConfig.imageConfig.aspectRatio, '9:16');
  });
  await t('Gemini sem saldo: cai para o ChatGPT', async () => {
    ia.guardarChave('chatgpt', 'O-OK-987654321');
    geminiRecusa = true;
    const r = await ia.carrossel({ nome: 'Outro produto', fotos: [foto], n: 1 });
    geminiRecusa = false;
    assert.strictEqual(r.ok, true, r.motivo);
    const ed = pedidos.filter(p => p.url === '/o/images/edits').pop();
    assert.ok(ed && /gpt-image-1-mini/.test(ed.corpo) && /1024x1536/.test(ed.corpo));
    assert.strictEqual(ed.cab.authorization, 'Bearer O-OK-987654321');
  });
  await t('preferir o ChatGPT muda a ordem', async () => {
    assert.strictEqual(ia.preferir('chatgpt').ok, true);
    const antes = pedidos.length;
    await ia.carrossel({ nome: 'Terceiro', fotos: [foto], n: 1 });
    assert.ok(pedidos.slice(antes).some(p => p.url === '/o/images/edits'));
    assert.ok(!pedidos.slice(antes).some(p => /flash-image:generate/.test(p.url)));
    ia.preferir('gemini');
  });
  await t('molde: o Gemini assiste e guarda as cenas', async () => {
    const v = path.join(tmp, 'modelo.mp4'); fs.writeFileSync(v, Buffer.alloc(1000, 1));
    const r = await ia.analisarModelo(v);
    assert.strictEqual(r.ok, true, r.motivo); assert.strictEqual(r.molde.cenas, 2); assert.strictEqual(r.molde.tom, 'animado');
    const e = await ia.estado(false); assert.strictEqual(e.molde.cenas, 2);
  });
  await t('com molde, o carrossel segue o estilo visual dele', () => {
    const c = ia.cenasDoCarrossel('X', { estilo_visual: 'bright kitchen' });
    assert.ok(c.every(x => /bright kitchen/.test(x)));
  });
  await t('roteiro pelo molde devolve as falas', async () => {
    const r = await ia.roteiro({ nome: 'Garrafa', preco: 49.9 });
    assert.strictEqual(r.ok, true); assert.strictEqual(r.cenas.length, 2);
    const ult = pedidos.filter(p => /gemini-2.5-flash:generate/.test(p.url)).pop();
    assert.match(ult.corpo, /gancho/);
  });
  await t('arquivo das chaves só para o dono', () => {
    if (process.platform === 'win32') return;
    const m = fs.statSync(path.join(tmp, 'ia_chaves.json')).mode & 0o777;
    assert.strictEqual(m, 0o600);
  });
  await t('esquecer a chave do Gemini deixa o ChatGPT como preferida', async () => {
    ia.esquecerChave('gemini');
    const e = await ia.estado(false);
    assert.strictEqual(e.gemini.tem, false); assert.strictEqual(e.preferida, 'chatgpt');
  });

  srv.close();
  console.log('\n' + ok + ' ok, ' + falha + ' falha(s)');
  process.exit(falha ? 1 : 0);
})();

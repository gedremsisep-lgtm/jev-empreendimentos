/* =========================================================================
   IMAGENS POR IA — Gemini e ChatGPT fazendo o anúncio a partir da foto real

   POR QUE ESTA PEÇA EXISTE
   ------------------------
   O dono reclamou que os vídeos "precisam ter relação com o produto": o
   cenário da IA grátis não conhecia o produto, e a apresentadora só falava
   ao lado de uma foto. Aqui a IA RECEBE a foto da loja e devolve cenas com
   aquele mesmo produto:

     carrossel      5 fotos do produto em uso (sem texto; o texto, o preço e
                    o CTA são postos depois pelo anuncio_imagens.py, que
                    escreve português sem erro)
     apresentadora  a mesma mulher de sempre SEGURANDO o produto da foto;
                    a placa de vídeo do PC anima a boca dela depois
     molde          o Gemini assiste a um anúncio de referência (feito no
                    Higgsfield) e devolve o "esqueleto": quantas cenas, o
                    que cada uma mostra, quanto dura, o tom
     roteiro        a fala de 20 s de cada produto seguindo esse molde

   QUEM PAGA
   ---------
   As duas são APIs pagas por uso, com a chave do dono (o plano do site do
   ChatGPT/Gemini não vale aqui). Gemini 2.5 Flash Image ≈ US$ 0,04 por
   imagem; 6 imagens por produto ≈ US$ 0,25. O custo aparece na tela.

   As chaves ficam só neste computador, em ia_chaves.json (0600), igual às
   chaves do Higgsfield e da Shopee.
   ========================================================================= */
const fs = require('fs');
const path = require('path');

const GEM = process.env.JEV_GEMINI_BASE || 'https://generativelanguage.googleapis.com/v1beta';
const OAI = process.env.JEV_OPENAI_BASE || 'https://api.openai.com/v1';
const USD_IMAGEM = { gemini: 0.04, chatgpt: 0.06 };

function pasta(...p) {
  const base = process.env.JEV_DADOS ||
    path.join(process.env.APPDATA || process.env.HOME || '.', 'jev-empreendimentos');
  const c = path.join(base, ...p);
  try { fs.mkdirSync(c, { recursive: true }); } catch (e) {}
  return c;
}
const arqChaves = () => path.join(pasta(), 'ia_chaves.json');
const arqMolde = () => path.join(pasta(), 'ia_molde.json');

function lerJson(c, padrao) { try { return JSON.parse(fs.readFileSync(c, 'utf8')); } catch (e) { return padrao; } }
function gravarJson(c, o, privado) {
  fs.writeFileSync(c, JSON.stringify(o, null, 1), privado ? { mode: 0o600 } : undefined);
  if (privado) { try { fs.chmodSync(c, 0o600); } catch (e) {} }
}
function chaves() { return lerJson(arqChaves(), {}); }
const final4 = s => (s ? String(s).slice(-4) : '');

/* ------------------------------------------------------------ as chaves */
function guardarChave(qual, chave) {
  if (!['gemini', 'chatgpt'].includes(qual)) return { ok: false, motivo: 'IA desconhecida' };
  const k = String(chave || '').trim();
  if (!k) return { ok: false, motivo: 'Cole a chave.' };
  const c = chaves();
  c[qual] = k; delete c[qual + 'Modelo']; delete c[qual + 'Texto'];
  if (!c.preferida) c.preferida = qual;
  try { gravarJson(arqChaves(), c, true); return { ok: true }; }
  catch (e) { return { ok: false, motivo: 'Não consegui guardar: ' + e.message }; }
}
function esquecerChave(qual) {
  const c = chaves();
  delete c[qual]; delete c[qual + 'Modelo']; delete c[qual + 'Texto'];
  if (c.preferida === qual) c.preferida = c.gemini ? 'gemini' : (c.chatgpt ? 'chatgpt' : '');
  gravarJson(arqChaves(), c, true);
  return { ok: true };
}
function preferir(qual) {
  const c = chaves();
  if (!c[qual]) return { ok: false, motivo: 'Essa IA ainda não tem chave.' };
  c.preferida = qual; gravarJson(arqChaves(), c, true);
  return { ok: true };
}

async function pedir(url, op) {
  const r = await fetch(url, op);
  const t = await r.text();
  let j = null; try { j = JSON.parse(t); } catch (e) {}
  if (!r.ok) {
    const m = (j && j.error && (j.error.message || j.error.status)) || t.slice(0, 200);
    const e = new Error(traduzir(r.status, m)); e.status = r.status; throw e;
  }
  return j || {};
}
function traduzir(st, m) {
  const s = String(m || '');
  if (st === 401 || st === 403 || /API key not valid|invalid_api_key|Incorrect API key|PERMISSION_DENIED/i.test(s)) return 'a chave foi recusada';
  if (st === 429 || /quota|rate limit|insufficient_quota|billing/i.test(s)) return 'a conta está sem saldo ou no limite (confira o faturamento)';
  if (/safety|blocked|moderation/i.test(s)) return 'a IA recusou esta imagem pelas regras dela';
  return s.slice(0, 160) || ('erro ' + st);
}
const gemCab = k => ({ 'x-goog-api-key': k, 'Content-Type': 'application/json' });
const oaiCab = k => ({ Authorization: 'Bearer ' + k });

/* Os nomes dos modelos mudam com o tempo: em vez de fixar um, o JeV lista o
   que a chave dele enxerga e escolhe o mais barato que serve. */
async function modelosGemini(k) {
  const j = await pedir(GEM + '/models?pageSize=200', { headers: gemCab(k) });
  return (j.models || []).map(m => String(m.name || '').replace(/^models\//, ''));
}
function escolherGemImagem(lista) {
  const img = lista.filter(n => /flash-image/.test(n) && !/preview|exp/.test(n));
  return ['gemini-2.5-flash-image'].find(n => img.includes(n)) || img[0] ||
         lista.find(n => /image/.test(n) && /gemini/.test(n)) || '';
}
function escolherGemTexto(lista) {
  const t = lista.filter(n => /^gemini-[\d.]+-flash$/.test(n));
  return t.sort().pop() || lista.find(n => /flash/.test(n) && !/image|tts|audio|live|embedding/.test(n)) || '';
}
async function modelosOpenai(k) {
  const j = await pedir(OAI + '/models', { headers: oaiCab(k) });
  return (j.data || []).map(m => m.id);
}
function escolherOaiImagem(lista) {
  const g = lista.filter(n => /^gpt-image/.test(n)).sort();
  return g.find(n => /mini/.test(n)) || g.pop() || '';
}

async function estado(testar) {
  const c = chaves();
  const r = { ok: true, preferida: c.preferida || '', molde: resumoMolde(),
              gemini: { tem: !!c.gemini, final: final4(c.gemini), modelo: c.geminiModelo || '' },
              chatgpt: { tem: !!c.chatgpt, final: final4(c.chatgpt), modelo: c.chatgptModelo || '' },
              usdPorImagem: USD_IMAGEM };
  if (!testar) return r;
  if (c.gemini) {
    try {
      const l = await modelosGemini(c.gemini);
      c.geminiModelo = escolherGemImagem(l); c.geminiTexto = escolherGemTexto(l);
      r.gemini.valendo = !!c.geminiModelo; r.gemini.modelo = c.geminiModelo;
      if (!c.geminiModelo) r.gemini.recado = 'a chave funciona, mas não enxerga o modelo de imagem';
    } catch (e) { r.gemini.valendo = false; r.gemini.recado = e.message; }
  }
  if (c.chatgpt) {
    try {
      const l = await modelosOpenai(c.chatgpt);
      c.chatgptModelo = escolherOaiImagem(l);
      r.chatgpt.valendo = !!c.chatgptModelo; r.chatgpt.modelo = c.chatgptModelo;
      if (!c.chatgptModelo) r.chatgpt.recado = 'a chave funciona, mas a conta não tem o modelo de imagem (verifique a organização)';
    } catch (e) { r.chatgpt.valendo = false; r.chatgpt.recado = e.message; }
  }
  try { gravarJson(arqChaves(), c, true); } catch (e) {}
  return r;
}

/* ------------------------------------------------------ gerar uma imagem */
function mimeDe(c) {
  const e = path.extname(c).toLowerCase();
  return e === '.png' ? 'image/png' : e === '.webp' ? 'image/webp' : 'image/jpeg';
}

async function gemImagem(k, modelo, prompt, refs, aspecto) {
  const parts = [{ text: prompt }];
  for (const f of refs) parts.push({ inline_data: { mime_type: mimeDe(f), data: fs.readFileSync(f).toString('base64') } });
  const corpo = { contents: [{ role: 'user', parts }],
                  generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: aspecto } } };
  const j = await pedir(GEM + '/models/' + modelo + ':generateContent',
                        { method: 'POST', headers: gemCab(k), body: JSON.stringify(corpo) });
  const ps = (((j.candidates || [])[0] || {}).content || {}).parts || [];
  const im = ps.find(p => (p.inlineData || p.inline_data));
  if (!im) {
    const motivo = ((j.candidates || [])[0] || {}).finishReason || (j.promptFeedback && j.promptFeedback.blockReason) || '';
    throw new Error(/SAFETY|PROHIBITED|BLOCK/i.test(motivo) ? 'a IA recusou esta imagem pelas regras dela' : 'o Gemini não devolveu imagem' + (motivo ? ' (' + motivo + ')' : ''));
  }
  return Buffer.from((im.inlineData || im.inline_data).data, 'base64');
}

async function oaiImagem(k, modelo, prompt, refs, aspecto) {
  const tam = aspecto === '9:16' || aspecto === '4:5' || aspecto === '2:3' ? '1024x1536' : aspecto === '16:9' ? '1536x1024' : '1024x1024';
  const fd = new FormData();
  fd.append('model', modelo); fd.append('prompt', prompt); fd.append('size', tam); fd.append('n', '1');
  for (const f of refs) fd.append('image[]', new Blob([fs.readFileSync(f)], { type: mimeDe(f) }), path.basename(f));
  const j = await pedir(OAI + '/images/' + (refs.length ? 'edits' : 'generations'),
                        { method: 'POST', headers: oaiCab(k), body: fd });
  const d = (j.data || [])[0];
  if (!d || !d.b64_json) throw new Error('o ChatGPT não devolveu imagem');
  return Buffer.from(d.b64_json, 'base64');
}

/* Uma imagem, com a IA preferida e a outra como reserva. */
async function imagem(prompt, refs, aspecto, destino, op) {
  const c = chaves();
  let ordem = [op && op.motor, c.preferida, 'gemini', 'chatgpt'].filter((q, i, a) => q && c[q] && a.indexOf(q) === i);
  if (!ordem.length) throw new Error('falta a chave do Gemini ou do ChatGPT (cole em Contas e postagem)');
  let ultimo = null;
  for (const q of ordem) {
    try {
      if (q === 'gemini' && !c.geminiModelo) await estado(true);
      if (q === 'chatgpt' && !c.chatgptModelo) await estado(true);
      const cc = chaves();
      const buf = q === 'gemini'
        ? await gemImagem(cc.gemini, cc.geminiModelo || 'gemini-2.5-flash-image', prompt, refs, aspecto)
        : await oaiImagem(cc.chatgpt, cc.chatgptModelo || 'gpt-image-1', prompt, refs, aspecto);
      fs.writeFileSync(destino, buf);
      return { caminho: destino, motor: q, usd: USD_IMAGEM[q] };
    } catch (e) { ultimo = e; }
  }
  throw ultimo || new Error('nenhuma IA respondeu');
}

/* ------------------------------------------------------- o que se pede */
const FIEL = 'The product must be EXACTLY the one in the reference photo: same shape, colors, label, logo, proportions and packaging. ' +
  'Do not redesign it, do not invent text on it, do not add other products. ';
const SEM_TEXTO = 'No text, no captions, no watermark, no price tags, no borders. ';

function cenasDoCarrossel(nome, molde) {
  const n = String(nome || 'the product').slice(0, 120);
  const base = [
    `Bright lifestyle hero photo of ${n} placed in its natural setting at home, styled like a premium e-commerce ad, soft daylight, shallow depth of field.`,
    `Realistic photo of a person's hands using ${n} in everyday life, showing clearly what it does, candid smartphone look.`,
    `Close-up detail photo of ${n} showing texture, materials and quality, studio lighting, crisp focus.`,
    `Before-and-after style single photo showing the result or benefit of using ${n}, realistic home environment, no split screen text.`,
    `Clean product shot of ${n} on a simple light background with empty space at the top for a headline, soft shadow.`
  ];
  if (molde && molde.estilo_visual) return base.map(t => t + ' Visual style: ' + String(molde.estilo_visual).slice(0, 200) + '.');
  return base;
}

async function carrossel(d, enviar) {
  const fotos = (d.fotos || []).filter(f => f && fs.existsSync(f));
  if (!fotos.length) return { ok: false, motivo: 'falta a foto do produto' };
  const ref = fotos.slice(0, 2);
  const dest = pasta('ia-imagens', slug(d.nome || 'produto'));
  const cenas = cenasDoCarrossel(d.nome, lerJson(arqMolde(), null)).slice(0, Math.max(1, Math.min(5, d.n || 5)));
  const arquivos = [], falhas = [];
  let usd = 0;
  for (let i = 0; i < cenas.length; i++) {
    avisar(enviar, 10 + i * 18, 'a IA está fazendo a foto ' + (i + 1) + ' de ' + cenas.length);
    const alvo = path.join(dest, 'ia_' + (i + 1) + '.png');
    if (fs.existsSync(alvo) && fs.statSync(alvo).size > 20000 && !d.refazer) { arquivos.push(alvo); continue; }
    try {
      const r = await imagem(FIEL + SEM_TEXTO + cenas[i] + ' Vertical 4:5 composition.', ref, '4:5', alvo, d);
      arquivos.push(r.caminho); usd += r.usd;
    } catch (e) { falhas.push(e.message); if (/recusada|saldo|falta a chave/.test(e.message)) break; }
  }
  return { ok: arquivos.length > 0, arquivos, pasta: dest, usd: Math.round(usd * 100) / 100,
           motivo: arquivos.length ? '' : (falhas[0] || 'nenhuma imagem saiu'), falhas };
}

/* A mesma apresentadora (rosto guardado) segurando o produto da foto. O
   SadTalker depois anima só o rosto: o produto continua na mão dela. */
async function apresentadoraComProduto(d) {
  const foto = (d.fotos || []).find(f => f && fs.existsSync(f));
  if (!foto) return { ok: false, motivo: 'falta a foto do produto' };
  const dest = pasta('ia-imagens', slug(d.nome || 'produto'));
  const alvo = path.join(dest, 'apresentadora.png');
  if (fs.existsSync(alvo) && fs.statSync(alvo).size > 20000 && !d.refazer) return { ok: true, caminho: alvo, usd: 0 };
  const refs = [foto];
  const temRosto = d.rosto && fs.existsSync(d.rosto);
  if (temRosto) refs.push(d.rosto);
  const quem = temRosto ? 'the same woman shown in the second reference image (keep her face, hair and skin identical)'
                        : String(d.descricao || 'a friendly Brazilian woman in her early 30s');
  const prompt = FIEL + SEM_TEXTO +
    `Photorealistic vertical 9:16 smartphone photo of ${quem}, presenting the product from the first reference image to the camera, ` +
    'holding it with one hand at chest height so it is clearly visible and well lit, never covering her face. ' +
    'She looks straight into the camera with a friendly closed-mouth smile; her whole face is visible, sharp and evenly lit, in the upper third of the frame. ' +
    'Bright cozy home background, natural daylight.';
  try {
    const r = await imagem(prompt, refs, '9:16', alvo, d);
    return { ok: true, caminho: r.caminho, usd: r.usd };
  } catch (e) { return { ok: false, motivo: e.message }; }
}

/* -------------------------------------------------------------- o molde */
function resumoMolde() {
  const m = lerJson(arqMolde(), null);
  if (!m || !m.cenas) return null;
  return { cenas: m.cenas.length, segundos: m.duracao || 0, tom: m.tom || '', de: m.de || '', em: m.em || '' };
}
function textoDe(j) {
  return ((((j.candidates || [])[0] || {}).content || {}).parts || []).map(p => p.text || '').join('');
}
function jsonDe(t) {
  const s = String(t || '').replace(/^```(?:json)?/m, '').replace(/```\s*$/m, '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  return JSON.parse(a >= 0 ? s.slice(a, b + 1) : s);
}

async function subirVideoGemini(k, arquivo) {
  const buf = fs.readFileSync(arquivo);
  const ini = await fetch(GEM.replace('/v1beta', '/upload/v1beta') + '/files', {
    method: 'POST',
    headers: { 'x-goog-api-key': k, 'X-Goog-Upload-Protocol': 'resumable', 'X-Goog-Upload-Command': 'start',
               'X-Goog-Upload-Header-Content-Length': String(buf.length), 'X-Goog-Upload-Header-Content-Type': 'video/mp4',
               'Content-Type': 'application/json' },
    body: JSON.stringify({ file: { display_name: 'anuncio-modelo' } })
  });
  const url = ini.headers.get('x-goog-upload-url');
  if (!ini.ok || !url) throw new Error(traduzir(ini.status, await ini.text()));
  const fim = await pedir(url, { method: 'POST', headers: { 'X-Goog-Upload-Offset': '0', 'X-Goog-Upload-Command': 'upload, finalize' }, body: buf });
  let f = fim.file || {};
  for (let i = 0; i < 40 && f.state && f.state !== 'ACTIVE'; i++) {
    if (f.state === 'FAILED') throw new Error('o Gemini não conseguiu ler o vídeo');
    await new Promise(r => setTimeout(r, 3000));
    f = await pedir(GEM + '/' + f.name, { headers: gemCab(k) });
  }
  return f;
}

async function analisarModelo(arquivo, enviar) {
  const c = chaves();
  if (!c.gemini) return { ok: false, motivo: 'o molde precisa da chave do Gemini (é ele que assiste ao vídeo)' };
  if (!arquivo || !fs.existsSync(arquivo)) return { ok: false, motivo: 'não achei o vídeo' };
  try {
    if (!c.geminiTexto) await estado(true);
    const cc = chaves();
    avisar(enviar, 20, 'enviando o anúncio modelo para o Gemini');
    const tam = fs.statSync(arquivo).size;
    const video = tam < 18 * 1024 * 1024
      ? { inline_data: { mime_type: 'video/mp4', data: fs.readFileSync(arquivo).toString('base64') } }
      : (f => ({ file_data: { mime_type: 'video/mp4', file_uri: f.uri } }))(await subirVideoGemini(cc.gemini, arquivo));
    avisar(enviar, 60, 'o Gemini está assistindo ao anúncio');
    const pedido = 'You are a short-form ad editor. Watch this product ad and describe its STRUCTURE so it can be reused for other products. ' +
      'Answer ONLY with JSON: {"duracao": seconds, "tom": "tone in Portuguese", "estilo_visual": "lighting, setting, camera style in English", ' +
      '"cenas": [{"ini": s, "fim": s, "tipo": "gancho|problema|demonstracao|beneficio|prova|preco|cta", "mostra": "what is on screen, in Portuguese, generic (say o produto instead of its name)", ' +
      '"texto_tela": "on-screen text pattern or empty", "fala_exemplo": "what is said, in Portuguese"}]}';
    const j = await pedir(GEM + '/models/' + (cc.geminiTexto || 'gemini-2.5-flash') + ':generateContent', {
      method: 'POST', headers: gemCab(cc.gemini),
      body: JSON.stringify({ contents: [{ role: 'user', parts: [video, { text: pedido }] }],
                             generationConfig: { responseMimeType: 'application/json' } })
    });
    const m = jsonDe(textoDe(j));
    if (!m || !Array.isArray(m.cenas) || !m.cenas.length) return { ok: false, motivo: 'o Gemini não conseguiu separar as cenas do vídeo' };
    m.de = path.basename(arquivo); m.em = new Date().toISOString().slice(0, 10);
    gravarJson(arqMolde(), m);
    return { ok: true, molde: resumoMolde() };
  } catch (e) { return { ok: false, motivo: e.message }; }
}
function esquecerMolde() { try { fs.renameSync(arqMolde(), arqMolde() + '.antigo'); } catch (e) {} return { ok: true }; }

/* A fala de ~20 s de UM produto, cena por cena, no ritmo do molde. Sem
   molde ou sem Gemini, devolve ok:false e o JeV usa o roteiro de sempre. */
async function roteiro(p) {
  const c = chaves();
  const m = lerJson(arqMolde(), null);
  if (!c.gemini || !m || !m.cenas) return { ok: false, motivo: 'sem molde' };
  try {
    if (!c.geminiTexto) await estado(true);
    const cc = chaves();
    const pedido = 'Escreva a fala de um anúncio de ~20 segundos em português do Brasil, falado por uma apresentadora, ' +
      'seguindo EXATAMENTE a estrutura deste molde (mesma ordem e tipo de cenas, tom: ' + (m.tom || 'animado') + '):\n' +
      JSON.stringify(m.cenas.map(x => ({ tipo: x.tipo, segundos: Math.round(((x.fim || 0) - (x.ini || 0)) * 10) / 10, exemplo: x.fala_exemplo }))) +
      '\nProduto: ' + JSON.stringify({ nome: p.nome, preco: p.preco, beneficio: p.benef || '', vendas: p.vendas || 0, cta: p.cta || 'Link na bio' }) +
      '\nRegras: no total 45 a 60 palavras; frases curtas e naturais; diga o preço por extenso em reais se houver; não invente números nem promessas de saúde; ' +
      'a última cena é o CTA. Responda SÓ com JSON {"cenas":[{"fala":"...","mostra":"..."}]}';
    const j = await pedir(GEM + '/models/' + (cc.geminiTexto || 'gemini-2.5-flash') + ':generateContent', {
      method: 'POST', headers: gemCab(cc.gemini),
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: pedido }] }], generationConfig: { responseMimeType: 'application/json' } })
    });
    const r = jsonDe(textoDe(j));
    const cenas = (r.cenas || []).filter(x => x && String(x.fala || '').trim()).slice(0, 8);
    return cenas.length ? { ok: true, cenas } : { ok: false, motivo: 'roteiro vazio' };
  } catch (e) { return { ok: false, motivo: e.message }; }
}

function slug(s) {
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').slice(0, 50).toLowerCase() || 'produto';
}
function avisar(enviar, pct, texto) { try { if (enviar) enviar({ tipo: 'passo', pct, texto }); } catch (e) {} }

module.exports = {
  estado, guardarChave, esquecerChave, preferir,
  carrossel, apresentadoraComProduto, analisarModelo, esquecerMolde, roteiro,
  imagem, escolherGemImagem, escolherGemTexto, escolherOaiImagem, cenasDoCarrossel, jsonDe, USD_IMAGEM
};

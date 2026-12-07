/* =========================================================================
   VÍDEOS DE ANÚNCIO — Produtos → Vídeos de anúncio

   O caminho inteiro de um vídeo curto de venda, sem aparecer na câmera,
   dentro do próprio JeV. O fluxo segue o mesmo raciocínio da "Máquina
   Invisível" do curso que o dono assina (Código Asiático), mas os textos,
   os ganchos e os prompts são nossos: nada foi copiado de lá.

   As cinco escolhas que montam o kit:
     1. Produto       — os seus produtos e os itens de afiliado (Vitrine)
     2. Quem aparece  — personagem, POV, só as mãos ou só o produto
     3. Estilo        — oito jeitos de vender (UGC, unboxing, gancho de 3 s…)
     4. Duração       — 10 segundos, um vídeo só, com a fala do começo ao fim
     5. Detalhe       — o que o dono quiser acrescentar

   O kit sai com: gancho, fala, texto da imagem (ChatGPT ou outra IA),
   texto do vídeo (Google Flow / Veo), frase na tela, legenda e hashtags.
   Depois vem o passo a passo de 4 passos: Imagem → Conferir → Vídeo →
   Publicar. Com a chave da Higgsfield ligada, o vídeo pode sair daqui
   mesmo — sempre com o orçamento mostrado antes de gastar crédito.

   Ao redor do gerador:
     · Produtos          — vitrine com filtros e ordem por comissão
     · Meu personagem    — uma pessoa que não existe, sempre igual
     · Perfil sem rosto  — @, nome, bio e foto do perfil
     · Plano de 30 dias  — um produto e um estilo por dia, com sequência
     · Meus kits         — tudo que já foi gerado, para continuar

   Onde ficam os dados: em CFG.va (configuração da empresa). Assim sincroniza
   com a nuvem junto com ela e não precisa de tabela nova (DB_VERSION igual).
   Só texto e caminhos de arquivo — nunca a imagem em si.
   ========================================================================= */

const VA_QUEM = [
  { id:'pessoa',  n:'Personagem',                 d:'Uma pessoa que não existe mostra o produto e fala dele.', ic:'ti-user' },
  { id:'pov',     n:'POV (visão de quem filma)',  d:'A câmera é o seu olhar: suas mãos com o produto, vistas de cima.', ic:'ti-eye' },
  { id:'maos',    n:'Só as mãos',                 d:'Mãos usando o produto, com narração por cima.', ic:'ti-photo' },
  { id:'produto', n:'Só o produto',               d:'O produto em cena, com narração. O jeito mais simples.', ic:'ti-package' }
];

const VA_ESTILOS = [
  { id:'ugc',     n:'UGC nativo',       d:'Parece filmado no celular, sem cara de anúncio.',
    acao:'uses the product naturally from the very first frame, like a real customer showing a purchase to a friend',
    camera:'Handheld smartphone framing, slight natural shake, the product always in focus.',
    ganchos:['Gente, eu não sabia que precisava disso até testar.',
             'Olha o que chegou aqui em casa e já mudou a minha rotina.',
             'Comprei achando que era exagero e me arrependi de não ter comprado antes.',
             'Se você vive {dor}, presta atenção nisso aqui.'] },
  { id:'unbox',   n:'Unboxing',         d:'Abre, mostra e testa. Ritmo rápido.',
    acao:'opens the package, takes the product out and tries it right away, quick and excited',
    camera:'Close framing on the hands and the box, quick natural movements, the product always visible.',
    ganchos:['Chegou! Bora abrir junto pra ver se presta?',
             'Abrindo o achado mais barato que eu comprei esse mês.',
             'Pedi isso por menos de {preco} e olha o que veio.'] },
  { id:'hook',    n:'Gancho de 3 s',    d:'A primeira frase segura a rolagem.',
    acao:'shows the product to the camera immediately and reacts with surprise, as if revealing a secret',
    camera:'Starts very close on the product, then pulls back slightly to show the person. Energetic handheld movement.',
    ganchos:['Para de rolar: isso aqui custa menos de {preco}.',
             'Ninguém te conta isso sobre {curto}.',
             'Três segundos pra você entender por que todo mundo está comprando isso.',
             'Se você ainda {dor}, para tudo e olha isso.'] },
  { id:'prova',   n:'Prova do produto', d:'Antes e depois, com o resultado na tela.',
    acao:'shows the problem first and then uses the product, revealing a clear before-and-after result in the same continuous shot',
    camera:'Steady handheld close-up on the area being treated, so the change is easy to see.',
    ganchos:['Olha o antes… e agora olha o depois.',
             'Duvidei, testei na frente de vocês e olha o resultado.',
             'Isso aqui resolveu em segundos o que eu tentava resolver há meses.'] },
  { id:'asmr',    n:'ASMR',             d:'Textura, som e close. Sem aparecer.',
    acao:'handles the product slowly, showing texture, opening sounds and satisfying details in extreme close-up',
    camera:'Macro close-up, very slow movements, shallow depth of field, soft light.',
    ganchos:['Só escuta esse som…',
             'O vídeo mais satisfatório que você vai ver hoje.',
             'Repara na textura disso aqui.'] },
  { id:'lista',   n:'Lista rápida',     d:'3 motivos em poucos segundos.',
    acao:'shows the product and counts three reasons on the fingers while demonstrating each one quickly',
    camera:'Medium close handheld framing, quick but smooth changes of angle on the same product.',
    ganchos:['Três motivos pra você ter {curto} em casa.',
             'Três coisas que {curto} faz e ninguém fala.',
             'Um, dois, três: por que eu não largo mais isso.'] },
  { id:'cenas',   n:'Com cenas',        d:'2 a 3 tomadas com cortes, cada uma de um ângulo.',
    acao:'appears in 2 to 3 short shots with clean cuts: first showing the product, then using it, then the result',
    camera:'Three different angles (close-up, medium, over-the-shoulder), clean cuts between shots, nothing static.',
    ganchos:['Olha isso em três ângulos.',
             'Do pacote até o resultado em dez segundos.',
             'Vou te mostrar por que esse é o mais vendido.'] },
  { id:'semfala', n:'Sem fala',         d:'Só imagem e som do produto. A frase na tela vende.',
    acao:'demonstrates the product in silence, letting the result speak for itself',
    camera:'Smooth handheld close-up, satisfying rhythm, the product always in focus.',
    ganchos:['(sem fala: a frase na tela faz o gancho)'] }
];

/* cenário pelo assunto do produto — o lugar onde ele faz sentido */
const VA_CENARIO = [
  [/beleza|pele|cabelo|maquia|creme|serum|sérum|protetor|perfume|unha|cut[ií]cula|depila/i, 'Bright bathroom with a mirror and personal care items softly blurred in the background.'],
  [/cozinha|panela|moedor|caf[eé]|faca|airfryer|liquidific|copo|garrafa|alimento|panettone|tempero/i, 'Clean home kitchen counter with natural daylight from a window.'],
  [/carro|auto|moto|pneu|cera|automotiv|ve[ií]culo/i, 'Inside a home garage next to a clean car, natural daylight.'],
  [/pet|gato|cachorro|c[aã]o\b/i, 'Cozy living room with a pet playing nearby.'],
  [/beb[eê]|fralda|infantil|crian[cç]a|brinquedo/i, 'Soft, bright baby room with light colors.'],
  [/tecnolog|celular|fone|carregador|cabo|eletr[oô]n|gamer|computador|mouse|teclado/i, 'Tidy desk with a laptop and soft lamp light.'],
  [/fitness|academia|treino|massage|suplement/i, 'Home workout corner with a yoga mat, daylight.'],
  [/moda|roupa|cinta|cal[cç]a|bolsa|carteira|sapato|t[eê]nis|rel[oó]gio/i, 'Bedroom with a full-length mirror, warm natural light.'],
  [/limpeza|mancha|lav|roupa branca|sab[aã]o|lixo|desentup|veda|banheiro|pia/i, 'Bright laundry area at home with a washing machine in the background.'],
  [/casa|len[cç]ol|colch[aã]o|mesa|decora|natal|ventilador|organiz/i, 'Bright, tidy living room at home, natural daylight.']
];

/* a dor que o produto resolve, para o gancho — escrita do jeito que se fala */
const VA_DOR = [
  [/mancha|lav|sab[aã]o/i, 'brigando com mancha na roupa'],
  [/pele|creme|serum|sérum|protetor/i, 'com a pele sem brilho'],
  [/cabelo|frizz/i, 'lutando com o frizz'],
  [/limp|sof[aá]|estofado/i, 'sofrendo pra limpar a casa'],
  [/desentup|pia|ralo/i, 'com a pia entupida'],
  [/cozinha|moedor|caf[eé]/i, 'perdendo tempo na cozinha'],
  [/carro|auto|cera/i, 'com o carro sem brilho'],
  [/dor|massage|pesco[cç]o/i, 'com dor no pescoço'],
  [/sono|len[cç]ol|colch[aã]o/i, 'dormindo mal'],
  [/pet|gato|cachorro/i, 'sem saber como entreter o seu pet']
];

/* personagem sorteado: uma pessoa que NÃO existe */
const VA_PESSOA = {
  genero: [['f','Feminino','woman'],['m','Masculino','man']],
  idade:  [['20','20 a 25 anos','in her/his early twenties'],['30','30 a 35 anos','around thirty years old'],
           ['40','40 a 45 anos','in her/his early forties'],['55','50 a 60 anos','in her/his fifties']],
  pele:   [['clara','Clara','fair skin'],['morena','Morena','light brown skin'],['parda','Parda','brown skin'],['negra','Negra','dark brown skin']],
  cabelo: [['liso','Liso','straight hair'],['ondulado','Ondulado','wavy hair'],['cacheado','Cacheado','curly hair'],['curto','Curto','short hair'],['preso','Preso','hair tied back']],
  olhos:  [['castanhos','Castanhos','brown eyes'],['escuros','Escuros','dark eyes'],['verdes','Verdes','green eyes'],['azuis','Azuis','blue eyes']],
  roupa:  [['casual','Casual de casa','casual home clothes'],['academia','Roupa de academia','gym clothes'],['social','Camisa social','a buttoned shirt'],['moletom','Moletom','a comfy hoodie']],
  cenario:[['auto','Combina com o produto',''],['sala','Sala','a bright living room'],['cozinha','Cozinha','a home kitchen'],['quarto','Quarto','a cozy bedroom'],['banheiro','Banheiro','a bright bathroom']]
};
const VA_NOMES = { f:['Bia','Carol','Lu','Rafa','Dani','Mari','Gabi','Nanda','Ju','Lari'],
                   m:['Léo','Rafa','Gui','Teo','Dudu','Caio','Davi','Lucas','Theo','Biel'] };

const VA_NICHOS = [
  ['Casa','ti-home','casa','achadinhos de casa'],['Beleza','ti-sparkles','beleza','beleza e autocuidado'],
  ['Cozinha','ti-tools-kitchen-2','cozinha','utilidades de cozinha'],['Tecnologia','ti-device-mobile','tech','tecnologia barata que funciona'],
  ['Moda','ti-shopping-bag','moda','moda e acessórios'],['Pets','ti-star','pet','achados para pets']
];

/* onde o vídeo vai vender — muda a chamada final, a legenda, o aviso e os
   rótulos que cada rede exige (levantado em dezembro de 2026; regras mudam) */
const VA_DESTINOS = [
  { id:'shopee',  n:'Shopee',                 ic:'ti-shopping-bag',  prog:'shopee',
    cta:'O link tá aqui embaixo!',            ctaLeg:'O link está aqui embaixo.',
    rotulos:['Use o SEU link de afiliado da Shopee (gerado no painel de afiliados)',
             'Marque como publicidade ou parceria paga se a rede oferecer'],
    redes:['Shopee','TikTok','Instagram','Kwai'] },
  { id:'ml',      n:'Mercado Livre',          ic:'ti-shopping-cart', prog:'ml',
    cta:'O link tá na bio!',                  ctaLeg:'O link está na bio.',
    rotulos:['Use o link do painel Afiliados e Criadores, com a etiqueta de rastreio',
             'Não passe o link por encurtador que tire a etiqueta: a venda perde a atribuição',
             'Aviso de publicidade na legenda (o kit já põe)'],
    redes:['Instagram','TikTok','Kwai','Facebook'] },
  { id:'amazon',  n:'Amazon',                 ic:'ti-brand-amazon',  prog:'amazon',
    cta:'Toca no produto marcado aqui no vídeo!', ctaLeg:'O produto está marcado no vídeo e o link está na descrição.',
    rotulos:['No YouTube Shorts: marque o produto no Studio. O primeiro da lista vira o adesivo do Short',
             'O produto precisa ser citado na fala ou no texto (o kit já cita)',
             'O aviso de publicidade é obrigatório no contrato da Amazon (o kit já põe)'],
    redes:['YouTube','Instagram','Facebook'] },
  { id:'tiktok',  n:'TikTok Shop',            ic:'ti-brand-tiktok',  prog:'tiktok',
    cta:'Toca no carrinho aqui embaixo!',     ctaLeg:'Toque no carrinho para ver o produto.',
    rotulos:['Marque o produto do TikTok Shop no vídeo (o carrinho)',
             'Ligue o rótulo "Conteúdo gerado por IA" ao postar',
             'Ligue "Conteúdo de marca / publicidade"'],
    redes:['TikTok'] },
  { id:'magalu',  n:'Magalu',                 ic:'ti-building-store', prog:'magalu',
    cta:'O link tá na bio!',                  ctaLeg:'O link está na bio.',
    rotulos:['Use o link da SUA loja do Parceiro Magalu (magazinevoce)',
             'Aviso de publicidade na legenda (o kit já põe)'],
    redes:['Instagram','TikTok','Facebook','YouTube'] },
  { id:'aliexpress', n:'AliExpress',          ic:'ti-world',         prog:'aliexpress',
    cta:'O link tá na bio!',                  ctaLeg:'O link está na bio.',
    rotulos:['Use o link gerado no AliExpress Portals, com o seu ID de rastreio',
             'Avise que a entrega vem de fora e pode demorar'],
    redes:['Instagram','TikTok','Facebook','YouTube','Pinterest'] },
  { id:'shein',   n:'Shein',                  ic:'ti-shopping-bag',        prog:'shein',
    cta:'O link tá na bio!',                  ctaLeg:'O link está na bio.',
    rotulos:['Use o link de afiliado gerado no app da Shein',
             'Marque como publicidade ou parceria paga se a rede oferecer'],
    redes:['Instagram','TikTok','YouTube','Pinterest'] },
  { id:'temu',    n:'Temu',                   ic:'ti-tag',          prog:'temu',
    cta:'O link tá na bio!',                  ctaLeg:'O link está na bio.',
    rotulos:['Use o seu link de convite da Temu (paga mais por cliente novo)',
             'Aviso de publicidade na legenda (o kit já põe)'],
    redes:['Instagram','TikTok','Facebook','YouTube'] },
  { id:'proprio', n:'Venda direta (meu produto)', ic:'ti-building-store', prog:null,
    cta:'Chama no direct que eu te passo!',   ctaLeg:'Chama no direct ou use o link da bio.',
    rotulos:['Confira preço e estoque antes de postar'],
    redes:['Instagram','TikTok','Facebook','YouTube','Kwai'] }
];
function vaDestino(id){ return VA_DESTINOS.find(x => x.id === id) || VA_DESTINOS[0]; }
function vaDestinoPadrao(p){
  if (!p) return 'shopee';
  if (p.origem === 'produto') return 'proprio';
  const t = String(p.plataforma || '').toLowerCase();
  if (/amazon/.test(t)) return 'amazon';
  if (/mercado/.test(t)) return 'ml';
  if (/tiktok/.test(t)) return 'tiktok';
  if (/magalu|magazine/.test(t)) return 'magalu';
  if (/aliexpress/.test(t)) return 'aliexpress';
  if (/shein/.test(t)) return 'shein';
  if (/temu/.test(t)) return 'temu';
  return 'shopee';
}
/* o link que vai na legenda: na Amazon o sistema monta com a sua tag */
function vaLinkFinal(p, destId){
  const l = String((p && p.link) || '');
  if (destId === 'amazon' && l && typeof afilMontar === 'function' && !/[?&]tag=/.test(l)){
    try { const r = afilMontar('amazon', l); if (r && r.ok) return r.url; } catch (e) {}
  }
  return l;
}

const VA = {
  un:'produtos', aba:'contas', mais:false,
  prodKey:null, quem:'pessoa', persId:'aleatorio', estilo:'ugc', dur:10, detalhe:'', destino:null, ajustar:false,
  kitId:null,
  ordem:'com', preco:0, cat:'Todas',
  pers:{ modo:'rapido', genero:'f', idade:'30', pele:'morena', cabelo:'liso', olhos:'castanhos', roupa:'casual', cenario:'auto', nome:'', previa:null },
  perfil:{ rosto:'', nicho:'Casa' },
  hg:{ orc:null, gerando:false, passo:'', erro:'' }
};
let VA_TXT = {};   /* textos prontos para os botões de copiar */

/* ------------------------------------------------------------- dados */
function vaDados(){
  if (!CFG.va || typeof CFG.va !== 'object') CFG.va = {};
  const d = CFG.va;
  d.kits = Array.isArray(d.kits) ? d.kits : [];
  d.personagens = Array.isArray(d.personagens) ? d.personagens : [];
  d.plano = d.plano || { inicio:null, feitos:[] };
  d.plano.feitos = Array.isArray(d.plano.feitos) ? d.plano.feitos : [];
  d.ativos = Array.isArray(d.ativos) ? d.ativos : [];
  d.contas = Array.isArray(d.contas) ? d.contas : [];
  d.postAuto = Object.assign({ ligado:false, porDia:3 }, d.postAuto || {});
  return d;
}
async function vaSalvar(){ await cfgSalvar(); }

function vaSorteia(lista){ return lista[Math.floor(Math.random() * lista.length)]; }
function vaCap(s){ s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }

/* os produtos: os seus (Produtos) e os de afiliado (Vitrine) numa lista só */
async function vaProdutos(){
  const out = [];
  const meus = (await dbGetAll('produtos').catch(()=>[])).filter(p => p.tipo !== 'Infoproduto' && p.ativo !== false && p.nome);
  meus.forEach(p => {
    const lucro = num(p.preco) - num(p.custo) - num(p.preco) * num(p.taxaPerc) / 100;
    out.push({ key:'p'+p.id, origem:'produto', id:p.id, nome:p.nome, cat:p.cat || '', preco:num(p.preco),
               perc: num(p.preco) ? Math.max(0, lucro) / num(p.preco) * 100 : 0, parte: Math.max(0, lucro),
               link:p.link || '', benef:p.obs || '', vendas:0, rotulo:'Seu lucro', em:p._ts || 0 });
  });
  const afil = (await dbGetAll('programas').catch(()=>[])).filter(p => p.ativo !== false && p.produto);
  afil.forEach(p => {
    const preco = num(p.preco), perc = num(p.comissao);
    out.push({ key:'a'+p.id, origem:'afiliado', id:p.id, nome:p.produto, cat:p.nicho || p.plataforma || '',
               plataforma:p.plataforma || '', preco, perc, parte: preco * perc / 100,
               link:p.url || '', benef:p.beneficio || '', vendas: num((p.rel && p.rel.vendas) != null ? p.rel.vendas : p.vendas),
               capa:p.capa || '', linkLoja:p.linkLoja || '', nota:num(p.nota),
               rotulo:'Sua parte', em:p._ts || 0 });
  });
  return out;
}
function vaCurto(nome){
  /* "Percarbonato 100% Puro Tira Manchas…" → "o percarbonato" — o nome que se fala */
  const limpo = String(nome || '').replace(/[\(\[].*?[\)\]]/g,'').replace(/[-–|,:].*$/,'').trim();
  const pal = limpo.split(/\s+/).filter(w => !/^\d/.test(w)).slice(0, 3).join(' ');
  return (pal || 'isso aqui').toLowerCase();
}
function vaTexto(p){ return [p.nome, p.cat, p.benef, p.plataforma].join(' '); }
function vaCenario(p){
  const t = vaTexto(p);
  const c = VA_CENARIO.find(([re]) => re.test(t));
  return c ? c[1] : 'Bright, tidy room at home, natural daylight.';
}
function vaDor(p){
  const t = vaTexto(p);
  const c = VA_DOR.find(([re]) => re.test(t));
  return c ? c[1] : 'procurando algo que funcione de verdade';
}
function vaHashtags(p){
  const t = vaTexto(p).toLowerCase();
  const tags = ['#achadinhos', '#publi'];
  if (/beleza|pele|cabelo|creme|maquia/.test(t)) tags.push('#beleza', '#autocuidado');
  else if (/cozinha|caf[eé]|moedor/.test(t)) tags.push('#cozinha', '#utilidades');
  else if (/carro|auto|cera/.test(t)) tags.push('#carro', '#automotivo');
  else if (/pet|gato|cachorro/.test(t)) tags.push('#pet', '#gatos');
  else if (/tecnolog|celular|fone|gamer/.test(t)) tags.push('#tecnologia', '#gadgets');
  else if (/moda|roupa|bolsa|carteira/.test(t)) tags.push('#moda', '#look');
  else tags.push('#casa', '#dicasdecasa');
  const plat = String(p.plataforma || '').toLowerCase();
  if (plat.includes('shopee')) tags.push('#shopee');
  else if (plat.includes('mercado')) tags.push('#mercadolivre');
  else if (plat.includes('amazon')) tags.push('#amazon');
  return [...new Set(tags)];
}

/* ------------------------------------------------------- quem aparece */
function vaPessoaEN(o){
  const g = VA_PESSOA.genero.find(x => x[0] === o.genero) || VA_PESSOA.genero[0];
  const pick = (k) => (VA_PESSOA[k].find(x => x[0] === o[k]) || VA_PESSOA[k][0])[2];
  const idade = pick('idade').replace('her/his', o.genero === 'm' ? 'his' : 'her');
  return `${vaCap(g[2])}, ${idade}, ${pick('pele')}, ${pick('cabelo')}, ${pick('olhos')}, wearing ${pick('roupa')}, friendly and natural expression. A fictional person, not a real or famous individual.`;
}
function vaPessoaPT(o){
  const pick = (k) => (VA_PESSOA[k].find(x => x[0] === o[k]) || VA_PESSOA[k][0])[1];
  return `${pick('genero')}, ${pick('idade').toLowerCase()}, pele ${pick('pele').toLowerCase()}, cabelo ${pick('cabelo').toLowerCase()}, olhos ${pick('olhos').toLowerCase()}, ${pick('roupa').toLowerCase()}`;
}
function vaSortearPessoa(genero){
  const o = {};
  Object.keys(VA_PESSOA).forEach(k => { o[k] = vaSorteia(VA_PESSOA[k])[0]; });
  if (genero) o.genero = genero;
  o.cenario = 'auto';
  return o;
}
function vaPersonagem(id){
  const d = vaDados();
  if (id === 'aleatorio' || !id) return null;
  return d.personagens.find(x => String(x.id) === String(id)) || null;
}

/* ------------------------------------------------------- o kit */
function vaGancho(estilo, p, idx){
  const lista = estilo.ganchos;
  const g = lista[((idx % lista.length) + lista.length) % lista.length];
  return g.replace('{curto}', vaCurto(p.nome)).replace('{dor}', vaDor(p))
          .replace('{preco}', p.preco ? moeda(Math.ceil(p.preco)) : 'pouco');
}

function vaFala(estilo, p, gancho, quem, dest){
  dest = dest || VA_DESTINOS[0];
  if (estilo.id === 'semfala') return '';
  const curto = vaCurto(p.nome);
  const benef = String(p.benef || '').split(/[.!?]/)[0].trim();
  const meio = {
    ugc:     benef ? `${vaCap(curto)}: ${benef.toLowerCase()}.` : `${vaCap(curto)} entregou muito mais do que eu esperava.`,
    unbox:   `Veio bem embalado e já dá pra usar na hora.`,
    hook:    benef ? `${vaCap(benef)}.` : `E funciona de verdade.`,
    prova:   `Usei ${curto} uma vez só e a diferença já aparece.`,
    asmr:    `${vaCap(curto)}. Simples assim.`,
    lista:   `Um: é barato. Dois: resolve rápido. Três: quem comprou aprova.`,
    cenas:   benef ? `${vaCap(benef)}.` : `Prático, bonito e cabe no bolso.`
  }[estilo.id] || '';
  const fecho = ((quem === 'produto' || quem === 'maos') ? '' : 'Você compraria? ') + dest.cta;
  return `${gancho} ${meio} ${fecho}`.replace(/\s+/g, ' ').trim();
}

/* ROTEIRO DE 20 SEGUNDOS — o formato que mais segura e vende no Reels/TikTok.
   Cinco blocos, ~50 palavras (fala natural ≈ 2,6 palavras por segundo):
     0–3 s   gancho que para a rolagem
     3–7 s   a dor de quem assiste
     7–13 s  o produto resolvendo, mostrado em uso
     13–17 s a prova (quantos já compraram, ou o que surpreende)
     17–20 s preço e para onde clicar                                     */
function vaFala20(estilo, p, gancho, quem, dest){
  dest = dest || VA_DESTINOS[0];
  if (estilo.id === 'semfala') return '';
  const curto = vaCurto(p.nome);
  const benef = String(p.benef || '').split(/[.!?]/)[0].trim();
  const vendas = num(p.vendas);
  const dor = `Sabe quando você vive ${vaDor(p)}?`;
  const uso = benef ? `Com ${curto}, ${benef.charAt(0).toLowerCase() + benef.slice(1)}.`
                    : `Com ${curto} isso acaba: é só usar e pronto, prático e rápido.`;
  const prova = vendas >= 1000 ? `Não é à toa que já passou de ${vendas >= 10000 ? Math.floor(vendas / 1000) + ' mil' : vendas.toLocaleString('pt-BR')} vendidos.`
              : vendas >= 100 ? `Já são mais de ${vendas} pessoas usando e aprovando.`
              : `E o acabamento é bem melhor do que eu esperava.`;
  const preco = p.preco ? `E tá saindo por só ${moeda(p.preco)}.` : 'E o preço tá muito bom.';
  return [gancho, dor, uso, prova, preco, dest.cta].join(' ').replace(/\s+/g, ' ').trim();
}

function vaFrase(estilo, p){
  const curto = vaCurto(p.nome);
  const benef = String(p.benef || '').split(/[.!?,]/)[0].trim();
  const f = {
    ugc:'O achado que mudou minha rotina', unbox:'Chegou! Vale a pena?', hook:'Para de rolar 👀',
    prova:'Antes ➜ Depois', asmr:'Só escuta 🔊', lista:'3 motivos pra ter', cenas:'Do pacote ao resultado',
    semfala: benef ? vaCap(benef) + '!' : vaCap(curto) + ' que funciona'
  }[estilo.id] || vaCap(curto);
  return f.length > 42 ? f.slice(0, 40) + '…' : f;
}

function vaLegenda(estilo, p, dest){
  dest = dest || VA_DESTINOS[0];
  const curto = vaCurto(p.nome);
  const abre = {
    ugc:`Testei ${curto} e conto tudo.`, unbox:`Abri ${curto} na frente de vocês.`, hook:`Você precisa conhecer ${curto}.`,
    prova:`O antes e depois de ${curto}.`, asmr:`Um minutinho de paz com ${curto}.`, lista:`3 motivos pra ter ${curto}.`,
    cenas:`${vaCap(curto)} do pacote ao resultado.`, semfala:`${vaCap(curto)} em ação.`
  }[estilo.id] || '';
  const t = `${abre} ${dest.ctaLeg}`;
  if (!dest.prog) return t;
  if (typeof afilComAviso === 'function') return afilComAviso(t, dest.prog);
  return t + ' (link de afiliado)';
}

/* o texto da IMAGEM: vira o primeiro quadro do vídeo */
function vaPromptImagem(p, quem, pessoaEN, estilo, detalhe){
  const cena = vaCenario(p);
  const linhas = ['Photorealistic vertical 9:16 photo that looks like it was taken with a regular smartphone, casual and authentic.'];
  linhas.push(`Setting: ${cena}`);
  if (quem === 'pessoa') linhas.push(`Person: ${pessoaEN}`, 'The person is holding the product close to the chest, looking at the camera with a natural smile.');
  if (quem === 'pov')    linhas.push('Point of view from above: only the forearms and hands of the person filming are visible, holding the product.');
  if (quem === 'maos')   linhas.push('Only hands are visible (no face), holding and starting to use the product.');
  if (quem === 'produto')linhas.push('No people. The product stands alone on a surface, centered, well lit.');
  linhas.push(`Product: exactly the product in the attached reference photo (name in Portuguese: "${p.nome}"). Keep its shape, colors, label and every detail identical. It is clearly visible and in focus.`);
  if (estilo.id === 'unbox') linhas.push('The product is half out of its delivery package.');
  if (estilo.id === 'prova') linhas.push('The area that needs the product is visible, so the "before" is clear.');
  if (detalhe) linhas.push(`Extra detail requested: ${detalhe}.`);
  linhas.push('Natural anatomy: two hands, five fingers each. No text, no captions, no logos added, no watermark.');
  return linhas.join('\n');
}

/* o texto do VÍDEO para o Google Flow (Frames to video / Veo) */
function vaPromptVideo(p, quem, pessoaEN, estilo, fala, dur, detalhe){
  const L = [];
  L.push(`Photorealistic vertical 9:16 smartphone video, ${dur} seconds, filmed handheld at home by a regular person, casual and authentic.`);
  L.push(estilo.id === 'cenas'
    ? 'It starts exactly on the reference image (first frame) and then cuts to two more angles of the same scene.'
    : 'One single continuous shot that starts exactly on the reference image: same person, product, objects, setting and lighting.');
  L.push(`Setting: ${vaCenario(p)}`);
  if (quem === 'pessoa') L.push(`One person: ${pessoaEN}`);
  if (quem === 'pov')    L.push('Point of view: the camera is the eyes of the person filming; only their hands and forearms appear.');
  if (quem === 'maos')   L.push('Only hands appear on screen, never a face.');
  if (quem === 'produto')L.push('No people on screen; the product is the only star.');
  L.push(`Product: the item from the reference image ("${p.nome}"). It keeps exactly the same look from the first to the last frame, solid and clearly visible.`);
  if (quem !== 'produto') L.push('Hands: the same simple grip from start to finish, natural anatomy, two hands, five fingers each. Objects stay in the same hand or place until the end.');
  L.push(`Action: from the first moment, the ${quem === 'produto' ? 'product is shown being used' : 'person ' + estilo.acao}. At the end the product comes a little closer to the camera.`);
  L.push(`Camera: ${estilo.camera}`);
  if (fala && quem === 'pessoa') {
    L.push(`The person talks to the camera the whole time, natural and excited, in Brazilian Portuguese with a Brazilian accent, lips in sync, and says: ${fala}`);
    L.push('Voice: natural Brazilian voice that matches the person. Speech fits inside the video length.');
  } else if (fala) {
    L.push(`Voice-over in Brazilian Portuguese, natural and friendly, saying: ${fala}`);
  } else {
    L.push('No speech. Only real product sounds and a light ambient sound.');
  }
  if (detalhe) L.push(`Extra detail requested: ${detalhe}.`);
  L.push('Avoid: on-screen text, subtitles, logos, watermarks, extra hands or fingers, the product changing shape or color, sudden zooms.');
  return L.join('\n');
}

function vaMontarKit(p, op, idxGancho){
  const estilo = VA_ESTILOS.find(e => e.id === op.estilo) || VA_ESTILOS[0];
  let pessoaEN = '', pessoaPT = '', persNome = 'Aleatório';
  if (op.quem === 'pessoa'){
    const salvo = vaPersonagem(op.persId);
    if (salvo){ pessoaEN = salvo.en; pessoaPT = salvo.pt; persNome = salvo.nome; }
    else { const s = op.sorteio || vaSortearPessoa(); pessoaEN = vaPessoaEN(s); pessoaPT = vaPessoaPT(s); op.sorteio = s; }
  }
  const dest = vaDestino(op.destino || vaDestinoPadrao(p));
  const gancho = vaGancho(estilo, p, idxGancho || 0);
  const fala = (num(op.dur) >= 15 ? vaFala20 : vaFala)(estilo, p, estilo.id === 'semfala' ? '' : gancho, op.quem, dest);
  const tags = vaHashtags(p);
  if (dest.id === 'tiktok') tags.push('#tiktokshop');
  if (dest.id === 'ml' && !tags.includes('#mercadolivre')) tags.push('#mercadolivre');
  if (dest.id === 'amazon' && !tags.includes('#amazon')) tags.push('#amazon');
  if (dest.id === 'proprio') { const i = tags.indexOf('#publi'); if (i >= 0) tags.splice(i, 1); }
  return {
    gancho, fala,
    imagem: vaPromptImagem(p, op.quem, pessoaEN, estilo, op.detalhe),
    /* a IA paga faz 10 s por vez: o prompt dela leva a fala curta */
    video:  vaPromptVideo(p, op.quem, pessoaEN, estilo,
              num(op.dur) >= 15 ? vaFala(estilo, p, estilo.id === 'semfala' ? '' : gancho, op.quem, dest) : fala,
              Math.min(num(op.dur) || 10, 10), op.detalhe),
    frase:  vaFrase(estilo, p),
    legenda: vaLegenda(estilo, p, dest),
    hashtags: [...new Set(tags)], destino: dest.id,
    pessoaPT, persNome, sorteio: op.sorteio || null
  };
}

let VA_ULTIMO_ID = 0;
function vaNovoId(){ VA_ULTIMO_ID = Math.max(Date.now(), VA_ULTIMO_ID + 1); return VA_ULTIMO_ID; }

/* monta e guarda um kit — serve para a tela, para o lote e para o piloto */
async function vaCriarKit(p, op, planoDia, extra){
  const idx = Math.floor(Math.random() * 10);
  const t = vaMontarKit(p, op, idx);
  const kit = Object.assign({
    id: vaNovoId(), em: hoje(), prodKey:p.key, prodNome:p.nome, preco:p.preco, parte:p.parte, perc:p.perc,
    rotulo:p.rotulo, link:vaLinkFinal(p, t.destino), linkLoja:p.linkLoja || p.link || '', capa:p.capa || '', plataforma:p.plataforma || '',
    quem:op.quem, persId:op.persId, estilo:op.estilo, dur:op.dur || 10, detalhe:op.detalhe || '', idxGancho:idx,
    ...t, passo:1, imagemPath:'', fotoPath:'', confere:[], videoPath:'', postadoEm:null, planoDia: planoDia || null
  }, extra || {});
  const d = vaDados();
  d.kits.unshift(kit);
  d.kits = d.kits.slice(0, 80);
  await vaSalvar();
  return kit;
}

async function vaGerarKit(planoDia){
  const prods = await vaProdutos();
  const p = prods.find(x => x.key === VA.prodKey);
  if (!p){ toast('Escolha um produto primeiro.', 'aw'); return; }
  const op = { quem:VA.quem, persId:VA.persId, estilo:VA.estilo, dur:VA.dur, detalhe:VA.detalhe, destino:VA.destino };
  const kit = await vaCriarKit(p, op, planoDia);
  VA.kitId = kit.id; VA.hg = { orc:null, gerando:false, passo:'', erro:'' };
  toast('Kit pronto. Siga o passo a passo.', 'ag');
  vaRender();
}

/* a escolha do dia: produto e estilo saem do plano (ou da rotação do dia),
   quem aparece é o seu personagem padrão, a loja sai do próprio produto */
async function vaEscolhaDoDia(diaForcado){
  const d = vaDados();
  const prods = (await vaProdutos()).sort((a,b) => b.parte - a.parte);
  if (!prods.length) return null;
  const doAno = Math.floor((new Date(hoje() + 'T12:00:00') - new Date(hoje().slice(0,4) + '-01-01T12:00:00')) / 86400000);
  const dia = diaForcado || (d.plano.inicio ? vaDiaDoPlano(d.plano.inicio) : null);
  const n = dia ? dia - 1 : doAno;
  const p = prods[n % prods.length];
  const estilo = VA_PLANO_ESTILOS[n % VA_PLANO_ESTILOS.length];
  const pers = d.personagens[0];
  return { p, dia, op:{ quem:'pessoa', persId: pers ? pers.id : 'aleatorio', estilo, dur:10, detalhe:'', destino:null } };
}
async function vaVideoDoDia(){
  const e = await vaEscolhaDoDia();
  if (!e){ toast('Cadastre um produto ou um item de afiliado primeiro.', 'aw'); VA.aba = 'produtos'; vaRender(); return; }
  const kit = await vaCriarKit(e.p, e.op, e.dia);
  VA.kitId = kit.id; VA.aba = 'gerar'; VA.hg = { orc:null, gerando:false, passo:'', erro:'' };
  toast('Vídeo do dia montado.', 'ag');
  vaRender();
}
async function vaTrocarDestino(id){
  const k = vaKit(); if (!k) return;
  const prods = await vaProdutos();
  const p = prods.find(x => x.key === k.prodKey) || { nome:k.prodNome, preco:k.preco, cat:'', benef:'', plataforma:k.plataforma, link:k.linkLoja };
  const op = { quem:k.quem, persId:k.persId, estilo:k.estilo, dur:k.dur, detalhe:k.detalhe, sorteio:k.sorteio, destino:id };
  Object.assign(k, vaMontarKit(p, op, k.idxGancho || 0));
  k.link = vaLinkFinal(p, id);
  await vaSalvar(); vaRender();
}

function vaKit(){ return vaDados().kits.find(k => k.id === VA.kitId) || null; }

async function vaOutroGancho(){
  const k = vaKit(); if (!k) return;
  const prods = await vaProdutos();
  const p = prods.find(x => x.key === k.prodKey) || { nome:k.prodNome, preco:k.preco, cat:'', benef:'', plataforma:k.plataforma };
  const op = { quem:k.quem, persId:k.persId, estilo:k.estilo, dur:k.dur, detalhe:k.detalhe, sorteio:k.sorteio, destino:k.destino };
  k.idxGancho = (k.idxGancho || 0) + 1;
  Object.assign(k, vaMontarKit(p, op, k.idxGancho));
  await vaSalvar();
  toast('Gancho novo. O texto do vídeo já foi refeito com ele.');
  vaRender();
}

/* ------------------------------------------------------- copiar */
function vaGuardaTexto(k, t){ VA_TXT[k] = t; return k; }
async function vaCopiar(k){
  const t = VA_TXT[k]; if (t == null) return;
  try { await navigator.clipboard.writeText(t); toast('Copiado.'); }
  catch (e) { toast('Não consegui copiar. Selecione o texto e use Ctrl+C.', 'aw'); }
}
function vaCaixa(titulo, chave, texto, ic, mono){
  vaGuardaTexto(chave, texto);
  return `<div class="card" style="margin-bottom:10px"><div class="hd"><i class="ti ${ic || 'ti-file-text'}"></i>${titulo}<span class="sp"></span>
      <button class="btn sm gh" onclick="vaCopiar('${chave}')"><i class="ti ti-copy"></i>Copiar</button></div>
    <div class="bd" style="white-space:pre-wrap;${mono ? 'font-family:ui-monospace,Consolas,monospace;font-size:12px;' : ''}max-height:260px;overflow:auto">${esc(texto)}</div></div>`;
}
function vaKitTextoTodo(k){
  return [`KIT DE VÍDEO — ${k.prodNome}`, `${k.dur}s · ${(VA_QUEM.find(q=>q.id===k.quem)||{}).n} · ${(VA_ESTILOS.find(e=>e.id===k.estilo)||{}).n}`,
    '', 'GANCHO', k.gancho, '', 'FALA', k.fala || '(sem fala)', '', 'TEXTO DA IMAGEM (anexe a foto do produto)', k.imagem,
    '', 'TEXTO DO VÍDEO (Google Flow → Frames to video)', k.video, '', 'FRASE NA TELA', k.frase,
    '', 'LEGENDA DO POST', k.legenda, k.hashtags.join(' '), '', 'LINK', k.link || '(sem link cadastrado)'].join('\n');
}

/* ------------------------------------------------------- tela principal */
async function prodTabVideoAnuncio(un){
  VA.un = un || 'produtos';
  await vaRender();
}
function vaIr(aba){ VA.aba = aba; if (aba !== 'gerar') VA.kitId = VA.kitId; vaRender(); }
function vaSet(k, v){ VA[k] = v; vaRender(); }

async function vaRender(){
  const body = document.getElementById('prd-body-' + VA.un);
  if (!body) return;
  VA_TXT = {};
  vaDados();
  const abas = [['contas','Contas e postagem','ti-users'],['lojas','Lojas de afiliado','ti-building-store'],
                ['produtos','Produtos','ti-shopping-bag'],['gerar','Gerar vídeo','ti-video-plus'],
                ['pers','Meu personagem','ti-user-plus'],['perfil','Perfil sem rosto','ti-user-check'],
                ['plano','Plano de 30 dias','ti-calendar-check'],['kits','Meus kits','ti-folder']];
  /* o dia a dia é só a lista Produtos do dia (no Catálogo), as contas e as lojas;
     as ferramentas manuais ficam guardadas em "Mais ferramentas" */
  const principais = ['contas','lojas'];
  const avancado = !principais.includes(VA.aba);
  const mostrar = abas.filter(([id]) => principais.includes(id) || VA.mais || avancado);
  let h = `<div class="al ai" style="margin-bottom:10px"><i class="ti ti-video"></i><div><b>Os vídeos se fazem sozinhos.</b>
      Use <b>Produzir</b> e <b>Publicar</b> na lista <b>Produtos do dia</b>, no Catálogo. Aqui ficam as suas contas e as lojas de afiliado.</div></div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
      ${mostrar.map(([id, n, ic]) => `<span class="chip ${VA.aba===id?'on':''}" onclick="vaIr('${id}')"><i class="ti ${ic}"></i> ${n}</span>`).join('')}
      <span class="chip" onclick="VA.mais=!VA.mais;${avancado ? "VA.aba='contas';" : ''}vaRender()"><i class="ti ti-tool"></i> ${VA.mais || avancado ? 'Esconder ferramentas manuais' : 'Mais ferramentas'}</span>
    </div><div id="va-corpo"></div>`;
  await vaHgEstado();
  body.innerHTML = h;
  const corpo = document.getElementById('va-corpo');
  if (VA.aba === 'produtos') corpo.innerHTML = await vaHTMLProdutos();
  if (VA.aba === 'gerar')    corpo.innerHTML = await vaHTMLGerar();
  if (VA.aba === 'pers')     corpo.innerHTML = vaHTMLPersonagem();
  if (VA.aba === 'perfil')   corpo.innerHTML = vaHTMLPerfil();
  if (VA.aba === 'plano')    corpo.innerHTML = await vaHTMLPlano();
  if (VA.aba === 'kits')     corpo.innerHTML = vaHTMLKits();
  if (VA.aba === 'contas')   { corpo.innerHTML = await vaHTMLContas(); vaContasChecar(); }
  if (VA.aba === 'lojas')    { corpo.innerHTML = vaHTMLLojas(); if (!VA.shEst) vaShEstado(false); }
}

async function vaShEstado(forcar){
  const app = (typeof APP === 'function') ? APP() : null;
  if (!app || !app.shEstado){ VA.shEst = { semPeca:true }; }
  else { try { VA.shEst = await app.shEstado(); } catch (e) { VA.shEst = { temChave:false }; } }
  if (VA.aba === 'lojas' && document.getElementById('va-corpo')) document.getElementById('va-corpo').innerHTML = vaHTMLLojas();
}
async function vaShGuardar(){
  const app = (typeof APP === 'function') ? APP() : null;
  if (!app || !app.shGuardarChave){ toast('Isto funciona no aplicativo do Windows.', 'aw'); return; }
  const a = document.getElementById('va-sh-id'), b = document.getElementById('va-sh-seg');
  const id = String(a && a.value || '').trim(), sg = String(b && b.value || '').trim();
  if (!id || !sg){ toast('Cole o App ID e o Secret.', 'aw'); return; }
  const r = await app.shGuardarChave(id, sg);
  if (a) a.value = ''; if (b) b.value = '';
  if (!r || !r.ok){ toast((r && r.motivo) || 'Não consegui guardar a chave.', 'aw'); return; }
  await vaShEstado(true);
  if (VA.shEst && VA.shEst.valendo){ toast('Chave da Shopee funcionando. Buscando os produtos…', 'ag'); vaGarimpoDoDia(true); }
  else toast((VA.shEst && VA.shEst.recado) || 'Chave guardada.', 'aw');
}

/* ------------------------------------------------ aba Lojas de afiliado
   Onde se cadastrar e onde guardar o seu código de cada loja. O cadastro
   é sempre feito por você no site da loja (pede CPF, banco e o aceite dos
   termos); o JeV só abre a página certa e guarda o código depois. */
function vaHTMLLojas(){
  if (typeof AFIL_PROG !== 'object') return `<div class="empty"><i class="ti ti-building-store"></i><b>Atualize o programa</b></div>`;
  const c = afilCodigos();
  const ids = AFIL_IDS;
  const feitos = ids.filter(id => String(c[id] || '').trim()).length;
  const linhas = ids.map((id, i) => {
    const p = AFIL_PROG[id], cad = (typeof AFIL_CADASTRO === 'object' && AFIL_CADASTRO[id]) || { url:p.painel, pede:'' };
    const tem = !!String(c[id] || '').trim();
    return `<tr><td><b><i class="ti ${p.ic}"></i> ${esc(p.nome)}</b>${i < 4 ? ' <span class="st s-ok">comece por esta</span>' : ''}
        <div class="tt">${esc(cad.pede)}</div></td>
      <td class="r n">${p.com[0]}–${p.com[1]}%</td>
      <td>${tem ? `<span class="st s-ok"><i class="ti ti-circle-check"></i> cadastrado</span>` : `<span class="st s-pend">falta cadastrar</span>`}</td>
      <td><input id="af-${id}" value="${esc(c[id] || '')}" placeholder="${esc(p.exemplo)}" style="width:100%;box-sizing:border-box"><div class="hint">${esc(p.campo)}</div></td>
      <td style="white-space:nowrap">
        <button class="btn sm ${tem?'gh':'gn'}" onclick="abrirFora('${cad.url}')"><i class="ti ti-user-plus"></i>Cadastrar</button>
        <button class="btn sm gh" onclick="abrirFora('${p.painel}')"><i class="ti ti-external-link"></i>Painel</button></td></tr>`;
  }).join('');
  const redes = (typeof PROG_CATALOGO === 'object') ? PROG_CATALOGO.filter(x => x.t === 'Rede' || x.n === 'Hotmart') : [];
  const sh = VA.shEst || {};
  const shCard = `<div class="card" style="margin-bottom:10px;border:2px solid #EE4D2D"><div class="hd"><i class="ti ti-shopping-bag" style="color:#EE4D2D"></i>Shopee: achar os produtos e gerar o seu link sozinho</div><div class="bd">
    ${sh.temChave ? `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <span class="st ${sh.valendo?'s-ok':'s-pend'}"><i class="ti ${sh.valendo?'ti-circle-check':'ti-alert-circle'}"></i> ${sh.valendo ? 'Chave funcionando: os produtos da Shopee chegam com o seu link' : esc(sh.recado || 'Chave guardada, mas a Shopee não aceitou')}</span>
        <button class="btn sm gh" onclick="vaShEstado(true)"><i class="ti ti-refresh"></i>Testar de novo</button>
        <button class="btn sm gn" onclick="vaGarimpoDoDia(true)"><i class="ti ti-search"></i>Buscar produtos agora</button></div>`
    : `<div class="tt" style="margin-bottom:8px">Entre no <a href="#" onclick="abrirFora('https://affiliate.shopee.com.br/');return false"><b>painel de afiliados da Shopee</b></a>, abra o menu <b>Open API</b>, peça o acesso e copie o <b>App ID</b> e o <b>Secret</b>. Com eles, o JeV busca todo dia os produtos que mais vendem e que mais pagam, já com o SEU link. Fica guardado só neste computador.</div>
      <div class="fr3" style="align-items:end">
        <div class="fg"><label>App ID</label><input id="va-sh-id" autocomplete="off" spellcheck="false"></div>
        <div class="fg"><label>Secret</label><input id="va-sh-seg" type="password" autocomplete="off" spellcheck="false"></div>
        <div class="fg"><button class="btn gn" onclick="vaShGuardar()"><i class="ti ti-device-floppy"></i>Guardar a chave</button></div></div>
      ${sh.semPeca ? `<div class="tt">Funciona no aplicativo do Windows.</div>` : ''}`}
  </div></div>`;
  return shCard + `<div class="card" style="margin-bottom:10px"><div class="hd"><i class="ti ti-building-store"></i>Lojas de afiliado (${feitos} de ${ids.length} com código)
      <span class="sp"></span><button class="btn sm gn" onclick="afilSalvarCodigos()"><i class="ti ti-device-floppy"></i>Salvar os códigos</button></div><div class="bd">
    <div class="tt" style="margin-bottom:8px">1. Clique em <b>Cadastrar</b> e faça o cadastro no site da loja (pede CPF, conta no banco e o aceite dos termos: é você quem faz).
      2. Quando for aprovado, copie o seu código ou tag do painel e cole aqui. 3. Cada loja vira um <b>destino</b> no Gerar vídeo, e a legenda sai com o aviso de publicidade.</div>
    <table><thead><tr><th>Loja</th><th class="r">Comissão</th><th>Situação</th><th>Seu código</th><th></th></tr></thead><tbody>${linhas}</tbody></table>
    <div class="tt" style="margin-top:8px">As comissões são faixas típicas. Quem manda é o painel de cada loja.</div>
  </div></div>
  ${redes.length ? `<div class="card"><div class="hd"><i class="ti ti-link"></i>Redes com várias lojas num cadastro só</div><div class="bd">
    <div class="tt" style="margin-bottom:8px">Um cadastro dá acesso a muitas lojas (Kabum, Carrefour, Netshoes e outras). Os produtos delas entram pela Vitrine de afiliados.</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap">${redes.map(x => `<button class="btn sm gh" onclick="abrirFora('${x.url}')"><i class="ti ti-external-link"></i>${esc(x.n)}</button>`).join('')}</div>
  </div></div>` : ''}`;
}

/* ------------------------------------------------------- aba Produtos */
async function vaHTMLProdutos(){
  let lista = await vaProdutos();
  const cats = ['Todas', ...[...new Set(lista.map(p => p.cat).filter(Boolean))].sort()];
  if (VA.cat !== 'Todas') lista = lista.filter(p => p.cat === VA.cat);
  if (VA.preco) lista = lista.filter(p => p.preco <= VA.preco);
  const ord = { com:(a,b)=>b.parte-a.parte, perc:(a,b)=>b.perc-a.perc, vendas:(a,b)=>b.vendas-a.vendas, novos:(a,b)=>b.em-a.em };
  lista.sort(ord[VA.ordem] || ord.com);
  const chip = (k, v, n) => `<span class="chip ${VA[k]===v?'on':''}" onclick="vaSet('${k}',${typeof v==='string'?`'${v}'`:v})">${n}</span>`;
  let h = `<div class="card" style="margin-bottom:10px"><div class="bd">
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px"><b class="tt" style="align-self:center;margin-right:4px">ORDEM</b>
        ${chip('ordem','com','Maior ganho por venda')}${chip('ordem','perc','Maior %')}${chip('ordem','vendas','Mais vendidos')}${chip('ordem','novos','Mais recentes')}</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px"><b class="tt" style="align-self:center;margin-right:4px">PREÇO</b>
        ${chip('preco',50,'Até R$ 50')}${chip('preco',100,'Até R$ 100')}${chip('preco',200,'Até R$ 200')}${chip('preco',500,'Até R$ 500')}${chip('preco',0,'Qualquer preço')}</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px"><b class="tt" style="align-self:center;margin-right:4px">CATEGORIA</b>
        ${(VA._cats = cats).map((c, i) => `<span class="chip ${VA.cat===c?'on':''}" onclick="vaSet('cat', VA._cats[${i}])">${esc(c)}</span>`).join('')}</div>
    </div></div>`;
  if (!lista.length){
    return h + `<div class="empty"><i class="ti ti-package-off"></i><b>Nenhum produto aqui ainda</b>
      Cadastre na aba "Catálogo e estoque" ou na "Vitrine de afiliados" (o Garimpo também cadastra sozinho).</div>`;
  }
  h += `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px">`;
  lista.forEach((p, i) => {
    if (p.link) vaGuardaTexto('link:'+p.key, p.link);
    h += `<div class="card"><div class="bd">
      <div class="tt">#${i+1} · ${esc(p.cat || (p.origem==='afiliado'?'Afiliado':'Produto'))}${p.vendas?` · ${p.vendas.toLocaleString('pt-BR')} vendas`:''}</div>
      <div style="font-weight:700;margin:4px 0 8px;line-height:1.3">${esc(p.nome)}</div>
      ${p.benef?`<div class="tt" style="margin-bottom:8px">${esc(String(p.benef).slice(0,120))}</div>`:''}
      <div style="display:flex;align-items:baseline;gap:8px;margin-bottom:10px">
        <span class="tt">${p.rotulo.toUpperCase()} ${p.perc?String(p.perc.toFixed(0))+'%':''}</span>
        <b style="font-size:18px;color:var(--green)">${moeda(p.parte)}</b>
        <span class="tt">por venda de ${moeda(p.preco)}</span></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${p.link?`<button class="btn sm gh" onclick="vaCopiar('link:${p.key}')"><i class="ti ti-link"></i>Copiar meu link</button>`
                :`<button class="btn sm gh" onclick="${p.origem==='afiliado'?`progForm(${p.id})`:`prodForm(${p.id},'produtos')`}"><i class="ti ti-link-plus"></i>Pôr meu link</button>`}
        <button class="btn sm gn" onclick="vaUsarProduto('${p.key}')"><i class="ti ti-video-plus"></i>Gerar vídeo</button></div>
    </div></div>`;
  });
  return h + `</div>`;
}
function vaUsarProduto(key){ VA.prodKey = key; VA.destino = null; VA.kitId = null; VA.ajustar = true; VA.aba = 'gerar'; vaRender(); }

/* ------------------------------------------------------- aba Gerar vídeo */
async function vaHTMLGerar(){
  const prods = await vaProdutos();
  if (!VA.prodKey && prods.length) VA.prodKey = [...prods].sort((a,b)=>b.parte-a.parte)[0].key;
  const d = vaDados();
  const p = prods.find(x => x.key === VA.prodKey);
  const k = vaKit();

  const esquerda = k ? vaHTMLKit(k) : (await vaHTMLDoDia(d)) +
    (VA.ajustar ? vaHTMLEscolhas(prods, d)
      : `<button class="btn gh" onclick="VA.ajustar=true;vaRender()"><i class="ti ti-adjustments"></i>Ajustar as escolhas (produto, quem aparece, estilo, loja)</button>`);
  const quem = VA_QUEM.find(q => q.id === VA.quem) || VA_QUEM[0];
  const est = VA_ESTILOS.find(e => e.id === VA.estilo) || VA_ESTILOS[0];
  const pers = VA.quem === 'pessoa' ? ((vaPersonagem(VA.persId) || {}).nome || 'Aleatório') : quem.n;

  const resumo = `<div class="card" style="position:sticky;top:8px"><div class="hd"><i class="ti ti-device-mobile"></i>Vídeo 9:16 · ${VA.dur} s</div><div class="bd">
      <div class="tt">${esc(pers)}</div>
      <div style="font-weight:700;margin:6px 0">${p ? esc(p.nome) : '<span class="tt">escolha um produto</span>'}</div>
      <div class="tt" style="margin-bottom:12px">${esc(est.n)}</div>
      <button class="btn gn" style="width:100%" onclick="vaGerarKit()"><i class="ti ti-wand"></i>${k ? 'Gerar outra versão' : 'Gerar meu kit'}</button>
      ${k ? `<button class="btn gh" style="width:100%;margin-top:6px" onclick="VA.kitId=null;vaRender()"><i class="ti ti-arrow-left"></i>Voltar às escolhas</button>` : ''}
      <div class="tt" style="margin-top:8px">Imagem no ChatGPT + vídeo no Google Flow, ou tudo aqui pela Higgsfield.</div>
    </div></div>
    <div class="card" style="margin-top:10px"><div class="hd"><i class="ti ti-folder"></i>Seus kits</div><div class="bd">
      ${d.kits.length ? d.kits.slice(0, 6).map(x => `<div style="display:flex;gap:6px;align-items:center;padding:5px 0;border-bottom:1px solid var(--line)">
          <div style="flex:1;cursor:pointer" onclick="vaAbrirKit(${x.id})"><div style="font-weight:600;font-size:12.5px">${esc(x.prodNome.slice(0,48))}</div>
          <div class="tt">${esc(dbr(x.em))} · ${x.dur}s · ${esc((VA_ESTILOS.find(e=>e.id===x.estilo)||{}).n||'')}${x.postadoEm?' · postado':''}</div></div>
          <button class="ib" title="Apagar kit" onclick="vaApagarKit(${x.id})"><i class="ti ti-trash"></i></button></div>`).join('')
        : '<span class="tt">Nenhum kit ainda.</span>'}
    </div></div>`;
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:14px;align-items:start">
    <div>${esquerda}</div><div>${resumo}</div></div>`;
}

async function vaHTMLDoDia(d){
  const e = await vaEscolhaDoDia();
  const fila = d.kits.filter(k => k.auto && !k.postadoEm);
  let h = '';
  if (fila.length){
    h += `<div class="card" style="margin-bottom:10px;border:1px solid var(--green)"><div class="hd"><i class="ti ti-inbox"></i>Para aprovar (${fila.length})</div><div class="bd">
      ${fila.map(k => `<div style="display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line)">
        <div style="flex:1"><b>${esc(k.prodNome.slice(0,60))}</b><div class="tt">${esc(dbr(k.em))} · ${esc((VA_ESTILOS.find(x=>x.id===k.estilo)||{}).n||'')} · ${esc(vaDestino(k.destino).n)} · ${k.videoPath?'vídeo pronto':'só o kit (falta o vídeo)'}</div></div>
        <button class="btn sm gn" onclick="vaAbrirKit(${k.id}${k.videoPath?',4':''})"><i class="ti ti-eye-check"></i>${k.videoPath?'Ver e aprovar':'Abrir'}</button></div>`).join('')}
    </div></div>`;
  }
  if (!e) return h;
  const est = VA_ESTILOS.find(x => x.id === e.op.estilo) || VA_ESTILOS[0];
  const pers = vaPersonagem(e.op.persId);
  h += `<div class="card" style="margin-bottom:10px;border:2px solid var(--brand)"><div class="hd"><i class="ti ti-bolt"></i>Vídeo do dia · 1 clique${e.dia?` · dia ${e.dia} do plano`:''}</div><div class="bd">
      <div style="font-weight:700;font-size:15px">${esc(e.p.nome)}</div>
      <div class="tt" style="margin:4px 0 10px">${esc(est.n)} · ${esc(pers ? pers.nome : 'personagem sorteado')} · ${esc(vaDestino(vaDestinoPadrao(e.p)).n)} · ${e.p.rotulo.toLowerCase()} ${moeda(e.p.parte)} por venda</div>
      <button class="btn gn" onclick="vaVideoDoDia()"><i class="ti ti-wand"></i>Fazer o vídeo de hoje</button>
      <div class="tt" style="margin-top:8px">O sistema escolhe sozinho: o produto que mais paga (na ordem do plano), o seu personagem padrão, o estilo da vez e a loja do produto.</div>
    </div></div>`;
  return h;
}

function vaHTMLEscolhas(prods, d){
  const ord = [...prods].sort((a,b)=>b.parte-a.parte);
  let h = `<div class="card" style="margin-bottom:10px"><div class="hd"><i class="ti ti-number-1"></i>Produto<span class="sp"></span>
      <button class="btn sm gh" onclick="vaIr('produtos')">Ver todos</button></div><div class="bd">`;
  if (!ord.length) h += `<div class="empty"><i class="ti ti-package-off"></i><b>Nenhum produto cadastrado</b>Cadastre um produto ou um item de afiliado primeiro.</div>`;
  else h += `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px;max-height:260px;overflow:auto">
      ${ord.slice(0, 30).map(p => `<div class="chip ${VA.prodKey===p.key?'on':''}" style="border-radius:10px;padding:8px 10px" onclick="VA.destino=null;vaSet('prodKey','${p.key}')">
        <div style="font-weight:600;line-height:1.25">${esc(p.nome.slice(0,70))}</div>
        <div style="opacity:.8;font-weight:500">${p.rotulo.toLowerCase()} ${moeda(p.parte)}</div></div>`).join('')}</div>`;
  h += `</div></div>`;

  h += `<div class="card" style="margin-bottom:10px"><div class="hd"><i class="ti ti-number-2"></i>Quem aparece</div><div class="bd">
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px">
      ${VA_QUEM.map(q => `<div class="chip ${VA.quem===q.id?'on':''}" style="border-radius:10px;padding:10px" onclick="vaSet('quem','${q.id}')">
        <div style="font-weight:700"><i class="ti ${q.ic}"></i> ${q.n}</div><div style="opacity:.85;font-weight:500">${q.d}</div></div>`).join('')}</div>`;
  if (VA.quem === 'pessoa'){
    h += `<div class="tt" style="margin:10px 0 6px">QUAL PERSONAGEM?</div><div style="display:flex;flex-wrap:wrap;gap:6px">
      <span class="chip ${VA.persId==='aleatorio'?'on':''}" onclick="vaSet('persId','aleatorio')">Aleatório · a IA inventa</span>
      ${d.personagens.map(x => `<span class="chip ${String(VA.persId)===String(x.id)?'on':''}" onclick="vaSet('persId','${x.id}')"><i class="ti ti-user"></i> ${esc(x.nome)}</span>`).join('')}
      <span class="chip" onclick="vaIr('pers')"><i class="ti ti-plus"></i> Criar</span></div>
      ${!d.personagens.length ? `<div class="tt" style="margin-top:6px">Sem personagem salvo, cada kit sai com uma pessoa diferente. Quer alguém sempre igual? Crie em "Meu personagem".</div>` : ''}`;
  }
  h += `</div></div>`;

  h += `<div class="card" style="margin-bottom:10px"><div class="hd"><i class="ti ti-number-3"></i>Estilo</div><div class="bd">
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:6px">
      ${VA_ESTILOS.map(e => `<div class="chip ${VA.estilo===e.id?'on':''}" style="border-radius:10px;padding:10px" onclick="vaSet('estilo','${e.id}')">
        <div style="font-weight:700">${e.n}</div><div style="opacity:.85;font-weight:500">${e.d}</div></div>`).join('')}</div></div></div>`;

  const pSel = prods.find(x => x.key === VA.prodKey);
  const dSel = VA.destino || vaDestinoPadrao(pSel);
  h += `<div class="card" style="margin-bottom:10px"><div class="hd"><i class="ti ti-building-store"></i>Onde vai vender</div><div class="bd">
    <div style="display:flex;flex-wrap:wrap;gap:6px">
      ${VA_DESTINOS.map(x => `<span class="chip ${dSel===x.id?'on':''}" onclick="vaSet('destino','${x.id}')"><i class="ti ${x.ic}"></i> ${x.n}</span>`).join('')}</div>
    <div class="tt" style="margin-top:6px">Muda a chamada do fim do vídeo, a legenda, o aviso de publicidade e o que cada rede exige.${VA.destino?'':' (escolhido pela loja do produto)'}</div></div></div>`;
  h += `<div class="card" style="margin-bottom:10px"><div class="hd"><i class="ti ti-number-4"></i>Duração</div><div class="bd">
      <b style="font-size:18px">${VA.dur} s</b> <span class="tt">o tempo certo para mostrar o produto e chamar para o link</span></div></div>`;

  h += `<div class="card" style="margin-bottom:10px"><div class="hd"><i class="ti ti-pencil"></i>Algum detalhe? <span class="tt">(opcional)</span></div><div class="bd">
      <input id="va-det" value="${esc(VA.detalhe)}" oninput="VA.detalhe=this.value" placeholder="Ex.: mostrar na cozinha, falar do preço, público de mães…" style="width:100%"></div></div>
    <button class="btn gn" onclick="vaGerarKit()"><i class="ti ti-wand"></i>Gerar meu kit</button>`;
  return h;
}

/* ------------------------------------------------------- o kit aberto */
function vaHTMLKit(k){
  const passos = [['Imagem','ti-photo'],['Conferir','ti-checklist'],['Vídeo','ti-video'],['Publicar','ti-send']];
  const tudo = vaGuardaTexto('tudo', vaKitTextoTodo(k));
  let h = `<div class="card" style="margin-bottom:10px"><div class="hd"><i class="ti ti-movie"></i>Seu kit de vídeo · ${k.dur} segundos<span class="sp"></span>
      <button class="btn sm gh" onclick="vaCopiar('${tudo}')"><i class="ti ti-copy"></i>Copiar tudo</button></div><div class="bd">
      <div style="font-weight:700;font-size:15px;margin-bottom:8px">${esc(k.prodNome)}</div>
      ${k.pessoaPT ? `<div class="tt" style="margin-bottom:8px"><i class="ti ti-user"></i> ${esc(k.persNome)} — ${esc(k.pessoaPT)}</div>` : ''}
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"><span class="tt" style="align-self:center">VENDE EM</span>
        ${VA_DESTINOS.map(x => `<span class="chip ${k.destino===x.id?'on':''}" style="padding:4px 10px" onclick="vaTrocarDestino('${x.id}')"><i class="ti ${x.ic}"></i> ${x.n}</span>`).join('')}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${passos.map(([n, ic], i) => { const num_ = i + 1; const liberado = num_ <= Math.max(k.passo, 1) || (num_ === 4 && k.passo >= 4);
          return `<span class="chip ${k.passo===num_?'on':''}" style="${liberado?'':'opacity:.45;pointer-events:none'}" onclick="vaPasso(${num_})"><i class="ti ${ic}"></i> ${num_}. ${n}</span>`; }).join('')}
      </div></div></div>`;
  if (k.passo === 1) h += vaHTMLPasso1(k);
  if (k.passo === 2) h += vaHTMLPasso2(k);
  if (k.passo === 3) h += vaHTMLPasso3(k);
  if (k.passo === 4) h += vaHTMLPasso4(k);
  return h;
}
async function vaPasso(n){ const k = vaKit(); if (!k) return; k.passo = n; await vaSalvar(); vaRender(); }
async function vaAbrirKit(id, passo){
  VA.kitId = id; VA.aba = 'gerar'; VA.hg = { orc:null, gerando:false, passo:'', erro:'' };
  const k = vaKit(); if (k && passo){ k.passo = passo; await vaSalvar(); }
  vaRender();
}
function vaApagarKit(id){
  confirmar('Apagar kit', 'O kit sai da lista. Os arquivos de imagem e vídeo no computador continuam onde estão.', async () => {
    const d = vaDados(); d.kits = d.kits.filter(k => k.id !== id);
    if (VA.kitId === id) VA.kitId = null;
    await vaSalvar(); toast('Kit apagado.', 'aw'); vaRender();
  });
}

function vaAbrirArquivo(c){
  const d = (typeof APP === 'function') ? APP() : null;
  if (d && d.estAbrirPasta) d.estAbrirPasta(c); else toast('Isso abre no aplicativo do Windows.', 'aw');
}
function vaArquivoURL(caminho){
  if (!caminho) return '';
  return 'file:///' + String(caminho).replace(/\\/g, '/').replace(/^\/+/, '');
}

function vaTemHg(){ try { return (typeof hggTem === 'function') && hggTem(); } catch (e) { return false; } }
function vaHTMLAtalho(k){
  if (!vaTemHg()) return '';
  const hg = VA.hg || {};
  return `<div class="card" style="margin-bottom:10px;border:2px solid var(--green)"><div class="hd"><i class="ti ti-bolt"></i>Atalho: vídeo pronto aqui, sem passo a passo</div><div class="bd">
    <div class="tt" style="margin-bottom:8px">O JeV baixa a foto do anúncio, a Higgsfield faz a pessoa com O produto e põe em movimento com a fala do kit. Imagem, conferência e vídeo num passo só. Antes de gastar crédito, aparece a conta.</div>
    ${k.fotoPath ? `<div class="tt" style="margin-bottom:6px"><i class="ti ti-photo"></i> Foto do produto: ${esc(String(k.fotoPath).split(/[\\/]/).pop())}</div>` : ''}
    ${vaSemChaveHg() ? vaHTMLChaveHg(true)
      : hg.erro ? `<div class="al ae"><i class="ti ti-alert-circle"></i>${esc(hg.erro)}</div>` : ''}
    ${hg.gerando ? `<div class="al ai"><i class="ti ti-loader-2"></i>${esc(hg.passo || 'começando')}… pode levar alguns minutos.</div>`
      : hg.orc ? `<div class="al aw"><i class="ti ti-coin"></i><div>Custo estimado: <b>${esc(String(hg.orc.conta.creditos))} créditos</b> (cerca de US$ ${esc(String(hg.orc.conta.usd))}${typeof hggEmReais==='function'?' ≈ '+esc(hggEmReais(hg.orc.conta.usd)):''}).
            ${hg.orc.passouDoTeto ? ' <b>Passa do teto que você definiu.</b>' : ''}</div></div>
          <button class="btn gn" onclick="vaHgGerar()"><i class="ti ti-player-play"></i>Confirmar e fazer o vídeo</button>
          <button class="btn gh" onclick="VA.hg.orc=null;vaRender()">Cancelar</button>`
      : vaSemChaveHg() ? ''
      : `<button class="btn gn" onclick="vaHgOrcar()"><i class="ti ti-calculator"></i>Fazer o vídeo pronto (ver o custo antes)</button>
         <label class="btn sm gh" style="cursor:pointer;margin-left:6px"><i class="ti ti-upload"></i>Escolher a foto do produto
           <input type="file" accept="image/*" style="display:none" onchange="vaEscolherArquivo(this,'fotoPath')"></label>`}
  </div></div>`;
}
/* a foto real do produto: é ela que impede a IA de desenhar outro produto */
async function vaGarantirFoto(k){
  if (k.fotoPath && /[\\/]/.test(k.fotoPath)) return k.fotoPath;
  if (k.imagemPath && /[\\/]/.test(k.imagemPath)) return k.imagemPath;
  const d = (typeof APP === 'function') ? APP() : null;
  const url = k.linkLoja || k.link;
  if (!d || !d.estMidiaBaixar || (!url && !k.capa)) return '';
  if (VA.hg) VA.hg.passo = 'baixando a foto do anúncio'; if (document.getElementById('va-corpo')) vaRender();
  let r;
  try { r = await d.estMidiaBaixar({ chave:'va-' + k.prodKey + '-' + k.prodNome, nome:k.prodNome, urls: url ? [url] : [], imagens: k.capa ? [k.capa] : [] }); }
  catch (e) { r = null; }
  const todas = r ? (r.arquivos || []).map(a => a.caminho).filter(c => /\.(jpe?g|png|webp)$/i.test(c)) : [];
  const f = todas[0];
  if (f){ k.fotoPath = f; k.fotos = todas.slice(0, 5); await vaSalvar(); }
  return f || '';
}

function vaHTMLPasso1(k){
  return vaHTMLAtalho(k) + `<div class="card"><div class="hd"><i class="ti ti-photo"></i>Passo 1 de 4 · Crie a imagem do vídeo${vaTemHg()?' (jeito manual)':''}</div><div class="bd">
    <div class="tt" style="margin-bottom:10px">A imagem vira o primeiro quadro do vídeo. Ela precisa mostrar o produto IGUAL ao da foto do anúncio.</div>
    <ol style="margin:0 0 10px 18px;line-height:1.7">
      <li>Baixe a foto do produto na página da loja (a foto principal do anúncio).</li>
      <li>Abra o ChatGPT (ou outra IA de imagem), anexe essa foto e cole o texto abaixo.</li>
      <li>Salve a imagem que sair e escolha ela aqui embaixo.</li></ol>
    ${vaCaixa('Texto da imagem (cole junto com a foto do produto)', 'img', k.imagem, 'ti-photo', true)}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
      <a class="btn sm gh" href="https://chatgpt.com/" target="_blank" rel="noopener"><i class="ti ti-external-link"></i>Abrir o ChatGPT</a>
      <label class="btn sm gh" style="cursor:pointer"><i class="ti ti-upload"></i>Escolher a imagem gerada
        <input type="file" accept="image/*" style="display:none" onchange="vaEscolherArquivo(this,'imagemPath')"></label></div>
    ${k.imagemPath ? `<div style="display:flex;gap:12px;align-items:flex-start;margin-bottom:10px">
        <img src="${esc(vaArquivoURL(k.imagemPath))}" style="width:150px;border-radius:10px;border:1px solid var(--line)" onerror="this.style.display='none'">
        <div class="tt" style="word-break:break-all">${esc(k.imagemPath)}</div></div>` : ''}
    <button class="btn gn" onclick="vaPasso(2)"><i class="ti ti-circle-check"></i>Salvei, usar esta imagem</button>
  </div></div>`;
}
async function vaEscolherArquivo(inp, campo){
  const f = inp.files && inp.files[0]; if (!f) return;
  const k = vaKit(); if (!k) return;
  let caminho = f.path || '';
  try { if (!caminho && window.electronWebUtils && window.electronWebUtils.getPathForFile) caminho = window.electronWebUtils.getPathForFile(f); } catch (e) {}
  if (!caminho){ toast('Arquivo escolhido. (Neste navegador o caminho não aparece; no app do JeV aparece.)', 'aw'); caminho = f.name; }
  k[campo] = caminho; await vaSalvar(); vaRender();
}

const VA_CONFERE = [
  'O produto está igual ao da foto: cor, formato, rótulo e detalhes',
  'A imagem está em pé (9:16) e parece foto de celular, não propaganda',
  'O produto aparece bem: na mão da pessoa, nas mãos ou no centro da cena',
  'Não apareceu texto, logo ou marca d\'água estranha',
  'As mãos estão normais: duas mãos, cinco dedos em cada, nenhuma sobrando'
];
function vaHTMLPasso2(k){
  const marc = k.confere || [];
  const tudo = VA_CONFERE.every((_, i) => marc.includes(i));
  return `<div class="card"><div class="hd"><i class="ti ti-checklist"></i>Passo 2 de 4 · A imagem ficou boa?</div><div class="bd">
    <div class="tt" style="margin-bottom:10px">Confira antes de virar vídeo. Imagem errada vira vídeo errado, e é aqui que a venda se ganha ou se perde.</div>
    ${k.imagemPath ? `<img src="${esc(vaArquivoURL(k.imagemPath))}" style="width:140px;border-radius:10px;margin-bottom:10px;border:1px solid var(--line)" onerror="this.style.display='none'">` : ''}
    ${VA_CONFERE.map((t, i) => `<label style="display:flex;gap:8px;align-items:center;padding:6px 0;cursor:pointer">
        <input type="checkbox" ${marc.includes(i)?'checked':''} onchange="vaConfere(${i},this.checked)" style="width:16px;height:16px">${esc(t)}</label>`).join('')}
    <div class="al aw" style="margin:10px 0"><i class="ti ti-alert-triangle"></i><div><b>O produto saiu diferente da foto?</b>
      Gere de novo anexando a foto do anúncio e acrescente no fim do texto: "keep the product exactly identical to the reference photo". Produto diferente do anunciado dá reclamação e pode derrubar o vídeo.</div></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      <button class="btn gn" ${tudo?'':'disabled style="opacity:.5"'} onclick="vaPasso(3)"><i class="ti ti-check"></i>Sim, a imagem está pronta</button>
      <button class="btn gh" onclick="vaPasso(1)"><i class="ti ti-arrow-left"></i>Voltar um passo</button></div>
  </div></div>`;
}
async function vaConfere(i, on){
  const k = vaKit(); if (!k) return;
  k.confere = (k.confere || []).filter(x => x !== i); if (on) k.confere.push(i);
  await vaSalvar(); vaRender();
}

function vaHTMLPasso3(k){
  const ia = vaHTMLAtalho(k);
  return `<div class="card"><div class="hd"><i class="ti ti-video"></i>Passo 3 de 4 · Transforme em vídeo</div><div class="bd">
    <div class="tt" style="margin-bottom:10px">Um vídeo só, de ${k.dur} segundos, com a fala do começo ao fim.</div>
    ${ia}
    <div class="card" style="margin-bottom:10px;background:var(--bg2)"><div class="hd"><i class="ti ti-quote"></i>Gancho (começo da fala)<span class="sp"></span>
        <button class="btn sm gh" onclick="vaOutroGancho()"><i class="ti ti-refresh"></i>Quero outro gancho</button></div>
      <div class="bd"><b style="font-size:15px">“${esc(k.gancho)}”</b>
      ${k.fala ? `<div style="margin-top:8px">🗣️ “${esc(k.fala)}”</div>` : '<div class="tt" style="margin-top:8px">Estilo sem fala: a frase na tela faz o papel do gancho.</div>'}</div></div>
    <div class="tt" style="margin:6px 0"><b>NO GOOGLE FLOW</b></div>
    <ol style="margin:0 0 10px 18px;line-height:1.7">
      <li>Abra o Google Flow e crie um projeto novo.</li>
      <li>Escolha <b>Frames to video</b> e suba a imagem do passo 1 como primeiro quadro. Formato 9:16 (em pé).</li>
      <li>Copie o texto abaixo, cole no Flow e gere. Depois marque como feito.</li></ol>
    ${vaCaixa('Texto para o Flow', 'video', k.video, 'ti-movie', true)}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
      <a class="btn sm gh" href="https://labs.google/fx/tools/flow" target="_blank" rel="noopener"><i class="ti ti-external-link"></i>Abrir o Google Flow</a>
      <label class="btn sm gh" style="cursor:pointer"><i class="ti ti-upload"></i>Escolher o vídeo pronto
        <input type="file" accept="video/*" style="display:none" onchange="vaEscolherArquivo(this,'videoPath')"></label></div>
    ${k.videoPath ? `<video src="${esc(vaArquivoURL(k.videoPath))}" controls style="width:180px;border-radius:10px;margin-bottom:10px"></video>` : ''}
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      <button class="btn gn" onclick="vaPasso(4)"><i class="ti ti-circle-check"></i>Já fiz o vídeo</button>
      <button class="btn gh" onclick="vaPasso(2)"><i class="ti ti-arrow-left"></i>Voltar um passo</button></div>
  </div></div>`;
}

async function vaHgOrcarKit(k){
  const d = (typeof hggApp === 'function') ? hggApp() : null;
  if (!d || !d.hgOrcar) return { ok:false, motivo:'A Higgsfield não está ligada neste computador.' };
  const r = await d.hgOrcar([{ n:1, prompt:k.video }], { qualidade:'barato', segundos:Math.min(k.dur || 10, 10), formato:'9:16' });
  if (!r || !r.ok) return { ok:false, motivo:(r && r.motivo) || 'Não consegui fazer a conta.' };
  return { ok:true, conta:r.orcamento, teto:r.teto, passouDoTeto:r.passouDoTeto, qualidade:r.qualidade };
}
async function vaHgGerarKit(k, qualidade){
  const d = (typeof hggApp === 'function') ? hggApp() : null;
  if (!d || !d.hgGerar) return { ok:false, motivo:'A Higgsfield não está ligada neste computador.' };
  const foto = await vaGarantirFoto(k);
  const r = await d.hgGerar([{ n:1, prompt:k.video }], { confirmado:true, qualidade:qualidade || 'barato',
            segundos:Math.min(k.dur || 10, 10), formato:'9:16', fotoProduto: foto || null });
  if (!r || !r.ok) return { ok:false, motivo:(r && r.motivo) || 'A geração não terminou.' };
  k.videoPath = r.arquivos[0].caminho; k.passo = 4; k.videoIA = true;
  await vaSalvar();
  return { ok:true, recado:r.recado, semFoto:!foto };
}
function vaOuvirHg(){
  const d = (typeof hggApp === 'function') ? hggApp() : null;
  if (d && d.hgAoAndar && !VA._ouvindo){ VA._ouvindo = true; d.hgAoAndar(x => { if (VA.hg && VA.hg.gerando){ VA.hg.passo = x.texto || ''; vaRender(); } }); }
}
async function vaHgOrcar(){
  const k = vaKit(); if (!k) return;
  VA.hg = { orc:null, gerando:false, passo:'', erro:'' }; vaRender();
  const r = await vaHgOrcarKit(k);
  if (!r.ok){ VA.hg.erro = r.motivo; vaRender(); return; }
  VA.hg.orc = r; vaRender();
}
async function vaHgGerar(){
  const k = vaKit(); if (!k || !VA.hg.orc) return;
  const q = VA.hg.orc.qualidade;
  VA.hg = { orc:null, gerando:true, passo:'começando', erro:'' }; vaOuvirHg(); vaRender();
  const r = await vaHgGerarKit(k, q);
  VA.hg.gerando = false;
  if (!r.ok){ VA.hg.erro = r.motivo; vaRender(); return; }
  toast((r.recado || 'Vídeo pronto.') + (r.semFoto ? ' Atenção: saiu sem a foto do produto, confira se o produto ficou igual.' : ''), r.semFoto ? 'aw' : 'ag');
  vaRender();
}

function vaHTMLPasso4(k){
  const leg = k.legenda + '\n\n' + k.hashtags.join(' ');
  if (k.link) vaGuardaTexto('link', k.link);
  return `<div class="card"><div class="hd"><i class="ti ti-send"></i>Passo 4 de 4 · Vídeo pronto! Agora é postar</div><div class="bd">
    <div class="tt" style="margin-bottom:10px">Coloque a frase na tela (CapCut ou o editor da rede), cole a legenda e não esqueça o seu link.</div>
    ${k.videoPath ? `<video src="${esc(vaArquivoURL(k.videoPath))}" controls style="width:180px;border-radius:10px;margin-bottom:10px"></video>` : ''}
    ${vaCaixa('Frase na tela', 'frase', k.frase, 'ti-quote')}
    ${vaCaixa('Legenda do post', 'legenda', leg, 'ti-hash')}
    ${k.link ? `<button class="btn sm gh" onclick="vaCopiar('link')"><i class="ti ti-link"></i>Copiar meu link deste produto</button>`
             : `<div class="al aw"><i class="ti ti-link-off"></i><div>Este produto ainda não tem o SEU link. Sem ele a venda acontece e a comissão vai para outra pessoa. Cadastre o link na Vitrine de afiliados.</div></div>`}
    ${k.videoIA ? `<div class="al aw" style="margin-top:10px"><i class="ti ti-eye-check"></i><div><b>Assista antes de aprovar:</b> o produto está igual ao do anúncio? As mãos estão normais? A fala está certa? Se algo saiu errado, volte e gere de novo.</div></div>` : ''}
    <div class="card" style="margin:10px 0"><div class="hd"><i class="ti ti-list-check"></i>Antes de postar em ${esc(vaDestino(k.destino).n)}</div><div class="bd">
      ${vaDestino(k.destino).rotulos.map(r => `<div style="padding:3px 0"><i class="ti ti-check" style="color:var(--green)"></i> ${esc(r)}</div>`).join('')}</div></div>
    ${vaHTMLResultadoPosts(k)}
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      ${k.videoPath && !k.postadoEm && vaContasAuto().length ? `<button class="btn gn" onclick="vaAprovarEPostar()"><i class="ti ti-send"></i>Aprovar e postar sozinho (${vaContasPara(k).length} conta${vaContasPara(k).length===1?'':'s'})</button>` : ''}
      ${k.videoPath && !k.postadoEm ? `<button class="btn ${vaContasAuto().length?'gh':'gn'}" onclick="vaPostar()"><i class="ti ti-send"></i>${vaContasAuto().length?'Abrir no publicador (eu clico)':'Aprovar e postar'}</button>` : ''}
      ${!vaContasAuto().length && k.videoPath && !k.postadoEm ? `<button class="btn gh" onclick="vaIr('contas')"><i class="ti ti-users"></i>Ligar a postagem sozinha nas minhas contas</button>` : ''}
      ${k.postadoEm ? `<span class="st s-ok"><i class="ti ti-circle-check"></i> Postado em ${esc(dbr(k.postadoEm))}</span>`
                    : `<button class="btn ${k.videoPath?'gh':'gn'}" onclick="vaMarcarPostado()"><i class="ti ti-circle-check"></i>Já postei este vídeo</button>`}
      <button class="btn gh" onclick="vaOutroGancho().then(()=>vaPasso(3))"><i class="ti ti-refresh"></i>Testar outro gancho</button>
      <button class="btn gh" onclick="vaPasso(3)"><i class="ti ti-arrow-left"></i>Voltar um passo</button></div>
  </div></div>`;
}
/* aprovar e postar: abre o publicador do JeV com o vídeo e a legenda já
   prontos no canal certo. Ele preenche tudo e PARA: o clique final é seu. */
async function vaPostar(){
  const k = vaKit(); if (!k || !k.videoPath) return;
  const canais = await dbGetAll('canais').catch(()=>[]);
  if (!canais.length || typeof postRender !== 'function'){
    toast('Cadastre um canal em Mídia primeiro (a rede onde você vai postar).', 'aw');
    if (typeof canalForm === 'function') canalForm();
    return;
  }
  const dest = vaDestino(k.destino);
  const pl = c => String(c.plataforma || '').toLowerCase();
  const c = canais.find(x => dest.redes.some(r => pl(x).includes(r.toLowerCase())) && x.finalidade === 'afiliado')
         || canais.find(x => dest.redes.some(r => pl(x).includes(r.toLowerCase())))
         || canais.find(x => x.finalidade === 'afiliado') || canais[0];
  POST.canalId = Number(c.id);
  POST.video = { caminho:k.videoPath, nome:String(k.videoPath).split(/[\\/]/).pop(), tamanho:0 };
  POST.titulo = k.frase;
  POST.legenda = k.legenda + (k.link ? '\n' + k.link : '') + '\n\n' + k.hashtags.join(' ');
  POST.resultado = null; POST.acao = null;
  VA.postando = k.id;
  await postRender();
  toast('Confira o texto, poste e depois marque "Já postei" aqui.', 'ag');
}

async function vaMarcarPostado(){
  const k = vaKit(); if (!k) return;
  const d = vaDados();
  k.postadoEm = hoje();
  if (!d.ativos.includes(hoje())) d.ativos.push(hoje());
  if (k.planoDia && !d.plano.feitos.includes(k.planoDia)) d.plano.feitos.push(k.planoDia);
  await vaSalvar();
  toast('Boa! Mais um vídeo na conta. Volte amanhã para manter a sequência.', 'ag');
  vaRender();
}

/* ------------------------------------------------------- Meus kits */
function vaHTMLKits(){
  const d = vaDados();
  if (!d.kits.length) return `<div class="empty"><i class="ti ti-folder"></i><b>Nenhum kit ainda</b>Gere o primeiro em "Gerar vídeo".</div>`;
  return `<div class="card tw"><div class="hd"><i class="ti ti-folder"></i>Meus kits (${d.kits.length})</div><div class="bd">
    <table><thead><tr><th>Produto</th><th>Data</th><th>Estilo</th><th>Quem</th><th>Passo</th><th></th></tr></thead><tbody>
    ${d.kits.map(k => `<tr><td><b>${esc(k.prodNome)}</b></td><td>${esc(dbr(k.em))}</td>
        <td>${esc((VA_ESTILOS.find(e=>e.id===k.estilo)||{}).n||'')}</td><td>${esc(k.quem==='pessoa'?k.persNome:(VA_QUEM.find(q=>q.id===k.quem)||{}).n||'')}</td>
        <td>${k.postadoEm?'<span class="st s-ok">postado</span>':`${k.passo}/4`}</td>
        <td class="r nowrap"><button class="ib" title="Abrir" onclick="vaAbrirKit(${k.id})"><i class="ti ti-folder-open"></i></button>
          <button class="ib" title="Apagar" onclick="vaApagarKit(${k.id})"><i class="ti ti-trash"></i></button></td></tr>`).join('')}
    </tbody></table></div></div>`;
}

/* ------------------------------------------------------- Meu personagem */
function vaHTMLPersonagem(){
  const P = VA.pers, d = vaDados();
  const sel = (k, rot) => `<div class="fg"><label>${rot}</label><select onchange="VA.pers.${k}=this.value;VA.pers.previa=null">
      ${VA_PESSOA[k].map(x => `<option value="${x[0]}" ${P[k]===x[0]?'selected':''}>${x[1]}</option>`).join('')}</select></div>`;
  let h = `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start"><div>
    <div class="card" style="margin-bottom:10px"><div class="hd"><i class="ti ti-number-1"></i>Como você quer criar?</div><div class="bd">
      <div class="tt" style="margin-bottom:8px">Uma pessoa que não existe, para ser o rosto do seu perfil e dos seus vídeos.</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <div class="chip ${P.modo==='rapido'?'on':''}" style="border-radius:10px;padding:10px" onclick="VA.pers.modo='rapido';vaRender()"><b>Rápido</b><br>Só escolhe o gênero, o sistema cuida do resto.</div>
        <div class="chip ${P.modo==='tudo'?'on':''}" style="border-radius:10px;padding:10px" onclick="VA.pers.modo='tudo';vaRender()"><b>Personalizar tudo</b><br>Idade, pele, cabelo, olhos, roupa e cenário.</div></div></div></div>
    <div class="card" style="margin-bottom:10px"><div class="hd"><i class="ti ti-number-2"></i>${P.modo==='rapido'?'Gênero':'Do seu jeito'}</div><div class="bd">
      ${P.modo==='rapido'
        ? `<div style="display:flex;gap:6px">${VA_PESSOA.genero.map(g => `<span class="chip ${P.genero===g[0]?'on':''}" onclick="VA.pers.genero='${g[0]}';VA.pers.previa=null;vaRender()">${g[1]}</span>`).join('')}</div>`
        : `<div class="fr3">${sel('genero','Gênero')}${sel('idade','Idade')}${sel('pele','Pele')}</div>
           <div class="fr3">${sel('cabelo','Cabelo')}${sel('olhos','Olhos')}${sel('roupa','Roupa')}</div>
           <div class="fr2">${sel('cenario','Cenário preferido')}</div>`}
      <button class="btn gh" style="margin-top:8px" onclick="vaPersPrevia()"><i class="ti ti-wand"></i>Ver a pessoa</button></div></div>
    <div class="card"><div class="hd"><i class="ti ti-number-3"></i>Veja e salve</div><div class="bd">`;
  if (P.previa){
    h += `<div style="margin-bottom:8px">${esc(vaPessoaPT(P.previa))}</div>
      <div class="fg"><label>Nome do personagem</label><input id="va-pnome" value="${esc(P.nome)}" oninput="VA.pers.nome=this.value"></div>
      <button class="btn gn" onclick="vaPersSalvar()"><i class="ti ti-device-floppy"></i>Salvar personagem</button>
      <div class="tt" style="margin-top:8px">Depois de salvar, gere a ficha de 4 ângulos (rosto, busto, corpo inteiro e de lado). É ela que faz a pessoa sair sempre igual nos vídeos.</div>`;
  } else h += `<span class="tt">Clique em "Ver a pessoa" para montar o personagem.</span>`;
  h += `</div></div></div><div>
    <div class="card"><div class="hd"><i class="ti ti-users"></i>Meus personagens</div><div class="bd">`;
  if (!d.personagens.length) h += `<div class="tt">Nenhum personagem ainda. O primeiro que você salvar vira o padrão.</div>`;
  d.personagens.forEach((x, i) => {
    const ficha = vaGuardaTexto('ficha:'+x.id, vaPromptFicha(x));
    h += `<div style="padding:8px 0;border-bottom:1px solid var(--line)">
      <div style="display:flex;gap:6px;align-items:center"><b style="flex:1"><i class="ti ti-user"></i> ${esc(x.nome)} ${i===0?'<span class="st s-ok">padrão</span>':''}</b>
        ${i>0?`<button class="btn sm gh" onclick="vaPersPadrao('${x.id}')">Tornar padrão</button>`:''}
        <button class="ib" title="Apagar" onclick="vaPersApagar('${x.id}')"><i class="ti ti-trash"></i></button></div>
      <div class="tt" style="margin:4px 0">${esc(x.pt)}</div>
      <button class="btn sm gh" onclick="vaCopiar('${ficha}')"><i class="ti ti-copy"></i>Copiar texto da ficha de 4 ângulos</button>
      <button class="btn sm gh" onclick="VA.quem='pessoa';VA.persId='${x.id}';vaIr('gerar')"><i class="ti ti-video-plus"></i>Usar num vídeo</button></div>`;
  });
  h += `<div class="al aw" style="margin-top:10px"><i class="ti ti-alert-triangle"></i><div>O personagem é uma pessoa que não existe. Nunca use o rosto de gente real, de famoso ou de alguém que você conhece.</div></div>
    </div></div></div></div>`;
  return h;
}
function vaPersPrevia(){
  const P = VA.pers;
  P.previa = P.modo === 'rapido' ? vaSortearPessoa(P.genero)
    : { genero:P.genero, idade:P.idade, pele:P.pele, cabelo:P.cabelo, olhos:P.olhos, roupa:P.roupa, cenario:P.cenario };
  if (!P.nome) P.nome = vaSorteia(VA_NOMES[P.previa.genero] || VA_NOMES.f);
  vaRender();
}
async function vaPersSalvar(){
  const P = VA.pers; if (!P.previa) return;
  const nome = (P.nome || '').trim() || vaSorteia(VA_NOMES[P.previa.genero]);
  const d = vaDados();
  const x = { id:'p' + Date.now(), nome, ...P.previa, pt:vaPessoaPT(P.previa), en:vaPessoaEN(P.previa) };
  d.personagens.push(x);
  P.previa = null; P.nome = '';
  await vaSalvar(); toast('Personagem salvo. Copie a ficha de 4 ângulos e gere a imagem dela.', 'ag'); vaRender();
}
async function vaPersPadrao(id){
  const d = vaDados(); const i = d.personagens.findIndex(x => x.id === id); if (i < 0) return;
  const [x] = d.personagens.splice(i, 1); d.personagens.unshift(x); await vaSalvar(); vaRender();
}
function vaPersApagar(id){
  confirmar('Apagar personagem', 'Os kits que já usaram este personagem continuam com o texto deles.', async () => {
    const d = vaDados(); d.personagens = d.personagens.filter(x => x.id !== id);
    if (VA.persId === id) VA.persId = 'aleatorio';
    await vaSalvar(); vaRender();
  });
}
function vaPromptFicha(x){
  return ['Character reference sheet of ONE fictional person (not a real or famous individual), photorealistic, neutral light gray background, soft even studio light.',
    `Person: ${x.en}`,
    'Four panels side by side, the SAME person in all of them, identical face, hair, skin tone and clothes:',
    '1) face close-up looking at the camera; 2) bust shot from the chest up; 3) full body standing; 4) side profile.',
    'Natural skin texture, no makeup exaggeration, no text, no labels, no watermark.'].join('\n');
}

/* ------------------------------------------------------- Perfil sem rosto */
function vaHTMLPerfil(){
  const d = vaDados(), P = VA.perfil, pf = d.perfil;
  let h = `<div style="display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:14px;align-items:start"><div>
    <div class="card" style="margin-bottom:10px"><div class="hd"><i class="ti ti-number-1"></i>Quem é o rosto do perfil?</div><div class="bd">
      <div class="tt" style="margin-bottom:8px">O seu personagem vira a foto e a voz da página. Você nunca aparece.</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px">
        <span class="chip ${!P.rosto?'on':''}" onclick="VA.perfil.rosto='';vaRender()">Gerar uma pessoa agora</span>
        ${d.personagens.map(x => `<span class="chip ${P.rosto===x.id?'on':''}" onclick="VA.perfil.rosto='${x.id}';vaRender()"><i class="ti ti-user"></i> ${esc(x.nome)}</span>`).join('')}
        <span class="chip" onclick="vaIr('pers')"><i class="ti ti-plus"></i> Criar personagem</span></div></div></div>
    <div class="card" style="margin-bottom:10px"><div class="hd"><i class="ti ti-number-2"></i>Sobre o que vai ser a sua página?</div><div class="bd">
      <div class="tt" style="margin-bottom:8px">Um assunto só faz a plataforma entender para quem mostrar os seus vídeos.</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px">
        ${VA_NICHOS.map(n => `<span class="chip ${P.nicho===n[0]?'on':''}" onclick="VA.perfil.nicho='${n[0]}';vaRender()"><i class="ti ${n[1]}"></i> ${n[0]}</span>`).join('')}</div></div></div>
    <button class="btn gn" onclick="vaMontarPerfil()"><i class="ti ti-wand"></i>Montar meu perfil</button>`;
  if (pf){
    h += `<div style="margin-top:12px">
      ${vaCaixa('Sugestões de @ (veja qual está livre)', 'arrobas', pf.arrobas.join('\n'), 'ti-user')}
      ${vaCaixa('Nome do perfil', 'pnome', pf.nome, 'ti-user')}
      ${vaCaixa('Bio', 'bio', pf.bio, 'ti-file-text')}
      ${vaCaixa('Texto da foto do perfil (IA de imagem)', 'foto', pf.foto, 'ti-photo', true)}
      ${vaCaixa('Primeiros 3 vídeos para fixar no topo', 'fixos', pf.fixos.join('\n'), 'ti-list-numbers')}</div>`;
  }
  h += `</div><div><div class="card"><div class="hd"><i class="ti ti-device-mobile"></i>Prévia do perfil</div><div class="bd" style="text-align:center">
      <div style="width:76px;height:76px;border-radius:50%;background:var(--bg3);margin:0 auto 8px;display:flex;align-items:center;justify-content:center"><i class="ti ti-user" style="font-size:34px"></i></div>
      <b>${esc(pf ? pf.arrobas[0] : '@seu.perfil')}</b>
      <div style="display:flex;justify-content:center;gap:18px;margin:8px 0"><div><b>0</b><div class="tt">posts</div></div><div><b>0</b><div class="tt">seguidores</div></div></div>
      <div style="white-space:pre-wrap;font-size:12.5px">${esc(pf ? pf.bio : 'A bio aparece aqui.')}</div></div></div></div></div>`;
  return h;
}
async function vaMontarPerfil(){
  const d = vaDados(), P = VA.perfil;
  const nicho = VA_NICHOS.find(n => n[0] === P.nicho) || VA_NICHOS[0];
  const pers = d.personagens.find(x => x.id === P.rosto);
  const pessoa = pers || Object.assign(vaSortearPessoa(), {});
  const nome = pers ? pers.nome : vaSorteia(VA_NOMES[pessoa.genero] || VA_NOMES.f);
  const base = nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z]/g,'');
  const tema = nicho[2];
  const arrobas = [`@${base}.${tema}`, `@achados.da.${base}`, `@${tema}.com.${base}`, `@${base}indica`, `@${tema}baratinho.${base}`];
  const bio = `${nome} | ${vaCap(nicho[3])} 🛒\nTesto e mostro o que vale a pena\nTodos os links aqui embaixo 👇\n(links de afiliado)`;
  const en = pers ? pers.en : vaPessoaEN(pessoa);
  const foto = `Photorealistic square profile picture, head and shoulders, of ONE fictional person (not real, not famous): ${en}\nFriendly smile, looking at the camera, soft natural light, simple blurred background that suggests ${nicho[0].toLowerCase()}. No text, no watermark.`;
  const fixos = [`1. Quem sou eu e o que você vai achar aqui (${nicho[3]})`, `2. O achado de ${nicho[0].toLowerCase()} que mais vendeu este mês`, `3. Como comprar pelo meu link (passo a passo rápido)`];
  d.perfil = { nicho:P.nicho, rosto:P.rosto, nome, arrobas, bio, foto, fixos };
  await vaSalvar(); toast('Perfil montado. Copie cada parte para a rede.', 'ag'); vaRender();
}

/* ------------------------------------------------------- Plano de 30 dias */
const VA_PLANO_ESTILOS = ['ugc','hook','asmr','prova','unbox','lista','cenas','semfala'];
/* os produtos do dia têm sempre alguém falando (roteiro de 20 s) */
const VA_ESTILOS_FALADOS = ['ugc','hook','prova','unbox','lista','cenas'];
function vaDiaDoPlano(inicio){
  const ms = new Date(hoje() + 'T12:00:00') - new Date(inicio + 'T12:00:00');
  return Math.min(30, Math.max(1, Math.floor(ms / 86400000) + 1));
}
function vaSequencia(datas){
  const s = new Set(datas); let n = 0; const dt = new Date(hoje() + 'T12:00:00');
  if (!s.has(hoje())) dt.setDate(dt.getDate() - 1);
  while (s.has(dt.toISOString().slice(0,10))){ n++; dt.setDate(dt.getDate() - 1); }
  return n;
}
async function vaHTMLPlano(){
  const d = vaDados(), pl = d.plano;
  const seq = vaSequencia(d.ativos);
  const mes = hoje().slice(0,7);
  const doMes = d.kits.filter(k => k.postadoEm && k.postadoEm.slice(0,7) === mes).length;
  if (!pl.inicio){
    return `<div class="card"><div class="hd"><i class="ti ti-calendar-check"></i>Plano de 30 dias</div><div class="bd">
      <div style="margin-bottom:10px">Um produto e um jeito de mostrar por dia. Você não precisa pensar, só seguir. A ordem começa pelos produtos que pagam mais por venda e vai alternando os estilos.</div>
      <button class="btn gn" onclick="vaPlanoComecar()"><i class="ti ti-rocket"></i>Começar hoje</button></div></div>`;
  }
  const dia = vaDiaDoPlano(pl.inicio);
  const prods = (await vaProdutos()).sort((a,b) => b.parte - a.parte);
  const pHoje = prods.length ? prods[(dia - 1) % prods.length] : null;
  const eHoje = VA_ESTILOS.find(e => e.id === VA_PLANO_ESTILOS[(dia - 1) % VA_PLANO_ESTILOS.length]);
  let h = `<div class="kg" style="margin-bottom:12px">
      <div class="kc br"><div class="lb"><i class="ti ti-calendar"></i>Você está no dia</div><div class="vl">${dia}</div><div class="sb">de 30</div></div>
      <div class="kc gn"><div class="lb"><i class="ti ti-circle-check"></i>Feitos</div><div class="vl">${pl.feitos.length}/30</div><div class="sb">dias do plano</div></div>
      <div class="kc pu"><div class="lb"><i class="ti ti-trophy"></i>Sequência</div><div class="vl">${seq}</div><div class="sb">dia(s) seguidos postando</div></div>
      <div class="kc bl"><div class="lb"><i class="ti ti-video"></i>Este mês</div><div class="vl">${doMes}</div><div class="sb">vídeos postados</div></div></div>
    <div class="card" style="margin-bottom:10px"><div class="bd"><div style="display:grid;grid-template-columns:repeat(10,1fr);gap:6px">
      ${Array.from({length:30}, (_, i) => { const n = i + 1; const feito = pl.feitos.includes(n);
        return `<div style="text-align:center;padding:8px 0;border-radius:8px;font-weight:700;${feito?'background:var(--green);color:#fff':n===dia?'background:var(--brand);color:#fff':'background:var(--bg3)'}">${feito?'✓':n}</div>`; }).join('')}
    </div></div></div>`;
  h += `<div class="card"><div class="hd"><i class="ti ti-target"></i>Dia ${dia} · hoje</div><div class="bd">`;
  if (!pHoje) h += `<span class="tt">Cadastre produtos para o plano escolher o de hoje.</span>`;
  else h += `<div style="font-weight:700;font-size:15px">${esc(pHoje.nome)}</div>
      <div style="margin:6px 0">Estilo <b>${esc(eHoje.n)}</b>: ${esc(eHoje.d)}</div>
      <div class="tt" style="margin-bottom:10px">${pHoje.rotulo} ${moeda(pHoje.parte)} por venda.</div>
      ${pl.feitos.includes(dia) ? `<span class="st s-ok">Feito hoje. Volte amanhã.</span> <button class="btn sm gh" onclick="vaPlanoHoje('${pHoje.key}','${eHoje.id}',${dia})">Fazer mais um</button>`
        : `<button class="btn gn" onclick="vaPlanoHoje('${pHoje.key}','${eHoje.id}',${dia})"><i class="ti ti-video-plus"></i>Fazer o vídeo de hoje</button>`}`;
  h += `<div style="margin-top:12px"><button class="btn sm gh" onclick="vaPlanoReiniciar()"><i class="ti ti-refresh"></i>Recomeçar o plano</button></div></div></div>`;
  h += vaHTMLLote(dia) + vaHTMLPiloto();
  return h;
}
/* ------------------------------------------------------- lote da semana */
function vaLoteKits(){ return vaDados().kits.filter(k => k.lote && !k.postadoEm); }
function vaHTMLLote(dia){
  const d = vaDados(), lote = vaLoteKits(), semVideo = lote.filter(k => !k.videoPath);
  const L = VA.lote || {};
  let h = `<div class="card" style="margin-top:10px"><div class="hd"><i class="ti ti-stack-2"></i>Lote da semana</div><div class="bd">
    <div class="tt" style="margin-bottom:8px">Monta de uma vez os kits dos próximos 7 dias do plano. Com a Higgsfield ligada, faz também os 7 vídeos, com um teto de gasto para a semana inteira.</div>
    <button class="btn gn" onclick="vaLotePreparar(${dia})"><i class="ti ti-stack-2"></i>Preparar os próximos 7 dias</button>`;
  if (lote.length){
    h += `<div style="margin-top:10px">${lote.map(k => `<div style="display:flex;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid var(--line)">
        <span class="st ${k.videoPath?'s-ok':'s-pd'}">dia ${k.planoDia || '—'}</span>
        <div style="flex:1">${esc(k.prodNome.slice(0,60))} <span class="tt">· ${esc((VA_ESTILOS.find(x=>x.id===k.estilo)||{}).n||'')}</span></div>
        <button class="ib" title="Abrir" onclick="vaAbrirKit(${k.id})"><i class="ti ti-folder-open"></i></button></div>`).join('')}</div>`;
    if (vaTemHg() && semVideo.length){
      h += `<div style="margin-top:10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <label class="tt">Teto da semana (US$)</label>
          <input type="number" min="1" step="1" value="${num(d.tetoSemanaUsd || 20)}" style="width:90px" onchange="vaDados().tetoSemanaUsd=num(this.value);vaSalvar()">
          ${L.conta ? '' : `<button class="btn gh" onclick="vaLoteOrcar()"><i class="ti ti-calculator"></i>Ver o custo dos ${semVideo.length} vídeos</button>`}</div>`;
      if (L.erro) h += `<div class="al ae" style="margin-top:8px"><i class="ti ti-alert-circle"></i>${esc(L.erro)}</div>`;
      if (L.rodando) h += `<div class="al ai" style="margin-top:8px"><i class="ti ti-loader-2"></i>Fazendo vídeo ${L.feitos + 1} de ${L.total}: ${esc(L.passo || '')}</div>`;
      else if (L.conta){
        const passa = L.conta.usd > num(d.tetoSemanaUsd || 20);
        h += `<div class="al ${passa?'ae':'aw'}" style="margin-top:8px"><i class="ti ti-coin"></i><div>${semVideo.length} vídeos: <b>${L.conta.creditos} créditos</b> (US$ ${L.conta.usd}).
            ${passa ? '<b>Passa do teto da semana.</b> Aumente o teto ou apague alguns kits do lote.' : 'Dentro do teto da semana.'}</div></div>
          ${passa ? '' : `<button class="btn gn" onclick="vaLoteGerar()"><i class="ti ti-player-play"></i>Confirmar e fazer os vídeos</button>`}
          <button class="btn gh" onclick="VA.lote={};vaRender()">Cancelar</button>`;
      }
    }
  }
  return h + `</div></div>`;
}
async function vaLotePreparar(dia){
  const d = vaDados();
  if (!d.plano.inicio){ d.plano = { inicio:hoje(), feitos:[] }; dia = 1; }
  const ja = new Set(d.kits.filter(k => k.lote && !k.postadoEm).map(k => k.planoDia));
  let n = 0;
  for (let x = dia; x < dia + 7 && x <= 30; x++){
    if (ja.has(x)) continue;
    const e = await vaEscolhaDoDia(x); if (!e) break;
    await vaCriarKit(e.p, e.op, x, { lote:true, auto:true });
    n++;
  }
  VA.lote = {};
  toast(n ? n + ' kit(s) prontos para a semana. Eles aparecem em "Para aprovar".' : 'A semana já está preparada.', 'ag');
  vaRender();
}
async function vaLoteOrcar(){
  const semVideo = vaLoteKits().filter(k => !k.videoPath);
  VA.lote = { conta:null, erro:'' }; vaRender();
  const conta = { usd:0, creditos:0 }; let qual = 'barato';
  for (const k of semVideo){
    const r = await vaHgOrcarKit(k);
    if (!r.ok){ VA.lote.erro = r.motivo; vaRender(); return; }
    conta.usd += r.conta.usd || 0; conta.creditos += r.conta.creditos || 0; qual = r.qualidade;
  }
  conta.usd = Math.round(conta.usd * 100) / 100; conta.creditos = Math.round(conta.creditos * 100) / 100;
  VA.lote = { conta, qualidade:qual }; vaRender();
}
async function vaLoteGerar(){
  const semVideo = vaLoteKits().filter(k => !k.videoPath);
  const q = (VA.lote && VA.lote.qualidade) || 'barato';
  VA.lote = { rodando:true, feitos:0, total:semVideo.length, passo:'' };
  VA.hg = { gerando:true }; vaOuvirHg(); vaRender();
  const falhas = [];
  for (const k of semVideo){
    const r = await vaHgGerarKit(k, q);
    if (!r.ok) falhas.push(k.prodNome.slice(0,30) + ': ' + r.motivo);
    VA.lote.feitos++; vaRender();
  }
  VA.hg = { orc:null, gerando:false, passo:'', erro:'' };
  VA.lote = falhas.length ? { erro: falhas.length + ' vídeo(s) não saíram. ' + falhas[0] } : {};
  toast((semVideo.length - falhas.length) + ' vídeo(s) prontos. Aprove em "Gerar vídeo" → Para aprovar.', falhas.length ? 'aw' : 'ag');
  vaRender();
}

/* ------------------------------------------------------- piloto automático
   Com o JeV aberto (o computador da empresa fica ligado), no horário
   marcado ele monta sozinho o kit do dia e, se você deixar, faz o vídeo
   na Higgsfield até o teto do dia. O vídeo fica em "Para aprovar": nada
   é postado sem você. */
function vaPiloto(){ const d = vaDados(); d.piloto = Object.assign({ ligado:false, hora:'09:00', video:false, tetoDiaUsd:3 }, d.piloto || {}); return d.piloto; }
function vaHTMLPiloto(){
  const P = vaPiloto();
  return `<div class="card" style="margin-top:10px"><div class="hd"><i class="ti ti-settings-automation"></i>Piloto automático</div><div class="bd">
    <label style="display:flex;gap:8px;align-items:center;cursor:pointer;margin-bottom:8px"><input type="checkbox" ${P.ligado?'checked':''} onchange="vaPilotoMudar('ligado',this.checked)" style="width:16px;height:16px">
      <b>Montar o vídeo do dia sozinho</b></label>
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
      <label class="tt">Horário</label><input type="time" value="${esc(P.hora)}" onchange="vaPilotoMudar('hora',this.value)">
      ${vaTemHg() ? `<label style="display:flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" ${P.video?'checked':''} onchange="vaPilotoMudar('video',this.checked)"> fazer o vídeo na Higgsfield</label>
        <label class="tt">até US$</label><input type="number" min="0.5" step="0.5" value="${num(P.tetoDiaUsd)}" style="width:80px" onchange="vaPilotoMudar('tetoDiaUsd',num(this.value))"><span class="tt">por dia</span>` : '<span class="tt">(cole a chave da Higgsfield em <a href="#" onclick="vaIr(\'contas\');return false">Contas e postagem</a> para ele fazer o vídeo também)</span>'}
    </div>
    <div class="tt">Funciona com o JeV aberto. O kit (e o vídeo, se ligado) fica em "Gerar vídeo" → Para aprovar, e você recebe um aviso. ${vaDados().postAuto.ligado ? ' <b>Postagem sozinha ligada:</b> quando o vídeo sai, ele já vai para as contas marcadas em Contas e postagem.' : ' Nada é postado sem você aprovar.'}${P.ultimo?` Última vez: ${esc(dbr(P.ultimo))}.`:''}</div>
  </div></div>`;
}
async function vaPilotoMudar(k, v){ const P = vaPiloto(); P[k] = v; await vaSalvar(); vaRender(); if (k === 'ligado' && v) vaPilotoChecar(); }
let VA_PILOTO_RODANDO = false;
async function vaPilotoChecar(){
  if (VA_PILOTO_RODANDO || typeof db === 'undefined' || !db) return;
  const P = vaPiloto();
  if (!P.ligado || P.ultimo === hoje()) return;
  const agora = new Date(); const hhmm = String(agora.getHours()).padStart(2,'0') + ':' + String(agora.getMinutes()).padStart(2,'0');
  if (hhmm < (P.hora || '09:00')) return;
  VA_PILOTO_RODANDO = true;
  try {
    P.ultimo = hoje(); await vaSalvar();
    const e = await vaEscolhaDoDia(); if (!e) return;
    const k = await vaCriarKit(e.p, e.op, e.dia, { auto:true });
    let recado = 'O kit do dia está pronto para aprovar: ' + e.p.nome.slice(0, 50) + '.';
    if (P.video && vaTemHg()){
      const o = await vaHgOrcarKit(k);
      if (o.ok && o.conta.usd <= num(P.tetoDiaUsd)){
        const r = await vaHgGerarKit(k, o.qualidade);
        recado = r.ok ? 'O vídeo do dia está pronto para aprovar: ' + e.p.nome.slice(0, 50) + '.'
                      : 'O kit do dia está pronto, mas o vídeo não saiu: ' + r.motivo;
        if (r.ok && vaDados().postAuto.ligado && vaContasPara(k).length){
          const pr = await vaPostarNasContas(k);
          recado = 'Vídeo do dia (' + e.p.nome.slice(0, 40) + '): ' + pr.resumo;
        }
      } else if (o.ok) recado += ' O vídeo não foi feito: custaria US$ ' + o.conta.usd + ', acima do teto do dia.';
      else recado += ' O vídeo não foi feito: ' + o.motivo;
    }
    const d = (typeof APP === 'function') ? APP() : null;
    if (d && d.avisar) d.avisar('JeV · Vídeo do dia', recado);
    toast(recado, 'ag');
    if (document.getElementById('va-corpo')) vaRender();
  } finally { VA_PILOTO_RODANDO = false; }
}
if (typeof window !== 'undefined' && !window._vaPiloto){
  window._vaPiloto = setInterval(() => { vaPilotoChecar().catch(()=>{}); }, 5 * 60 * 1000);
  setTimeout(() => { vaPilotoChecar().catch(()=>{}); }, 30000);
}

async function vaPlanoComecar(){ const d = vaDados(); d.plano = { inicio:hoje(), feitos:[] }; await vaSalvar(); vaRender(); }
function vaPlanoReiniciar(){
  confirmar('Recomeçar o plano', 'O plano volta para o dia 1 a partir de hoje. Os kits e a sequência continuam.', vaPlanoComecar);
}
async function vaPlanoHoje(key, estilo, dia){
  VA.prodKey = key; VA.estilo = estilo; VA.aba = 'gerar';
  await vaGerarKit(dia);
}


/* ================================================== Contas e postagem
   Um lugar só para o que o JeV precisa para trabalhar sozinho:
   - a chave do Higgsfield (faz o vídeo com pessoa);
   - as contas das redes, cada uma com o seu próprio login guardado
     no aplicativo (entra uma vez, fica logado);
   - a chave "Postar sozinho": com ela ligada, o vídeo pronto é anexado,
     a legenda escrita e o botão de publicar da rede é clicado pelo JeV.
   Senha nenhuma passa pelo JeV: você entra na janela da própria rede. */
const VA_REDES = [
  { pid:'tt',   n:'TikTok',          ic:'ti-brand-tiktok',    fam:'TikTok' },
  { pid:'ig',   n:'Instagram',       ic:'ti-brand-instagram', fam:'Instagram' },
  { pid:'yts',  n:'YouTube Shorts',  ic:'ti-brand-youtube',   fam:'YouTube' },
  { pid:'fb',   n:'Facebook Reels',  ic:'ti-brand-facebook',  fam:'Facebook' },
  { pid:'kwai', n:'Kwai',            ic:'ti-video',           fam:'Kwai', soCelular:true },
  { pid:'x',    n:'X (Twitter)',     ic:'ti-brand-x',         fam:'X' },
  { pid:'pin',  n:'Pinterest',       ic:'ti-brand-pinterest', fam:'Pinterest' }
];
function vaRede(pid){ return VA_REDES.find(r => r.pid === pid) || VA_REDES[0]; }
/* o Kwai não tem envio de vídeo pelo navegador (só o app do celular):
   a conta fica na lista, mas o JeV não tenta entrar nem postar nela */
function vaContasAuto(){ return vaDados().contas.filter(c => c.auto && !vaRede(c.rede).soCelular); }
/* a conta só recebe o vídeo se a rede dela combina com a loja do kit
   (TikTok Shop, por exemplo, só vai para TikTok) */
function vaContasPara(k){
  const dest = vaDestino(k && k.destino);
  return vaContasAuto().filter(c => dest.redes.some(r => vaRede(c.rede).fam === r));
}
function vaPostadosHoje(contaId){
  let n = 0;
  vaDados().kits.forEach(k => (k.posts || []).forEach(p => { if (p.conta === contaId && p.ok && p.dia === hoje()) n++; }));
  return n;
}

/* ---- estado da chave do Higgsfield ---- */
async function vaHgEstado(forcar){
  const d = (typeof hggApp === 'function') ? hggApp() : null;
  if (!d || !d.hgEstado){ VA.hgEst = { semPeca:true }; return VA.hgEst; }
  if (!forcar && VA.hgEst && VA._hgEstEm && Date.now() - VA._hgEstEm < 60000) return VA.hgEst;
  try { VA.hgEst = await d.hgEstado(); } catch (e) { VA.hgEst = { ok:false, recado:String((e && e.message) || e) }; }
  VA._hgEstEm = Date.now();
  return VA.hgEst;
}
function vaSemChaveHg(){ const e = VA.hgEst; return !!(e && !e.semPeca && !e.temChave); }
function vaHTMLChaveHg(compacto){
  return `<div class="al aw" style="display:block"><div style="display:flex;gap:8px;align-items:center;margin-bottom:6px"><i class="ti ti-key"></i>
      <b>${compacto ? 'Falta a chave do Higgsfield — cole aqui e já pode fazer o vídeo' : 'Cole a chave do Higgsfield'}</b></div>
    <div class="tt" style="margin-bottom:8px">Entre em <a href="#" onclick="abrirFora('https://cloud.higgsfield.ai/api-keys');return false"><b>cloud.higgsfield.ai</b></a> → API Keys → crie uma chave e copie o <b>ID</b> e o <b>segredo</b>. Ela fica guardada só neste computador.</div>
    <div class="fr3" style="align-items:end">
      <div class="fg"><label>ID da chave</label><input id="va-hg-id" autocomplete="off" spellcheck="false" placeholder="cole o ID"></div>
      <div class="fg"><label>Segredo</label><input id="va-hg-seg" type="password" autocomplete="off" spellcheck="false" placeholder="cole o segredo"></div>
      <div class="fg"><button class="btn gn" onclick="vaHgChaveSalvar()"><i class="ti ti-device-floppy"></i>Guardar a chave</button></div>
    </div></div>`;
}
async function vaHgChaveSalvar(){
  const d = (typeof hggApp === 'function') ? hggApp() : null;
  if (!d || !d.hgGuardarChave){ toast('Isto só funciona no aplicativo do Windows.', 'aw'); return; }
  const a = document.getElementById('va-hg-id'), b = document.getElementById('va-hg-seg');
  const id = String(a && a.value || '').trim(), sg = String(b && b.value || '').trim();
  if (!id || !sg){ toast('Cole o ID e o segredo da chave.', 'aw'); return; }
  const r = await d.hgGuardarChave(id, sg);
  if (a) a.value = ''; if (b) b.value = '';
  if (!r || !r.ok){ toast((r && r.motivo) || 'Não consegui guardar a chave.', 'aw'); return; }
  const e = await vaHgEstado(true);
  if (typeof hggVerEstado === 'function') hggVerEstado().catch(()=>{});
  VA.hg = { orc:null, gerando:false, passo:'', erro:'' };
  toast(e && e.pronto ? 'Chave guardada e funcionando.' : ((e && e.recado) || 'Chave guardada.'), e && e.pronto ? 'ag' : 'aw');
  vaRender();
}
function vaHgChaveEsquecer(){
  confirmar('Tirar a chave do Higgsfield', 'O JeV deixa de fazer vídeo com pessoa até você colar uma chave de novo.', async () => {
    const d = (typeof hggApp === 'function') ? hggApp() : null;
    if (d && d.hgEsquecerChave) await d.hgEsquecerChave();
    await vaHgEstado(true); vaRender();
  });
}

/* ---- a tela ---- */
async function vaHTMLContas(){
  const d = vaDados();
  const app = (typeof APP === 'function') ? APP() : null;
  const temApp = !!(app && app.pubEntrar);
  const e = VA.hgEst || {};
  const gr = vaMotor() === 'gratis';
  const motorCard = `<div class="card" style="margin-bottom:10px"><div class="hd"><i class="ti ti-video"></i>Quem faz os vídeos e as imagens</div><div class="bd">
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn ${gr ? 'gn' : 'gh'}" onclick="vaMotorMudar('gratis')"><i class="ti ${gr ? 'ti-circle-check' : 'ti-device-desktop'}"></i>Grátis, no seu computador</button>
      <button class="btn ${gr ? 'gh' : 'gn'}" onclick="vaMotorMudar('higgsfield')"><i class="ti ${gr ? 'ti-user' : 'ti-circle-check'}"></i>Higgsfield (pessoa apresentando, pago)</button></div>
    ${gr ? `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px"><b>Apresentadora falando do produto (20 s)</b>
      <button class="btn sm ${vaDados().apresentadora !== false ? 'gn' : 'gh'}" onclick="vaAprMudar(${vaDados().apresentadora === false})"><i class="ti ${vaDados().apresentadora !== false ? 'ti-circle-check' : 'ti-user'}"></i>${vaDados().apresentadora !== false ? 'Ligada' : 'Desligada'}</button>
      <span class="tt">Uma pessoa fictícia fala o roteiro com a boca acompanhando a voz, e as fotos do produto aparecem ao lado. Roda na placa NVIDIA; instala sozinha no 1º vídeo (uns 4 GB).</span></div>` : ''}
    <div class="tt" style="margin-top:8px">${gr ? 'Sem crédito: a foto real do produto, cenário feito por IA grátis, voz de IA no computador. Saem 3 vídeos (Reels/TikTok, YouTube, feed) e 6 imagens (Instagram, Stories, Facebook, Pinterest e a foto de fundo branco da Amazon).' : 'Cada vídeo gasta créditos da Higgsfield. Acima do seu teto o JeV pergunta antes.'}</div>
  </div></div>`;
  const hgCard = motorCard + (gr ? '' : `<div class="card" style="margin-bottom:10px"><div class="hd"><i class="ti ti-key"></i>Higgsfield (faz o vídeo com a pessoa)</div><div class="bd">
    ${e.semPeca ? `<div class="al aw"><i class="ti ti-info-circle"></i><div>Isto funciona no aplicativo do Windows. Se você já está nele, atualize o programa.</div></div>`
      : e.temChave ? `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <span class="st ${e.pronto?'s-ok':'s-pend'}"><i class="ti ${e.pronto?'ti-circle-check':'ti-alert-circle'}"></i> ${e.pronto ? 'Chave funcionando' : esc(e.recado || 'Chave guardada, mas não respondeu')}${e.chave ? ' · …' + esc(String(e.chave)) : ''}</span>
          <button class="btn sm gh" onclick="vaHgEstado(true).then(vaRender)"><i class="ti ti-refresh"></i>Testar de novo</button>
          <button class="btn sm gh" onclick="vaHgChaveEsquecer()"><i class="ti ti-trash"></i>Tirar a chave</button></div>`
      : vaHTMLChaveHg(false)}
  </div></div>`);

  const linhas = d.contas.map(c => {
    const r = vaRede(c.rede);
    const st = (VA.contaEst || {})[c.id];
    if (r.soCelular) return `<tr><td><i class="ti ${r.ic}"></i> ${esc(r.n)}</td>
      <td><b>${esc(c.nome || r.n)}</b>${c.email ? `<div class="tt">${esc(c.email)}</div>` : ''}</td>
      <td colspan="2"><span class="st s-nt"><i class="ti ti-device-mobile"></i> só pelo celular</span>
        <div class="tt">O ${esc(r.n)} não deixa postar pelo computador. Baixe o vídeo pronto e poste pelo app.</div></td>
      <td><button class="ib" title="Tirar da lista" onclick="vaContaRemover('${esc(c.id)}')"><i class="ti ti-trash"></i></button></td></tr>`;
    const est = st === true ? `<span class="st s-ok"><i class="ti ti-circle-check"></i> logada</span>`
      : st === false ? `<span class="st s-pend"><i class="ti ti-alert-circle"></i> falta entrar</span>`
      : `<span class="tt">${temApp ? 'confira entrando' : '—'}</span>`;
    return `<tr><td><i class="ti ${r.ic}"></i> ${esc(r.n)}</td>
      <td><b>${esc(c.nome || r.n)}</b>${c.email ? `<div class="tt">${esc(c.email)}</div>` : ''}</td>
      <td>${est}</td>
      <td><label style="display:flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" ${c.auto?'checked':''} onchange="vaContaAuto('${esc(c.id)}',this.checked)" style="width:16px;height:16px"> postar sozinho</label>
        <div class="tt">${vaPostadosHoje(c.id)} de ${num(d.postAuto.porDia)} hoje</div></td>
      <td style="white-space:nowrap">
        <button class="btn sm gh" onclick="vaContaDetalhe('${esc(c.id)}')"><i class="ti ti-list"></i>${VA.contaAberta===c.id?'Fechar':'Detalhes'}</button>
        <button class="btn sm ${st===true?'gh':'gn'}" onclick="vaContaEntrar('${esc(c.id)}')"><i class="ti ti-login"></i>${st===true?'Abrir':'Entrar'}</button>
        <button class="ib" title="Sair desta conta no JeV" onclick="vaContaSair('${esc(c.id)}')"><i class="ti ti-logout"></i></button>
        <button class="ib" title="Tirar da lista" onclick="vaContaRemover('${esc(c.id)}')"><i class="ti ti-trash"></i></button></td></tr>
      ${VA.contaAberta === c.id ? `<tr><td colspan="5" style="background:var(--bg2,#f6f6f4)">${vaHTMLContaDetalhe(c)}</td></tr>` : ''}`;
  }).join('');

  const contasCard = `<div class="card" style="margin-bottom:10px"><div class="hd"><i class="ti ti-users"></i>Minhas contas nas redes (${d.contas.length})</div><div class="bd">
    <div class="tt" style="margin-bottom:8px">Cada conta tem o seu próprio login guardado no aplicativo. Clique em <b>Entrar</b>, faça o login na janela da própria rede (uma vez só) e feche. Pode ter várias contas da mesma rede. O JeV não vê nem guarda a sua senha.</div>
    ${!temApp ? `<div class="al aw"><i class="ti ti-info-circle"></i><div>Entrar nas contas e postar sozinho funciona no aplicativo do Windows, a partir da versão 1.0.54. Se ele pedir, atualize o programa.</div></div>` : ''}
    ${d.contas.length ? `<table><thead><tr><th>Rede</th><th>Conta</th><th>Login</th><th>Postagem</th><th></th></tr></thead><tbody>${linhas}</tbody></table>`
      : `<div class="empty"><i class="ti ti-users"></i><b>Nenhuma conta ainda</b>Adicione abaixo a primeira conta onde os vídeos vão ser postados.</div>`}
    <div class="fr3" style="margin-top:10px;align-items:end">
      <div class="fg"><label>Rede</label><select id="va-ct-rede">${VA_REDES.map(r => `<option value="${r.pid}">${esc(r.n)}${r.soCelular?' (só pelo celular)':''}</option>`).join('')}</select></div>
      <div class="fg"><label>Nome da conta</label><input id="va-ct-nome" placeholder="Ex.: @achadinhos.da.casa"></div>
      <div class="fg"><label>E-mail da conta (opcional)</label><input id="va-ct-email" type="email" placeholder="conta@exemplo.com"></div>
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      <button class="btn gn" onclick="vaContaAdicionar()"><i class="ti ti-user-plus"></i>Adicionar conta</button>
      <button class="btn gh" onclick="vaContasDaMidia()"><i class="ti ti-users"></i>Trazer as contas cadastradas em Mídia</button>
    </div>
  </div></div>`;

  const P = d.postAuto;
  const autoCard = `<div class="card"><div class="hd"><i class="ti ti-send"></i>Postagem sozinha</div><div class="bd">
    <label style="display:flex;gap:8px;align-items:center;cursor:pointer;margin-bottom:8px"><input type="checkbox" ${P.ligado?'checked':''} onchange="vaPostAutoMudar('ligado',this.checked)" style="width:16px;height:16px">
      <b>Quando o piloto automático fizer o vídeo do dia, postar sozinho nas contas marcadas</b></label>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><span class="tt">No máximo</span>
      <input type="number" min="1" max="20" value="${num(P.porDia)}" style="width:70px" onchange="vaPostAutoMudar('porDia',Math.max(1,num(this.value)))"><span class="tt">vídeos por conta por dia</span></div>
    <div class="tt">Sem essa opção, você ainda posta sozinho com um clique: no passo 4 do vídeo aparece <b>Aprovar e postar sozinho</b>. O JeV anexa o vídeo, escreve a legenda com o seu link e clica em publicar na própria rede. Cada rede só recebe vídeo da loja que combina com ela (TikTok Shop só no TikTok, por exemplo).</div>
    <div class="al aw" style="margin-top:8px"><i class="ti ti-alert-triangle"></i><div>As redes podem pedir uma confirmação ou mudar a tela de envio. Quando isso acontece, o JeV para, deixa a janela aberta e avisa o que faltou. Ligue a etiqueta de conteúdo feito por IA quando a rede pedir.</div></div>
  </div></div>`;

  return hgCard + (gr ? await vaHTMLIa() : '') + contasCard + autoCard;
}

/* ---- Gemini e ChatGPT: fotos do produto de verdade + o molde do anúncio ----
   As duas IAs recebem a foto da loja e devolvem cenas com AQUELE produto: as
   5 fotos do carrossel e a apresentadora segurando o produto. O Gemini também
   assiste a um anúncio modelo (feito no Higgsfield) e todos os roteiros
   seguem o mesmo ritmo. Pago por uso, com a chave dele: ~US$ 0,25 por produto. */
async function vaIaEstado(testar){
  const a = (typeof APP === 'function') ? APP() : null;
  if (!a || !a.iaEstado){ VA.iaEst = { semPeca:true }; return VA.iaEst; }
  if (!testar && VA.iaEst && VA._iaEm && Date.now() - VA._iaEm < 60000) return VA.iaEst;
  try { VA.iaEst = await a.iaEstado(!!testar); } catch (e) { VA.iaEst = { ok:false }; }
  VA._iaEm = Date.now();
  return VA.iaEst;
}
function vaIaTem(){ const e = VA.iaEst || {}; return !!((e.gemini && e.gemini.tem) || (e.chatgpt && e.chatgpt.tem)); }
async function vaIaGuardar(qual){
  const a = APP(); const el = document.getElementById('va-ia-' + qual);
  const v = el ? el.value.trim() : '';
  if (!v){ toast('Cole a chave.', 'aw'); return; }
  const r = await a.iaGuardarChave(qual, v);
  if (el) el.value = '';
  if (!r || !r.ok){ toast((r && r.motivo) || 'Não consegui guardar.', 'aw'); return; }
  toast('Testando a chave…', 'ai');
  const e = await vaIaEstado(true); const q = e[qual] || {};
  toast(q.valendo ? 'Chave funcionando.' : ('A chave não funcionou: ' + (q.recado || '')), q.valendo ? 'ag' : 'aw');
  vaRender();
}
function vaIaEsquecer(qual){
  confirmar('Tirar a chave', 'O JeV deixa de usar ' + (qual === 'gemini' ? 'o Gemini' : 'o ChatGPT') + ' até você colar uma chave de novo.', async () => {
    await APP().iaEsquecerChave(qual); await vaIaEstado(true); vaRender();
  });
}
async function vaIaPreferir(qual){ const r = await APP().iaPreferir(qual); if (!r.ok) toast(r.motivo, 'aw'); await vaIaEstado(false); VA._iaEm = 0; await vaIaEstado(false); vaRender(); }
async function vaIaMolde(){
  const a = APP();
  const v = await a.iaEscolherVideo();
  if (!v) return;
  toast('O Gemini está assistindo ao anúncio modelo (até 1 minuto)…', 'ai');
  const r = await a.iaMolde(v);
  if (!r || !r.ok){ toast('Não deu: ' + ((r && r.motivo) || ''), 'aw'); return; }
  toast('Molde guardado: ' + r.molde.cenas + ' cenas. Os próximos vídeos seguem esse ritmo.', 'ag');
  VA._iaEm = 0; await vaIaEstado(false); vaRender();
}
function vaIaMoldeEsquecer(){
  confirmar('Tirar o molde', 'Os vídeos voltam ao roteiro padrão do JeV.', async () => { await APP().iaEsquecerMolde(); VA._iaEm = 0; await vaIaEstado(false); vaRender(); });
}
async function vaHTMLIa(){
  const e = await vaIaEstado(false);
  if (e.semPeca) return `<div class="card" style="margin-bottom:10px"><div class="hd"><i class="ti ti-photo"></i>Gemini e ChatGPT (fotos do produto de verdade)</div><div class="bd">
    <div class="al aw"><i class="ti ti-info-circle"></i><div>Atualize o aplicativo do Windows para usar o Gemini e o ChatGPT.</div></div></div></div>`;
  const linha = (qual, nome, url, dica) => {
    const q = e[qual] || {};
    return q.tem ? `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><b style="min-width:80px">${nome}</b>
        <span class="st ${q.valendo === false ? 's-pend' : 's-ok'}"><i class="ti ${q.valendo === false ? 'ti-alert-circle' : 'ti-circle-check'}"></i> ${q.valendo === false ? esc(q.recado || 'não respondeu') : 'chave guardada'} · …${esc(q.final || '')}</span>
        <button class="btn sm ${e.preferida === qual ? 'gn' : 'gh'}" onclick="vaIaPreferir('${qual}')"><i class="ti ${e.preferida === qual ? 'ti-circle-check' : 'ti-photo'}"></i>${e.preferida === qual ? 'Faz as imagens' : 'Usar esta'}</button>
        <button class="btn sm gh" onclick="vaIaEstado(true).then(vaRender)"><i class="ti ti-refresh"></i>Testar</button>
        <button class="btn sm gh" onclick="vaIaEsquecer('${qual}')"><i class="ti ti-trash"></i>Tirar</button></div>`
      : `<div class="fr" style="align-items:flex-end;margin-bottom:8px"><div class="fg" style="flex:1"><label>${nome} — <a href="#" onclick="abrirFora('${url}');return false">criar a chave</a> <span class="tt">${dica}</span></label>
        <input id="va-ia-${qual}" type="password" autocomplete="off" spellcheck="false" placeholder="cole a chave da API"></div>
        <div class="fg"><button class="btn gn" onclick="vaIaGuardar('${qual}')"><i class="ti ti-device-floppy"></i>Guardar</button></div></div>`;
  };
  const m = e.molde;
  const usd = e.usdPorImagem || { gemini:0.04, chatgpt:0.06 };
  const pref = e.preferida || 'gemini';
  return `<div class="card" style="margin-bottom:10px"><div class="hd"><i class="ti ti-photo"></i>Gemini e ChatGPT (fotos do produto de verdade)</div><div class="bd">
    <div class="tt" style="margin-bottom:10px">A IA recebe a foto da loja e faz as 5 fotos do carrossel e a apresentadora <b>segurando o produto</b>. Pago por uso na sua conta da API (o plano do site não vale): cerca de US$ ${(6 * (usd[pref] || 0.04)).toFixed(2).replace('.', ',')} por produto. Uma IA é a reserva da outra.</div>
    ${linha('gemini', 'Gemini', 'https://aistudio.google.com/apikey', '(Google AI Studio → Get API key; ative o faturamento)')}
    ${linha('chatgpt', 'ChatGPT', 'https://platform.openai.com/api-keys', '(platform.openai.com → API keys; precisa de crédito na conta)')}
    <div style="border-top:1px solid var(--bd,#e5e5e5);margin-top:6px;padding-top:10px">
      <b>Anúncio modelo</b> <span class="tt">— um anúncio feito no Higgsfield que todos os outros vão seguir (ordem das cenas, ritmo e tom). Precisa do Gemini.</span>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px">
        ${m ? `<span class="st s-ok"><i class="ti ti-circle-check"></i> molde de ${m.cenas} cenas${m.segundos ? ', ' + Math.round(m.segundos) + ' s' : ''}${m.tom ? ', tom ' + esc(m.tom) : ''}${m.de ? ' · ' + esc(m.de) : ''}</span>
              <button class="btn sm gh" onclick="vaIaMolde()"><i class="ti ti-refresh"></i>Trocar o modelo</button>
              <button class="btn sm gh" onclick="vaIaMoldeEsquecer()"><i class="ti ti-trash"></i>Tirar</button>`
            : `<button class="btn sm ${e.gemini && e.gemini.tem ? 'gn' : 'gh'}" ${e.gemini && e.gemini.tem ? '' : 'disabled'} onclick="vaIaMolde()"><i class="ti ti-video"></i>Escolher o vídeo modelo</button>
               <span class="tt">${e.gemini && e.gemini.tem ? 'Baixe o anúncio do Higgsfield (4 a 30 s) e escolha o arquivo aqui.' : 'Cole a chave do Gemini primeiro.'}</span>`}
      </div></div>
  </div></div>`;
}

/* o detalhe de uma conta: o que foi postado nela, quando e se deu certo */
function vaContaPosts(contaId){
  const out = [];
  vaDados().kits.forEach(k => (k.posts || []).forEach(p => { if (p.conta === contaId) out.push(Object.assign({ prod:k.prodNome, kitId:k.id, destino:k.destino }, p)); }));
  return out.sort((a, b) => (b.em || 0) - (a.em || 0));
}
function vaHTMLContaDetalhe(c){
  const posts = vaContaPosts(c.id);
  const ok = posts.filter(p => p.ok), erros = posts.filter(p => !p.ok);
  const semana = Date.now() - 7 * 86400000;
  const ult = ok[0];
  const st = (VA.contaEst || {})[c.id];
  const kpi = (lb, vl, sb) => `<div class="kc"><div class="lb">${lb}</div><div class="vl">${vl}</div>${sb ? `<div class="sb">${sb}</div>` : ''}</div>`;
  return `<div style="padding:6px 2px">
    <div class="kg" style="margin-bottom:10px">
      ${kpi('Login', st === true ? 'logada' : st === false ? 'falta entrar' : '—', vaRede(c.rede).n)}
      ${kpi('Postados hoje', vaPostadosHoje(c.id) + ' de ' + num(vaDados().postAuto.porDia), c.auto ? 'postar sozinho ligado' : 'postar sozinho desligado')}
      ${kpi('Últimos 7 dias', ok.filter(p => (p.em || 0) >= semana).length, ok.length + ' no total')}
      ${kpi('Falhas', erros.length, erros[0] ? esc(String(erros[0].recado || '').slice(0, 40)) : 'nenhuma')}
    </div>
    ${ult ? `<div class="tt" style="margin-bottom:6px">Último post: <b>${esc(ult.prod || '')}</b> em ${new Date(ult.em).toLocaleString('pt-BR')}</div>` : ''}
    ${posts.length ? `<table><thead><tr><th>Quando</th><th>Produto</th><th>Loja</th><th>Resultado</th><th></th></tr></thead><tbody>
      ${posts.slice(0, 12).map(p => `<tr><td class="tt">${p.em ? new Date(p.em).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }) : esc(p.dia || '')}</td>
        <td>${esc(String(p.prod || '').slice(0, 50))}</td><td class="tt">${esc(vaDestino(p.destino).n)}</td>
        <td>${p.ok ? `<span class="st s-ok"><i class="ti ti-circle-check"></i> postado${p.talvez ? ' (confira)' : ''}</span>` : `<span class="st s-pend">${esc(p.recado || 'não postou')}</span>`}</td>
        <td><button class="ib" title="Assistir" onclick="vaAssistirDoDia(${p.kitId})"><i class="ti ti-player-play"></i></button></td></tr>`).join('')}
      </tbody></table>` : `<div class="tt">Nada postado nesta conta ainda.</div>`}
  </div>`;
}
async function vaContaDetalhe(id){
  VA.contaAberta = VA.contaAberta === id ? null : id;
  const el = document.getElementById('va-corpo'); if (el) el.innerHTML = await vaHTMLContas();
}

async function vaContasChecar(){
  const app = (typeof APP === 'function') ? APP() : null;
  if (!app || !app.pubContaEstado) return;
  VA.contaEst = VA.contaEst || {};
  let mudou = false;
  for (const c of vaDados().contas){
    if (vaRede(c.rede).soCelular) continue;
    try { const r = await app.pubContaEstado({ plataforma:c.rede, conta:c.id });
          if (r && VA.contaEst[c.id] !== r.logado){ VA.contaEst[c.id] = r.logado; mudou = true; } } catch (e) {}
  }
  if (mudou && VA.aba === 'contas' && document.getElementById('va-corpo'))
    document.getElementById('va-corpo').innerHTML = await vaHTMLContas();
}
async function vaContaAdicionar(){
  const rede = val('va-ct-rede'), nome = val('va-ct-nome').trim(), email = val('va-ct-email').trim();
  if (!nome){ toast('Dê um nome para a conta (o @ dela, por exemplo).', 'aw'); return; }
  const d = vaDados();
  d.contas.push({ id:'c' + Date.now().toString(36), rede, nome, email, auto:true });
  await vaSalvar();
  toast('Conta adicionada. Agora clique em Entrar e faça o login uma vez.', 'ag');
  vaRender();
}
async function vaContasDaMidia(){
  const mapa = { 'TikTok':'tt', 'Instagram':'ig', 'YouTube Shorts':'yts', 'YouTube':'yts', 'Facebook':'fb', 'Kwai':'kwai', 'X (Twitter)':'x', 'Pinterest':'pin' };
  let lista = [];
  try { const reg = (await dbGetAll('config')).find(x => x.chave === 'midia_canais'); lista = (reg && reg.canais) || []; } catch (e) {}
  try { (await dbGetAll('canais')).forEach(c => lista.push({ id:'canal' + c.id, plataforma:c.plataforma, nome:c.nome, email:c.email })); } catch (e) {}
  const d = vaDados(); let n = 0;
  lista.forEach(c => {
    const pid = mapa[c.plataforma]; if (!pid) return;
    if (d.contas.some(x => x.origem === c.id || (x.rede === pid && x.nome === c.nome))) return;
    d.contas.push({ id:'c' + Date.now().toString(36) + n, rede:pid, nome:c.nome || c.plataforma, email:c.email || '', auto:true, origem:c.id }); n++;
  });
  await vaSalvar();
  toast(n ? n + ' conta(s) trazida(s) da Mídia. Agora entre em cada uma.' : 'Nenhuma conta nova de vídeo curto encontrada em Mídia.', n ? 'ag' : 'aw');
  vaRender();
}
async function vaContaAuto(id, on){ const c = vaDados().contas.find(x => x.id === id); if (!c) return; c.auto = !!on; await vaSalvar(); }
async function vaPostAutoMudar(k, v){ vaDados().postAuto[k] = v; await vaSalvar(); vaRender(); }
async function vaContaEntrar(id){
  const c = vaDados().contas.find(x => x.id === id); if (!c) return;
  if (vaRede(c.rede).soCelular){ toast(vaRede(c.rede).n + ' só deixa postar pelo app do celular.', 'aw'); return; }
  const app = (typeof APP === 'function') ? APP() : null;
  if (!app || !app.pubEntrar){ toast('Entrar nas contas pelo JeV pede a versão nova do aplicativo do Windows.', 'aw'); return; }
  const r = await app.pubEntrar({ plataforma:c.rede, conta:c.id, contaNome:c.nome });
  if (!r || !r.ok){ toast((r && r.motivo) || 'Não consegui abrir a janela da rede.', 'aw'); return; }
  toast('Faça o login na janela que abriu. Quando terminar, feche a janela: o JeV confere sozinho.', 'ag');
  /* confere o login algumas vezes enquanto você entra */
  [15, 45, 90, 180].forEach(s => setTimeout(() => vaContasChecar().catch(()=>{}), s * 1000));
}
function vaContaSair(id){
  const c = vaDados().contas.find(x => x.id === id); if (!c) return;
  confirmar('Sair desta conta no JeV', 'O login guardado de "' + (c.nome || '') + '" é apagado deste computador. A conta na rede continua igual.', async () => {
    const app = (typeof APP === 'function') ? APP() : null;
    if (app && app.pubContaSair) await app.pubContaSair({ plataforma:c.rede, conta:c.id });
    (VA.contaEst || {})[c.id] = false; vaRender();
  });
}
function vaContaRemover(id){
  confirmar('Tirar a conta da lista', 'Ela deixa de receber vídeos. Nada é apagado na rede.', async () => {
    const d = vaDados(); d.contas = d.contas.filter(x => x.id !== id); await vaSalvar(); vaRender();
  });
}

/* ---- postar sozinho ---- */
async function vaPostarNasContas(k){
  const app = (typeof APP === 'function') ? APP() : null;
  if (!app || !app.pubPublicar || !app.pubEntrar) return { ok:false, resumo:'postar sozinho pede a versão nova do aplicativo do Windows.' };
  if (!k || !k.videoPath) return { ok:false, resumo:'o vídeo ainda não está pronto.' };
  const d = vaDados();
  const contas = vaContasPara(k).filter(c => vaPostadosHoje(c.id) < num(d.postAuto.porDia || 3));
  if (!contas.length) return { ok:false, resumo:'nenhuma conta marcada para postar sozinho combina com ' + vaDestino(k.destino).n + ' (ou todas já bateram o limite do dia).' };
  k.posts = Array.isArray(k.posts) ? k.posts : [];
  const legenda = k.legenda + (k.link ? '\n' + k.link : '') + '\n\n' + k.hashtags.join(' ');
  let ok = 0, falhou = [];
  for (const c of contas){
    if (app.pubContaEstado){
      try { const st = await app.pubContaEstado({ plataforma:c.rede, conta:c.id });
            if (st && st.logado === false){ falhou.push((c.nome || vaRede(c.rede).n) + ' (falta entrar na conta)');
              k.posts.push({ conta:c.id, rede:c.rede, nome:c.nome, dia:hoje(), em:Date.now(), ok:false, recado:'falta entrar na conta' }); continue; } } catch (e) {}
    }
    let r;
    try {
      r = await app.pubPublicar({ plataforma:c.rede, conta:c.id, contaNome:c.nome, video:k.videoPath,
                                  titulo:vaRede(c.rede).pid === 'yts' ? k.frase : '', legenda, autoPublicar:true });
    } catch (e) { r = { ok:false, motivo:String(e && e.message || e) }; }
    const deu = !!(r && r.ok && r.publicou);
    k.posts.push({ conta:c.id, rede:c.rede, nome:c.nome, dia:hoje(), em:Date.now(), ok:deu, talvez:!!(r && r.talvez),
                   recado: deu ? 'publicado' : ((r && ((r.avisos || []).join(' · ') || r.motivo)) || 'não terminou') });
    if (deu) ok++; else falhou.push((c.nome || vaRede(c.rede).n) + (r && r.talvez ? ' (confira na conta)' : ''));
    await vaSalvar();
  }
  if (ok){
    k.postadoEm = hoje();
    if (!d.ativos.includes(hoje())) d.ativos.push(hoje());
    if (k.planoDia && !d.plano.feitos.includes(k.planoDia)) d.plano.feitos.push(k.planoDia);
  }
  await vaSalvar();
  const resumo = (ok ? 'postado em ' + ok + ' conta' + (ok === 1 ? '' : 's') : 'não consegui postar sozinho') +
                 (falhou.length ? '; faltou: ' + falhou.join(', ') : '') + '.';
  if (app.avisar) app.avisar('JeV · Postagem', resumo.charAt(0).toUpperCase() + resumo.slice(1));
  return { ok: ok > 0, resumo };
}
async function vaAprovarEPostar(){
  const k = vaKit(); if (!k) return;
  if (VA.postandoAgora) return;
  VA.postandoAgora = true;
  toast('Postando nas suas contas… as janelas das redes vão abrir e fechar sozinhas.', 'ag');
  try {
    const r = await vaPostarNasContas(k);
    toast(r.resumo.charAt(0).toUpperCase() + r.resumo.slice(1), r.ok ? 'ag' : 'aw');
  } finally { VA.postandoAgora = false; vaRender(); }
}
function vaHTMLResultadoPosts(k){
  const l = (k && k.posts) || [];
  if (!l.length) return '';
  return `<div class="card" style="margin:10px 0"><div class="hd"><i class="ti ti-send"></i>Onde este vídeo foi postado</div><div class="bd">
    ${l.slice(-8).map(p => `<div style="padding:3px 0"><i class="ti ${p.ok ? 'ti-circle-check' : 'ti-alert-circle'}" style="color:${p.ok ? 'var(--green)' : '#B45309'}"></i>
      <b>${esc(p.nome || vaRede(p.rede).n)}</b> · ${esc(vaRede(p.rede).n)} · ${esc(p.recado || '')}</div>`).join('')}
  </div></div>`;
}


/* ================================================== Produtos do dia
   Logo na entrada de Produtos: 10 sugestões que trocam todo dia, cada
   uma com UM botão "Publicar" com a loja dela (Mercado Livre, Shopee,
   Amazon, TikTok Shop ou venda direta). O clique faz tudo: monta o
   roteiro, faz o vídeo na Higgsfield (o custo aparece no botão antes) e
   posta nas contas marcadas em Contas e postagem.
   De onde vêm: a Vitrine de afiliados e os seus produtos. Uma vez por
   dia, se o Mercado Livre estiver logado no JeV, a lista é renovada
   sozinha com o hub de afiliados (já com o seu link). */
const VA_DD = { estado:{}, garimpando:false, custo:null, custoEm:0 };

function vaDoDiaDados(){ const d = vaDados(); d.doDia = Object.assign({ dia:null, keys:[], garimpo:null }, d.doDia || {}); return d.doDia; }

async function vaDoDiaLista(forcar){
  const D = vaDoDiaDados();
  const prods = await vaProdutos();
  const porKey = {}; prods.forEach(p => porKey[p.key] = p);
  if (!forcar && D.dia === hoje() && D.keys.length && D.keys.every(k => porKey[k]))
    return D.keys.map(k => porKey[k]);
  /* fora os que já foram postados nos últimos 7 dias */
  const semana = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  const recentes = new Set(vaDados().kits.filter(k => k.postadoEm && k.postadoEm >= semana).map(k => k.prodKey));
  let cand = prods.filter(p => !recentes.has(p.key));
  if (cand.length < 10) cand = prods.slice();
  /* os que mais pagam primeiro, mas a janela anda um pouco a cada dia
     para não repetir sempre os mesmos 10 */
  cand.sort((a, b) => (b.parte - a.parte) || (b.vendas - a.vendas));
  /* primeiro os que já têm o SEU link: sem ele a comissão não é sua */
  const comLink = cand.filter(p => p.link), semLink = cand.filter(p => !p.link);
  const topo = comLink.slice(0, 40);
  const doAno = Math.floor((new Date(hoje() + 'T12:00:00') - new Date(hoje().slice(0,4) + '-01-01T12:00:00')) / 86400000);
  const ini = topo.length > 10 ? (doAno * 3) % topo.length : 0;
  const lista = [];
  for (let i = 0; i < topo.length && lista.length < 10; i++) lista.push(topo[(ini + i) % topo.length]);
  for (let i = 0; i < semLink.length && lista.length < 10; i++) lista.push(semLink[i]);
  lista.sort((a, b) => (!!b.link - !!a.link) || (b.parte - a.parte));
  D.dia = hoje(); D.keys = lista.map(p => p.key);
  await vaSalvar();
  return lista;
}

/* renova a Vitrine pelo hub de afiliados do Mercado Livre, sem tela */
/* a Shopee entrega o produto JÁ com o link de afiliado (offerLink) pela
   Open API — é o mesmo que as "máquinas" de oferta fazem. Precisa da chave
   do painel de afiliados da Shopee (Lojas de afiliado → Shopee). */
async function vaGarimpoShopee(manual){
  const app = (typeof APP === 'function') ? APP() : null;
  if (!app || !app.shOfertas) return { ok:false, n:0, motivo:'atualize o aplicativo do Windows' };
  let est = null; try { est = app.shEstado ? await app.shEstado() : null; } catch (e) {}
  if (est && est.temChave === false) return { ok:false, n:0, semChave:true };
  const achados = [];
  for (const ordem of ['vendas', 'comissao']){
    let r; try { r = await app.shOfertas({ ordem, limite:30 }); } catch (e) { r = { ok:false, motivo:String(e && e.message || e) }; }
    if (!r || !r.ok){ return { ok:false, n:0, motivo:(r && r.motivo) || 'a Shopee não respondeu' }; }
    (r.itens || []).forEach(x => { if (!achados.some(a => a.id === x.id)) achados.push(x); });
  }
  const fichas = await dbGetAll('programas').catch(()=>[]);
  let n = 0;
  for (const x of achados){
    const nome = String(x.nome).slice(0, 120);
    const velha = fichas.find(f => (x.id && f.shopeeId === x.id) || String(f.produto || '').trim().toLowerCase() === nome.toLowerCase());
    const dados = { produto:nome, plataforma:'Shopee', url:x.link, linkLoja:x.url, capa:x.capa, preco:x.preco,
                    comissao:x.comissao, vendas:x.vendas, nota:x.nota, shopeeId:x.id, ativo:true,
                    beneficio: velha && velha.beneficio || '', nicho: velha && velha.nicho || '' };
    if (velha) await dbPut('programas', Object.assign({}, velha, dados));
    else { await dbAdd('programas', dados); n++; }
  }
  return { ok:true, n, total:achados.length };
}

async function vaGarimpoDoDia(manual){
  const app = (typeof APP === 'function') ? APP() : null;
  const D = vaDoDiaDados();
  if (VA_DD.garimpando) return { ok:false };
  if (manual || String(D.garimpoSh || '').slice(0, 10) !== hoje()){
    VA_DD.garimpando = true; vaDoDiaRedesenhar();
    let s; try { s = await vaGarimpoShopee(manual); } catch (e) { s = { ok:false, motivo:String(e && e.message || e) }; }
    VA_DD.garimpando = false;
    D.garimpoSh = hoje() + (s.ok ? ':ok' : '');
    if (s.ok){ await vaDoDiaLista(true); if (manual) toast(s.total + ' produtos da Shopee com o seu link (' + s.n + ' novos).', 'ag'); }
    else if (manual && s.semChave) toast('Para eu achar os produtos da Shopee e gerar o seu link, cole a chave da Shopee em Lojas de afiliado.', 'aw');
    else if (manual && s.motivo) toast('Shopee: ' + s.motivo, 'aw');
    await vaSalvar(); vaDoDiaRedesenhar();
  }
  if (!app || !app.mlGarimpar){ if (manual) toast('Buscar produtos novos sozinho funciona no aplicativo do Windows.', 'aw'); return { ok:false }; }
  if (!manual && D.garimpo === hoje()) return { ok:false };
  try { const st = app.mlEstado ? await app.mlEstado() : null;
        if (st && st.conectado === false){ if (manual && D.garimpoSh !== hoje() + ':ok'){ toast('Entre no Mercado Livre pelo JeV uma vez (Mídia → Mercado Livre) para eu buscar sozinho.', 'aw'); } D.garimpo = hoje(); await vaSalvar(); return { ok:false }; } } catch (e) {}
  VA_DD.garimpando = true; vaDoDiaRedesenhar();
  let r;
  try { r = await app.mlGarimpar((typeof ML !== 'undefined' && ML.filtros) || {}); } catch (e) { r = { ok:false, motivo:String(e && e.message || e) }; }
  VA_DD.garimpando = false;
  D.garimpo = hoje();
  let n = 0;
  if (r && r.ok && Array.isArray(r.achados)){
    try {
      if (typeof prepSalvarFichas === 'function' && typeof mlComoProduto === 'function') await prepSalvarFichas(r.achados.map(mlComoProduto));
      const fichas = await dbGetAll('programas');
      for (const p of r.achados){
        if (!p.link) continue;
        const f = fichas.find(x => String(x.produto || '').trim().toLowerCase() === String(p.n || '').trim().toLowerCase());
        if (!f) continue;
        await dbPut('programas', Object.assign({}, f, { url:p.link, plataforma:'Mercado Livre', comissao:p.comissao || f.comissao || 0, preco:p.preco || f.preco || 0 }));
        n++;
      }
    } catch (e) { console.error('produtos do dia:', e); }
    await vaDoDiaLista(true);
    if (manual) toast(n + ' produto(s) novos do Mercado Livre, já com o seu link.', 'ag');
  } else if (manual) toast((r && r.motivo) || 'Não consegui buscar no Mercado Livre agora.', 'aw');
  await vaSalvar();
  vaDoDiaRedesenhar();
  return { ok:!!(r && r.ok), n };
}

/* quanto custa um vídeo, para aparecer no botão ANTES do clique */
async function vaDoDiaCusto(){
  if (VA_DD.custo && Date.now() - VA_DD.custoEm < 3600000) return VA_DD.custo;
  const d = (typeof hggApp === 'function') ? hggApp() : null;
  if (!d || !d.hgOrcar || vaSemChaveHg()) return null;
  try {
    const r = await d.hgOrcar([{ n:1, prompt:'UGC vertical video, person showing a product' }], { qualidade:'barato', segundos:10, formato:'9:16' });
    if (r && r.ok){ VA_DD.custo = { usd:r.orcamento.usd, creditos:r.orcamento.creditos }; VA_DD.custoEm = Date.now(); }
  } catch (e) {}
  return VA_DD.custo;
}

function vaDoDiaRedesenhar(){
  const el = document.querySelector('[data-va-dodia]');
  if (el) vaDoDiaNoTopo(el.getAttribute('data-va-dodia')).catch(()=>{});
}

async function vaDoDiaNoTopo(un){
  const body = document.getElementById('prd-body-' + un);
  if (!body) return;
  vaDados(); await vaHgEstado();
  let box = body.querySelector('[data-va-dodia]');
  if (!box){ box = document.createElement('div'); box.setAttribute('data-va-dodia', un); body.insertBefore(box, body.firstChild); }
  box.innerHTML = await vaHTMLDoDiaTopo();
  /* uma vez por dia, renova a lista sozinho (só se o ML estiver logado) */
  if (vaDoDiaDados().garimpo !== hoje() && !VA_DD.garimpando) setTimeout(() => vaGarimpoDoDia(false).catch(()=>{}), 1500);
  if (vaMotor() === 'higgsfield' && !VA_DD.custo && !vaSemChaveHg()) vaDoDiaCusto().then(c => { if (c) vaDoDiaRedesenhar(); }).catch(()=>{});
}

async function vaHTMLDoDiaTopo(){
  const lista = await vaDoDiaLista(false);
  const contas = vaContasAuto().length;
  const c = VA_DD.custo;
  const pago = vaMotor() === 'higgsfield';
  const custo = (pago && c) ? ' · ≈ US$ ' + String(c.usd).replace('.', ',') : '';
  const avisos = [];
  if (!pago) {}
  else if (vaSemChaveHg()) avisos.push(`falta a chave do Higgsfield para fazer o vídeo`);
  else if (VA_DD.chaveRecusada) avisos.push(`o Higgsfield recusou a chave guardada (cole a chave nova)`);
  if (!contas) avisos.push(`nenhuma conta marcada para postar sozinho`);
  const linhas = lista.map((p, i) => {
    const dest = vaDestino(vaDestinoPadrao(p));
    const st = VA_DD.estado[p.key] || {};
    const kitHoje = vaDados().kits.find(k => k.prodKey === p.key && k.doDia && k.em === hoje());
    const feito = kitHoje && kitHoje.postadoEm;
    const temVideo = !!(kitHoje && kitHoje.videoPath);
    const k1 = `'${esc(p.key)}'`;
    const acao = st.rodando ? `<span class="tt"><i class="ti ti-loader-2"></i> ${esc(st.passo || 'trabalhando')}…</span>`
      : feito ? `<span class="st s-ok"><i class="ti ti-circle-check"></i> postado</span>
          <button class="btn sm gh" onclick="vaAssistirDoDia(${kitHoje.id})"><i class="ti ti-player-play"></i>Assistir</button>`
      : `${temVideo ? `<button class="btn sm gh" onclick="vaAssistirDoDia(${kitHoje.id})"><i class="ti ti-player-play"></i>Assistir</button>`
                    : `<button class="btn sm gh" onclick="vaProduzirDoDia(${k1})"><i class="ti ti-video-plus"></i>Produzir${esc(custo)}</button>`}
         <button class="btn sm gn" onclick="vaPublicarDoDia(${k1})" title="${temVideo ? 'Posta o vídeo pronto nas suas contas' : 'Produz o vídeo e já posta nas suas contas'}"><i class="ti ${dest.ic}"></i>Publicar · ${esc(dest.n)}</button>`;
    return `<tr><td style="width:26px;font-weight:700;color:var(--muted)">${i + 1}</td>
      <td><b>${esc(String(p.nome).slice(0, 70))}</b><div class="tt">${esc(p.plataforma || (p.origem === 'produto' ? 'Seu produto' : ''))}${p.preco ? ' · ' + moeda(p.preco) : ''}
        ${!p.link && p.origem !== 'produto' ? ` · <span class="st s-aw" style="cursor:pointer" title="Sem o seu link a comissão vai para outra pessoa" onclick="progForm(${p.id})"><i class="ti ti-link-off"></i> falta o seu link</span>` : ''}</div>
        ${st.recado ? `<div class="tt" style="color:${st.erro ? 'var(--red)' : 'var(--muted)'}">${esc(st.recado)}${st.chave ? ` <a href="#" onclick="prdStab('${esc(vaDoDiaUn())}','va');setTimeout(()=>vaIr('contas'),200);return false"><b>Colar a chave nova</b></a>` : ''}</div>` : ''}</td>
      <td style="white-space:nowrap"><span class="tt">${esc(p.rotulo)}</span><div style="font-weight:700;color:var(--green)">${moeda(p.parte)}</div></td>
      <td style="text-align:right;white-space:nowrap">${acao}</td></tr>`;
  }).join('');
  return `<div class="card" style="margin-bottom:12px;border:2px solid var(--green)"><div class="hd"><i class="ti ti-bolt"></i>Produtos do dia · ${lista.length} sugestões
      <span style="margin-left:auto;display:flex;gap:6px">
        <button class="btn sm gh" onclick="vaGarimpoDoDia(true)" ${VA_DD.garimpando?'disabled':''}><i class="ti ti-refresh"></i>${VA_DD.garimpando ? 'Buscando…' : 'Buscar produtos novos'}</button>
        <button class="btn sm gh" onclick="prdStab('${esc(vaDoDiaUn())}','va');setTimeout(()=>vaIr('contas'),200)"><i class="ti ti-users"></i>Contas</button></span></div><div class="bd">
    ${avisos.length ? `<div class="al aw" style="margin-bottom:8px"><i class="ti ti-alert-triangle"></i><div>Para o clique fazer tudo sozinho: ${avisos.join(' e ')}. <a href="#" onclick="prdStab('${esc(vaDoDiaUn())}','va');setTimeout(()=>vaIr('contas'),200);return false"><b>Resolver em Contas e postagem</b></a>.</div></div>` : ''}
    ${lista.length ? `<div class="tt" style="margin-bottom:6px">${pago ? `<b>Produzir</b> faz tudo sozinho (pega a foto do produto, cria a pessoa, faz o vídeo) e te mostra o vídeo pronto para assistir.` : `<b>Produzir</b> faz tudo sozinho e <b>de graça</b>, no seu computador: pega a foto do produto, cria o cenário com IA grátis, faz o vídeo com voz e legenda (Reels, YouTube e feed) e as imagens do anúncio para Instagram, Facebook, Stories, Pinterest e Amazon.`} <b>Publicar</b> posta nas suas contas marcadas, com o seu link da loja.${(pago && c) ? ' Cada vídeo custa cerca de US$ ' + String(c.usd).replace('.', ',') + ' (' + c.creditos + ' créditos) na Higgsfield.' : ''}</div>
      <table><tbody>${linhas}</tbody></table>`
      : `<div class="empty"><i class="ti ti-shopping-bag"></i><b>Ainda não há produtos para sugerir</b>Clique em <b>Buscar produtos novos</b> (Mercado Livre logado no JeV) ou adicione itens na Vitrine de afiliados.</div>`}
  </div></div>`;
}
function vaDoDiaUn(){ const el = document.querySelector('[data-va-dodia]'); return (el && el.getAttribute('data-va-dodia')) || 'produtos'; }

/* traduz o erro técnico para uma frase curta */
function vaMotivoCurto(m){
  const t = String(m || '');
  if (/invalid credentials|recusou a chave|unauthori[sz]ed|\b401\b|\b403\b/i.test(t)){
    VA_DD.chaveRecusada = true;
    return { txt:'o Higgsfield recusou a chave guardada. Cole a chave nova em Contas e postagem.', chave:true };
  }
  if (/saldo|cr[eé]dito|insufficient|balance/i.test(t)) return { txt:'acabaram os créditos do Higgsfield.' };
  return { txt: t.length > 140 ? t.slice(0, 140) + '…' : t };
}
/* ---- quem faz o vídeo ----
   'gratis' (padrão): tudo no computador, sem crédito. A foto real do produto
   entra inteira; o cenário vem de uma IA grátis (Pollinations, sem chave);
   a fábrica do JeV monta o vídeo com voz de IA local nos formatos 9:16, 16:9
   e 1:1; e saem as imagens do anúncio para cada rede e para a Amazon.
   'higgsfield': vídeo com pessoa apresentando, pago por crédito. */
function vaMotor(){ return vaDados().motor === 'higgsfield' ? 'higgsfield' : 'gratis'; }
async function vaMotorMudar(m){ vaDados().motor = m; await vaSalvar(); VA_DD.custo = null; vaRender(); }

function vaRoteiroGratis(k){
  const frases = String(k.fala || '').match(/[^.!?]+[.!?]*/g) || [];
  let cenas = frases.map(t => t.trim()).filter(Boolean).map(t => ({ fala:t }));
  if (!cenas.length) cenas = [{ fala: k.frase || vaCurto(k.prodNome) }];
  if (k.preco && !/R\$|reais/i.test(k.fala || '')) cenas.splice(Math.max(1, cenas.length - 1), 0, { fala:'Por apenas ' + moeda(k.preco) + '.' });
  if (cenas.length > 5) cenas = cenas.slice(0, 4).concat(cenas.slice(-1));
  return { titulo:String(k.prodNome || 'Anúncio').slice(0, 60), formato:'9:16', cenas,
           legenda:k.legenda || '', hashtags:k.hashtags || [] };
}
async function vaProduzirGratis(k, key){
  const st = VA_DD.estado[key] = VA_DD.estado[key] || {};
  const passo = t => { st.passo = t; vaDoDiaRedesenhar(); };
  const falhou = m => { st.recado = 'não saiu: ' + vaMotivoCurto(m).txt; st.erro = true; return null; };
  const d = (typeof APP === 'function') ? APP() : null;
  if (!d || !d.estCriar || !d.vaImagens || !d.estEstado) return falhou('isso precisa do aplicativo do Windows atualizado');
  st.rodando = true; st.erro = false; st.chave = false; st.recado = '';
  let e = null;
  try { e = await d.estEstado({}); } catch (x) {}
  if (!e || !e.pronto){
    passo('instalando as ferramentas grátis (só na primeira vez, alguns minutos)');
    let i = null; try { i = await d.estInstalar(); } catch (x) { i = { ok:false, motivo:String(x && x.message || x) }; }
    if (!i || !i.ok) return falhou((i && i.motivo) || 'não consegui instalar as ferramentas');
  }
  passo('pegando as fotos do produto');
  let foto = '';
  try { foto = await vaGarantirFoto(k); } catch (x) {}
  let fotos = (k.fotos && k.fotos.length ? k.fotos : (foto ? [foto] : [])).slice(0, 5);
  /* sem anúncio (ou com poucas fotos): busca o nome do produto na internet */
  if (fotos.length < 5 && d.vaBuscarFotos){
    passo(fotos.length ? 'buscando mais fotos do produto na internet' : 'sem anúncio: buscando fotos do produto na internet');
    let b = null; try { b = await d.vaBuscarFotos({ nome:k.prodNome, n:5 - fotos.length }); } catch (x) {}
    if (b && b.ok) fotos = fotos.concat(b.arquivos || []).slice(0, 5);
    k.fotosDaInternet = !!(b && b.ok && (b.arquivos || []).length);
  }
  if (!fotos.length) return falhou('não achei foto deste produto nem na internet');
  foto = fotos[0]; k.fotoPath = foto; k.fotos = fotos;
  /* com Gemini/ChatGPT: a IA parte da foto real e faz 5 fotos do MESMO produto
     em uso; elas viram o carrossel e as cenas do vídeo */
  let fotosCena = fotos; k.iaUsd = 0; k.iaMotivo = '';
  await vaIaEstado(false);
  if (vaIaTem() && d.iaCarrossel){
    passo('a IA está fazendo as fotos do produto em uso');
    let c = null; try { c = await d.iaCarrossel({ nome:k.prodNome, fotos }); } catch (x) {}
    if (c && c.ok){ fotosCena = c.arquivos; k.fotosIA = c.arquivos; k.iaUsd += num(c.usd); }
    else k.iaMotivo = (c && c.motivo) || 'a IA não respondeu';
  }
  /* com o molde (anúncio do Higgsfield): a fala segue o mesmo ritmo */
  let cenasMolde = null;
  if (vaIaTem() && VA.iaEst && VA.iaEst.molde && d.iaRoteiro){
    passo('escrevendo a fala no ritmo do anúncio modelo');
    const p = (await vaProdutos()).find(x => x.key === k.prodKey) || {};
    let rr = null; try { rr = await d.iaRoteiro({ nome:k.prodNome, preco:k.preco, benef:p.benef || '', vendas:p.vendas || 0, cta:vaDestino(k.destino).cta }); } catch (x) {}
    if (rr && rr.ok) cenasMolde = rr.cenas.map(c => ({ fala:String(c.fala) }));
  }
  const roteiro = vaRoteiroGratis(k);
  if (cenasMolde) roteiro.cenas = cenasMolde;
  passo('criando o cenário e as imagens do anúncio');
  let im = null;
  try { im = await d.vaImagens({ id:k.id, foto, fotos:fotosCena, nome:k.prodNome, preco:k.preco, de:k.precoDe || 0,
                                 loja:vaDestino(k.destino).n, cupom:k.cupom || '' }); } catch (x) {}
  if (im && im.ok){ k.imagens = im.arquivos; k.pastaImagens = im.pasta; }
  /* a apresentadora: ela fala o roteiro de 20 s e o produto aparece ao lado */
  let apr = null;
  if (vaDados().apresentadora !== false && d.aprCriar && d.aprEstado){
    let ae = null; try { ae = await d.aprEstado(); } catch (x) {}
    if (ae && !ae.pronto && ae.pode_instalar && d.aprInstalar){
      passo('instalando a apresentadora (só na primeira vez, uns 4 GB)');
      try { const ii = await d.aprInstalar(); if (ii && ii.ok) ae = ii.estado || { pronto:true }; else k.aprMotivo = (ii && ii.motivo) || ''; } catch (x) {}
    }
    if (ae && ae.pronto){
      passo('a apresentadora está gravando o vídeo');
      const pers = vaPersonagem(k.persId);
      try { apr = await d.aprCriar({ descricao:(pers && pers.en) || VA_APRESENTADORA_PADRAO, fotos:fotosCena, fotoReal:foto,
                                     comProduto:vaIaTem(), cenas:roteiro.cenas, preco:k.preco, titulo:k.prodNome }); } catch (x) {}
      if (!(apr && apr.ok)) k.aprMotivo = (apr && apr.motivo) || 'não saiu';
      if (apr){ k.iaUsd += num(apr.iaUsd); k.aprComProduto = !!apr.comProduto; if (apr.iaMotivo && !k.iaMotivo) k.iaMotivo = apr.iaMotivo; }
    } else if (ae && !k.aprMotivo) k.aprMotivo = ae.motivo || '';
  }
  passo('montando o vídeo com voz e legenda');
  const story = (k.imagens || []).find(a => a.peca === 'story_9x16');
  let r = null;
  try { r = await d.estCriar({ roteiro, arquivos:[story && story.caminho].concat(fotosCena).filter(Boolean),
                               fotos:[], videos:[], ia:false }); }
  catch (x) { r = { ok:false, motivo:String(x && x.message || x) }; }
  if (!r || !r.ok) return falhou((r && r.motivo) || 'a montagem não terminou');
  const v = r.arquivos.find(a => a.formato === '9:16') || r.arquivos[0];
  k.videoPath = v.caminho; k.videos = r.arquivos; k.passo = 4; k.videoIA = false; k.gratis = true;
  if (apr && apr.ok && apr.arquivos[0]){
    /* com a apresentadora, é o vídeo dela que vai para o Reels/TikTok */
    k.videoPath = apr.arquivos[0].caminho; k.apresentadora = true; k.aprSincronia = !!apr.sincronia; k.aprMotivo = '';
    k.videos = [{ caminho:apr.arquivos[0].caminho, formato:'9:16', apresentadora:true }].concat(r.arquivos);
  }
  await vaSalvar();
  const nCarr = (k.imagens || []).filter(a => /^carrossel_/.test(a.peca)).length;
  const gasto = num(k.iaUsd) > 0 ? ', gastando US$ ' + num(k.iaUsd).toFixed(2).replace('.', ',') + ' de IA' : (k.fotosIA ? ', reaproveitando as fotos da IA' : ', sem gastar crédito');
  st.recado = (k.apresentadora ? 'vídeo com a apresentadora' + (k.aprComProduto ? ' segurando o produto' : '') + (k.aprSincronia ? '' : ' (sem a boca sincronizada)') : 'vídeo') + (nCarr ? ', carrossel de ' + nCarr + ' fotos' : '') + ' e ' + ((k.imagens || []).length - nCarr) + ' imagens prontos' + gasto + (cenasMolde ? ', no ritmo do anúncio modelo' : '') + (k.iaMotivo && !k.fotosIA ? ' (a IA de imagem não respondeu: ' + vaMotivoCurto(k.iaMotivo).txt + ')' : '') + (k.fotosDaInternet ? ' (fotos achadas na internet: confira se é o mesmo produto)' : '');
  toast('Vídeo e imagens prontos: ' + String(k.prodNome).slice(0, 40), 'ag');
  if (!VA_DD._publicando) vaAssistirDoDia(k.id);
  return k;
}
const VA_APRESENTADORA_PADRAO = 'a friendly Brazilian woman in her early 30s, long wavy dark brown hair, warm light-brown skin, natural makeup, wearing a simple white blouse';
async function vaAprMudar(lig){ vaDados().apresentadora = !!lig; await vaSalvar(); vaRender(); }
const VA_FORMATO_USO = { '9:16':'Reels, TikTok, Shorts, Kwai', '16:9':'YouTube e Facebook', '1:1':'Feed do Instagram e Facebook' };

function vaDoDiaKit(key){ return vaDados().kits.find(k => k.prodKey === key && k.doDia && k.em === hoje()); }

/* PRODUZIR: roteiro + foto do anúncio + pessoa + vídeo. Não posta. */
async function vaProduzirDoDia(key, depois){
  const st = VA_DD.estado[key] = { rodando:true, passo:'montando o roteiro' };
  const passo = t => { st.passo = t; vaDoDiaRedesenhar(); };
  const erro = m => { const c = vaMotivoCurto(m); st.recado = c.txt; st.erro = true; st.chave = !!c.chave; };
  passo('montando o roteiro');
  try {
    const p = (await vaProdutos()).find(x => x.key === key);
    if (!p){ erro('produto não encontrado'); return null; }
    let k = vaDoDiaKit(key);
    if (k && k.videoPath) return k;
    if (!k){
      const d = vaDados(), n = d.kits.length;
      const op = { quem:'pessoa', persId: d.personagens[0] ? d.personagens[0].id : 'aleatorio',
                   estilo: VA_ESTILOS_FALADOS[n % VA_ESTILOS_FALADOS.length], dur:20, detalhe:'', destino:vaDestinoPadrao(p) };
      k = await vaCriarKit(p, op, null, { auto:true, doDia:true });
    }
    if (vaMotor() === 'gratis') return await vaProduzirGratis(k, key);
    if (!vaTemHg() || vaSemChaveHg()){ erro('falta a chave do Higgsfield. Cole em Contas e postagem.'); st.chave = true; return null; }
    passo('conferindo o custo');
    const o = await vaHgOrcarKit(k);
    if (!o.ok){ erro(o.motivo); return null; }
    const teto = num(vaPiloto().tetoDiaUsd) || 3;
    if (o.conta.usd > teto){
      st.rodando = false; st.recado = 'este vídeo custaria US$ ' + o.conta.usd + ', acima do seu teto de US$ ' + teto;
      vaDoDiaRedesenhar();
      confirmar('Fazer o vídeo mesmo assim?', 'Este vídeo custa cerca de US$ ' + o.conta.usd + ' (' + o.conta.creditos + ' créditos), acima do teto de US$ ' + teto + ' por vídeo.',
        async () => { const r = await vaProduzirVideo(k, o.qualidade, key); if (r && depois) await depois(r); });
      return null;
    }
    const r = await vaProduzirVideo(k, o.qualidade, key, true);
    return r;
  } catch (e) {
    erro('parou: ' + String(e && e.message || e)); return null;
  } finally { st.rodando = false; vaDoDiaRedesenhar(); }
}
async function vaProduzirVideo(k, qualidade, key, dentro){
  const st = VA_DD.estado[key] = VA_DD.estado[key] || {};
  st.rodando = true; st.erro = false; st.chave = false; st.recado = '';
  st.passo = 'fazendo o vídeo (alguns minutos)'; vaDoDiaRedesenhar();
  const d = (typeof hggApp === 'function') ? hggApp() : null;
  if (d && d.hgAoAndar && !VA._ouvindoDD){ VA._ouvindoDD = true; d.hgAoAndar(x => { Object.values(VA_DD.estado).forEach(s => { if (s.rodando && /vídeo/.test(s.passo || '')) s.passo = 'fazendo o vídeo: ' + (x.texto || ''); }); vaDoDiaRedesenhar(); }); }
  try {
    const r = await vaHgGerarKit(k, qualidade);
    if (!r.ok){ const c = vaMotivoCurto(r.motivo); st.recado = 'o vídeo não saiu: ' + c.txt; st.erro = true; st.chave = !!c.chave; return null; }
    VA_DD.chaveRecusada = false;
    st.recado = 'vídeo pronto' + (r.semFoto ? ' (sem a foto do anúncio: confira se o produto ficou igual)' : '');
    toast('Vídeo pronto: ' + String(k.prodNome).slice(0, 40), 'ag');
    if (!VA_DD._publicando) vaAssistirDoDia(k.id);
    return k;
  } finally { if (!dentro){ st.rodando = false; vaDoDiaRedesenhar(); } }
}

/* PUBLICAR: se o vídeo já está pronto, só posta; se não, produz e posta */
async function vaPublicarDoDia(key){
  const p = (await vaProdutos()).find(x => x.key === key);
  if (p && !p.link && p.origem !== 'produto'){
    const st = VA_DD.estado[key] = { recado:'falta o SEU link deste produto. Sem ele a comissão vai para outra pessoa.', erro:true };
    vaDoDiaRedesenhar();
    if (typeof progForm === 'function') progForm(p.id);
    return;
  }
  let k = vaDoDiaKit(key);
  if (!k || !k.videoPath){
    VA_DD._publicando = true;
    try { k = await vaProduzirDoDia(key, kk => vaPostarDoDia(kk, key)); } finally { VA_DD._publicando = false; }
    if (!k) return;
  }
  await vaPostarDoDia(k, key);
}
async function vaPostarDoDia(k, key){
  const st = VA_DD.estado[key] = VA_DD.estado[key] || {};
  if (!vaContasPara(k).length){ st.recado = 'vídeo pronto. Marque uma conta em Contas e postagem para postar.'; st.erro = true; vaDoDiaRedesenhar(); return; }
  st.rodando = true; st.passo = 'postando nas suas contas'; st.erro = false; vaDoDiaRedesenhar();
  try {
    const pr = await vaPostarNasContas(k);
    st.recado = pr.resumo; st.erro = !pr.ok;
    toast(vaCap(pr.resumo), pr.ok ? 'ag' : 'aw');
  } finally { st.rodando = false; vaDoDiaRedesenhar(); }
}

/* ASSISTIR: só o vídeo e o que vai na legenda */
function vaAssistirDoDia(id){
  const k = vaDados().kits.find(x => x.id === id); if (!k) return;
  const leg = (k.legenda || '') + (k.link ? '\n' + k.link : '') + '\n\n' + (k.hashtags || []).join(' ');
  const posts = (k.posts || []).filter(x => x.ok).map(x => (x.nome || vaRede(x.rede).n)).join(', ');
  modal(String(k.prodNome || 'Vídeo').slice(0, 60), 'ti-player-play',
    `<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start">
      ${k.videoPath ? `<video src="${esc(vaArquivoURL(k.videoPath))}" controls autoplay style="width:260px;max-height:70vh;border-radius:12px;background:#000"></video>`
                    : `<div class="empty"><i class="ti ti-video-off"></i><b>O vídeo ainda não está pronto</b></div>`}
      <div style="flex:1;min-width:220px">
        <div class="tt" style="margin-bottom:4px">Frase na tela</div><div style="margin-bottom:10px"><b>${esc(k.frase || '')}</b></div>
        <div class="tt" style="margin-bottom:4px">Legenda que vai no post</div>
        <div style="white-space:pre-wrap;font-size:13px;line-height:1.5;margin-bottom:10px">${esc(leg)}</div>
        ${posts ? `<span class="st s-ok"><i class="ti ti-circle-check"></i> postado em ${esc(posts)}</span>` : ''}
        ${(k.videos || []).length > 1 ? `<div class="tt" style="margin:10px 0 4px">Outros formatos do vídeo</div>` + k.videos.map(v => `<div class="tt"><a href="#" onclick="vaAbrirArquivo('${esc(String(v.caminho).replace(/\\/g,'/'))}');return false"><i class="ti ti-movie"></i> ${esc(v.formato)} · ${esc(VA_FORMATO_USO[v.formato] || '')}</a></div>`).join('') : ''}
      </div></div>
      ${(k.imagens || []).length ? `<div class="tt" style="margin:14px 0 6px"><b>Imagens do anúncio</b> (prontas para Instagram, Facebook, Pinterest e Amazon)</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">${k.imagens.map(a => `<figure style="margin:0;text-align:center;width:120px">
          <img src="${esc(vaArquivoURL(a.caminho))}" style="max-width:120px;max-height:150px;border-radius:8px;border:1px solid var(--line);cursor:pointer" onclick="vaAbrirArquivo('${esc(String(a.caminho).replace(/\\/g,'/'))}')">
          <figcaption class="tt" style="font-size:11px;line-height:1.3">${esc(a.uso || a.peca)}</figcaption></figure>`).join('')}</div>
        ${k.pastaImagens ? `<button class="btn sm gh" style="margin-top:8px" onclick="vaAbrirArquivo('${esc(String(k.pastaImagens).replace(/\\/g,'/'))}')"><i class="ti ti-folder-open"></i>Abrir a pasta das imagens</button>` : ''}` : ''}`,
    `${k.videoPath && !k.postadoEm ? `<button class="btn gn" onclick="closeModal('mk-form');vaPublicarDoDia('${esc(k.prodKey)}')"><i class="ti ti-send"></i>Publicar</button>` : ''}
     ${k.videoPath && !k.postadoEm ? `<button class="btn gh" onclick="closeModal('mk-form');vaRefazerDoDia(${k.id})"><i class="ti ti-refresh"></i>Fazer outro vídeo</button>` : ''}
     <button class="btn gh" onclick="closeModal('mk-form')">Fechar</button>`, 'lg');
}
function vaRefazerDoDia(id){
  const d = vaDados(); const k = d.kits.find(x => x.id === id); if (!k) return;
  confirmar('Fazer outro vídeo?', 'O Higgsfield cobra de novo por um vídeo novo deste produto.', async () => {
    k.doDia = false; await vaSalvar(); await vaProduzirDoDia(k.prodKey);
  });
}
async function vaPublicarDoDiaVideo(k, qualidade, st, passo){
  passo('fazendo o vídeo na Higgsfield (alguns minutos)');
  const d = (typeof hggApp === 'function') ? hggApp() : null;
  if (d && d.hgAoAndar && !VA._ouvindoDD){ VA._ouvindoDD = true; d.hgAoAndar(x => { Object.values(VA_DD.estado).forEach(s => { if (s.rodando && /Higgsfield/.test(s.passo || '')) s.passo = 'fazendo o vídeo: ' + (x.texto || ''); }); vaDoDiaRedesenhar(); }); }
  const r = await vaHgGerarKit(k, qualidade);
  if (!r.ok){ st.recado = 'o vídeo não saiu: ' + r.motivo; return; }
  if (!vaContasPara(k).length){ st.recado = 'vídeo pronto; marque uma conta em Contas e postagem para postar sozinho'; return; }
  passo('postando nas suas contas');
  const pr = await vaPostarNasContas(k);
  st.recado = pr.resumo;
  toast(vaCap(pr.resumo), pr.ok ? 'ag' : 'aw');
}

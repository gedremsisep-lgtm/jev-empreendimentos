/* ============================================================
   63_cena3d.js — Mídias > Fazer vídeo > Cenas 3D (Blender)
   Método do vídeo "Claude + Blender é a Melhor Maneira de Criar Vídeos com IA"
   (Edu Dark, 26/11/2026): o Claude Code dirige o Blender pelo Blender MCP, com
   objetos grátis (Poly Haven, Quaternius, CC0), e o render sai em MP4 para o canal.
   Esta aba NÃO instala nem executa nada: guarda o passo a passo e o que já foi feito,
   monta o pedido de cena para você colar no Claude Code e o comando que entrega o
   clipe ao Canal Dark. O clique de rodar é sempre seu.
   ============================================================ */
const C3_PASSOS = [
  { id:'req',  t:'O que você precisa', min:'1:34',
    d:'Plano pago do Claude (Claude Code), Blender (grátis), Blender MCP (grátis, código aberto), Poly Haven e Quaternius (modelos grátis, CC0).',
    links:[['Blender','https://www.blender.org/download/'],['Blender MCP','https://github.com/ahujasid/blender-mcp'],['Poly Haven','https://polyhaven.com'],['Quaternius (poly.pizza)','https://poly.pizza']] },
  { id:'mcp',  t:'Ligar o Claude no Blender (MCP)', min:'2:21',
    d:'Peça ao Claude Code para instalar o Blender MCP e configurar a conexão; ele diz o que fazer dentro do Blender para ligar o complemento.',
    pedido:'Instale o Blender MCP (github.com/ahujasid/blender-mcp), configure a conexão neste Claude Code e me diga, passo a passo, o que devo clicar dentro do Blender para ligar o complemento. Não rode nada fora disso sem me avisar.' },
  { id:'perm', t:'Aviso das permissões', min:'3:31',
    d:'O Blender MCP deixa o Claude executar comandos dentro do Blender. Leia o que o Claude Code pedir antes de aprovar.',
    aviso:'Cuidado do JeV (não é do vídeo): salve o arquivo .blend antes de começar e trabalhe numa cópia. Aprove só o que você entendeu. Não conecte o MCP em arquivos de terceiros.' },
  { id:'obj',  t:'Objetos 3D de graça (Poly Haven)', min:'3:59',
    d:'Baixe árvores, carro, céus e texturas e junte numa pasta. O Claude monta a cena a partir dela e, se faltar objeto, busca mais.' },
  { id:'cena', t:'Montar a cena', min:'5:00',
    d:'Use o gerador abaixo: ambiente, luz, neblina, objetos e o clima da cena, em português.' },
  { id:'pers', t:'Personagens (e onde ele erra)', min:'6:23',
    d:'Personagem e picape vieram do Quaternius. É onde o Claude mais erra: confira escala, posição e pose antes do render.' },
  { id:'junta',t:'Juntar tudo', min:'7:49', d:'Personagem, cenário, luz e objetos na mesma cena.' },
  { id:'rend', t:'Câmera e render (Eevee)', min:'8:37',
    d:'Câmera se movendo e render no Eevee (rápido, em tempo real) em vez do Cycles. O truque exato está no vídeo, a partir de 8:37.' },
  { id:'fim',  t:'Resultado: MP4 para o canal', min:'9:40',
    d:'O render vira um MP4. No JeV ele segue para o Canal Dark pelo comando do fim desta aba.' }
];
let C3 = { feito:{}, f:{ ambiente:'floresta à noite', luz:'luz da lua fria, azulada, vinda de trás', clima:'neblina baixa entre as árvores',
  objetos:'árvores e um carro parado na estrada de terra com o farol aceso', personagem:'', camera:'câmera lenta se aproximando do carro',
  mood:'assustador', seg:'10', formato:'h', fps:'24', pasta:'', saida:'' }, _reg:null };

async function c3Carregar(){
  const reg = (await dbGetAll('config')).find(x=>x.chave==='cena3d');
  if(reg){ C3.feito = reg.feito||{}; C3.f = {...C3.f, ...(reg.f||{})}; C3._reg = reg.id; }
}
async function c3Gravar(){
  const d = {chave:'cena3d', feito:C3.feito, f:C3.f};
  if(C3._reg) await dbPut('config',{id:C3._reg,...d}); else C3._reg = await dbAdd('config',d);
}
const c3Q = t => "'"+String(t).replace(/'/g,"''")+"'";
function c3Pedido(){
  const f = C3.f, res = f.formato==='v' ? '1080x1920 (vertical)' : '1920x1080 (horizontal)';
  const l = [`Monte no Blender uma cena: ${f.ambiente||'(descreva o ambiente)'}.`];
  if(f.objetos) l.push(`Objetos: ${f.objetos}.`);
  if(f.personagem) l.push(`Personagem: ${f.personagem}.`);
  if(f.luz) l.push(`Luz: ${f.luz}.`);
  if(f.clima) l.push(`Clima: ${f.clima}.`);
  if(f.mood) l.push(`A cena tem que parecer ${f.mood}.`);
  if(f.camera) l.push(`Câmera: ${f.camera}.`);
  if(f.pasta) l.push(`Os objetos que baixei do Poly Haven estão em ${f.pasta}. Se faltar algum, busque no Poly Haven (só modelos CC0) e me diga o que baixou.`);
  l.push(`Duração: ${f.seg||10} segundos a ${f.fps||24} fps. Render no Eevee, MP4 H.264 ${res}, sem áudio${f.saida?`, salvo em ${f.saida}`:''}.`);
  l.push('Antes de executar, salve o .blend e me mostre um plano curto do que vai fazer. Depois de montar, confira escala e posição dos objetos e me mostre um quadro de prévia antes do render final.');
  return l.join('\n');
}
function c3Comando(){
  const v = (val('c3-vid')||'ID_DO_VIDEO').trim(), a = (val('c3-arq')||'ARQUIVO_PEDIDO').trim(), m = (val('c3-mp4')||C3.f.saida||'C:\\caminho\\cena.mp4').trim();
  return `.\\canal.bat --canal meu-canal baixar-midia ${c3Q(v)} ${c3Q(a)} ${c3Q(m)} --credito 'Cena 3D feita no Blender'`;
}

async function c3Tab(){
  await c3Carregar();
  const body = document.getElementById('mid-body'), f = C3.f;
  const n = C3_PASSOS.filter(p=>C3.feito[p.id]).length;
  const inp = (id,lab,ph,span) => `<div class="fg" ${span?`style="grid-column:span ${span}"`:''}><label>${lab}</label><input id="c3-${id}" value="${esc(f[id]||'')}" placeholder="${esc(ph||'')}" oninput="c3Campo('${id}',this.value)"></div>`;
  body.innerHTML = `
  <div class="card"><div class="hd"><i class="ti ti-cube"></i>Cenas 3D com Claude + Blender<span class="sp"></span><span class="tt">${n} de ${C3_PASSOS.length} passos feitos</span></div><div class="bd">
    <div class="tt" style="margin-bottom:8px">Método do vídeo de Edu Dark (26/11/2026): o Claude Code dirige o Blender pelo MCP, com objetos grátis, e você recebe um MP4 para o canal. Aqui o JeV guarda o passo a passo e monta os pedidos. Ele não instala nem roda nada por você.</div>
    ${C3_PASSOS.map((p,i)=>`<div class="cdk-caixa" style="border:1px solid rgba(128,128,128,.3);border-radius:10px;padding:10px 12px;margin-bottom:8px">
      <label style="display:flex;gap:8px;align-items:flex-start;cursor:pointer"><input type="checkbox" ${C3.feito[p.id]?'checked':''} onchange="c3Marca('${p.id}',this.checked)" style="margin-top:3px">
      <span><b>${i+1}. ${esc(p.t)}</b> <span class="tt">(vídeo ${p.min})</span><br><span class="tt">${esc(p.d)}</span></span></label>
      ${p.links?`<div style="margin-top:6px">${p.links.map(([t,u])=>`<button class="btn xs gh" onclick="abrirFora('${u}')"><i class="ti ti-external-link"></i>${esc(t)}</button>`).join(' ')}</div>`:''}
      ${p.pedido?`<div style="margin-top:6px"><button class="btn xs gh" onclick="c3Copia(${JSON.stringify(p.pedido).replace(/"/g,'&quot;')})"><i class="ti ti-copy"></i>Copiar pedido para o Claude Code</button></div>`:''}
      ${p.aviso?`<div class="al aw" style="margin-top:6px"><i class="ti ti-alert-circle"></i>${esc(p.aviso)}</div>`:''}</div>`).join('')}
  </div></div>
  <div class="card"><div class="hd"><i class="ti ti-wand"></i>Gerador do pedido de cena</div><div class="bd">
    <div class="fr2">${inp('ambiente','Ambiente','floresta à noite')}${inp('luz','Luz','lua fria, azulada, vinda de trás')}</div>
    <div class="fr2">${inp('clima','Clima','neblina baixa')}${inp('mood','A cena tem que parecer','assustador, acolhedora, épica')}</div>
    <div class="fg"><label>Objetos</label><textarea id="c3-objetos" oninput="c3Campo('objetos',this.value)">${esc(f.objetos)}</textarea></div>
    <div class="fr2">${inp('personagem','Personagem (opcional)','um menino de capa amarela')}${inp('camera','Câmera e movimento','câmera lenta se aproximando')}</div>
    <div class="fr4">${inp('seg','Duração (s)','10')}${inp('fps','FPS','24')}
      <div class="fg"><label>Formato</label><select id="c3-formato" onchange="c3Campo('formato',this.value)"><option value="h" ${f.formato!=='v'?'selected':''}>Horizontal 1920x1080</option><option value="v" ${f.formato==='v'?'selected':''}>Vertical 1080x1920</option></select></div>
      <div class="fg"></div></div>
    <div class="fr2">${inp('pasta','Pasta dos objetos baixados','C:\\JeV\\3d\\objetos')}${inp('saida','Onde salvar o MP4','C:\\JeV\\3d\\saida\\cena.mp4')}</div>
    <textarea id="c3-saida-pedido" readonly style="width:100%;min-height:150px;margin-top:8px" onclick="this.select()">${esc(c3Pedido())}</textarea>
    <div style="margin-top:8px"><button class="btn gn" onclick="c3Copia(c3Pedido())"><i class="ti ti-copy"></i>Copiar pedido de cena</button></div>
  </div></div>
  <div class="card"><div class="hd"><i class="ti ti-send"></i>Entregar o MP4 ao Canal Dark</div><div class="bd">
    <div class="tt" style="margin-bottom:8px">Depois do render, o Canal Dark converte e guarda o clipe com o nome que o roteiro pede. Para saber o arquivo que falta, rode <span class="mono">.\\canal.bat --canal meu-canal imagens ID_DO_VIDEO --json</span> na pasta dele.</div>
    <div class="fr3"><div class="fg"><label>ID do vídeo</label><input id="c3-vid" placeholder="2026-11-29_arca-de-noe" oninput="c3Atualiza()"></div>
      <div class="fg"><label>Arquivo pedido pelo roteiro</label><input id="c3-arq" placeholder="seg/b03_v.mp4" oninput="c3Atualiza()"></div>
      <div class="fg"><label>MP4 que o Blender gerou</label><input id="c3-mp4" value="${esc(f.saida)}" oninput="c3Atualiza()"></div></div>
    <textarea id="c3-cmd" readonly style="width:100%;min-height:60px" onclick="this.select()">${esc(c3Comando())}</textarea>
    <div style="margin-top:8px"><button class="btn gh" onclick="c3Copia(document.getElementById('c3-cmd').value)"><i class="ti ti-copy"></i>Copiar comando</button>
      <span class="tt" style="margin-left:8px">Cola no PowerShell da pasta do Canal Dark. O JeV não roda este comando.</span></div>
  </div></div>`;
}
function c3Campo(k,v){ C3.f[k]=v; c3Gravar(); const t=document.getElementById('c3-saida-pedido'); if(t) t.value=c3Pedido(); c3Atualiza(); }
function c3Atualiza(){ const t=document.getElementById('c3-cmd'); if(t) t.value=c3Comando(); }
async function c3Marca(id,v){ C3.feito[id]=!!v; await c3Gravar(); const h=document.querySelector('#mid-body .hd .tt'); if(h) h.textContent=C3_PASSOS.filter(p=>C3.feito[p.id]).length+' de '+C3_PASSOS.length+' passos feitos'; }
async function c3Copia(t){ try{ await navigator.clipboard.writeText(t); toast('Copiado.','ag'); }catch(e){ toast('Não consegui copiar. Selecione o texto e use Ctrl+C.','aw'); } }

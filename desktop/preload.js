/* Ponte segura entre a janela do Electron e a página do sistema.
   A página continua sendo um arquivo HTML comum — aqui só entra o que
   ela não conseguiria fazer sozinha: receber um .jev aberto com dois
   cliques, saber a versão instalada e comandar a troca de versão do
   sistema (baixar, aplicar, validar e reverter). */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('JeVDesktop', {
  ehAplicativo: true,

  /* chamado quando o usuário abre um arquivo .jev pelo Windows ou pelo menu */
  aoReceberArquivo(callback) {
    ipcRenderer.on('jev-arquivo', (_e, dados) => { try { callback(dados); } catch (e) { console.error(e); } });
  },

  /* avisos da atualização do programa (o .exe) */
  aoAtualizar(callback) {
    ipcRenderer.on('jev-atualizacao', (_e, dados) => { try { callback(dados); } catch (e) { console.error(e); } });
  },

  /* avisos da atualização do sistema (o arquivo do sistema) */
  aoSistema(callback) {
    ipcRenderer.on('jev-sistema', (_e, dados) => { try { callback(dados); } catch (e) { console.error(e); } });
  },

  /* o dono clicou no aviso da oferta: a página abre a oferta da vez */
  aoClicarOferta(callback) {
    ipcRenderer.on('jev-oferta-clicada', () => { try { callback(); } catch (e) { console.error(e); } });
  },

  /* ---- aviso do sistema: a oferta das 4 em 4 horas chama o dono mesmo
     com a janela minimizada. Só um título e um texto atravessam a ponte —
     nada do que a página tem vai junto. ---- */
  avisar: (titulo, corpo) => ipcRenderer.invoke('jev-avisar', String(titulo || ''), String(corpo || '')),

  versao: () => ipcRenderer.invoke('jev-versao'),
  pastaDados: () => ipcRenderer.invoke('jev-pasta-dados'),
  procurarAtualizacao: () => ipcRenderer.invoke('jev-checar-atualizacao'),

  /* ---- versões do sistema ---- */
  vsEstado:       ()             => ipcRenderer.invoke('versao-estado'),
  vsProcurar:     ()             => ipcRenderer.invoke('versao-procurar'),
  vsBaixar:       info           => ipcRenderer.invoke('versao-baixar', info),
  vsAplicar:      ()             => ipcRenderer.invoke('versao-aplicar'),
  vsValidar:      (ok, detalhes) => ipcRenderer.invoke('versao-validar', ok, detalhes),
  vsReverter:     motivo         => ipcRenderer.invoke('versao-reverter', motivo),
  vsLimparRecado: ()             => ipcRenderer.invoke('versao-limpar-recado'),
  vsConfigurar:   cfg            => ipcRenderer.invoke('versao-configurar', cfg),
  vsHistorico:    ()             => ipcRenderer.invoke('versao-historico'),
  vsBackup:       (nome, texto)  => ipcRenderer.invoke('versao-backup', nome, texto),

  /* ---- publicador: abre a plataforma já com o vídeo e o texto ---- */
  pubDisponivel:    ()      => ipcRenderer.invoke('pub-disponivel'),
  pubEscolherVideo: ()      => ipcRenderer.invoke('pub-escolher-video'),
  pubPublicar:      dados   => ipcRenderer.invoke('pub-publicar', dados),
  pubEsquecerLogins:()      => ipcRenderer.invoke('pub-esquecer-logins'),
  pubEntrar:        dados   => ipcRenderer.invoke('pub-entrar', dados),
  pubContaEstado:   dados   => ipcRenderer.invoke('pub-conta-estado', dados),
  pubContaSair:     dados   => ipcRenderer.invoke('pub-conta-sair', dados),

  /* ---- estúdio: o vídeo é montado aqui dentro, no seu computador ---- */
  estDisponivel:  ()               => ipcRenderer.invoke('est-disponivel'),
  estEstado:      opcoes           => ipcRenderer.invoke('est-estado', opcoes),
  estInstalar:    ()               => ipcRenderer.invoke('est-instalar'),
  estCriar:       dados            => ipcRenderer.invoke('est-criar', dados),
  estParar:       ()               => ipcRenderer.invoke('est-parar'),
  vaImagens:      dados            => ipcRenderer.invoke('va-imagens', dados),
  vaBuscarFotos:  dados            => ipcRenderer.invoke('va-buscar-fotos', dados),
  /* ---- a apresentadora: pessoa falando o roteiro (SadTalker, placa NVIDIA) ---- */
  aprEstado:      ()               => ipcRenderer.invoke('apr-estado'),
  aprInstalar:    ()               => ipcRenderer.invoke('apr-instalar'),
  aprCriar:       dados            => ipcRenderer.invoke('apr-criar', dados),
  estEscolher:    qual             => ipcRenderer.invoke('est-escolher', qual),
  estMidiaProduto:url              => ipcRenderer.invoke('est-midia-produto', url),
  /* ---- Mercado Livre: você entra na conta na janela dele, uma vez ----
     Nenhuma senha atravessa esta ponte: o que passa é o pedido e a lista
     de produtos já com comissão e link. */
  mlDisponivel: ()        => ipcRenderer.invoke('ml-disponivel'),
  mlEntrar:     ()        => ipcRenderer.invoke('ml-entrar'),
  mlFechar:     ()        => ipcRenderer.invoke('ml-fechar'),
  mlEstado:     ()        => ipcRenderer.invoke('ml-estado'),
  mlGarimpar:   opcoes    => ipcRenderer.invoke('ml-garimpar', opcoes),

  /* ---- Shopee Afiliados: o link de afiliado gerado sozinho ----
     O App Secret fica guardado no computador e NUNCA volta por esta ponte:
     o que atravessa é o pedido e o link pronto. */
  /* ---- Gemini / ChatGPT: imagens do anúncio a partir da foto real ---- */
  iaEstado:        testar          => ipcRenderer.invoke('ia-estado', testar),
  iaGuardarChave:  (qual, chave)   => ipcRenderer.invoke('ia-guardar-chave', qual, chave),
  iaEsquecerChave: qual            => ipcRenderer.invoke('ia-esquecer-chave', qual),
  iaPreferir:      qual            => ipcRenderer.invoke('ia-preferir', qual),
  iaCarrossel:     d               => ipcRenderer.invoke('ia-carrossel', d),
  iaApresentadora: d               => ipcRenderer.invoke('ia-apresentadora', d),
  iaMolde:         arquivo         => ipcRenderer.invoke('ia-molde', arquivo),
  iaEsquecerMolde: ()              => ipcRenderer.invoke('ia-esquecer-molde'),
  iaRoteiro:       p               => ipcRenderer.invoke('ia-roteiro', p),
  iaEscolherVideo: ()              => ipcRenderer.invoke('ia-escolher-video'),
  shDisponivel:    ()              => ipcRenderer.invoke('sh-disponivel'),
  shEstado:        ()              => ipcRenderer.invoke('sh-estado'),
  shGuardarChave:  (id, segredo)   => ipcRenderer.invoke('sh-guardar-chave', id, segredo),
  shEsquecerChave: ()              => ipcRenderer.invoke('sh-esquecer-chave'),
  shGerar:         (lista, subId)  => ipcRenderer.invoke('sh-gerar', lista, subId),
  shOfertas:       (op)            => ipcRenderer.invoke('sh-ofertas', op),

  /* ---- garimpo pelo Kalodata (você entra na conta uma vez) ---- */
  kaloEstado:     ()               => ipcRenderer.invoke('kalo-estado'),
  kaloEntrar:     ()               => ipcRenderer.invoke('kalo-entrar'),
  kaloFechar:     ()               => ipcRenderer.invoke('kalo-fechar'),
  kaloGarimpar:   opcoes           => ipcRenderer.invoke('kalo-garimpar', opcoes),
  /* ---- baixar a mídia do anúncio e guardar na pasta do produto ---- */
  estMidiaBaixar: dados            => ipcRenderer.invoke('est-midia-baixar', dados),
  estMidiaGuardada:chave           => ipcRenderer.invoke('est-midia-guardada', chave),
  estMidiaLimpar: chave            => ipcRenderer.invoke('est-midia-limpar', chave),
  /* ---- IA de vídeo rodando no seu PC (só NVIDIA, e só quando você manda) ---- */
  estIaEstado:    ()               => ipcRenderer.invoke('est-ia-estado'),
  estIaInstalar:  ()               => ipcRenderer.invoke('est-ia-instalar'),
  estIaLimpar:    ()               => ipcRenderer.invoke('est-ia-limpar'),
  estAbrirPasta:  caminho          => ipcRenderer.invoke('est-abrir-pasta', caminho),
  estGuardarComo: (origem, nome)   => ipcRenderer.invoke('est-guardar-como', origem, nome),
  estFaxina:      guardar          => ipcRenderer.invoke('est-faxina', guardar),
  /* ---- Imagem → 3D: uma foto entra, um .stl pronto para fatiar sai ----
     Roda no seu PC (só NVIDIA), e só quando você manda instalar ou gerar. */
  i3dEstado:        ()               => ipcRenderer.invoke('i3d-estado'),
  i3dInstalar:      ()               => ipcRenderer.invoke('i3d-instalar'),
  i3dEscolherFoto:  ()               => ipcRenderer.invoke('i3d-escolher-foto'),
  i3dGerar:         dados            => ipcRenderer.invoke('i3d-gerar', dados),
  i3dLimpar:        ()               => ipcRenderer.invoke('i3d-limpar'),
  i3dAbrirPasta:    caminho          => ipcRenderer.invoke('i3d-abrir-pasta', caminho),
  /* ---- Produção de IA local: episódio do zero (ComfyUI + Wan2.2 + Piper) ---- */
  piaDisponivel:    ()               => ipcRenderer.invoke('pia-disponivel'),
  piaEstado:        ()               => ipcRenderer.invoke('pia-estado'),
  piaConfigLer:     ()               => ipcRenderer.invoke('pia-config-ler'),
  piaEscolherPastaComfy:  ()         => ipcRenderer.invoke('pia-escolher-pasta-comfy'),
  piaEscolherPiperModelo: ()         => ipcRenderer.invoke('pia-escolher-piper-modelo'),
  piaEscolherFfmpeg:      ()         => ipcRenderer.invoke('pia-escolher-ffmpeg'),
  piaEscolherWorkflow:    ()         => ipcRenderer.invoke('pia-escolher-workflow'),
  piaCriar:         dados            => ipcRenderer.invoke('pia-criar', dados),
  piaParar:         ()               => ipcRenderer.invoke('pia-parar'),
  piaAbrirPasta:    caminho          => ipcRenderer.invoke('pia-abrir-pasta', caminho),
  /* ---- a IA da nuvem que põe uma PESSOA apresentando o produto ----
     hgGuardarChave é de mão única: a tela empurra a chave para o disco e
     não existe caminho de volta. hgEstado devolve só o rabinho dela. */
  hgDisponivel:    ()               => ipcRenderer.invoke('hg-disponivel'),
  hgEstado:        ()               => ipcRenderer.invoke('hg-estado'),
  hgGuardarChave:  (id, segredo)    => ipcRenderer.invoke('hg-guardar-chave', id, segredo),
  hgEsquecerChave: ()               => ipcRenderer.invoke('hg-esquecer-chave'),
  hgOrcar:         (cenas, opcoes)  => ipcRenderer.invoke('hg-orcar', cenas, opcoes),
  hgGerar:         (cenas, opcoes)  => ipcRenderer.invoke('hg-gerar', cenas, opcoes),
  hgAoAndar(callback) {
    ipcRenderer.on('higgs-passo', (_e, dados) => {
      try { callback(dados); } catch (e) { console.error(e); }
    });
  },

  /* ---- o Controle: a equipe de agentes que trabalha na máquina ----
     Só leitura e dois comandos (mudar a etapa de uma tarefa, mandar uma
     rotina rodar agora). Nada aqui publica em lugar nenhum. */
  /* ---- sede dos agentes (jev-agentes): sobe o servidor e abre o painel ---- */
  agEstado:          () => ipcRenderer.invoke('ag-estado'),
  agAbrir:           () => ipcRenderer.invoke('ag-abrir'),
  ccGarantir:        () => ipcRenderer.invoke('cc-garantir'),
  agEscolherPasta:   () => ipcRenderer.invoke('ag-escolher-pasta'),
  agExportarRetrato: (unidades) => ipcRenderer.invoke('ag-exportar-retrato', unidades),
  /* ---- Day-Trade: o motor da sede (estado, ciclo, laboratório, ações do dono) ---- */
  dtRodar:           (cmd, arg) => ipcRenderer.invoke('dt-rodar', cmd, arg),
  pilotoRodar:       (cmd, arg) => ipcRenderer.invoke('piloto-rodar', cmd, arg),

  ctlEstado:        ()              => ipcRenderer.invoke('ctl-estado'),
  ctlArquivo:       rel             => ipcRenderer.invoke('ctl-arquivo', rel),
  ctlMudarTarefa:   (id, dados)     => ipcRenderer.invoke('ctl-mudar-tarefa', id, dados),
  ctlMudarRotina:   (id, dados)     => ipcRenderer.invoke('ctl-mudar-rotina', id, dados),
  ctlRodarAgora:    id              => ipcRenderer.invoke('ctl-rodar-agora', id),
  ctlMudarAgente:   (id, dados)     => ipcRenderer.invoke('ctl-mudar-agente', id, dados),
  ctlCriarAgente:   dados           => ipcRenderer.invoke('ctl-criar-agente', dados),
  ctlSubirServidor: ()              => ipcRenderer.invoke('ctl-subir-servidor'),
  ctlEscolherPasta: ()              => ipcRenderer.invoke('ctl-escolher-pasta'),

  /* o andamento chega por aqui, ao vivo, enquanto o vídeo é montado */
  aoEstudio(callback) {
    ipcRenderer.on('estudio-passo', (_e, dados) => {
      try { callback(dados); } catch (e) { console.error(e); }
    });
  },
  aoProducaoIa(callback) {
    ipcRenderer.on('producao-ia-passo', (_e, dados) => {
      try { callback(dados); } catch (e) { console.error(e); }
    });
  }
});

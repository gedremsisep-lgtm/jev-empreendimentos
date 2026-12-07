/* =========================================================================
   JeV Empreendimentos — aplicativo de janela (Electron)
   Abre o sistema em janela própria, com menus em português, atalhos,
   associação com os arquivos .jev, atualização do sistema (com teste e
   volta atrás) e atualização do próprio programa.
   ========================================================================= */
const { app, BrowserWindow, Menu, dialog, shell, ipcMain, session, Notification } = require('electron');
const path = require('path');
const fs = require('fs');
const { autoUpdater } = require('electron-updater');
const pacote = require('./package.json');

/* O motor de versões é um arquivo à parte. Se por qualquer motivo ele não
   estiver dentro do pacote, o sistema PRECISA abrir assim mesmo — sem
   atualização automática, mas abrindo. Nunca uma tela de erro no lugar. */
/* O publicador também entra protegido: se faltar no pacote, o programa
   continua abrindo e o botão apenas avisa que não está disponível. */
let publicador = null;
try {
  publicador = require('./publicador');
} catch (e) {
  console.error('publicador indisponível:', e && e.message);
}

/* O estúdio — montar o vídeo aqui dentro — entra pela mesma porta
   protegida: se faltar no pacote, o programa abre igual e o botão
   apenas avisa que não está disponível. */
let estudio = null;
try {
  estudio = require('./estudio');
} catch (e) {
  console.error('estúdio indisponível:', e && e.message);
}

/* O Controle — a ponte com o Mission Control. Mesma porta protegida: a
   pasta mora FORA do pacote do programa, então pode simplesmente não estar
   lá. Faltando, o JeV abre igual e a tela explica o que houve. */
let controle = null;
try {
  controle = require('./controle');
} catch (e) {
  console.error('controle indisponível:', e && e.message);
}

/* A sede dos agentes de IA (jev-agentes) — mesma porta protegida: a pasta
   mora fora do pacote; faltando, o botão explica em vez de sumir. */
let agentes = null;
try {
  agentes = require('./agentes');
} catch (e) {
  console.error('agentes indisponível:', e && e.message);
}

/* A fábrica de vídeos (Editor, Máquina de Vendas, Central de Canais) em
   C:\JeV\fabrica-reels — mesma porta protegida. */
let central = null;
try {
  central = require('./central');
} catch (e) {
  console.error('fábrica de vídeos indisponível:', e && e.message);
}

/* O garimpo pelo Kalodata — mesma porta protegida. */
let kalodata = null;
try {
  kalodata = require('./kalodata');
} catch (e) {
  console.error('kalodata indisponível:', e && e.message);
}

/* A IA que põe uma PESSOA apresentando o produto. Mesma porta protegida:
   se a peça faltar no pacote, o programa abre igual e o botão avisa, em vez
   de sumir sem explicação. */
let higgsfield = null;
try {
  higgsfield = require('./higgsfield');
} catch (e) {
  console.error('higgsfield indisponível:', e && e.message);
}

/* A produção de IA local — gerar episódio do zero (texto -> vídeo narrado)
   pelo ComfyUI + Wan 2.2 + Piper, tudo no computador do dono. Mesma porta
   protegida: se faltar no pacote, o botão explica em vez de sumir. */
let producaoIa = null;
try {
  producaoIa = require('./producao_ia');
} catch (e) {
  console.error('producao_ia indisponível:', e && e.message);
}

/* A Shopee é a única das quatro lojas com API pública de link de afiliado.
   Mesma porta protegida das outras peças: faltando, o programa abre igual e
   a tela explica, em vez de o botão sumir sem motivo aparente. */
/* Gemini e ChatGPT fazendo as imagens do anúncio a partir da foto real. */
let iaImg = null;
try {
  iaImg = require('./ia_imagens');
} catch (e) {
  console.error('ia_imagens indisponível:', e && e.message);
}

let shopee = null;
try {
  shopee = require('./shopee');
} catch (e) {
  console.error('shopee indisponível:', e && e.message);
}

/* O Mercado Livre: a lista com comissão e o link de afiliado em lote.
   Mesma porta protegida das outras peças. */
let mercadolivre = null;
try {
  mercadolivre = require('./mercadolivre');
} catch (e) {
  console.error('mercadolivre indisponível:', e && e.message);
}

let versoes;
let motorOk = true;
try {
  versoes = require('./atualizacao');
} catch (e) {
  motorOk = false;
  console.error('motor de versões indisponível:', e && e.message);
  const semMotor = { ok: false, erro: 'o motor de atualização não veio neste pacote' };
  versoes = {
    preparar: () => ({ caminho: path.join(__dirname, 'app', 'index.html') }),
    estado: () => ({
      versaoPrograma: app.getVersion(), atual: null, anterior: null, pendente: null,
      fase: 'ok', emTeste: null, recado: null, automatico: false, fonte: '',
      fonteCustomizada: false, ultimaChecagem: 0, historico: [], semMotor: true
    }),
    procurar: async () => { throw new Error(semMotor.erro); },
    baixarVersao: async () => { throw new Error(semMotor.erro); },
    reverter: () => semMotor,
    validar: () => ({ ok: true, jaValidada: true }),
    limparRecado: () => true,
    configurar: () => true,
    historico: () => [],
    guardarBackup: () => null,
    precisaTestar: () => false,
    cmpVer: () => 0
  };
}

/* Rede de segurança final: qualquer erro não tratado no programa não pode
   virar uma tela preta de erro. Registra, avisa em português e segue. */
process.on('uncaughtException', err => {
  console.error('erro não tratado:', err);
  try {
    if (app.isReady() && !BrowserWindow.getAllWindows().length) criarJanela();
    dialog.showErrorBox('JeV Empreendimentos',
      'Aconteceu um erro interno no programa, mas seus dados estão a salvo.\n\n' +
      'Detalhe técnico: ' + ((err && err.message) || err) +
      '\n\nSe a tela não abrir, use Atualizações → Reverter para a versão anterior, ' +
      'ou instale novamente a última versão.');
  } catch (e) {}
});

const ehWindows = process.platform === 'win32';
let janela = null;
let arquivoPendente = null;      // .jev aberto com dois cliques antes de a janela existir
let checandoManual = false;
let caminhoSistema = path.join(__dirname, 'app', 'index.html');
let vigia = null;                // relógio que vigia a versão em teste

/* uma instância só — abrir um .jev com o app aberto usa a janela existente */
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (_e, argv) => {
    const arq = arquivoDaLinhaDeComando(argv);
    if (arq) enviarArquivo(arq);
    if (janela) { if (janela.isMinimized()) janela.restore(); janela.focus(); }
  });
}

function arquivoDaLinhaDeComando(argv) {
  const a = (argv || []).find(x => typeof x === 'string' && x.toLowerCase().endsWith('.jev'));
  return a && fs.existsSync(a) ? a : null;
}

function reiniciar() {
  if (!process.env.JEV_SEM_RELANCAR) app.relaunch();   // desligado só nos testes
  app.exit(0);
}

function criarJanela() {
  janela = new BrowserWindow({
    width: 1440, height: 900, minWidth: 1024, minHeight: 640,
    show: false,
    backgroundColor: '#F5F4F0',
    title: 'JeV Empreendimentos',
    icon: path.join(__dirname, 'build', ehWindows ? 'icon.ico' : 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: true
    }
  });

  janela.loadFile(caminhoSistema);

  janela.once('ready-to-show', () => {
    janela.maximize();
    janela.show();
    if (arquivoPendente) { enviarArquivo(arquivoPendente); arquivoPendente = null; }
  });

  /* se a versão nova nem carrega, volta atrás sem esperar o autoteste */
  janela.webContents.on('did-fail-load', (_e, cod, desc) => {
    if (versoes.precisaTestar() && cod !== -3) {
      voltarAtrasSozinho('a tela do sistema não carregou (' + desc + ')');
    }
  });
  janela.webContents.on('render-process-gone', () => {
    if (versoes.precisaTestar()) voltarAtrasSozinho('o sistema fechou sozinho ao abrir');
  });

  /* links externos abrem no navegador, não dentro do sistema */
  janela.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) { shell.openExternal(url); return { action: 'deny' }; }
    return { action: 'allow' };
  });

  janela.on('closed', () => { janela = null; });
}

/* downloads (backup, planilhas, pacotes) sempre perguntam onde salvar */
function configurarDownloads() {
  session.defaultSession.on('will-download', (_e, item) => {
    item.setSaveDialogOptions({
      title: 'Salvar arquivo',
      defaultPath: path.join(app.getPath('downloads'), item.getFilename())
    });
  });
}

function enviarArquivo(caminho) {
  try {
    const texto = fs.readFileSync(caminho, 'utf8');
    if (janela) janela.webContents.send('jev-arquivo', { nome: path.basename(caminho), texto });
    else arquivoPendente = caminho;
  } catch (e) {
    dialog.showErrorBox('Não consegui abrir o arquivo', e.message);
  }
}

/* =========================================================================
   VERSÃO EM TESTE — vigia e volta atrás
   ========================================================================= */
function voltarAtrasSozinho(motivo) {
  if (vigia) { clearTimeout(vigia); vigia = null; }
  const r = versoes.reverter(motivo, { descartar: true });
  if (!r.ok) return;
  if (process.env.JEV_SEM_RELANCAR) { reiniciar(); return; }   // nos testes não abre caixa
  dialog.showMessageBoxSync({
    type: 'warning',
    title: 'Atualização desfeita',
    message: 'A versão nova não passou no teste.',
    detail: 'Motivo: ' + motivo + '\n\nO sistema vai voltar sozinho para a versão ' +
            r.versao + ', que já estava funcionando. Seus dados não foram tocados.',
    buttons: ['Reabrir o sistema']
  });
  reiniciar();
}

function ligarVigia() {
  if (!versoes.precisaTestar()) return;
  /* o sistema tem 90 segundos para abrir e dizer que passou no autoteste */
  const ms = Number(process.env.JEV_VIGIA_MS) || 90000;
  vigia = setTimeout(() => {
    voltarAtrasSozinho('o sistema não respondeu ao teste em ' + Math.round(ms / 1000) + ' segundos');
  }, ms);
}

/* =========================================================================
   ATUALIZAÇÃO DO SISTEMA (o arquivo do sistema, sem reinstalar nada)
   ========================================================================= */
async function procurarSistema(manual) {
  try {
    const r = await versoes.procurar(pacote);
    if (!r.temNova) {
      if (manual) {
        dialog.showMessageBox(janela, {
          type: 'info', title: 'Atualização do sistema',
          message: r.jaBaixada
            ? 'A versão ' + r.jaBaixada + ' já está baixada, esperando você reiniciar.'
            : 'Você já está na versão mais nova.',
          detail: 'Versão em uso: ' + r.versaoAtual,
          buttons: ['Fechar']
        });
      }
      return r;
    }
    const e = versoes.estado(pacote);
    if (janela) janela.webContents.send('jev-sistema', {
      fase: 'encontrada', info: r.info,
      automatico: !manual && e.automatico !== false   // sozinho: baixa em segundo plano
    });
    return r;
  } catch (e) {
    if (manual) {
      dialog.showMessageBox(janela, {
        type: 'info', title: 'Atualização do sistema',
        message: 'Não consegui verificar agora.',
        detail: 'Confira a conexão com a internet e tente de novo.\n\n' + (e.message || ''),
        buttons: ['Fechar']
      });
    }
    if (janela) janela.webContents.send('jev-sistema', { fase: 'erro', erro: String(e.message || e) });
    throw e;
  }
}

/* =========================================================================
   MENU EM PORTUGUÊS
   ========================================================================= */
function montarMenu() {
  const menu = Menu.buildFromTemplate([
    {
      label: 'Arquivo',
      submenu: [
        {
          label: 'Abrir pacote do celular (.jev)…',
          accelerator: 'CmdOrCtrl+O',
          click: async () => {
            const r = await dialog.showOpenDialog(janela, {
              title: 'Abrir pacote do celular',
              filters: [{ name: 'Pacote da JeV', extensions: ['jev', 'txt', 'json'] }],
              properties: ['openFile']
            });
            if (!r.canceled && r.filePaths[0]) enviarArquivo(r.filePaths[0]);
          }
        },
        { type: 'separator' },
        { label: 'Imprimir…', accelerator: 'CmdOrCtrl+P', click: () => janela && janela.webContents.print() },
        { type: 'separator' },
        { label: 'Sair', role: 'quit' }
      ]
    },
    {
      label: 'Editar',
      submenu: [
        { label: 'Desfazer', role: 'undo' },
        { label: 'Refazer', role: 'redo' },
        { type: 'separator' },
        { label: 'Recortar', role: 'cut' },
        { label: 'Copiar', role: 'copy' },
        { label: 'Colar', role: 'paste' },
        { label: 'Selecionar tudo', role: 'selectAll' }
      ]
    },
    {
      label: 'Exibir',
      submenu: [
        { label: 'Recarregar', role: 'reload' },
        { type: 'separator' },
        { label: 'Aumentar zoom', role: 'zoomIn' },
        { label: 'Diminuir zoom', role: 'zoomOut' },
        { label: 'Tamanho normal', role: 'resetZoom' },
        { type: 'separator' },
        { label: 'Tela cheia', role: 'togglefullscreen' },
        { label: 'Ferramentas do desenvolvedor', role: 'toggleDevTools', visible: false }
      ]
    },
    {
      label: 'Atualizações',
      submenu: [
        {
          label: 'Procurar atualização do sistema',
          click: () => { procurarSistema(true).catch(() => {}); }
        },
        {
          label: 'Abrir a tela de Atualizações',
          click: () => janela && janela.webContents.send('jev-sistema', { fase: 'abrir-tela' })
        },
        { type: 'separator' },
        {
          label: 'Reverter para a versão anterior…',
          click: () => menuReverter()
        },
        { type: 'separator' },
        {
          label: 'Procurar atualização do programa',
          click: () => checarPrograma()
        }
      ]
    },
    {
      label: 'Ajuda',
      submenu: [
        {
          label: 'Onde ficam meus dados',
          click: () => dialog.showMessageBox(janela, {
            type: 'info', title: 'Onde ficam meus dados',
            message: 'Tudo fica gravado neste computador.',
            detail: 'O sistema não usa servidor: os dados ficam no armazenamento local do aplicativo, ' +
                    'nesta pasta:\n\n' + app.getPath('userData') +
                    '\n\nAs versões do sistema e os backups automáticos de antes de cada atualização ' +
                    'ficam nas subpastas "sistema" e "backups".\n\n' +
                    'Faça o backup pelo botão do banco de dados, no alto da tela, e guarde o arquivo ' +
                    'em nuvem ou pendrive toda semana.',
            buttons: ['Entendi']
          })
        },
        { type: 'separator' },
        {
          label: 'Sobre o JeV Empreendimentos',
          click: () => {
            const e = versoes.estado(pacote);
            dialog.showMessageBox(janela, {
              type: 'info', title: 'Sobre',
              message: 'JeV Empreendimentos',
              detail: `Sistema: versão ${(e.atual && e.atual.versao) || app.getVersion()}\n` +
                      `Programa: versão ${app.getVersion()}\n` +
                      `Electron ${process.versions.electron} · Chromium ${process.versions.chrome}\n\n` +
                      'Gestão de obras, imóveis, veículos, chácara, produtos, infoprodutos e mídia.\n' +
                      'Funciona sem internet. As guias do JeV Mobile entram em “Celular da equipe”.',
              buttons: ['Fechar']
            });
          }
        }
      ]
    }
  ]);
  Menu.setApplicationMenu(menu);
}

async function menuReverter() {
  const e = versoes.estado(pacote);
  if (!e.anterior) {
    dialog.showMessageBox(janela, {
      type: 'info', title: 'Reverter atualização',
      message: 'Não há versão anterior guardada.',
      detail: 'A volta atrás fica disponível a partir da primeira atualização aplicada.',
      buttons: ['Fechar']
    });
    return;
  }
  const r = await dialog.showMessageBox(janela, {
    type: 'question', title: 'Reverter atualização',
    message: `Voltar para a versão ${e.anterior.versao}?`,
    detail: `Você está usando a versão ${e.atual && e.atual.versao}. ` +
            `O sistema volta para a ${e.anterior.versao} e reabre em alguns segundos.\n\n` +
            'Seus dados NÃO são afetados — só o programa volta ao que era. ' +
            'Depois dá para avançar de novo pela tela de Atualizações.',
    buttons: ['Voltar para a ' + e.anterior.versao, 'Cancelar'],
    defaultId: 1, cancelId: 1
  });
  if (r.response !== 0) return;
  const res = versoes.reverter('pedido pelo usuário');
  if (res.ok) reiniciar();
}

/* =========================================================================
   ATUALIZAÇÃO DO PROGRAMA (o .exe, via GitHub Releases)
   ========================================================================= */
function atualizacaoConfigurada() {
  try {
    const arq = path.join(process.resourcesPath, 'app-update.yml');
    if (!fs.existsSync(arq)) return false;
    const txt = fs.readFileSync(arq, 'utf8');
    return !/SEU-USUARIO/i.test(txt);
  } catch (e) { return false; }
}

function checarPrograma() {
  if (!atualizacaoConfigurada()) {
    dialog.showMessageBox(janela, {
      type: 'info', title: 'Atualização do programa',
      message: 'A atualização do programa ainda não está ligada.',
      detail: 'Ela começa a funcionar depois que o sistema for publicado no GitHub.\n\n' +
              'Isso é diferente da atualização do sistema, que já funciona: as melhorias ' +
              'do dia a dia chegam por ali, sem reinstalar nada.',
      buttons: ['Entendi']
    });
    return;
  }
  checandoManual = true;
  autoUpdater.checkForUpdates().catch(e => {
    checandoManual = false;
    dialog.showMessageBox(janela, {
      type: 'info', title: 'Atualização do programa',
      message: 'Não consegui verificar agora.',
      detail: 'Confira sua conexão com a internet e tente de novo.\n\n' + (e.message || ''),
      buttons: ['Fechar']
    });
  });
}

function configurarAtualizacao() {
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('update-available', info => {
    if (janela) janela.webContents.send('jev-atualizacao', { fase: 'baixando', versao: info.version });
  });

  autoUpdater.on('update-not-available', () => {
    if (janela) janela.webContents.send('jev-atualizacao', { fase: 'atualizado' });
    if (checandoManual) {
      checandoManual = false;
      dialog.showMessageBox(janela, {
        type: 'info', title: 'Atualização do programa',
        message: 'Você já está na versão mais nova do programa.',
        detail: 'Versão instalada: ' + app.getVersion(),
        buttons: ['Fechar']
      });
    }
  });

  autoUpdater.on('download-progress', p => {
    if (janela) janela.webContents.send('jev-atualizacao', { fase: 'progresso', pct: Math.round(p.percent) });
  });

  autoUpdater.on('update-downloaded', async info => {
    checandoManual = false;
    if (janela) janela.webContents.send('jev-atualizacao', { fase: 'pronta', versao: info.version });
    const r = await dialog.showMessageBox(janela, {
      type: 'question',
      title: 'Nova versão do programa',
      message: `A versão ${info.version} do JeV Empreendimentos já foi baixada.`,
      detail: 'Quer instalar agora? O sistema fecha e abre de novo em alguns segundos. ' +
              'Seus dados não são afetados.',
      buttons: ['Instalar agora', 'Instalar quando eu fechar'],
      defaultId: 0, cancelId: 1
    });
    if (r.response === 0) { setImmediate(() => autoUpdater.quitAndInstall(false, true)); }
  });

  autoUpdater.on('error', err => {
    if (janela) janela.webContents.send('jev-atualizacao', { fase: 'erro' });
    if (checandoManual) {
      checandoManual = false;
      dialog.showMessageBox(janela, {
        type: 'warning', title: 'Atualização do programa',
        message: 'Não consegui verificar a atualização.',
        detail: String((err && err.message) || err),
        buttons: ['Fechar']
      });
    }
  });

  if (app.isPackaged && atualizacaoConfigurada()) {
    setTimeout(() => autoUpdater.checkForUpdates().catch(() => {}), 20000);
    setInterval(() => autoUpdater.checkForUpdates().catch(() => {}), 6 * 60 * 60 * 1000);
  }
}

/* =========================================================================
   PONTES COM A TELA
   ========================================================================= */
/* O aviso do sistema operacional. Clicar nele traz a janela para a frente e
   avisa a página, que abre a oferta da vez. Se o Windows estiver com as
   notificações desligadas, isto falha calado — e é por isso que a página
   NUNCA depende só daqui: ela também mostra o quadro dela. */
ipcMain.handle('jev-avisar', (_e, titulo, corpo) => {
  try {
    if (!Notification.isSupported()) return false;
    const n = new Notification({ title: String(titulo || 'JeV'), body: String(corpo || '') });
    n.on('click', () => {
      try {
        if (janela) {
          if (janela.isMinimized()) janela.restore();
          janela.show(); janela.focus();
          janela.webContents.send('jev-oferta-clicada');
        }
      } catch (e) {}
    });
    n.show();
    return true;
  } catch (e) { return false; }
});

ipcMain.handle('jev-versao', () => app.getVersion());
ipcMain.handle('jev-pasta-dados', () => app.getPath('userData'));
ipcMain.handle('jev-checar-atualizacao', () => {
  checandoManual = true;
  return autoUpdater.checkForUpdates().then(() => true).catch(() => false);
});

ipcMain.handle('versao-estado', () => versoes.estado(pacote));
ipcMain.handle('versao-limpar-recado', () => versoes.limparRecado());
ipcMain.handle('versao-configurar', (_e, cfg) => versoes.configurar(cfg || {}));
ipcMain.handle('versao-historico', () => versoes.historico());
ipcMain.handle('versao-backup', (_e, nome, texto) => versoes.guardarBackup(nome, texto));

ipcMain.handle('versao-procurar', async () => {
  try { return Object.assign({ ok: true }, await versoes.procurar(pacote)); }
  catch (e) { return { ok: false, erro: String(e.message || e) }; }
});

ipcMain.handle('versao-baixar', async (_e, info) => {
  try { return Object.assign({ ok: true }, await versoes.baixarVersao(pacote, info)); }
  catch (e) { return { ok: false, erro: String(e.message || e) }; }
});

ipcMain.handle('versao-aplicar', () => { setTimeout(reiniciar, 300); return true; });

/* ---------------------------------------------------------- publicador */
ipcMain.handle('pub-disponivel', () => !!publicador);

ipcMain.handle('pub-escolher-video', async () => {
  const r = await dialog.showOpenDialog(janela, {
    title: 'Escolha o vídeo que vai ser publicado',
    properties: ['openFile'],
    filters: [{ name: 'Vídeo', extensions: ['mp4', 'mov', 'webm', 'mkv', 'avi'] }]
  });
  if (r.canceled || !r.filePaths.length) return null;
  const caminho = r.filePaths[0];
  let tamanho = 0;
  try { tamanho = fs.statSync(caminho).size; } catch (e) {}
  return { caminho, nome: path.basename(caminho), tamanho };
});

ipcMain.handle('pub-publicar', async (_e, dados) => {
  if (!publicador) return { ok: false, motivo: 'o publicador não veio neste pacote' };
  try { return await publicador.publicar(dados || {}); }
  catch (e) { return { ok: false, motivo: String((e && e.message) || e) }; }
});

/* contas: cada conta da rede tem a sua sessão; entrar uma vez e pronto */
ipcMain.handle('pub-entrar', async (_e, dados) => {
  if (!publicador || !publicador.entrar) return { ok: false, motivo: 'o publicador não veio neste pacote' };
  try { return await publicador.entrar(dados || {}); }
  catch (e) { return { ok: false, motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('pub-conta-estado', async (_e, dados) => {
  if (!publicador || !publicador.estadoConta) return { ok: false, logado: null };
  try { return await publicador.estadoConta(dados || {}); }
  catch (e) { return { ok: false, logado: null, motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('pub-conta-sair', async (_e, dados) => {
  if (!publicador || !publicador.sairConta) return false;
  try { return await publicador.sairConta(dados || {}); } catch (e) { return false; }
});

ipcMain.handle('pub-esquecer-logins', async () => {
  if (!publicador) return false;
  try { return await publicador.esquecerLogins(); } catch (e) { return false; }
});

/* ------------------------------------------------------------- estúdio */
const contaEstudio = evento => {
  if (janela && !janela.isDestroyed()) janela.webContents.send('estudio-passo', evento);
};

ipcMain.handle('est-disponivel', () => !!estudio);
ipcMain.handle('est-estado', (_e, opcoes) => {
  if (!estudio) return { pronto: false, semEstudio: true };
  try { return estudio.estado(opcoes || {}); } catch (e) { return { pronto: false, erro: String(e && e.message) }; }
});
ipcMain.handle('est-instalar', async () => {
  if (!estudio) return { ok: false, motivo: 'o estúdio não veio neste pacote' };
  try { return await estudio.instalar(contaEstudio); }
  catch (e) { return { ok: false, motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('est-criar', async (_e, dados) => {
  if (!estudio) return { ok: false, motivo: 'o estúdio não veio neste pacote' };
  try { return await estudio.criar(dados || {}, contaEstudio); }
  catch (e) { return { ok: false, motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('va-imagens', async (_e, dados) => {
  if (!estudio || !estudio.anuncioImagens) return { ok: false, motivo: 'o estúdio não veio neste pacote' };
  try { return await estudio.anuncioImagens(dados || {}, contaEstudio); }
  catch (e) { return { ok: false, motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('va-buscar-fotos', async (_e, dados) => {
  if (!estudio || !estudio.buscarFotos) return { ok: false, arquivos: [], motivo: 'o estúdio não veio neste pacote' };
  try { return await estudio.buscarFotos(dados || {}, contaEstudio); }
  catch (e) { return { ok: false, arquivos: [], motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('apr-estado', () => {
  try { return estudio ? estudio.apresentadoraEstado() : { pronto: false, motivo: 'o estúdio não veio neste pacote' }; }
  catch (e) { return { pronto: false, motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('apr-instalar', async () => {
  if (!estudio) return { ok: false, motivo: 'o estúdio não veio neste pacote' };
  try { return await estudio.apresentadoraInstalar(contaEstudio); }
  catch (e) { return { ok: false, motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('apr-criar', async (_e, dados) => {
  if (!estudio) return { ok: false, motivo: 'o estúdio não veio neste pacote' };
  const d = Object.assign({}, dados || {});
  /* com a chave do Gemini/ChatGPT: a MESMA apresentadora, agora segurando o
     produto da foto real. Sem chave ou se a IA falhar, segue como antes. */
  let iaUsd = 0, iaMotivo = '';
  if (d.comProduto && iaImg && !d.rosto) {
    try {
      const rosto = await estudio.rostoApresentadora(d);
      const r = await iaImg.apresentadoraComProduto({ nome: d.titulo, fotos: d.fotoReal ? [d.fotoReal] : d.fotos, rosto });
      if (r.ok) { d.rosto = r.caminho; d.cortarMarca = false; iaUsd = r.usd || 0; } else iaMotivo = r.motivo || '';
    } catch (e) { iaMotivo = String((e && e.message) || e); }
  }
  try { return Object.assign(await estudio.apresentadoraCriar(d, contaEstudio), { iaUsd, iaMotivo, comProduto: !!(d.rosto && d.cortarMarca === false) }); }
  catch (e) { return { ok: false, motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('est-parar', () => { try { return estudio ? estudio.parar() : false; } catch (e) { return false; } });

/* ------------------------------------------------- a IA que põe a pessoa

   Regra desta porta: a chave é do dono e nunca volta inteira para a tela.
   O 'hg-estado' devolve só o rabinho dela; o segredo fica no disco.      */
const contaHiggs = evento => {
  if (janela && !janela.isDestroyed()) janela.webContents.send('higgs-passo', evento);
};
const semHiggs = { ok: false, motivo: 'a IA de vídeo não veio neste pacote' };

/* ---- Mercado Livre: janela onde ELE entra, e a lista com comissão ---- */
ipcMain.handle('ml-disponivel', () => !!mercadolivre);
ipcMain.handle('ml-entrar', async () => {
  try { if (!mercadolivre) return { ok:false, semPeca:true };
        await mercadolivre.abrir(true); return { ok:true }; }
  catch (e) { return { ok:false, motivo:String(e && e.message || e) }; }
});
ipcMain.handle('ml-fechar', () => { try { return mercadolivre ? mercadolivre.fechar() : false; }
                                    catch (e) { return false; } });
ipcMain.handle('ml-estado', async () => {
  try { return mercadolivre ? await mercadolivre.estado() : { conectado:false, semPeca:true }; }
  catch (e) { return { conectado:false, motivo:String(e && e.message || e) }; }
});
ipcMain.handle('ml-garimpar', async (_e, opcoes) => {
  try { return mercadolivre ? await mercadolivre.garimparComLinks(opcoes || {})
                            : { ok:false, semPeca:true }; }
  catch (e) { return { ok:false, motivo:String(e && e.message || e) }; }
});

/* ---- Shopee Afiliados: gera o link de afiliado sozinho ---- */
const semIa = { ok: false, semPeca: true, motivo: 'atualize o aplicativo' };
ipcMain.handle('ia-estado', async (_e, testar) => { try { return iaImg ? await iaImg.estado(!!testar) : semIa; } catch (e) { return { ok: false, motivo: String(e && e.message) }; } });
ipcMain.handle('ia-guardar-chave', (_e, qual, chave) => { try { return iaImg ? iaImg.guardarChave(qual, chave) : semIa; } catch (e) { return { ok: false, motivo: String(e && e.message) }; } });
ipcMain.handle('ia-esquecer-chave', (_e, qual) => { try { return iaImg ? iaImg.esquecerChave(qual) : semIa; } catch (e) { return { ok: false }; } });
ipcMain.handle('ia-preferir', (_e, qual) => { try { return iaImg ? iaImg.preferir(qual) : semIa; } catch (e) { return { ok: false }; } });
ipcMain.handle('ia-carrossel', async (_e, d) => { try { return iaImg ? await iaImg.carrossel(d || {}) : semIa; } catch (e) { return { ok: false, motivo: String(e && e.message) }; } });
ipcMain.handle('ia-apresentadora', async (_e, d) => { try { return iaImg ? await iaImg.apresentadoraComProduto(d || {}) : semIa; } catch (e) { return { ok: false, motivo: String(e && e.message) }; } });
ipcMain.handle('ia-molde', async (_e, arquivo) => { try { return iaImg ? await iaImg.analisarModelo(arquivo) : semIa; } catch (e) { return { ok: false, motivo: String(e && e.message) }; } });
ipcMain.handle('ia-esquecer-molde', () => { try { return iaImg ? iaImg.esquecerMolde() : semIa; } catch (e) { return { ok: false }; } });
ipcMain.handle('ia-roteiro', async (_e, p) => { try { return iaImg ? await iaImg.roteiro(p || {}) : semIa; } catch (e) { return { ok: false, motivo: String(e && e.message) }; } });
ipcMain.handle('ia-escolher-video', async () => {
  const r = await dialog.showOpenDialog({ title: 'Escolha o anúncio modelo (vídeo do Higgsfield)', properties: ['openFile'],
                                          filters: [{ name: 'Vídeo', extensions: ['mp4', 'mov', 'webm', 'm4v'] }] });
  return (r.canceled || !r.filePaths.length) ? '' : r.filePaths[0];
});

ipcMain.handle('sh-disponivel', () => !!shopee);
ipcMain.handle('sh-estado', async () => {
  try { return shopee ? await shopee.estado() : { ok:false, semPeca:true }; }
  catch (e) { return { ok:false, motivo:String(e && e.message || e) }; }
});
ipcMain.handle('sh-guardar-chave', (_e, id, segredo) => {
  try { return shopee ? shopee.guardarChave(id, segredo) : { ok:false, semPeca:true }; }
  catch (e) { return { ok:false, motivo:String(e && e.message || e) }; }
});
ipcMain.handle('sh-esquecer-chave', () => {
  try { return shopee ? shopee.esquecerChave() : { ok:false, semPeca:true }; }
  catch (e) { return { ok:false, motivo:String(e && e.message || e) }; }
});
ipcMain.handle('sh-ofertas', async (_e, op) => {
  try { return shopee ? await shopee.buscarOfertas(op || {}) : { ok:false, semPeca:true }; }
  catch (e) { return { ok:false, motivo:String(e && e.message || e) }; }
});
ipcMain.handle('sh-gerar', async (_e, lista, subId) => {
  try { return shopee ? await shopee.gerarVarios(lista || [], subId) : { ok:false, semPeca:true }; }
  catch (e) { return { ok:false, motivo:String(e && e.message || e) }; }
});

ipcMain.handle('hg-disponivel', () => !!higgsfield);
ipcMain.handle('hg-estado', async () => {
  if (!higgsfield) return { ok: false, temChave: false, pronto: false, motivo: semHiggs.motivo };
  try { return await higgsfield.estado(); }
  catch (e) { return { ok: false, temChave: false, pronto: false, recado: String(e && e.message) }; }
});
ipcMain.handle('hg-guardar-chave', (_e, id, segredo) => {
  if (!higgsfield) return semHiggs;
  try { return higgsfield.guardarChave(id, segredo); }
  catch (e) { return { ok: false, motivo: String(e && e.message) }; }
});
ipcMain.handle('hg-esquecer-chave', () => {
  if (!higgsfield) return semHiggs;
  try { return higgsfield.esquecerChave(); } catch (e) { return { ok: false }; }
});
ipcMain.handle('hg-orcar', async (_e, cenas, opcoes) => {
  if (!higgsfield) return semHiggs;
  try { return await higgsfield.orcar(cenas || [], opcoes || {}); }
  catch (e) { return { ok: false, motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('hg-gerar', async (_e, cenas, opcoes) => {
  if (!higgsfield) return semHiggs;
  try {
    return await higgsfield.gerarPedido(cenas || [],
      Object.assign({}, opcoes || {}, { aoAndar: contaHiggs }));
  } catch (e) { return { ok: false, motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('est-escolher', async (_e, qual) => {
  if (!estudio) return [];
  try { return await estudio.escolherArquivos(qual); } catch (e) { return []; }
});
ipcMain.handle('est-midia-produto', async (_e, url) => {
  if (!estudio) return { ok: false, motivo: 'o estúdio não veio neste pacote', fotos: [], videos: [] };
  try { return await estudio.midiaDoProduto(url); }
  catch (e) { return { ok: false, motivo: String((e && e.message) || e), fotos: [], videos: [] }; }
});
/* garimpo pelo Kalodata: entrar na conta, ver o estado, buscar produtos */
ipcMain.handle('kalo-estado', async () => {
  if (!kalodata) return { conectado: false, motivo: 'o garimpo do Kalodata não veio neste pacote' };
  try { return await kalodata.estado(); }
  catch (e) { return { conectado: false, motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('kalo-entrar', async () => {
  if (!kalodata) return { ok: false, motivo: 'o garimpo do Kalodata não veio neste pacote' };
  try {
    /* a janela abre NA TELA e o dono entra na conta dele. Nada de senha
       passa por aqui: quem digita é ele, no site oficial. */
    await kalodata.abrir(true);
    return { ok: true };
  } catch (e) { return { ok: false, motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('kalo-fechar', () => { try { return kalodata ? kalodata.fechar() : false; } catch (e) { return false; } });
ipcMain.handle('kalo-garimpar', async (_e, opcoes) => {
  if (!kalodata) return { ok: false, achados: [], motivo: 'o garimpo do Kalodata não veio neste pacote' };
  try { return await kalodata.garimpar(opcoes || {}); }
  catch (e) { return { ok: false, achados: [], motivo: String((e && e.message) || e) }; }
});

/* baixar a mídia do anúncio e guardar na pasta do produto */
ipcMain.handle('est-midia-baixar', async (_e, dados) => {
  if (!estudio) return { ok: false, arquivos: [], motivo: 'o estúdio não veio neste pacote' };
  try { return await estudio.baixarMidias(dados || {}, contaEstudio); }
  catch (e) { return { ok: false, arquivos: [], motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('est-midia-guardada', (_e, chave) => {
  if (!estudio) return [];
  try { return estudio.midiasGuardadas(chave); } catch (e) { return []; }
});
ipcMain.handle('est-midia-limpar', (_e, chave) => {
  try { return estudio ? estudio.limparMidias(chave) : false; } catch (e) { return false; }
});

/* a IA de vídeo do computador do dono: examinar, instalar e apagar os pesos */
ipcMain.handle('est-ia-estado', () => {
  if (!estudio) return { pronto: false, pode_instalar: false, motivo: 'o estúdio não veio neste pacote' };
  try { return estudio.iaEstado(); }
  catch (e) { return { pronto: false, pode_instalar: false, motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('est-ia-instalar', async () => {
  if (!estudio) return { ok: false, motivo: 'o estúdio não veio neste pacote' };
  try { return await estudio.iaInstalar(contaEstudio); }
  catch (e) { return { ok: false, motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('est-ia-limpar', () => {
  try { return estudio ? estudio.iaLimpar() : false; } catch (e) { return false; }
});

/* a IA de imagem → 3D do computador do dono: examinar, instalar, gerar e apagar */
ipcMain.handle('i3d-estado', () => {
  if (!estudio) return { pronto: false, pode_instalar: false, motivo: 'o estúdio não veio neste pacote' };
  try { return estudio.imagem3dEstado(); }
  catch (e) { return { pronto: false, pode_instalar: false, motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('i3d-instalar', async () => {
  if (!estudio) return { ok: false, motivo: 'o estúdio não veio neste pacote' };
  try { return await estudio.imagem3dInstalar(contaEstudio); }
  catch (e) { return { ok: false, motivo: String((e && e.message) || e) }; }
});
/* a foto chega por diálogo nativo — mesma ideia do est-escolher, mas para
   uma única imagem, e aceitando só os formatos que o modelo entende */
ipcMain.handle('i3d-escolher-foto', async () => {
  if (!janela) return { ok: false, motivo: 'janela indisponível' };
  const r = await dialog.showOpenDialog(janela, {
    title: 'Escolha a foto do objeto',
    properties: ['openFile'],
    filters: [{ name: 'Imagens', extensions: ['jpg', 'jpeg', 'png', 'webp'] }]
  });
  if (r.canceled || !r.filePaths.length) return { ok: false, motivo: 'cancelado' };
  return { ok: true, caminho: r.filePaths[0] };
});
ipcMain.handle('i3d-gerar', async (_e, dados) => {
  if (!estudio) return { ok: false, motivo: 'o estúdio não veio neste pacote' };
  try {
    const foto = dados && dados.foto;
    if (!foto) return { ok: false, motivo: 'nenhuma foto escolhida' };
    const pastaSaida = require('path').join(estudio.raiz(), 'imagem3d');
    require('fs').mkdirSync(pastaSaida, { recursive: true });
    const nome = 'modelo-' + Date.now() + '.stl';
    const destino = require('path').join(pastaSaida, nome);
    contaEstudio({ tipo: 'passo', pct: 5, texto: 'gerando a malha 3D a partir da foto' });
    const r = estudio.imagem3dGerar(foto, destino, dados && dados.resolucao);
    contaEstudio({ tipo: 'passo', pct: 100, texto: r && r.ok ? 'modelo 3D gerado' : 'não consegui gerar o modelo' });
    return r;
  } catch (e) { return { ok: false, motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('i3d-limpar', () => {
  try { return estudio ? estudio.imagem3dLimpar() : false; } catch (e) { return false; }
});
ipcMain.handle('i3d-abrir-pasta', (_e, caminho) => {
  try { shell.showItemInFolder(path.normalize(String(caminho || ''))); return true; } catch (e) { return false; }
});

ipcMain.handle('est-abrir-pasta', (_e, caminho) => {
  try { shell.showItemInFolder(path.normalize(String(caminho || ''))); return true; } catch (e) { return false; }
});
ipcMain.handle('est-guardar-como', async (_e, origem, sugestao) => {
  try {
    const r = await dialog.showSaveDialog(janela, {
      title: 'Guardar o vídeo', defaultPath: sugestao || path.basename(origem),
      filters: [{ name: 'Vídeo', extensions: ['mp4'] }]
    });
    if (r.canceled || !r.filePath) return '';
    fs.copyFileSync(origem, r.filePath);
    return r.filePath;
  } catch (e) { return ''; }
});
ipcMain.handle('est-faxina', (_e, guardar) => {
  try { return estudio ? estudio.faxina(guardar) : 0; } catch (e) { return 0; }
});

/* ---------------------------------------------- produção de IA local

   "Montar do zero com IA" — episódio gerado por texto (Wan 2.2, pelo
   ComfyUI) e narrado (Piper), sem sair da tela de Mídia. */
const contaProducaoIa = evento => {
  if (janela && !janela.isDestroyed()) janela.webContents.send('producao-ia-passo', evento);
};

ipcMain.handle('pia-disponivel', () => !!producaoIa);
ipcMain.handle('pia-estado', async () => {
  if (!producaoIa) return { pronto: false, faltando: [], motivo: 'a produção de IA local não veio neste pacote' };
  try { return await producaoIa.estado(); }
  catch (e) { return { pronto: false, faltando: [], motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('pia-config-ler', () => {
  try { return producaoIa ? producaoIa.configLer() : {}; } catch (e) { return {}; }
});
ipcMain.handle('pia-escolher-pasta-comfy', () => {
  if (!producaoIa) return null;
  try {
    const c = producaoIa.escolherPastaComfy();
    if (c) producaoIa.configSalvar({ comfyPasta: c });
    return c;
  } catch (e) { return null; }
});
ipcMain.handle('pia-escolher-piper-modelo', () => {
  if (!producaoIa) return null;
  try {
    const c = producaoIa.escolherArquivo('Escolha o modelo de voz do Piper (.onnx)', ['onnx']);
    if (c) producaoIa.configSalvar({ piperModelo: c });
    return c;
  } catch (e) { return null; }
});
ipcMain.handle('pia-escolher-ffmpeg', () => {
  if (!producaoIa) return null;
  try {
    const c = producaoIa.escolherArquivo('Escolha o ffmpeg.exe', ['exe']);
    if (c) producaoIa.configSalvar({ ffmpegExe: c });
    return c;
  } catch (e) { return null; }
});
ipcMain.handle('pia-escolher-workflow', () => {
  if (!producaoIa) return { ok: false, motivo: 'indisponível' };
  try { return producaoIa.escolherEGuardarWorkflow(); }
  catch (e) { return { ok: false, motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('pia-criar', async (_e, dados) => {
  if (!producaoIa) return { ok: false, motivo: 'a produção de IA local não veio neste pacote' };
  try { return await producaoIa.criarEpisodio(dados || {}, contaProducaoIa); }
  catch (e) { return { ok: false, motivo: String((e && e.message) || e) }; }
});
ipcMain.handle('pia-parar', () => { try { return producaoIa ? producaoIa.pararEpisodio() : false; } catch (e) { return false; } });
ipcMain.handle('pia-abrir-pasta', (_e, caminho) => {
  try { shell.showItemInFolder(path.normalize(String(caminho || ''))); return true; } catch (e) { return false; }
});

/* ---------------- Fábrica de vídeos (porta 3140) ---------------- */
ipcMain.handle('cc-garantir', () => central ? central.garantir() : { ok: false, motivo: 'o módulo da fábrica não foi empacotado com o programa' });

/* ---------------- Sede dos agentes (jev-agentes) ---------------- */
ipcMain.handle('ag-estado', () => agentes ? agentes.estado(app) : { rodando: false, motivo: 'o módulo da sede não foi empacotado com o programa' });
ipcMain.handle('ag-abrir',  () => agentes ? agentes.abrir(app, BrowserWindow) : { ok: false, motivo: 'o módulo da sede não foi empacotado com o programa' });
ipcMain.handle('ag-escolher-pasta', async () => {
  if (!agentes) throw new Error('sede indisponível');
  const r = await dialog.showOpenDialog({ title: 'Onde está a pasta jev-agentes (sede dos agentes)?', properties: ['openDirectory'], defaultPath: agentes.pasta || 'C:\\JeV' });
  if (r.canceled || !r.filePaths[0]) return { cancelado: true };
  return agentes.definirPasta(app, r.filePaths[0]);
});
ipcMain.handle('ag-exportar-retrato', (_e, unidades) => agentes ? agentes.exportarRetrato(app, unidades) : { ok: false, motivo: 'o módulo da sede não foi empacotado com o programa' });
/* Day-Trade: estado e comandos do motor que mora na sede (engine/daytrade/dt.js) */
ipcMain.handle('piloto-rodar', (_e, cmd, arg) => agentes ? agentes.pilotoRodar(app, String(cmd || ''), arg) : { ok: false, erro: 'a ponte com a sede não carregou' });
ipcMain.handle('dt-rodar', (_e, cmd, arg) => agentes ? agentes.dtRodar(app, String(cmd || ''), arg) : { ok: false, erro: 'o módulo da sede não foi empacotado com o programa' });

/* ---------------- Controle (Mission Control) ---------------- */
/* Nenhum destes escreve em plataforma nenhuma: o mais longe que vão é
   mudar a etapa de uma tarefa e mandar uma rotina rodar agora. */
ipcMain.handle('ctl-estado', () => {
  if (!controle) return { disponivel: false, motivo: 'o módulo do Controle não foi empacotado com o programa' };
  return controle.estado();
});
ipcMain.handle('ctl-arquivo',       (_e, rel)        => controle && controle.arquivo(rel));
ipcMain.handle('ctl-mudar-tarefa',  (_e, id, dados)  => controle && controle.mudarTarefa(id, dados));
ipcMain.handle('ctl-mudar-rotina',  (_e, id, dados)  => controle && controle.mudarRotina(id, dados));
ipcMain.handle('ctl-rodar-agora',   (_e, id)         => controle && controle.rodarAgora(id));
ipcMain.handle('ctl-mudar-agente',  (_e, id, dados)  => controle && controle.mudarAgente(id, dados));
ipcMain.handle('ctl-criar-agente',  (_e, dados)      => controle && controle.criarAgente(dados));
ipcMain.handle('ctl-subir-servidor', () => controle ? controle.subirServidor() : { ok: false, motivo: 'Controle indisponível' });
ipcMain.handle('ctl-escolher-pasta', async () => {
  if (!controle) throw new Error('Controle indisponível');
  const r = await dialog.showOpenDialog({
    title: 'Onde está a pasta do Mission Control?',
    properties: ['openDirectory'],
    defaultPath: controle.pasta || undefined,
  });
  if (r.canceled || !r.filePaths[0]) return { cancelado: true };
  return controle.definirPasta(app, r.filePaths[0]);
});

ipcMain.handle('versao-validar', (_e, ok, detalhes) => {
  if (vigia) { clearTimeout(vigia); vigia = null; }
  const r = versoes.validar(ok, detalhes);
  if (!ok && r.reverteu && r.reverteu.ok) setTimeout(reiniciar, 1200);
  return r;
});

ipcMain.handle('versao-reverter', (_e, motivo) => {
  const r = versoes.reverter(motivo || 'pedido pelo usuário');
  if (r.ok) setTimeout(reiniciar, 500);
  return r;
});

/* =========================================================================
   CICLO DE VIDA
   ========================================================================= */
app.on('open-file', (e, caminho) => { e.preventDefault(); enviarArquivo(caminho); });

/* pasta de dados trocada — usado pelos testes automáticos */
if (process.env.JEV_DADOS) { try { app.setPath('userData', process.env.JEV_DADOS); } catch (e) {} }

app.whenReady().then(() => {
  arquivoPendente = arquivoDaLinhaDeComando(process.argv);

  /* decide qual versão do sistema abrir — e, se preciso, já volta atrás */
  try {
    const r = versoes.preparar({
      pastaDados: app.getPath('userData'),
      embutido: path.join(__dirname, 'app', 'index.html'),
      versaoApp: app.getVersion()
    });
    if (r && r.caminho && fs.existsSync(r.caminho)) caminhoSistema = r.caminho;
  } catch (e) {
    console.error('motor de versões:', e);   // na dúvida, abre a cópia do instalador
  }

  if (process.env.JEV_FONTE) { try { versoes.configurar({ fonte: process.env.JEV_FONTE }); } catch (e) {} }

  configurarDownloads();
  montarMenu();
  criarJanela();
  ligarVigia();
  configurarAtualizacao();

  /* agentes e fábrica de vídeos ligados assim que o JeV abre (se já estiverem
     no ar pelo INICIAR-TUDO, nada acontece). Ficam ligados depois que o JeV fecha. */
  if (!process.env.JEV_ROTEIRO) setTimeout(() => {
    try { if (agentes) agentes.garantir(app).catch(() => {}); } catch (e) {}
    try { if (central) central.garantir().catch(() => {}); } catch (e) {}
  }, 6000);

  if (process.env.JEV_ROTEIRO) {
    try {
      require('./teste_roteiro').rodar(process.env.JEV_ROTEIRO, janela, versoes, app)
        .catch(e => { console.error(e); app.exit(1); });
    } catch (e) { console.error('roteiro de teste ausente:', e && e.message); }
    return;
  }

  /* procura sistema novo 15 s depois de abrir e depois a cada 3 horas */
  const auto = () => {
    const e = versoes.estado(pacote);
    if (e.automatico && e.fase === 'ok') procurarSistema(false).catch(() => {});
  };
  setTimeout(auto, 15000);
  /* fase de desenvolvimento: o programa também dá uma olhada a cada 10 min.
     O ritmo que vale no dia a dia é o do próprio sistema, que se atualiza
     sozinho — este aqui é só uma rede de segurança.                        */
  setInterval(auto, 10 * 60 * 1000);

  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) criarJanela(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('will-quit', () => { try { if (agentes) agentes.parar(); } catch (e) {} });

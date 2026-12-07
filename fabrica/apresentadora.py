# -*- coding: utf-8 -*-
"""A APRESENTADORA — uma pessoa falando do produto, de graça, no seu computador.

O QUE SAI
---------
Um vídeo vertical (9:16) de uns 20 segundos: a apresentadora olhando para a
câmera e falando o roteiro com a boca acompanhando a voz; as fotos REAIS do
produto aparecem num cartão enquanto ela fala dele; o preço entra no fim; a
legenda vai queimada embaixo.

COMO
----
  rosto  uma foto de rosto de uma pessoa fictícia (o aplicativo pede a uma IA
         grátis e guarda, para ser sempre a mesma apresentadora)
  voz    a voz de IA em português que a fábrica já usa (Piper, no computador)
  boca   o SadTalker, de código aberto, anima a foto do rosto com a voz.
         Roda na placa NVIDIA. Sem ele instalado, o vídeo sai com a foto dela
         parada e a voz por cima — e o programa avisa.

A apresentadora não segura o produto: quem segura de verdade é a versão paga
(Higgsfield). Aqui o produto aparece como ele é, na foto da loja, ao lado dela.

Uso:
    python apresentadora.py --estado
    python apresentadora.py --instalar
    python apresentadora.py --dados pedido.json
pedido.json = {"rosto": "...", "fotos": [...], "cenas": [{"fala": "..."}],
               "preco": 49.9, "titulo": "...", "saida": "pasta"}
"""
import json
import os
import shutil
import subprocess
import sys
import urllib.request
import zipfile

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)

# versão fixa do SadTalker: o que foi conferido é o que se instala
SAD_COMMIT = 'cd4c0465ae0b54a6f85af57f5c65fec9fe23e7f8'
SAD_ZIP = 'https://github.com/OpenTalker/SadTalker/archive/%s.zip' % SAD_COMMIT
SAD_PESOS = [
    ('checkpoints/SadTalker_V0.0.2_256.safetensors',
     'https://github.com/OpenTalker/SadTalker/releases/download/v0.0.2-rc/SadTalker_V0.0.2_256.safetensors'),
    ('checkpoints/mapping_00109-model.pth.tar',
     'https://github.com/OpenTalker/SadTalker/releases/download/v0.0.2-rc/mapping_00109-model.pth.tar'),
    ('checkpoints/mapping_00229-model.pth.tar',
     'https://github.com/OpenTalker/SadTalker/releases/download/v0.0.2-rc/mapping_00229-model.pth.tar'),
    ('gfpgan/weights/alignment_WFLW_4HG.pth',
     'https://github.com/xinntao/facexlib/releases/download/v0.1.0/alignment_WFLW_4HG.pth'),
    ('gfpgan/weights/detection_Resnet50_Final.pth',
     'https://github.com/xinntao/facexlib/releases/download/v0.1.0/detection_Resnet50_Final.pth'),
]
# torch com CUDA 12.8: serve para a RTX 3060 e também para a série 50
TORCH = ['torch', 'torchvision', '--index-url', 'https://download.pytorch.org/whl/cu128']
PACOTES = ['numpy', 'scipy', 'opencv-python-headless', 'safetensors', 'facexlib', 'filterpy',
           'numba', 'kornia', 'yacs', 'librosa', 'imageio', 'imageio-ffmpeg', 'pydub',
           'scikit-image', 'tqdm', 'pyyaml', 'audioop-lts']  # audioop-lts: o pydub precisa no Python 3.13

W, H = 1080, 1920


def diz(t):
    print(t, flush=True)


def passo(pct, texto):
    print('PROGRESSO %d %s' % (max(0, min(100, int(pct))), texto), flush=True)


def pasta_motor():
    base = os.environ.get('JEV_FERRAMENTAS') or os.path.join(AQUI, 'ferramentas')
    return os.path.join(base, 'apresentadora')


def pasta_sad():
    return os.path.join(pasta_motor(), 'SadTalker-' + SAD_COMMIT)


def tem_nvidia():
    smi = shutil.which('nvidia-smi') or r'C:\Windows\System32\nvidia-smi.exe'
    try:
        r = subprocess.run([smi, '--query-gpu=name,memory.total', '--format=csv,noheader'],
                           stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=20)
        nome = r.stdout.decode('utf-8', 'ignore').strip().splitlines()
        return nome[0] if r.returncode == 0 and nome else ''
    except Exception:
        return ''


def estado():
    placa = tem_nvidia()
    pronto = os.path.isfile(os.path.join(pasta_motor(), 'pronto.json')) and \
        all(os.path.isfile(os.path.join(pasta_sad(), p)) for p, _ in SAD_PESOS)
    motivo = '' if placa else 'precisa de placa de vídeo NVIDIA'
    return {'pronto': pronto, 'placa': placa, 'pode_instalar': bool(placa),
            'pasta': pasta_motor(), 'motivo': motivo}


# ------------------------------------------------------------- instalação
def baixar(url, destino, rotulo, pct0, pct1):
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    if os.path.isfile(destino) and os.path.getsize(destino) > 1000:
        return
    tmp = destino + '.parcial'
    req = urllib.request.Request(url, headers={'User-Agent': 'JeV-Empreendimentos'})
    with urllib.request.urlopen(req, timeout=120) as r, open(tmp, 'wb') as f:
        total = int(r.headers.get('Content-Length') or 0)
        feito, ultimo = 0, -1
        while True:
            b = r.read(1 << 20)
            if not b:
                break
            f.write(b)
            feito += len(b)
            if total:
                p = int(pct0 + (pct1 - pct0) * feito / total)
                if p != ultimo:
                    passo(p, '%s (%d de %d MB)' % (rotulo, feito >> 20, total >> 20))
                    ultimo = p
    os.replace(tmp, destino)


def pip(args, rotulo, pct):
    passo(pct, rotulo)
    r = subprocess.run([sys.executable, '-m', 'pip', 'install', '--no-input',
                        '--disable-pip-version-check'] + args,
                       stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    if r.returncode != 0:
        diz(r.stdout.decode('utf-8', 'ignore')[-1500:])
        raise RuntimeError('não consegui instalar: ' + rotulo)


def remendar(raiz):
    """O SadTalker foi escrito para bibliotecas de 2023. Estes remendos o fazem
    rodar com as de hoje (numpy 2, librosa nova) e sem o GFPGAN, que não usamos."""
    def troca(rel, de, para):
        c = os.path.join(raiz, rel)
        with open(c, encoding='utf-8') as f:
            t = f.read()
        if para in t:          # já remendado (instalação repetida)
            return True
        if de in t:
            t = t.replace(de, para)
            with open(c, 'w', encoding='utf-8') as f:
                f.write(t)
            return True
        return False

    ok = [
        troca('src/face3d/util/my_awing_arch.py', 'astype(np.float,', 'astype(np.float64,'),
        troca('src/face3d/util/preprocess.py',
              'warnings.filterwarnings("ignore", category=np.VisibleDeprecationWarning)',
              'warnings.filterwarnings("ignore")'),
        troca('src/face3d/util/preprocess.py',   # numpy 2: t e s chegam como vetor de 1 item
              '    s = rescale_factor/s\n',
              '    s = np.float64(rescale_factor/float(np.ravel(s)[0]))\n'
              '    t = np.asarray(t, dtype=np.float64).ravel()\n'),
        troca('src/face3d/util/preprocess.py',
              'trans_params = np.array([w0, h0, s, t[0], t[1]])',
              'trans_params = np.array([float(w0), float(h0), float(s), '
              'float(np.asarray(t[0]).ravel()[0]), float(np.asarray(t[1]).ravel()[0])])'),
        troca('src/utils/preprocess.py',
              'np.array([float(item) for item in np.hsplit(trans_params, 5)]).astype(np.float32)',
              'np.asarray(trans_params, dtype=np.float32).ravel()'),
        troca('src/facerender/animate.py',
              'from src.utils.face_enhancer import enhancer_generator_with_len, enhancer_list',
              'try:\n    from src.utils.face_enhancer import enhancer_generator_with_len, enhancer_list\n'
              'except Exception:\n    enhancer_generator_with_len = enhancer_list = None'),
    ]
    if not all(ok):
        raise RuntimeError('o código do SadTalker mudou e os remendos não serviram')


def instalar():
    e = estado()
    if not e['placa']:
        diz('ERRO: ' + e['motivo'])
        return 1
    diz('Placa: ' + e['placa'])
    os.makedirs(pasta_motor(), exist_ok=True)
    pip(TORCH, 'instalando o PyTorch com CUDA (o pedaço grande, uns 3 GB)', 3)
    pip(PACOTES, 'instalando as bibliotecas do rosto e da voz', 35)
    raiz = pasta_sad()
    if not os.path.isfile(os.path.join(raiz, 'inference.py')):
        z = os.path.join(pasta_motor(), 'sadtalker.zip')
        baixar(SAD_ZIP, z, 'baixando o SadTalker', 45, 48)
        with zipfile.ZipFile(z) as zf:
            zf.extractall(pasta_motor())
        os.remove(z)
    remendar(raiz)
    for i, (rel, url) in enumerate(SAD_PESOS):
        a = 50 + i * 9
        baixar(url, os.path.join(raiz, rel), 'baixando o modelo (%d de %d)' % (i + 1, len(SAD_PESOS)), a, a + 9)
    passo(96, 'conferindo a placa de vídeo')
    r = subprocess.run([sys.executable, '-c', 'import torch;print(torch.cuda.is_available())'],
                       stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if b'True' not in r.stdout:
        diz(r.stderr.decode('utf-8', 'ignore')[-800:])
        diz('ERRO: o PyTorch instalou, mas não enxergou a placa NVIDIA. Atualize o driver da NVIDIA.')
        return 1
    with open(os.path.join(pasta_motor(), 'pronto.json'), 'w', encoding='utf-8') as f:
        json.dump({'commit': SAD_COMMIT, 'placa': e['placa']}, f)
    passo(100, 'apresentadora pronta')
    return 0


# ------------------------------------------------------------------ vídeo
def falar_com_sadtalker(rosto, audio, pasta, ffmpeg):
    """Anima o rosto com a voz. Devolve o mp4, ou '' se não deu."""
    raiz = pasta_sad()
    saida = os.path.join(pasta, 'sad')
    os.makedirs(saida, exist_ok=True)
    # o Python embutido não põe a pasta do script no caminho de busca:
    # por isso o inference.py roda por runpy, com a pasta do SadTalker na frente
    codigo = ('import os,sys,runpy;r=sys.argv[1];sys.path.insert(0,r);os.chdir(r);'
              'sys.argv=["inference.py"]+sys.argv[2:];runpy.run_path("inference.py",run_name="__main__")')
    args = [sys.executable, '-c', codigo, raiz,
            '--driven_audio', audio, '--source_image', rosto, '--result_dir', saida,
            '--checkpoint_dir', os.path.join(raiz, 'checkpoints'),
            '--size', '256', '--preprocess', 'full', '--still', '--batch_size', '4']
    amb = dict(os.environ)
    # o SadTalker e o pydub chamam "ffmpeg" pelo nome: ele precisa estar no PATH
    amb['PATH'] = os.path.dirname(ffmpeg) + os.pathsep + amb.get('PATH', '')
    amb['PYTHONIOENCODING'] = 'utf-8'
    p = subprocess.Popen(args, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=amb)
    resto = []
    for linha in iter(p.stdout.readline, b''):
        t = linha.decode('utf-8', 'ignore').rstrip()
        resto.append(t)
        resto = resto[-30:]
        if 'Face Renderer' in t or 'audio2exp' in t or 'landmark' in t.lower():
            passo(45, 'a apresentadora está falando (a placa de vídeo está trabalhando)')
    p.wait()
    feitos = sorted([os.path.join(saida, a) for a in os.listdir(saida) if a.endswith('.mp4')],
                    key=os.path.getmtime)
    if p.returncode != 0 or not feitos:
        diz('   o SadTalker não terminou:')
        diz('\n'.join(resto[-12:]))
        return ''
    return feitos[-1]


def falar_parada(rosto, segundos, destino, ffmpeg):
    """Sem o motor: a foto dela com um zoom bem lento, para não ficar morta."""
    quadros = int(segundos * 25) + 25
    subprocess.run([ffmpeg, '-y', '-loglevel', 'error', '-loop', '1', '-i', rosto, '-vf',
                    'scale=%d:%d:force_original_aspect_ratio=increase,crop=%d:%d,'
                    "zoompan=z='min(zoom+0.0004,1.08)':d=%d:s=%dx%d:fps=25" % (W * 2, H * 2, W * 2, H * 2, quadros, W, H),
                    '-t', '%.2f' % segundos, '-pix_fmt', 'yuv420p', destino], check=True)
    return destino


def preco_br(v):
    try:
        n = float(v)
    except (TypeError, ValueError):
        return ''
    if n <= 0:
        return ''
    return 'R$ ' + '{:,.2f}'.format(n).replace(',', 'X').replace('.', ',').replace('X', '.')


def gerar(d):
    import fabrica as fb
    fb.preparar_ferramentas()
    ff = fb.FFMPEG
    saida = d.get('saida') or os.path.join(AQUI, 'saida')
    tmp = os.path.join(saida, '_tmp')
    os.makedirs(tmp, exist_ok=True)
    fb.TEMP = tmp
    rosto = d.get('rosto') or ''
    if not os.path.isfile(rosto):
        diz('ERRO: falta a foto da apresentadora.')
        return 1
    fotos = [f for f in (d.get('fotos') or []) if f and os.path.isfile(f)]
    cenas = [c for c in (d.get('cenas') or []) if str(c.get('fala', '')).strip()]
    if not cenas:
        diz('ERRO: o roteiro não tem fala.')
        return 1

    # 1) a voz, cena por cena, e uma faixa só com os tempos certos
    passo(5, 'gravando a voz da apresentadora')
    t, partes, usou_ia = 0.0, [], False
    for i, c in enumerate(cenas):
        wav = os.path.join(tmp, 'v%02d.wav' % i)
        _, ia = fb.narrar(str(c['fala']), wav)
        usou_ia = usou_ia or ia
        dur = fb.duracao(wav)
        if dur <= 0.3:
            dur = fb.estimar_segundos(str(c['fala']))
        c['dur'] = round(dur + 0.25, 3)
        c['ini'] = round(t, 3)
        t += c['dur']
        pad = os.path.join(tmp, 'p%02d.wav' % i)
        fb.rodar([ff, '-y', '-loglevel', 'error', '-i', wav, '-af',
                  'aresample=16000,apad=whole_dur=%.3f' % c['dur'], '-ac', '1', '-t', '%.3f' % c['dur'], pad])
        partes.append(pad)
    total = t
    lista = os.path.join(tmp, 'vozes.txt')
    with open(lista, 'w', encoding='utf-8') as f:
        for p in partes:
            f.write("file '%s'\n" % p.replace('\\', '/').replace("'", "'\\''"))
    voz = os.path.join(tmp, 'voz.wav')
    fb.rodar([ff, '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lista, '-c', 'copy', voz])
    if not usou_ia:
        diz('AVISO: a voz de IA não estava instalada — o vídeo sai mudo.')

    # a IA grátis carimba a marca dela no canto de baixo: corta antes de usar
    # (a foto feita pelo Gemini/ChatGPT não tem marca visível: não corta)
    if d.get('cortar_marca', True):
        limpo = os.path.join(tmp, 'rosto.png')
        fb.rodar([ff, '-y', '-loglevel', 'error', '-i', rosto, '-vf', 'crop=iw:trunc(ih*0.92/2)*2:0:0', limpo])
        rosto = limpo

    # 2) a boca acompanhando a voz
    sinc = False
    falando = ''
    if estado()['pronto'] and usou_ia:
        passo(15, 'a apresentadora está aprendendo a fala (1 a 3 minutos)')
        falando = falar_com_sadtalker(rosto, voz, tmp, ff)
        sinc = bool(falando)
    if not falando:
        diz('AVISO: sem a boca sincronizada (o motor da apresentadora não está instalado ou falhou).')
        falando = falar_parada(rosto, total, os.path.join(tmp, 'parada.mp4'), ff)

    # 3) a montagem: ela em tela cheia, o produto num cartão, preço e legenda
    passo(80, 'montando o vídeo com o produto e a legenda')
    TOPO = 1180     # a apresentadora mora daqui para cima e nada cobre o rosto dela
    entradas = [ff, '-y', '-loglevel', 'error', '-stream_loop', '-1', '-i', falando, '-i', voz]
    filtro = ['[0:v]fps=25,split=2[s0][s1]',
              '[s0]scale=%d:%d:force_original_aspect_ratio=increase,crop=%d:%d,boxblur=30:2,eq=brightness=-0.25[fundo]' % (W, H, W, H),
              '[s1]scale=%d:%d:force_original_aspect_ratio=decrease,setsar=1[ela]' % (W, TOPO),
              '[fundo][ela]overlay=x=(W-w)/2:y=0[b0]']
    atual, n = 'b0', 0
    fim_prod = len(cenas) - 2      # as 2 últimas cenas são do preço e do link
    for i, c in enumerate(cenas):
        if i < 2 or i >= max(2, fim_prod) or not fotos:
            continue
        f = fotos[(i - 2) % len(fotos)]
        entradas += ['-loop', '1', '-t', '%.3f' % total, '-i', f]
        idx = 2 + n
        filtro.append('[%d:v]scale=760:390:force_original_aspect_ratio=decrease,'
                      'pad=iw+20:ih+20:10:10:white,format=rgba[f%d]' % (idx, n))
        filtro.append("[%s][f%d]overlay=x=(W-w)/2:y=%d:enable='between(t,%.2f,%.2f)'[b%d]"
                      % (atual, n, TOPO + 20, c['ini'], c['ini'] + c['dur'], n + 1))
        atual = 'b%d' % (n + 1)
        n += 1
    preco = preco_br(d.get('preco'))
    if preco and len(cenas) >= 2:
        with open(os.path.join(tmp, 'preco.txt'), 'w', encoding='utf-8') as f:
            f.write(preco)
        ini = cenas[max(0, fim_prod)]['ini'] if fim_prod >= 2 else cenas[-1]['ini']
        fonte = ''
        for c in (r'C:\Windows\Fonts\arialbd.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
            if os.path.isfile(c):
                shutil.copyfile(c, os.path.join(tmp, 'fonte.ttf'))
                fonte = 'fontfile=fonte.ttf:'
                break
        filtro.append("[%s]drawtext=%stextfile=preco.txt:expansion=none:fontsize=150:fontcolor=black:"
                      "box=1:boxcolor=0xFFD400:boxborderw=34:x=(w-tw)/2:y=%d:enable='gte(t,%.2f)'[bp]"
                      % (atual, fonte, TOPO + 120, ini))
        atual = 'bp'
    ass = os.path.join(tmp, 'legenda.ass')
    fb.escrever_legendas(cenas, W, H, ass)
    # legenda bem no pé da tela, abaixo do produto
    with open(ass, encoding='utf-8') as f:
        txt = f.read()
    txt = txt.replace(',2,60,60,%d,1' % int(H * 0.16), ',2,60,60,%d,1' % int(H * 0.035))
    with open(ass, 'w', encoding='utf-8') as f:
        f.write(txt)
    filtro.append('[%s]subtitles=legenda.ass[v]' % atual)
    os.makedirs(saida, exist_ok=True)
    nome = ''.join(ch for ch in str(d.get('titulo') or 'apresentadora') if ch.isalnum() or ch in ' -_')[:50].strip() or 'apresentadora'
    final = os.path.join(saida, '%s - apresentadora.mp4' % nome)
    args = entradas + ['-filter_complex', ';'.join(filtro), '-map', '[v]', '-map', '1:a',
                       '-t', '%.3f' % total, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21',
                       '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', final]
    r = subprocess.run(args, cwd=tmp, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if r.returncode != 0:
        diz(r.stderr.decode('utf-8', 'ignore')[-1500:])
        diz('ERRO: a montagem final falhou.')
        return 1
    shutil.rmtree(tmp, ignore_errors=True)
    passo(100, 'vídeo da apresentadora pronto')
    print('ARQUIVOS ' + json.dumps([{'caminho': final, 'formato': '9:16', 'sincronia': sinc,
                                     'segundos': round(total, 1)}], ensure_ascii=False), flush=True)
    return 0


def main():
    if '--estado' in sys.argv:
        print(json.dumps(estado(), ensure_ascii=False), flush=True)
        return 0
    if '--instalar' in sys.argv:
        try:
            return instalar()
        except Exception as e:
            diz('ERRO: ' + str(e))
            return 1
    if '--dados' in sys.argv:
        with open(sys.argv[sys.argv.index('--dados') + 1], encoding='utf-8') as f:
            return gerar(json.load(f))
    diz(__doc__)
    return 1


if __name__ == '__main__':
    sys.exit(main())

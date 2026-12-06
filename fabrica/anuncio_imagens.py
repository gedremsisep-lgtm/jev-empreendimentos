# -*- coding: utf-8 -*-
"""IMAGENS DO ANÚNCIO — uma foto do produto entra, as peças de cada rede saem.

Tudo é montado no computador do dono, pelo FFmpeg que o estúdio já instalou.
Não gasta crédito e não depende de site nenhum. O fundo pode vir de uma IA
grátis (o aplicativo baixa antes e passa aqui como --fundo); se não vier,
o fundo é a própria foto, desfocada.

A FOTO DO PRODUTO NUNCA É REDESENHADA. Ela entra inteira, por cima do fundo.
Imagem de IA que "redesenha" o produto sai com rótulo torto e formato
diferente, e quem clica no link vê outro produto. Aqui só o cenário é IA.

Peças:
  feed_1x1.jpg        Instagram e Facebook (feed)          1080x1080
  feed_4x5.jpg        Instagram (feed, ocupa mais a tela)  1080x1350
  story_9x16.jpg      Stories, Status do WhatsApp, capa    1080x1920
  facebook_1200x628   anúncio e link do Facebook           1200x628
  pinterest_2x3.jpg   Pinterest                            1000x1500
  amazon_branco.jpg   foto principal da Amazon/ML/Shopee   2000x2000
                      (fundo branco puro e SEM texto — é a regra das lojas)
  carrossel_1..5.jpg  carrossel do Instagram/Facebook      1080x1350
                      (capa com nome e preço, fotos no meio, fecho com o preço)

Uso:
    python anuncio_imagens.py --dados pedido.json
    pedido.json = {"foto": "...", "fundo": "...", "nome": "...", "preco": 49.9,
                   "de": 79.9, "loja": "Shopee", "cupom": "", "saida": "pasta"}
Termina imprimindo:  ARQUIVOS [{"caminho": ..., "peca": ..., "uso": ...}]
"""
import json
import os
import shutil
import subprocess
import sys
import textwrap

PECAS = [
    ('feed_1x1',          1080, 1080, 'Instagram e Facebook (feed)'),
    ('feed_4x5',          1080, 1350, 'Instagram (feed)'),
    ('story_9x16',        1080, 1920, 'Stories, Status e capa do Reels'),
    ('facebook_1200x628', 1200,  628, 'Anúncio e link do Facebook'),
    ('pinterest_2x3',     1000, 1500, 'Pinterest'),
]

FONTES = [
    r'C:\Windows\Fonts\arialbd.ttf', r'C:\Windows\Fonts\seguisb.ttf',
    r'C:\Windows\Fonts\segoeuib.ttf', r'C:\Windows\Fonts\arial.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    '/System/Library/Fonts/Supplemental/Arial Bold.ttf',
]


def diz(t):
    print(t, flush=True)


def achar_ffmpeg():
    f = os.environ.get('JEV_FFMPEG') or shutil.which('ffmpeg')
    if not f:
        diz('ERRO: não encontrei o FFmpeg.')
        sys.exit(1)
    return f


def preco_br(v):
    try:
        n = float(v)
    except (TypeError, ValueError):
        return ''
    if n <= 0:
        return ''
    s = '{:,.2f}'.format(n).replace(',', 'X').replace('.', ',').replace('X', '.')
    return 'R$ ' + s


def quebrar(texto, largura, linhas):
    t = ' '.join(str(texto or '').split())
    partes = textwrap.wrap(t, width=largura) or ['']
    if len(partes) > linhas:
        partes = partes[:linhas]
        partes[-1] = partes[-1].rstrip(' .,;') + '…'
    return partes


def rodar(args, cwd):
    p = subprocess.run(args, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if p.returncode != 0:
        raise RuntimeError(p.stderr.decode('utf-8', 'replace')[-600:])


def peca(ff, W, H, foto, fundo, textos, destino, tmp):
    """Monta UMA peça. textos = (nome_linhas, preco, de, rodape)."""
    nome_l, preco, de, rodape = textos
    retrato = H >= W
    # onde o produto mora e qual o tamanho máximo dele
    r = H / float(W)
    # escala do texto: o lado menor manda, para o quadrado não ficar apertado
    esc = W * 1.15 if r >= 1.6 else (W if r >= 1.2 else W * 0.82)
    if r >= 1.6:          # stories
        caixa_w, caixa_h, y_prod = int(W * 0.86), int(H * 0.44), int(H * 0.17)
    elif r >= 1.2:        # 4:5 e 2:3
        caixa_w, caixa_h, y_prod = int(W * 0.80), int(H * 0.42), int(H * 0.20)
    elif retrato:         # quadrado
        caixa_w, caixa_h, y_prod = int(W * 0.70), int(H * 0.42), int(H * 0.19)
    if retrato and not nome_l and not preco:   # tela do meio do carrossel: só a foto, grande
        caixa_w, caixa_h, y_prod = int(W * 0.90), int(H * 0.74), int(H * 0.07)
    if not retrato:
        caixa_w, caixa_h = int(W * 0.40), int(H * 0.80)
        y_prod = int(H * 0.10)
    borda = max(14, W // 60)

    if fundo:
        # a IA grátis põe a marca dela no canto de baixo: corta antes de usar
        bg = ('[1:v]crop=iw*0.90:ih*0.90:0:0,scale=%d:%d:force_original_aspect_ratio=increase,'
              'crop=%d:%d,eq=brightness=-0.06:saturation=1.05[bg]' % (W, H, W, H))
    else:
        bg = ('[0:v]scale=%d:%d:force_original_aspect_ratio=increase,crop=%d:%d,'
              'boxblur=28:2,eq=brightness=-0.18:saturation=1.2[bg]' % (W, H, W, H))

    prod = ('[0:v]scale=%d:%d:force_original_aspect_ratio=decrease,'
            'pad=iw+%d:ih+%d:%d:%d:white[pr]' % (caixa_w - 2 * borda, caixa_h - 2 * borda,
                                                  2 * borda, 2 * borda, borda, borda))
    if retrato:
        x_prod = '(W-w)/2'
        y_expr = '%d+(%d-h)/2' % (y_prod, caixa_h)
    else:
        x_prod = '%d' % int(W * 0.06)
        y_expr = '(H-h)/2'
    cadeia = [bg, prod, '[bg][pr]overlay=x=%s:y=%s[v0]' % (x_prod, y_expr)]

    # textos: sempre por arquivo (textfile), que não precisa escapar nada
    desenhos = []
    n = [0]

    def escreve(txt, **k):
        n[0] += 1
        arq = 't%02d.txt' % n[0]
        with open(os.path.join(tmp, arq), 'w', encoding='utf-8') as f:
            f.write(txt)
        op = ["fontfile=fonte.ttf", "textfile=%s" % arq, "expansion=none"]
        for a, b in k.items():
            op.append('%s=%s' % (a, b))
        desenhos.append('drawtext=' + ':'.join(op))

    if retrato:
        fs_nome = int(esc * 0.060)
        y = int(H * 0.05)
        for ln in nome_l:
            escreve(ln, fontcolor='white', fontsize=fs_nome, x='(w-tw)/2', y=y,
                    box=1, boxcolor='black@0.55', boxborderw=int(fs_nome * 0.28))
            y += int(fs_nome * 1.45)
        y_preco = y_prod + caixa_h + int(H * 0.03)
        if de:
            fs_de = int(esc * 0.042)
            escreve('De ' + de + ' por', fontcolor='white', fontsize=fs_de, x='(w-tw)/2', y=y_preco,
                    box=1, boxcolor='black@0.55', boxborderw=int(fs_de * 0.25))
            y_preco += int(fs_de * 1.7)
        if preco:
            fs_p = int(esc * 0.110)
            escreve(preco, fontcolor='black', fontsize=fs_p, x='(w-tw)/2', y=y_preco,
                    box=1, boxcolor='0xFFD400', boxborderw=int(fs_p * 0.22))
        fs_r = int(esc * 0.045)
        escreve(rodape, fontcolor='white', fontsize=fs_r, x='(w-tw)/2', y='h-%d' % int(H * 0.085),
                box=1, boxcolor='0x0E8A4F', boxborderw=int(fs_r * 0.45))
    else:
        x0 = int(W * 0.52)
        fs_nome = int(H * 0.075)
        y = int(H * 0.12)
        for ln in nome_l[:2]:
            escreve(ln, fontcolor='white', fontsize=fs_nome, x=x0, y=y,
                    box=1, boxcolor='black@0.55', boxborderw=int(fs_nome * 0.25))
            y += int(fs_nome * 1.5)
        y += int(H * 0.04)
        if de:
            fs_de = int(H * 0.055)
            escreve('De ' + de + ' por', fontcolor='white', fontsize=fs_de, x=x0, y=y,
                    box=1, boxcolor='black@0.55', boxborderw=int(fs_de * 0.25))
            y += int(fs_de * 1.8)
        if preco:
            fs_p = int(H * 0.13)
            escreve(preco, fontcolor='black', fontsize=fs_p, x=x0, y=y,
                    box=1, boxcolor='0xFFD400', boxborderw=int(fs_p * 0.2))
        fs_r = int(H * 0.05)
        escreve(rodape.split(' · ')[0], fontcolor='white', fontsize=fs_r, x=x0, y='h-%d' % int(H * 0.16),
                box=1, boxcolor='0x0E8A4F', boxborderw=int(fs_r * 0.4))

    cadeia.append('[v0]' + ','.join(desenhos + ['format=yuvj420p']) + '[v]')
    args = [ff, '-y', '-loglevel', 'error', '-i', foto]
    if fundo:
        args += ['-i', fundo]
    args += ['-filter_complex', ';'.join(cadeia), '-map', '[v]', '-frames:v', '1',
             '-q:v', '2', destino]
    try:
        rodar(args, tmp)
    except RuntimeError:
        # sem fonte: a peça sai sem texto, mas sai
        args2 = [ff, '-y', '-loglevel', 'error', '-i', foto] + (['-i', fundo] if fundo else [])
        args2 += ['-filter_complex', ';'.join(cadeia[:3]).replace('[v0]', '[v]'),
                  '-map', '[v]', '-frames:v', '1', '-q:v', '2', destino]
        rodar(args2, tmp)
        diz('   (sem fonte nesta máquina: %s saiu sem texto)' % os.path.basename(destino))


def amazon(ff, foto, destino, tmp):
    """Fundo branco puro, produto ocupando ~85%, sem texto nem selo."""
    args = [ff, '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=white:s=2000x2000',
            '-i', foto, '-filter_complex',
            '[1:v]scale=1700:1700:force_original_aspect_ratio=decrease[p];'
            '[0:v][p]overlay=(W-w)/2:(H-h)/2,format=yuvj420p[v]',
            '-map', '[v]', '-frames:v', '1', '-q:v', '2', destino]
    rodar(args, tmp)


def main():
    if '--dados' not in sys.argv:
        diz(__doc__)
        return 1
    with open(sys.argv[sys.argv.index('--dados') + 1], encoding='utf-8') as f:
        d = json.load(f)
    foto = d.get('foto') or ''
    if not foto or not os.path.isfile(foto):
        diz('ERRO: falta a foto do produto.')
        return 1
    fundo = d.get('fundo') or ''
    if fundo and not os.path.isfile(fundo):
        fundo = ''
    saida = d.get('saida') or os.path.join(os.path.dirname(foto), 'anuncio')
    os.makedirs(saida, exist_ok=True)
    tmp = os.path.join(saida, '_tmp')
    os.makedirs(tmp, exist_ok=True)

    fonte = next((f for f in FONTES if os.path.isfile(f)), None)
    if fonte:
        shutil.copyfile(fonte, os.path.join(tmp, 'fonte.ttf'))

    ff = achar_ffmpeg()
    preco = preco_br(d.get('preco'))
    de = preco_br(d.get('de'))
    if de and preco and float(d.get('de')) <= float(d.get('preco')):
        de = ''
    cupom = str(d.get('cupom') or '').strip()
    loja = str(d.get('loja') or '').strip()
    rodape = ('Cupom ' + cupom) if cupom else (('Compre na ' + loja + ' · link na bio') if loja else 'Link na bio')

    feitos = []
    for nome, W, H, uso in PECAS:
        destino = os.path.join(saida, nome + '.jpg')
        larg = 22 if H >= W else 20
        linhas = quebrar(d.get('nome'), larg, 2 if H >= W else 2)
        diz('PROGRESSO %d fazendo %s' % (int(len(feitos) / (len(PECAS) + 1) * 100), uso))
        try:
            peca(ff, W, H, foto, fundo, (linhas, preco, de, rodape), destino, tmp)
            feitos.append({'caminho': destino, 'peca': nome, 'uso': uso, 'largura': W, 'altura': H})
        except Exception as e:
            diz('   %s não saiu: %s' % (nome, str(e)[-200:]))
    # carrossel: 5 telas. Se vierem menos de 5 fotos, as que vieram se repetem.
    fotos = [f for f in (d.get('fotos') or []) if f and os.path.isfile(f)]
    if foto not in fotos:
        fotos.insert(0, foto)
    if len(fotos) >= 2:
        telas = [fotos[i % len(fotos)] for i in range(5)]
        for i, f in enumerate(telas):
            n = i + 1
            if n == 1:
                txt = (quebrar(d.get('nome'), 22, 2), preco, de, 'Arraste para o lado  >>')
            elif n == 5:
                txt = (['Gostou? Garanta o seu'], preco, '', rodape)
            else:
                txt = ([], '', '', '%d / 5' % n)
            destino = os.path.join(saida, 'carrossel_%d.jpg' % n)
            diz('PROGRESSO %d fazendo o carrossel (%d de 5)' % (80 + n * 3, n))
            try:
                peca(ff, 1080, 1350, f, fundo if n in (1, 5) else '', txt, destino, tmp)
                feitos.append({'caminho': destino, 'peca': 'carrossel_%d' % n,
                               'uso': 'Carrossel %d de 5 (Instagram e Facebook)' % n,
                               'largura': 1080, 'altura': 1350})
            except Exception as e:
                diz('   carrossel_%d não saiu: %s' % (n, str(e)[-200:]))
    try:
        destino = os.path.join(saida, 'amazon_branco.jpg')
        amazon(ff, foto, destino, tmp)
        feitos.append({'caminho': destino, 'peca': 'amazon_branco',
                       'uso': 'Foto principal da Amazon, Mercado Livre e Shopee (fundo branco)',
                       'largura': 2000, 'altura': 2000})
    except Exception as e:
        diz('   amazon_branco não saiu: %s' % str(e)[-200:])
    shutil.rmtree(tmp, ignore_errors=True)
    diz('PROGRESSO 100 imagens prontas')
    print('ARQUIVOS ' + json.dumps(feitos, ensure_ascii=False), flush=True)
    return 0 if feitos else 1


if __name__ == '__main__':
    sys.exit(main())

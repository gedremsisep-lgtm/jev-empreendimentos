"""Liga o módulo Jogo · JeVórtice no JeV (rodar uma vez, de dentro da pasta jev/).
   python3 ligar_modulo.py      -> aplica e confere; se já estiver ligado, não faz nada.
"""
import sys, pathlib
R = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.')

def troca(arq, velho, novo, marca):
    p = R / arq; s = p.read_text(encoding='utf-8')
    if marca in s: print('já ligado:', arq, '·', marca[:40]); return
    if s.count(velho) < 1: sys.exit('NÃO ACHEI em ' + arq + ': ' + velho[:60])
    p.write_text(s.replace(velho, novo), encoding='utf-8'); print('ok:', arq, '·', marca[:40])

troca('src/03_core.js', "'dt','meta','cel'", "'dt','meta','jogo','cel'", "'meta','jogo'")
troca('src/03_core.js', "meta:metaRender, ", "meta:metaRender, jogo:jogoRender, ", "jogo:jogoRender")
troca('src/03_core.js', "DAYTRADE, META]", "DAYTRADE, META, JOGO]", "META, JOGO]")
troca('src/03_core.js', "if(typeof destruir3D === 'function' && pg !== 'proj') destruir3D();",
      "if(typeof destruir3D === 'function' && pg !== 'proj') destruir3D();\n  if(typeof jogoFechar === 'function' && pg !== 'jogo') jogoFechar();", "jogoFechar")
troca('src/02_body.html', '<div class="pg" id="pg-meta"><div id="meta-root"></div></div>',
      '<div class="pg" id="pg-meta"><div id="meta-root"></div></div>\n  <div class="pg" id="pg-jogo"><div id="jogo-root"></div></div>', 'pg-jogo')
troca('src/07_hub.js', "if(PERMS[CU].includes(META.pg)) h += metaCardHub();",
      "if(PERMS[CU].includes(META.pg)) h += metaCardHub();\n  if(PERMS[CU].includes(JOGO.pg)) h += jogoCardHub();", 'jogoCardHub')
troca('build.sh', "src/65_videoanuncio.js \\", "src/65_videoanuncio.js src/66_jogo_motor.js src/67_jogo.js \\", '66_jogo_motor')

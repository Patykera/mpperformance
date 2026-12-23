"""Gera safor/index.html (entrada das famílias e atletas) a partir do index.html. Rode depois de mudar o index.html."""
import pathlib
r = pathlib.Path(__file__).resolve().parent.parent
s = (r / 'index.html').read_text()
def t(a, b):
    global s
    assert s.count(a) == 1, a
    s = s.replace(a, b)
t('<html lang="pt-BR">', '<html lang="pt-BR" data-app="safor">')
t('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="../">')
t('<meta name="theme-color" content="#4fb3e8">', '<meta name="theme-color" content="#06301f">\n<meta property="og:title" content="Safor Academy Brasil · Área da família">\n<meta property="og:description" content="Presença, testes físicos e evolução do seu atleta.">\n<meta property="og:image" content="https://patykera.github.io/mpperformance/safor/icone-512.png">')
t('<title>MP Performance</title>', '<title>Safor Academy Brasil · Área da família</title>')
t('href="manifest.webmanifest"', 'href="safor/manifest.webmanifest"')
t('<link rel="icon" href="icon-192.png">', '<link rel="icon" href="safor/icone-192.png">')
t('<link rel="apple-touch-icon" href="icon-192.png">', '<link rel="apple-touch-icon" href="safor/icone-192.png">')
t('content="MP Performance">', 'content="Safor">')
t('<body>', '<body class="safor">')
(r / 'safor' / 'index.html').write_text(s)

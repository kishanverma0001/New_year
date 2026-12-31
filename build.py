"""Bundle the gift, its offline editor and QR card. Requires only Python 3."""
import base64
import json
from pathlib import Path

root = Path(__file__).resolve().parent
src = root / 'src'
assets = root / 'assets'
fonts = assets / 'fonts'


def read(path):
    return path.read_text(encoding='utf-8')


def uri(path, media):
    return f'data:{media};base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def write(name, contents):
    (root / name).write_text(contents, encoding='utf-8')


def safe_json(obj):
    return json.dumps(obj, ensure_ascii=False).replace('<',r'\u003c')


styles = ''
notices = ''
for family, stem, weight in [('DM Serif Display','dm-serif-display',400),('Satisfy','satisfy',400),
                             ('Caveat','caveat',600),('DM Sans','dm-sans',400),('DM Sans','dm-sans',600)]:
    font = uri(fonts/f'{stem}-{weight}.woff2','font/woff2')
    styles += f'@font-face{{font-family:"{family}";font-weight:{weight};font-display:swap;src:url("{font}") format("woff2")}}\n'
    if family != 'DM Sans' or weight == 400:
        notices += f'\n{family}\n' + read(fonts/f'{stem}-LICENSE.txt')
styles += '/*' + notices.replace('*/','* /') + '*/\n'
settings = json.loads(read(src/'settings.json'))
for photo in settings['photos']:
    photo['src'] = uri(assets/'photos'/photo.pop('file'), 'image/png')
styles += read(src/'photo.css')
photo_js = read(src/'photo.js') + '\n'
gift = (read(src/'gift.html')
    .replace('/*STYLE*/', styles + read(src/'style.css') + read(src/'surprise.css'))
    .replace('/*AUDIO*/',uri(assets/'midnight.mp3','audio/mpeg'))
    .replace('<!--CASSETTE-->',read(src/'cassette.svg'))
    .replace('<!--SURPRISE-->', read(src/'surprise.html').replace('<!--HUG-->', read(src/'hug.svg')))
    .replace('<!--AFTER-->', read(src/'after.html'))
    .replace('/*PLAYER*/',photo_js + read(src/'player.js').replace('/*STORY*/',read(src/'story.js'))))
write('index.html',gift.replace('/*CONFIG*/',safe_json(settings)))

if (src/'studio.html').exists():
    studio = (read(src/'studio.html')
        .replace('/*STYLE*/', styles + read(src/'studio.css'))
        .replace('/*STUDIO*/',photo_js + read(src/'studio.js'))
        .replace('/*SETTINGS*/',safe_json(settings))
        .replace('/*TEMPLATE*/',safe_json(gift)))
    write('Personalize.html',studio)
write('QR.html',read(src/'qr.html')
      .replace('/*STYLE*/',styles + read(src/'studio.css'))
      .replace('/*QR*/',read(assets/'qrcode.js')))

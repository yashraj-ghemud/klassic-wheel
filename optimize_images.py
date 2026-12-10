"""Convert heavy PNG photos to WebP and point the site at them.
Originals are moved to _originals/ (not deployed). Safe to re-run.
Run:  python optimize_images.py && python build.py
"""
import glob, os, re, shutil
from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
os.chdir(ROOT)
os.makedirs('_originals', exist_ok=True)

TARGETS = glob.glob('assets/awards/*.png') + [
    'assets/img/1_Toolroom.png', 'assets/img/2_Toolroom.png',
    'assets/img/Company_1.png', 'assets/img/Klassic-Wheels-Ltd.png',
]
UNUSED = ['rnd.jpg', '273363_l_srgb_s_gl.jpg', 'peompc.png', 'Paint_Shop.png', 'new.png',
          'CCore-valuespnggg.png', 'People-Wheel-Filled.png', 'Front_Background.jpg',
          'Front_Background2.jpg', 'Product_New_1.jpg',
          '2016-cadillac-ct6-manufacturing-process-utilizes-modern-techniques-and-mixed-materials-video_4.jpg']

before = after = 0
for p in TARGETS:
    if not os.path.exists(p):
        continue
    try:
        im = Image.open(p)
        im.load()
    except Exception as e:  # incomplete download: leave it for a later run
        print('skip (unreadable):', p, e)
        continue
    out = p[:-4] + '.webp'
    im.convert('RGB').save(out, 'WEBP', quality=82, method=6)
    before += os.path.getsize(p)
    after += os.path.getsize(out)
    shutil.move(p, os.path.join('_originals', p.replace('/', '_').replace('\\', '_')))
    print('webp', out)

for n in UNUSED:
    p = os.path.join('assets/img', n)
    if os.path.exists(p):
        shutil.move(p, os.path.join('_originals', n))

# Point references at whichever file exists
for f in glob.glob('js/*.js') + glob.glob('_src/pages/*.html'):
    s = open(f, encoding='utf8').read()
    def swap(m):
        base = m.group(1)
        return base + '.webp' if os.path.exists(base + '.webp') else m.group(0)
    n = re.sub(r'(assets/(?:awards|img)/[A-Za-z0-9_\-]+)\.png', swap, s)
    if n != s:
        open(f, 'w', encoding='utf8').write(n)
        print('updated', f)
if before:
    print(f'{before / 1e6:.1f} MB -> {after / 1e6:.1f} MB')

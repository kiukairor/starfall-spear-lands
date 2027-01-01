# python3 rocketbox-tex.py PREFIX OUT : the TGA pictures of one Rocketbox body become our four jpg files
import sys
from PIL import Image
p, o = sys.argv[1], sys.argv[2]
for a, b, q in [('body_color', 'body_c', 90), ('body_normal', 'body_n', 88), ('head_color', 'head_c', 92), ('head_normal', 'head_n', 88)]:
    im = Image.open(f'{p}_{a}.tga'); print(a, im.size, im.mode); im.convert('RGB').save(f'{o}_{b}.jpg', quality=q)

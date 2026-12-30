"""Turns two PNG captures of the opening shot into posters and the share image. args: <wide.png> <tall.png> <assets dir>"""
import sys

from PIL import Image

wide, tall, out = sys.argv[1:4]
Image.open(wide).convert("RGB").resize((1920, 1080), Image.LANCZOS).save(f"{out}/poster_wide.webp", quality=74, method=6)
Image.open(tall).convert("RGB").resize((900, 1800), Image.LANCZOS).save(f"{out}/poster_tall.webp", quality=70, method=6)
share = Image.open(wide).convert("RGB").resize((1200, 675), Image.LANCZOS).crop((0, 22, 1200, 652))
share.save(f"{out}/../../src/app/opengraph-image.jpg", quality=84)

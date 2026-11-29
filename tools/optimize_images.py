"""Make the small image versions the site serves. Run after adding or replacing a photo:
    python tools/optimize_images.py
- assets/products/sm/*.webp   560 px  (product cards, cart, suggestions; full 900 px is kept for the product popup)
- assets/photos/sm/*.webp     600 px  (category tiles, wellness photos, party photo)
- assets/photos/thumb/*.webp  180 px  (the small flavour circles on the wheel and the marquee)
- assets/logo*.webp           360 px  (header/footer logo, WebP instead of PNG)
Originals are never modified.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / "assets"

def save(src, dst, width, quality):
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.exists() and dst.stat().st_mtime >= src.stat().st_mtime:
        return
    im = Image.open(src)
    im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(dst, "WEBP", quality=quality, method=6)
    print(f"{dst.relative_to(ROOT)}  {dst.stat().st_size // 1024} KB")

for f in sorted((ROOT / "products").glob("*.webp")):
    save(f, ROOT / "products" / "sm" / f.name, 560, 78)
for f in sorted((ROOT / "photos").glob("*.webp")):
    if f.name.startswith("glass-"):
        save(f, ROOT / "photos" / "thumb" / f.name, 180, 80)
    else:
        save(f, ROOT / "photos" / "sm" / f.name, 600, 78)
for name in ("logo", "logo-cream"):
    save(ROOT / f"{name}.png", ROOT / f"{name}.webp", 360, 88)

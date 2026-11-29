# First Pinch website

Plain HTML/CSS/JS. No build step on Vercel, nothing to install to host it.

## Put it online (Vercel)
1. vercel.com → **Add New → Project** → import the `FirstPintch` GitHub repo.
2. Framework preset: **Other**. Build command: *(empty)*. Output directory: *(empty)*. **Deploy**.
3. Check the address Vercel gives you. The SEO tags assume **https://firstpintch.vercel.app**.
   If yours is different (or you add your own domain), run
   `python tools/build_seo.py https://your-real-address` and push again, so Google, WhatsApp previews
   and AI assistants get the right links.

## Change prices, products or the WhatsApp number
Everything lives in **`js/products.js`**:
- `FP_CONFIG.whatsapp`: the number orders go to (country code, no `+` or spaces: `916352423566`).
- `FP_PRODUCTS`: each product's name, description, photo and `variants` (size, price, litres).
  `price: null` shows "Price on request", and those items can still be ordered.

After editing, run these two commands, then commit and push (Vercel redeploys by itself):
```
python tools/optimize_images.py   # only if you added/replaced a photo: makes the small fast-loading copies
python tools/build_seo.py         # refreshes Google/AI data (prices, FAQ, product list) from products.js
```
New product photo: save it as a square `assets/products/<product-id>.webp` (900×900) first.

## What's in here
| Path | What it is |
|---|---|
| `index.html`, `shop.html` | The two pages |
| `js/products.js` | Products, prices, categories (the only file you normally edit) |
| `js/app.js` | Cart, WhatsApp checkout, flavour wheel, product popup |
| `css/style.css` | All styling |
| `assets/products/` | Product photos (900 px for the popup, `sm/` 560 px for cards) |
| `assets/photos/` | Lifestyle + glass photos (`sm/` and `thumb/` are the small copies) |
| `robots.txt`, `sitemap.xml`, `llms.txt` | For Google and AI assistants (generated) |
| `tools/` | Helper scripts, not uploaded to Vercel |

## How ordering works
The cart is saved in the customer's browser. "Place order on WhatsApp" opens WhatsApp with the full order,
subtotal, name and area already typed. The customer taps Send; you confirm delivery and payment in the chat.

## Test before publishing (optional)
`python -m http.server 8765` in this folder, then `python tools/check_site.py <output-folder>`
(screenshots on desktop + 3 phone sizes, overflow check, full cart → WhatsApp test).

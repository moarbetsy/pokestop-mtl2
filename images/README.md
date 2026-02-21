## Local Product Images

This folder is intended to hold the **local copies** of all product images that were originally hosted on Facebook's CDN.  
Each image should be saved using the pattern:

- `product-<id>.jpg`

Where `<id>` corresponds to the `id` field in `rawProductsData` in `data.js`.

### Expected files

Save the downloaded images as:

- `product-2.jpg`  — Roronoa Zoro Manga Psa 10
- `product-3.jpg`  — Pokemon Lot ETB
- `product-4.jpg`  — Spiritforged Sealed Case
- `product-5.jpg`  — Prismatic ETB Pokemon Center
- `product-6.jpg`  — Lot One Piece Cards
- `product-7.jpg`  — Sealed Case ETB Evolution
- `product-8.jpg`  — Illustration box vol 6
- `product-9.jpg`  — One piece OP-11 Sealed Case
- `product-10.jpg` — Jewelry Bonney 118 Manga Psa 10
- `product-11.jpg` — Booster Box Battle Styles
- `product-12.jpg` — Pokemon 4 Booster Box
- `product-16.jpg` — Incineroar Ex Premium Collection
- `product-18.jpg` — Paldean Fates Premium Collection
- `product-19.jpg` — Magic Final Fantasy
- `product-21.jpg` — Black and White Poster Collection
- `product-22.jpg` — Iconic Arcade Raspberry Pi
- `product-23.jpg` — Sealed Pokemon TCG Elite Trainer Boxes
- `product-26.jpg` — Pouch Prismatic Evolutions
- `product-28.jpg` — Cynthia Ionos Premium Collection
- `product-29.jpg` — Paldea Evolved Sealed Case
- `product-35.jpg` — Generation Special Deck Battle Set

### How to populate this folder

1. For each product in `rawProductsData` in `data.js`, open the original Facebook image URL in your browser.
2. Use **“Save Image As…”** and save it into this `images/` folder.
3. Name the file exactly as listed above (for example, `product-2.jpg`).

Once all files are present with these names, the site will load images **locally** via relative paths instead of relying on expiring CDN URLs.


## PokéStop MTL — Frontend

This is the frontend for the **PokéStop MTL** trading cards site.  
It is a static HTML/CSS/JS app (no build step) that should always be served over **HTTP**, not opened via `file:///`.

### 1. Running the site locally

- Open the project folder in your editor (e.g. VS Code).
- Serve the root folder over a simple static HTTP server, for example:
  - VS Code **Live Server** extension → click “Go Live” in the status bar, or
  - From the project root in a terminal:

    ```bash
    python -m http.server 8000
    ```

- Then open the site in your browser at something like:
  - `http://127.0.0.1:5500` (Live Server) or
  - `http://localhost:8000` (Python HTTP server).

Do **not** double‑click `index.html` (which uses `file:///…`) because some browser features and URLs behave differently under the `file://` protocol.

### 2. Local product images (no expiring CDNs)

All catalog product images are expected to be stored **locally** under:

- `images/product-<id>.jpg`

The mapping from product `id` to filename is defined in `rawProductsData` in `data.js`:

- Example entry in `data.js`:

  ```js
  {"id": 2, "title": "Roronoa Zoro Manga Psa 10", ..., "imageUrl": "images/product-2.jpg"}
  ```

To populate the images:

1. For each product in `rawProductsData`, open the original source image (e.g. the Facebook listing) in your browser.
2. Save it into the `images/` folder with the exact filename used in `imageUrl` (e.g. `product-2.jpg`).
3. Repeat for all products. See `images/README.md` for the full expected list.

This guarantees that the site does **not** depend on expiring Facebook CDN URLs (`scontent.*.fbcdn.net`, `oe=` tokens, etc.).

### 3. Project structure (key files)

- `index.html` — main HTML shell, navigation, pages, and script/style includes.
- `style.css` — layout, typography, responsive design, dark “vault” aesthetic.
- `data.js` — product catalog, FAQ items, categories, translations.
- `app.js` — all interactive behavior (routing, filters, cart, wishlist, modals, i18n, structured data, etc.).
- `images/` — local product images (see above).
- `pokeball.svg` — site icon and hero graphic.

### 4. Browser / offline behavior checks

When validating changes:

- Always run via `http://…` (local server) rather than `file:///…`.
- Verify:
  - Home, Shop, Pokémon Cards, Mystery Packs, Wishlist, Cart, Account, and policy pages render correctly.
  - Product cards and popups render images from `images/` without 404s.
  - Wishlist hearts, cart badge, language toggle, theme toggle, and image zoom all behave as expected.
- Optionally disconnect your network and reload:
  - The app should still work (aside from Google Fonts), and product images should load from the local `images/` folder instead of any external CDNs.


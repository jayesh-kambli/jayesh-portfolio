# Jayesh Kambli's portfolio

A static site in plain HTML, CSS and JavaScript. There is no build step. The site is in `public/`.

- `index.html`: page content
- `styles.css`: design
- `app.js`: interview panel, chatbot routing demo and score predictor
- `data.js`: the exported linear regression model

To run it locally: `python -m http.server --directory public`, then open http://localhost:8000.

The Archivo font is used under the SIL Open Font License (`public/assets/OFL.txt`).

Cloudflare Workers deploys it with the settings in `wrangler.jsonc`.

<div align="center">

# Bit & Traço · Portfolio

**Website and portfolio of a web and software developer: design and code by the same person.**

[![Live site](https://img.shields.io/badge/site-live-FF5A1F?style=flat-square)](https://any.bittracos.workers.dev)
![HTML](https://img.shields.io/badge/HTML-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare%20Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)
[![MIT License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

[🇧🇷 Português](README.md) · 🇺🇸 English

**[any.bittracos.workers.dev](https://any.bittracos.workers.dev)**

</div>

![Bit & Traço home page: the headline "O site do seu negócio, do desenho ao ar" (your business website, from sketch to launch) and the Olmira store over the animated background that turns curves into pixels](docs/captura-inicio.png)

## The problem

People hiring a developer want to see real work before they commit: projects they can click through, not just
loose images. At the same time, the portfolio itself has to prove what it promises. A developer's site that is slow,
inaccessible or insecure loses trust before the first conversation. And some clients are outside Brazil, so it has
to work in two languages.

## The solution

A five-page site (Home, Projects, Prices, About me and Contact) with no dependencies that works as both a business card and a showcase:

- **Bilingual (PT/EN):** Portuguese lives in the HTML and English comes from a JavaScript dictionary. The choice is saved in the browser.
- **Light/dark theme** that follows the system setting and does not flash on load.
- **"Design becomes code" animated background:** Figma-style curves with anchor points snap to a grid and turn into pixels. It has a pause button and starts paused for users who asked for reduced motion.
- **Tabbed showcase with 20 projects in two groups (Websites and My own systems)** and screenshot carousels (swipe on mobile, arrows and keyboard on desktop).
- **Live demos** of eleven projects inside the site, under `/demos/`, with a "sample data" banner and kept out of search engines (`noindex`).
- **Contact form** through Formspree, with a honeypot field against spam and messages built with `textContent`.
- **Security:** strict Content Security Policy with no inline scripts or styles, `frame-ancestors` sent as a header, and a separate CSP for each demo.

## Tech stack

| Area | What was used |
|---|---|
| Interface | Semantic HTML, CSS custom properties, vanilla JavaScript (no frameworks) |
| Animation | Canvas 2D (`assets/js/bg.js`) |
| Languages | Custom dictionary (`assets/js/i18n.js`) with `data-i18n` attributes |
| Form | Formspree |
| Hosting | Cloudflare Workers (static assets), headers in `_headers` |
| Tests | Python + Playwright (`tests/e2e.py`) |
| Fonts | TeX Gyre Adventor and Latin Modern Mono, self-hosted |

## Results

- **Live** at [any.bittracos.workers.dev](https://any.bittracos.workers.dev), with 20 projects, 11 working demos and 6 projects published at their own address.
- **Zero runtime dependencies:** the site is served as static files; there is no `npm install`. A short Node script adds the shared header and footer to each page.
- **Automated end-to-end test** covering the animation, pause, theme, languages, contact form (simulated submission and honeypot), 404 page, `_headers`, `robots.txt`, `sitemap.xml`, mobile menu (360 and 390 px), horizontal scroll, contrast and console errors.
- **Accessibility built in from the start:** keyboard navigation for the tabs (arrows, Home, End), full content without JavaScript, respect for reduced motion, and a darker orange (`#C23B00`) in the light theme to reach sufficient contrast.

## Running locally

Nothing to install. Serve the folder:

```bash
python3 -m http.server 8230
# open http://127.0.0.1:8230
```

End-to-end tests:

```bash
python3 -m http.server 8230 &
pip install playwright && python3 -m playwright install chromium
python3 tests/e2e.py
```

## Project structure

```
paginas/              page sources: shared header and footer (_base.html) and each page's content
index.html, projetos/, precos/, sobre/, contato/  generated pages (do not edit by hand)
404.html              error page
_headers              CSP and security headers (Cloudflare)
assets/css/           styles and color variables
assets/js/            theme, languages, animation, tabs, carousel and form
assets/img/cases/     screenshots of each project (1200×750, WebP)
demos/                live versions of the projects (generated, do not edit by hand)
tools/montar-paginas.mjs  builds the pages from paginas/
tools/montar-demos.mjs  copies the projects into demos/ and adds the banner and noindex
tests/e2e.py          end-to-end tests (Playwright)
docs/MANUTENCAO.md    maintenance guide (Portuguese): deploy, form, demos and domain
```

Deployment, form, demo and domain details are in **[docs/MANUTENCAO.md](docs/MANUTENCAO.md)** (in Portuguese).

## License

Code released under the [MIT License](LICENSE). The fonts have their own licenses, in `assets/fonts/LICENSES.txt`.
The Bit & Traço name and brand are not covered by the license.

---

<div align="center">

Made by **Roberto Belchior** · [Bit & Traço](https://any.bittracos.workers.dev) · [Instagram](https://www.instagram.com/bit_tracos/)

</div>

# kieron.xyz

Kieron Harding's personal site: CV, kit, arcade, LEGO, passport and notes. Static site built with [Astro](https://astro.build) and deployed to GitHub Pages by `.github/workflows/deploy.yml`.

## Run it

```sh
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Local server at `http://localhost:4321/` |
| `npm run check` | Type-check Astro and TypeScript |
| `npm test` | Unit tests (Vitest) |
| `npm run build` | Build the site into `dist/` |
| `npm run pdf` | Rebuild the CV PDF (needs `pip install -r requirements.txt`) |

## Where things live

- `data/cv.json` is the single source for the CV page and the PDF. Edit it and push; the deploy rebuilds both.
- `scripts/build_pdf.py` writes `public/assets/Kieron-Harding-CV.pdf` and fails if the CV no longer fits one A4 page. The committed PDF is only for local preview; the deploy always regenerates it.
- The contact email is not in the repo. Copy `.env.example` to `.env` and set `CONTACT_EMAIL` locally; the deploy reads the `CONTACT_EMAIL` Actions secret. The site only reveals it after a click, and the PDF prints it.
- `src/site.ts` lists every section in navigation order.
- `src/styles/tokens.css` holds the colours and typefaces.
- `src/components/PixelIcon.astro` holds the hand-drawn pixel sprites.
- `data/provisional/` is example data for design review and is never presented as real.

## Status

The CV and home page are complete. `/lego` shows example data while the design is reviewed. Kit, arcade, passport and notes are placeholders.

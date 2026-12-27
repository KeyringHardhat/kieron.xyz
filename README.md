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
- The arcade is built from `data/generated/xbox.json`, written by `npm run xbox:sync` (and daily by `.github/workflows/sync-xbox.yml`). It signs in to Xbox Live through the "kieron.xyz Xbox sync" app registration; run `npm run xbox:login` once to sign in locally.
- `data/games-canonical.json` groups editions of the same game. Nothing merges unless it is listed there; `npm run xbox:suggest` lists candidates. `data/games-overrides.json` hides titles and holds ratings and the hall of fame. `data/nintendo.json` is for Switch and Switch 2 games entered by hand, since Nintendo has no official way to export play history. Each entry needs only a name, for example `{ "name": "Mario Kart World", "platform": "Nintendo Switch 2", "hours": 42, "lastPlayed": "2026-12-20" }`; `platform` defaults to Nintendo Switch, and `hours`, `lastPlayed` and `image` are optional. The Nintendo Store app's Play Activity screen shows the totals. To make a Nintendo game an edition of an Xbox one, add its id (a slug of the name) under `nintendo` in the canonical file.
- `data/collection.json` is the LEGO collection. Each `owned` entry is `{ "set": "10497", "status": "built" }` with status `sealed`, `opened`, `in_progress` or `built`, plus optional `quantity`, `purchased` and `built` dates (YYYY-MM-DD), `favourite` and `notes`. `wishlist` entries are `{ "set": "…", "notes": "…" }`. No prices. Names, themes and piece counts come from Rebrickable's public catalogue via `npm run lego:catalogue`, which also runs on GitHub whenever the collection changes.
- `data/provisional/` holds example LEGO sets, shown with a notice only while the collection is empty.

## Status

The CV, home page and arcade are live. `/lego` shows example data. Kit, passport and notes are placeholders.

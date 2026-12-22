# daemon-daycare
Take care of Daemons in your own little nursery and expand your collection!

## Play / build

Open `dist/daemon-daycare.html` in a browser (single self-contained file), or use the GitHub Pages build.

Rebuild from source (needs Python 3 + Pillow). Use a virtualenv: `python3 -I` ignores user-level installs
(`pip install --user`), so Pillow installed that way is not found.

```
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
source .venv/bin/activate
python3 -I tools/art/ui.py && python3 -I tools/art/daycare.py && python3 -I tools/art/animate.py
python3 -I tools/build_prototype.py && python3 -I tools/build_dist.py
```

Art for a new Daemon form lives in `tools/art/<name>.py` (exposing `build(pose)` and `ANIMS`) and is listed in
`tools/art/animate.py`. `python3 -I tools/art/preview_new.py out.png <name> ...` renders a quick contact sheet.
Regenerating with a different Pillow version can change the PNG/GIF bytes without changing a single pixel; if `git diff`
shows every asset modified, that is the encoder, not the art (CI regenerates everything anyway).

## Deployment (GitHub Pages)

Pushing to `main` runs `.github/workflows/pages.yml`, which regenerates the art from the scripts in `tools/`
and publishes `dist/` to GitHub Pages. You can also run it manually from the Actions tab.

One-time setup: repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.


## App (GDD Milestone 1: Vite + React + TypeScript + Phaser 3)

```bash
npm install
npm run dev      # syncs art into public/assets, starts Vite
npm test         # Vitest
npm run lint
npm run build    # type-check + production build into dist-app/
```

Set `VITE_BASE=/daemon-daycare/` when building for a GitHub Pages project site (the workflow does this).
The deployed site serves the app at the root and the playable single-file prototype at `/prototype/`.
The game code lives in `src/game` (Phaser), UI shell in `src/app` (React) and rules in `src/domain` (framework-free).

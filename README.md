# daemon-daycare
Take care of Daemons in your own little nursery and expand your collection!

## Play / build

Open `dist/daemon-daycare.html` in a browser (single self-contained file), or use the GitHub Pages build.

Rebuild from source (needs Python 3 + Pillow):

```
pip install -r requirements.txt
python3 -I tools/art/ui.py && python3 -I tools/art/daycare.py && python3 -I tools/art/animate.py
python3 -I tools/build_prototype.py && python3 -I tools/build_dist.py
```

## Deployment (GitHub Pages)

Pushing to `main` runs `.github/workflows/pages.yml`, which regenerates the art from the scripts in `tools/`
and publishes `dist/` to GitHub Pages. You can also run it manually from the Actions tab.

One-time setup: repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.

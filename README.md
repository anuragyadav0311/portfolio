# Anurag Yadav’s portfolio

A static portfolio for applied machine learning, full-stack projects, and Linux tools. The home page pairs a short silent portrait reel with three case studies and a project index. The résumé page links to the existing Google Drive copy.

## Preview locally

Open `index.html` in a browser. No dependencies or build step are required.

To serve a committed version over HTTP, export the commit to a temporary directory first. This keeps untracked source material outside the server root.

```sh
preview_dir=$(mktemp -d)
git archive HEAD | tar -x -C "$preview_dir"
python -m http.server 8000 --bind 127.0.0.1 --directory "$preview_dir"
```

Open [localhost:8000](http://localhost:8000).

## Site files

- `index.html` contains the portfolio copy, project links, and case studies.
- `style.css` controls the layout and visual design. `script.js` adds reel controls, project dialogs, and an India time display.
- `assets/media/` contains the optimized portrait poster, silent reel, and about photo used by the website.
- `assets/fonts/` contains subsets of the IBM Plex fonts and their license.

The poster is available without JavaScript. The reel has manual playback and shot controls, respects the system’s reduced-motion setting, and pauses offscreen. The project cards link directly to GitHub when JavaScript is disabled.

## GitHub Pages

The static files can be published directly from the repository root. `CNAME` provides the existing custom domain, `anurag-yadav.in`.

# Anurag Yadav’s portfolio

A static portfolio for applied machine learning, full-stack projects, and Linux tools. The home page opens with a Y2K-inspired collage, followed by a photo-led profile with a silent portrait reel, technical stack, education, experience, goals, and three project case studies. The résumé page links to the existing Google Drive copy.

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
- `intro.js` runs a 2.5-second lattice loader, a 1.85-second rippling wave, and a cursor swarm that assembles the hero. Reloading clears the section anchor and restarts the loader at the top. Opening a direct section link still goes to that section. Escape or scrolling skips the sequence. With reduced motion, only a static lattice and timer appear on reload.
- `style.css` defines the Velvet Chocolate Delight palette and scroll-linked visuals. `script.js` adds section reveals, 3D project hover effects, reel controls, project dialogs, and an India time display.
- `sculpture.js` renders the hero’s chrome sculpture in WebGL. It rotates by dragging, with the arrow keys, or with the controls beside it.
- `carousel.js` rotates the technical stack and interests at 12° per second while in view. Autoplay pauses on hover, focus, and drag. Drag and arrow-key navigation remain available with reduced motion.
- `focus-lens.js` adds a 200px magnifier with soft edges and 2.4× zoom to About Me on mouse input. Reduced motion disables the lens.
- `grid-scan.js` draws the perspective grid behind Let’s Talk. The scan runs for 2.4 seconds and rests for 1.6 seconds. Moving the pointer shifts the perspective, and clicking or tapping the background sends out a ripple. It pauses offscreen and stays still with reduced motion.
- `assets/media/` contains the optimized portrait poster, silent reel, about photo, and a generated chrome sculpture used in the hero.
- `assets/fonts/` contains subsets of the IBM Plex fonts and their license.

The poster is available without JavaScript. The four-shot portrait reel pauses on hover and offscreen. Click it or use Enter when focused to control playback. Reduced motion starts the reel paused. The sculpture turns on scroll, and project visuals reveal as they enter the viewport. The project cards link directly to GitHub when JavaScript is disabled.

## Hero artwork

The live sculpture is drawn from a procedural mesh. The [still image](assets/media/chrome-orbit.webp) appears when WebGL is unavailable and was created with built-in image generation from this prompt.

> Use case: stylized-concept. Create one isolated surreal Y2K sculpture for a website hero on a genuinely transparent background. A single continuous, large, beautifully hand-shaped liquid-chrome orbital knot, like a hollow orbital ring with a twisted four-point star crossing through it and a central opening. Sweeping asymmetric 3D shape, reflective polished silver, thin clear glass fins folded into the chrome, refracted cyan, lavender and hot lilac edges, deep indigo reflections, white specular highlights and dark negative spaces. A glossy tactile early-2000s futurist product render, with contemporary editorial restraint. Strong silhouette and mostly hollow center, so it can overlap a corner of a real portrait without covering the face. Square view, entire single object fully in frame with neat tight margins. Clean isolated alpha, no background plate, no floor or shadow on a floor, no text, no typography, no symbols or branding.

## GitHub Pages

The static files can be published directly from the repository root. `CNAME` provides the existing custom domain, `anurag-yadav.in`.

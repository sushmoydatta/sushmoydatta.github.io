# Sushmoy Datta: Portfolio

Portfolio built with React, TypeScript and Tailwind CSS v4. It opens on a small simulated mobile network: switch a site off and the neighbouring sectors turn up to cover the gap.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Edit content

All text lives in `src/data.ts` (it mirrors the Master Profile doc). Change it there and every section updates.
Your photo is `src/assets/portrait.jpg`.

## Structure

| File | What it is |
| --- | --- |
| `src/lib/radio.ts` | The hero's network model: sites, sectors, signal, coverage and the repair steps |
| `src/components/Coverage.tsx` | Draws that model as a signal map (WebGL) and runs the outage and repair |
| `src/components/Hero.tsx` | Name, tagline and the map's controls |
| `src/components/Work.tsx` | Projects, with screenshots of the live demos and the analyser's record-to-cause funnel |
| `src/components/ProjectArt.tsx` | Line drawings for work that has no screenshot |
| `src/components/Sections.tsx` | Nav, About, Experience, Skills, Credentials, Contact |
| `src/components/DisplayMenu.tsx`, `src/settings.tsx` | Night, Day and Blueprint themes, and the Simple layout |
| `src/index.css` | Colour and type tokens. One typeface, Mona Sans, served from this site |

Project screenshots are in `src/assets/work/`. Retake them when a demo changes.

With "reduce motion" on, or in the Simple layout, the map does not play by itself and changes are instant.

## Deploy to GitHub Pages

1. Create a repo named `sushmoydatta.github.io` and push this folder.
2. Run `npm run build` and publish `dist/` (for example with the `peaceiris/actions-gh-pages` action, or Settings → Pages → GitHub Actions → "Static HTML" pointed at `dist`).
3. If you use a different repo name such as `portfolio`, set `base: "/portfolio/"` in `vite.config.ts`.

Netlify or Vercel also work: build command `npm run build`, output folder `dist`.

# Sushmoy Datta: Portfolio

Portfolio built with React, TypeScript and Tailwind CSS v4. It tells a story as you scroll: one illustration keeps zooming out, from an antenna on a wrist to a whole mobile network. A plain section below lists all the work.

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
| `src/story/Story.tsx` | The scroll controller, the captions and the parts visitors can use |
| `src/story/camera.ts` | Where the camera stops for each chapter, and that chapter's colours |
| `src/story/Wrist.tsx`, `Campus.tsx`, `Network.tsx` | One drawing per scene, in SVG |
| `src/components/Plain.tsx` | Contact, and the plain list of projects, experience, skills and education |
| `src/index.css` | Type and layout. Vollkorn for the story, Hanken Grotesk for facts, both served from this site |

Project screenshots are in `src/assets/work/`. Retake them when a demo changes.

With "reduce motion" on, each chapter is a still picture with its text.

## Deploy to GitHub Pages

1. Create a repo named `sushmoydatta.github.io` and push this folder.
2. Run `npm run build` and publish `dist/` (for example with the `peaceiris/actions-gh-pages` action, or Settings → Pages → GitHub Actions → "Static HTML" pointed at `dist`).
3. If you use a different repo name such as `portfolio`, set `base: "/portfolio/"` in `vite.config.ts`.

Netlify or Vercel also work: build command `npm run build`, output folder `dist`.

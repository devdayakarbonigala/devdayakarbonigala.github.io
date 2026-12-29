# Dev Dayakar Bonigala, portfolio

Live at https://devdayakarbonigala.github.io

A single-page portfolio with a WebGL hero: a blocky avatar that follows the cursor, opens a laptop, dusts the Resume and Projects boards, and sneezes.

## How the hero behaves

| Trigger | Response |
|---|---|
| Cursor moves | The head tracks it and the avatar runs towards it |
| Cursor reaches the avatar | The laptop opens |
| Cursor rests on a dusty board | The avatar cleans it, then sneezes |
| No input for 7 seconds | The whole sequence runs by itself, including the glass doors |
| Page scrolls | The glass doors slide shut |
| Reduced motion | A single still frame |
| No WebGL | A static image |

## Stack

React, Vite, Three.js, GSAP ScrollTrigger and Archivo (self-hosted). All models and textures are generated in code.

| File | Contents |
|---|---|
| `src/scene.js` | Lighting, camera, behaviour and poses |
| `src/avatar3d.js` | The avatar |
| `src/dust.js` | Boards, dust and particles |
| `src/set.js` | Street and glass doors |
| `src/data.js` | Text for the timeline, skills and links |

## Run

```bash
npm install
npm run dev
```

Pushing to `main` deploys through GitHub Actions. In the repository settings, Pages must use GitHub Actions as its source.

## AI-assistance disclosure

This site was designed and written with assistance from Claude (Anthropic). I reviewed the content and am responsible for it.

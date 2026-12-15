# Pebble - landing page

Marketing site for Pebble, deployed on Vercel at pebble.sg.
The pages are static HTML/CSS/JS.
There is no server code.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check, then build to dist/
npm run typecheck
```

Requires Node 22 or newer.

## Stack

| | |
|---|---|
| React | 19.2 |
| Vite | 8.2 |
| TypeScript | 7, alongside the original JSX (`allowJs`) |
| Tailwind CSS | 4.3 (via `@tailwindcss/vite` - no `tailwind.config.js`, no PostCSS config) |

Tailwind v4 is CSS-first: the design tokens live in the `@theme` block at the
top of `src/index.css`. Change a colour there and it changes site-wide.

The project follows the shadcn layout: `components.json`, the `@/` alias for `src/`, shared UI in `src/components/ui`, and `cn()` in `src/lib/utils.ts`.
New shadcn components can be added with `npx shadcn@latest add <name>`.

## Colours: the Mint design package

`src/styles/mint/` holds the Mint package as delivered (colour tokens, Tailwind theme, grain gradient and its README).
The site's `brand` and `ink` scales in `src/index.css` are built on those tokens, so existing utilities such as `bg-brand-700` and `text-ink-600` are Mint colours.
The Mint tokens are also available directly, for example `bg-sparrow-paper` or `text-sparrow-ink`, and `.sparrow-mint-bg` gives the gradient with grain.

## How the pages are put together

| Folder | What is in it |
|---|---|
| `src/components/home`, `about` | One file per section, in the order `App.tsx` and `AboutPage.tsx` list them |
| `src/components/product` | The rep ring, the phone and the dashboard, drawn in code |
| `src/components/layout` | Navigation, footer, closing call to action, page shell |
| `src/components/ui` | Shared parts: buttons, chart, segmented control, headline, reveals |
| `src/lib` | The engines: `pose.ts`, `motion.ts`, `curve.ts` |

**Movement engine** (`src/lib/pose.ts`).
It places a body's joints for a given squat depth, then measures the knee, hip and trunk angles back from those points.
The phones, the For patients demo and the Technology section all run on it, including the cues and the rep counter.
Its limits are for demonstration and are not clinical guidance.

**Motion** (`src/lib/motion.ts`).
There is no animation library.
All scroll-linked sections share one listener and one animation frame, read every position before writing any, and write to the DOM without re-rendering React.
Animations stop off screen, and `prefers-reduced-motion` shows each section in its finished state.

**The pebble reveal** (`src/components/ui/iris-scroll.tsx`).
Scrolling cracks the mark open and grows a pebble-shaped window from it.
The scene behind is drawn once, and a canvas in front of it redraws only the pebble-shaped hole, using `src/components/brand/pebble-paths.ts`.
Nothing inside the scene moves until the window is fully open, which is what keeps it smooth on phones.

**The squatting body** (`src/components/home/Technology.tsx`, `src/components/anatomy/rig.ts`).
The same model as the muscle diagram, bent in the shader and driven by scroll.
The joint markers are placed by the same rules that bend the body, and `rig.test.ts` checks the knee against the movement engine.

**The muscle diagram** (`src/components/anatomy`, `src/components/home/Muscles.tsx`).
A three.js scene with 300 or so named muscles that can be hovered, tapped and lit by exercise.
All muscles are one mesh, with a small texture holding how lit each one is, and the fibres are drawn in the shader.
The scene and its model load only when the section is near, and draw only while it is on screen.
The exercises, the muscles they light and the notes about each group are in `exercises.ts`.
Have a physiotherapist check that file.

The model is `public/models/body.bin`, built by `tools/build-anatomy.mjs` from [Human Autonomy](https://github.com/Nirmitee-tech/human-autonomy).
Its data comes from BodyParts3D under CC BY 4.0, which requires the credit in the footer. Do not remove it.

**Phones.**
Below 1024px the page is its own layout, not a squeezed desktop: one idea to a screen, and rows to swipe (`ui/SwipeRow.tsx`) in place of long stacks.
Check changes in real Safari, not only in Chrome at phone size, and at the height Safari leaves visible: about 393 by 660 on an iPhone 17 and 375 by 553 on a small one.
The `short` variant in `index.css` covers a phone on its side.

All people and numbers in the previews are invented sample data in `src/components/product/sample.ts`.
Suggested photography is in `docs/image-prompts.md`.

Run `npm test` for the engine tests (Node 22.18 or newer).

## Before this goes public

- [ ] Confirm the address in `src/config/site.js` is a monitored inbox. Every call to action emails it.
- [ ] Add founder bios, photos and LinkedIn links in the same file.
- [ ] Add privacy and terms pages.

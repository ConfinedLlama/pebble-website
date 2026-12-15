# Pebble - landing page

Marketing site for Pebble, deployed on Vercel at pebble.sg.
The pages are static HTML/CSS/JS.
The only server code is one function, `api/chat.ts`, behind the Pebble helper.

## Run it

```bash
npm install
npm run dev        # pages only, http://localhost:5173 (the helper cannot answer here)
vercel env pull    # once, to get the AI Gateway token into .env.local
vercel dev         # pages plus the helper's API, http://localhost:3000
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
| AI SDK | 7, with `@ai-sdk/react` for the helper |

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
| `src/components/product` | The movement figure, the phone and the dashboard, drawn in code |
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
Scrolling cracks the mark open and grows a pebble-shaped window from it, using a mask made from `src/components/brand/pebble-paths.ts`.

All people and numbers in the previews are invented sample data in `src/components/product/sample.ts`.
Suggested photography is in `docs/image-prompts.md`.

Run `npm test` for the engine tests (Node 22.18 or newer).

## The Pebble helper

The little pebble in the bottom corner (`src/components/helper/`) is a chat helper.
It answers from a fixed set of facts written in `api/chat.ts`, so update those facts when the site's copy changes.
It can call one tool, `goToSection`, which the browser runs to scroll to the part of the site it is talking about.
Conversations are kept in `sessionStorage` for the visit only.

The function calls models through Vercel AI Gateway, authenticated by the deployment's OIDC token, so there is no API key to manage.
Two environment variables, both optional, choose the models:

| Variable | Default | |
|---|---|---|
| `PEBBLE_HELPER_MODEL` | `google/gemini-2.5-flash` | Main model, any AI Gateway model id |
| `PEBBLE_HELPER_FALLBACKS` | `openai/gpt-5-mini` | Comma-separated models tried if the main one fails |

The defaults run on the AI Gateway free tier, which is rate limited (about 5 requests a minute per model).
For real traffic, add AI Gateway credit to the Vercel team and set `PEBBLE_HELPER_MODEL=anthropic/claude-haiku-5.5`.

## Before this goes public

- [ ] Confirm the address in `src/config/site.js` is a monitored inbox. Every call to action emails it.
- [ ] Add founder bios, photos and LinkedIn links in the same file.
- [ ] Add privacy and terms pages.

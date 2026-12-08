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

## The pebble scroll reveal

`src/components/ui/iris-scroll.tsx` is a scroll-driven section: a line of text with the Pebble mark set into it like a word.
Scrolling cracks the mark open along its seam and grows a pebble-shaped window from it until the scene behind fills the screen.
The window is a CSS mask made from the traced silhouette in `src/components/brand/pebble-paths.ts`.
`src/components/sections/PebbleReveal.tsx` uses it on the home page, opening onto the patient's phone.
It respects `prefers-reduced-motion`.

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

## Wiring up the app (the only file you need to touch)

`src/config/site.js` holds every outbound link:

```js
export const links = {
  login:  '#',   // -> dashboard login
  signup: '#',   // -> clinic sign-up
  app:    '#',   // -> dashboard root
  demo:   '#',   // -> demo booking
  ...
}
```

Replace the `#` placeholders and every CTA on the page updates. Nav items,
footer columns and the `founders` array behind the About page's leadership
cards are defined in the same file.

## Brand

The palette in `src/index.css` is sampled from the logo:

| token | hex | where it comes from |
|---|---|---|
| `--color-brand-400` | `#35c6ba` | bright teal of the running figure |
| `--color-brand-700` | `#0c7570` | buttons and links - 5.5:1 on white, passes WCAG AA |
| `--color-brand-800` | `#125f66` | deep teal of the lower infinity loop; the CTA band |
| `--color-ink-800`   | `#2f3e43` | the grey of the "rehab" wordmark |

Logo assets (transparent PNGs, trimmed, retina-sized):

- `src/components/brand/pebble-paths.ts` - the pebble traced to vector paths (logo, filled silhouette)
- `src/components/brand/PebbleMark.tsx` - the mark as an SVG component, used in the header and footer
- `public/favicon.png`, `public/apple-touch-icon.png`

`<Logo />` renders the pebble mark as a vector.

## Structure

```
landing-page/
├── index.html              home page shell (title, meta/OG, font preload)
├── about/index.html        about page shell  ->  /about/
├── vite.config.js          both HTML files are listed as build inputs
├── public/                 favicons (served as-is from the site root)
└── src/
    ├── index.css           Tailwind import + @theme design tokens + base styles
    ├── main.jsx  App.jsx        home page entry + section order
    ├── about.jsx AboutPage.jsx  about page entry + section order
    ├── assets/             logo files (imported, so Vite hashes them)
    ├── config/site.js      links, nav, footer  ← edit this one
    └── components/
        ├── ui/             Button, Section, SectionHeading, Container,
        │                   FeatureCard, FounderCard, Icon, Logo,
        │                   Reveal (scroll animation)
        ├── sections/       shared: NavBar, CTASection, Footer
        │                   home:   Hero, Gap, HowItWorks, ForPatients,
        │                           ForClinics, Technology
        │                   about:  AboutHero, WhyWeExist, Roadmap
        └── mocks/          DashboardMock, PhoneMock - CSS/SVG product
                            illustrations, NOT screenshots
```

Reordering a page = reordering the JSX in `App.jsx` / `AboutPage.jsx`. Adding an
icon = adding one entry to the `paths` object in `ui/Icon.jsx` (no icon library
dependency).

### Adding another page

There is no router - each page is its own HTML entry, which is why `/about/`
survives a hard refresh with no rewrite rule on the host. To add one:

1. `<name>/index.html` - copy `about/index.html`, change the title/meta and
   point the script at `/src/<name>.jsx`
2. `src/<name>.jsx` - copy `src/about.jsx`, render your page component
3. `src/<Name>Page.jsx` - compose it from `components/`
4. add one line to `input` in `vite.config.js`
5. link to it from `config/site.js`

Section anchors in `site.js` are written root-absolute (`/#how-it-works`) so the
shared nav and footer work from every page. Keep new ones that way.

## Before this goes public

- [ ] Replace the `#` placeholders in `src/config/site.js`
- [ ] Fill in the `founders` entry in `src/config/site.js` - the placeholder
      bio renders as literal "TODO:" text on `/about/`
- [ ] Confirm the address in `contact.email` is a monitored inbox (footer + About page)
- [ ] Swap `mocks/DashboardMock.jsx` and `mocks/PhoneMock.jsx` for real product
      screenshots once the dashboard and patient app exist
- [ ] Build the About / Privacy / Terms pages, or delete those footer rows
- [ ] Set the real production URL in the OG tags in `index.html`
- [ ] Delete the now-unused `public/favicon.svg` placeholder
- [ ] **Check the one claim on the page that is about the future, not the
      present:** the third card in `sections/Technology.jsx` says the models are
      trained on movement data recorded and labelled in-house. The `ml/`
      pipeline currently trains on public datasets, so that has to be true
      before the page is published - or reword the card.

The page contains no statistics, testimonials or client logos, invented or
otherwise. Add them only when you have real ones.

## Notes

- No `localStorage`, no analytics, no cookies - nothing to disclose yet. Add a
  banner if you add tracking.
- Animations are gated behind `prefers-reduced-motion` in `index.css`.
- Anchor scrolling accounts for the sticky header via `scroll-padding-top`.

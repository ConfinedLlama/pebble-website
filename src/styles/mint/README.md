# Sparrow Mint - design package

Colours and background only.
No layout, no copy, no components.
Drop these into any repo and build on top.

## Files

| File | What it is |
| --- | --- |
| `colours.css` | The 13 colours as CSS variables. Start here. |
| `colours.json` | The same 13 colours as data, for non-CSS tooling. |
| `tailwind-theme.css` | The same 13 colours as a Tailwind CSS v4 theme. |
| `background.css` | The mint gradient with grain, as one CSS class. |
| `backgrounds/mint-background-landscape-2880x1800.png` | The gradient as an image, for screens. |
| `backgrounds/mint-background-a4-2480x3508.png` | The gradient as an image, A4 at 300 dpi, for print. |
| `palette.html` | Open in a browser to see every colour and its contrast. |

## Colours

| Token | Hex | Use |
| --- | --- | --- |
| `--sparrow-paper` | `#EEF5F1` | Page base, lightest tone |
| `--sparrow-mist` | `#DEEDE6` | Panels, gradient base |
| `--sparrow-mint` | `#AEDAC4` | Highlights, soft fills |
| `--sparrow-seafoam` | `#9ED3C1` | Deepest green, use sparingly |
| `--sparrow-sky` | `#CFE5EA` | Secondary panels |
| `--sparrow-tide` | `#B6D6E0` | Secondary highlights |
| `--sparrow-ink` | `#0E2A24` | Primary text |
| `--sparrow-slate` | `#4A655D` | Secondary text |
| `--sparrow-line` | `#C3DAD0` | Borders, dividers |
| `--sparrow-pine` | `#0F6B57` | Accent: buttons, links |
| `--sparrow-pine-deep` | `#0A4F40` | Accent hover and pressed |
| `--sparrow-on-pine` | `#FFFFFF` | Text on the accent |
| `--sparrow-mark` | `#0B0F0E` | The logo |

The first six are measured from `Sparrow Cover 16 Mint.pdf`.
The other seven are not on the cover.
They were chosen to sit on those six and are open to change.

## Use it

Plain CSS:

```css
@import './colours.css';
@import './background.css';

body {
  background: var(--sparrow-paper);
  color: var(--sparrow-ink);
}
```

```html
<section class="sparrow-mint-bg">...</section>
```

Tailwind CSS v4:

```css
@import 'tailwindcss';
@import './tailwind-theme.css';
```

That gives `bg-sparrow-mint`, `text-sparrow-ink`, `border-sparrow-line` and so on.

Anything else: read `colours.json`.

## Rules that keep it readable

- Body text is Ink.
  It passes contrast on all six background tones (9.1 : 1 at worst, on Seafoam).
- Slate and Pine pass for body text on Paper and Mist only.
  On Mint, Seafoam, Sky and Tide keep them to large text, or use Ink.
- Text on a Pine button is white (6.4 : 1).
- `palette.html` shows the measured ratio for each pairing.

## Background: CSS or image

- `background.css` is the default for the web.
  It ships no image, scales to any size, and its blob sizes are tuned for landscape areas.
  It is a close rebuild of the cover, not a pixel copy, and reads slightly paler.
- The PNGs are the accurate version.
  Their colours were checked against the cover on a 6 by 8 sample grid and match within a few hex steps.
  Use them for print, slides, or anywhere the exact look matters.
  They are 10 MB and 16 MB, so convert to WebP or AVIF before putting one on a web page.
- Elements placed inside `.sparrow-mint-bg` sit above the grain automatically.

## Not checked

- `background.css` was viewed in Chromium only, not Safari or Firefox.
- The PNGs were not test printed.

# Image suggestions

The site works without photos today.
These are the images worth generating next, in the order they would help most.

## What Physitrack does well

Looked at on 16 December 2026: their home page, motion capture, patient app and monitoring pages.
Nothing was copied from them, and their images should not be reused.

| What they show | Why it works | How Pebble should differ |
| --- | --- | --- |
| A real person at home with a tracked skeleton drawn over them | It explains the product in one glance | Same idea, our own people and rooms, Mint light, our own overlay drawn in code |
| A clinician portrait with small data cards floating over it | Puts a face on a dashboard | One calm photo, no card clutter |
| Exercise renders on plain white | Every exercise looks like one set | A cleaner set in soft clay with Mint clothing |
| Overlapping phones and a large dashboard on a coloured panel | Shows the product is real | Already built live in code, no image needed |

## Style to paste at the end of every prompt

> Soft natural window light, calm and uncluttered, muted mint green (#AEDAC4), pale sky blue (#CFE5EA) and warm white palette, deep pine green (#0F6B57) as the only strong accent, shallow depth of field, shot on a 50mm lens, true-to-life skin texture, quiet editorial photography, generous empty space, no text, no logos, no screens with readable content.

Generate people as clearly fictional adults, and never present them as real patients or customers.
Leave skeleton lines out of the prompts: the site can draw those on top, accurately.

## 1. Hero or reveal: the home session

Place: behind the phone in the pebble reveal. Size: 2880 x 1800, landscape.

> A woman in her late fifties doing a bodyweight squat in a bright Singapore apartment living room, seen exactly from the side, full body in frame, arms reaching forward, feet flat, wearing a plain pine green t-shirt and grey leggings. A phone stands propped on a low wooden stool in front of her. She is on the right third, the left half is an empty pale wall.

The exact side view matters: the site's figure is side-on, so the overlay will line up.

## 2. For clinics: the physiotherapist

Place: the opening of the For clinics section. Size: 2400 x 1500, landscape.

> A physiotherapist in his thirties in a plain sage polo shirt, sitting at a light oak desk in a small modern clinic, looking at a laptop with a relaxed, attentive expression. Treatment bed softly out of focus behind him. The laptop screen faces away from the camera. Subject on the left, empty space on the right.

## 3. How it works: hands and phone

Place: the Perform step. Size: 1600 x 2000, portrait.

> Close-up of an older man's hand leaning a phone against a ceramic mug on a wooden floor, a rolled mint green exercise mat just behind, morning light, the phone screen dark and blank.

## 4. Exercise set

Place: a future exercise library. Size: 1200 x 1200 each, same seed and camera for the whole set.

> Minimal 3D render of a featureless, gender-neutral clay figure in soft off-white with a mint green top, performing a [bodyweight squat at the lowest point], exact side view, plain very pale mint background, soft contact shadow, matte material, no face details.

Swap the bracket for: sit to stand halfway up, lying heel slide, standing hamstring curl, single-leg balance, step-up, glute bridge at the top, wall push-up.

## 5. About page: the pebbles

Place: the About page opening. Size: 2880 x 1600, landscape.

> A small balanced stack of three smooth river pebbles in pale sage, seafoam and grey-blue on wet sand at dawn, very shallow depth of field, vast empty pale sky above, still water.

## 6. Team portraits

Use real photos of the founders, not generated ones.
Ask for a head-and-shoulders photo against a plain pale wall, in window light, at least 1000 pixels square.
The About page cuts them to the pebble shape by itself: add them to `founders` in `src/config/site.js`.

## Choosing and preparing

- Reject anything with odd hands, an impossible knee or foot position, or a bent floor line. Physiotherapists will notice a wrong squat before anything else.
- Export as AVIF or WebP at the sizes above, and aim for under 250 KB each.

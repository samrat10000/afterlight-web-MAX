# UI — the new components (U1–U18)
_Live reference: `reference/demos/ui-kit.html` (every component, labelled) and `reference/demos/garage.html` (U1–U8 working in a scene). Never read the demos; this page has every number. All copy sentence case, calm, plain. Fonts Marcellus (names, numbers) + Jost 300/400. Motion: ease `cubic-bezier(.45,0,.2,1)`, fades .6–1.2 s, never springy._

## U.0 Locked-rule note (read with task 17.0)
CLAUDE.md "UI language" says *no boxes/cards for menus*. Plan v2 **keeps that for menus** (Title, Pause, Settings, Atlas lists stay plain text) and UNLOCKS one thing: **glass chips** for HUD widgets that sit over the moving world (U1). Task 17.0 writes that line into CLAUDE.md.

## U.1 Tokens (add to src/ui/ui.css)
`--glass: rgba(22,26,30,.38)` · `--glass-line: rgba(255,255,255,.14)` · `--blur: 8px` · `--r-chip: 14px` · `--stamp: #E38B6B` · `--paper: #F3EDE0` · `--paper-ink: #2B2622`. Existing `--ink --ink-dim --ink-faint --sun --veil --ease` unchanged.

## U.2 Components
| ID | Name | Where / when | Spec |
|---|---|---|---|
| U1 | Glass chip | base for U2–U7 | bg `--glass`, `backdrop-filter: blur(8px)`, 1 px `--glass-line`, radius 14, padding 10–16. No shadow. Text ink. Hover: bg +.2 alpha. |
| U2 | Compass ribbon | top centre, 360 × 30 (46vw on phones) | N/E/S/W in Marcellus 15, NE… in Jost 13, dots between; 40 px per 22.5°; edges fade by mask 22%; centre tick 2 × 7. Markers: wonder = sun diamond, found place = small ring, traveller = dot. Fades to 30% after 12 s of straight driving (CLAUDE.md hint rule). |
| U3 | Speed ring | bottom right, 128 px (96 on phones) | circle `--glass`; 270° track 6 px ink 25%; value arc `--sun-soft #F2C48D`, round caps, full = 80 km/h; number Marcellus 30, unit "km/h" Jost 11. Hidden below 2 m/s for 3 s (fades). Settings: km/h · mph. |
| U4 | Garage strip | Atlas Garage + garage huts (J25) | row of chips 132 × 92, snap-scroll; each: ID (Jost 10, 65%), name (Marcellus 17), kind (Jost 11.5), three 3 px bars: pace (max/20), handling (steer/2.6), room (footprint/9 m²). Selected chip inverts to paper (`--paper` bg, `--paper-ink`). Q / E cycle, Enter drives, camera eases to the new vehicle (no cut). |
| U5 | Radio | top right chip | 26 px record disc spins while playing; title "Radio Hinterland", line = station + song. Stations per region (harbour lo-fi, mountain koto, night rain). R cycles, tap toggles. Volume in Settings. Off by default. |
| U6 | Stamp row | inside the journey card (top left) | one 15 px ring per collectable; filled `--stamp` with soft halo when won; fills with a .8 s ink-spread. |
| U7 | Toast | top centre, 70 px down | one at a time, 2.6 s, glass chip, Jost 14. Copy examples: "Stamp: you drove the Cub" · "Golden hour" · "The driver waves." Never stacks; a new one replaces. |
| U8 | Photo mode v2 | P / camera button | letterbox 9vh, HUD fades, slow orbit; caption auto-written in Marcellus 18: "The {vehicle}, {light}, {place}". Bottom row (plain text, not chips): Filter (Clear · Film · Watercolour · Ink) · Frame (none · Postcard · Polaroid) · Stamp overlay · Save (PNG, 1920 × 1080). Exit with any movement key. Saved shots go to Journal → Postcards. |
| U9 | Pocket map | hold M | 280 px paper disc bottom left, drawn like the Atlas (ink lines, watercolour fills): roads, water, found places, you (sun arrow). North-up, rotates off. Release = fades. |
| U10 | Sky dial | under the journey card | 54 px dial: sun/moon dot on an arc = time of day, season glyph centre (blossom, sun, leaf, flake), weather tick. Tap opens Forecast. |
| U11 | Hold prompt | bottom centre, when stopped near a thing | the ACTIVITIES one-line prompt + 22 px ring that fills while E is held (.8 s). Release early = nothing happens. |
| U12 | Traveller bubble | anchored over the traveller's head in world space | paper card radius 12, tail 10 px, name Marcellus 14, line Jost 15, ≤ 2 lines, letters ease in over .5 s (no typewriter sound). Max 1 on screen. Fades when you drive off > 12 m. |
| U13 | Region arrival | entering a new region or sub-region | big place name Marcellus 44, one line under it Jost 300 16, both fade in 1.2 s, hold 3 s, fade 1.6 s; letterbox only for wonders. |
| U14 | Loading postcard | between regions | a painted postcard of the next place (PAINT postcard), a one-line poem, a 1 px sun-coloured progress line along the bottom. |
| U15 | Settings v2 | Settings screen (plain text list) | adds: Units (km/h · mph) · Radio volume · UI size (90 · 100 · 115%) · Map colours (default · high contrast) · Hold or toggle · Reduce camera sway. |
| U16 | Touch layout | phones | left stick (exists), right: two soft pedals (go / brake) 64 px, a camera chip and a photo chip top right, garage strip scrolls by swipe; all inside safe-area insets. |
| U17 | Cargo slots v2 | while carrying | small chips with the cargo's icon (crate, basket, bale, mail), a gentle wobble when it shifts; replaces text-only CargoHud line. |
| U18 | Scrapbook tabs | Journal | tabs Postcards · Stamps · Sketchbook · Sky · Collections · Letters (ACTIVITIES shared rules), paper pages, pressed-flower corners. |

## U.3 Rules
- Max three HUD widgets visible while driving (journey card, compass, speed ring). Everything else appears on demand.
- H hides all HUD; photo mode hides all HUD; `prefers-reduced-motion` → no disc spin, no bubble letter easing.
- Every widget readable on a 375 px phone; nothing overlaps the touch pedals.
- Multiplayer-ready: U4 shows a small second-seat marker on two-seat vehicles (V14, V7); U12 bubbles can carry a player name later.

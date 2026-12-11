# Hinterland: full inventory of the GitHub repo

Source: github.com/samrat10000/Hinterland- (branch main, one commit: 36e1d88 "Add all Hinterland plans, demos and artifacts").
Taken stock on 11 Dec 2026. Repo size 95 MB, 145 files.

Where things are now:
- `/mnt/project-files/hinterland/repo/` is a full copy of the repo, git history included.
- `/mnt/project-files/hinterland/extracted/` holds the three plan zips unpacked (hinterland-plan, konoha-plan, hinoki-plan), so code and docs can be read without unzipping.

---

## 1. What Hinterland is

Hinterland is a cozy, no-fail 3D exploration game. The main game, a React Three Fiber / three.js app, is **not in this repo**. It lives in your other project folder (the one with `CLAUDE.md`, `src/`, `docs/`, called `assests-main/hinterland-handoff/` in the plan notes). Per the plans, Journeys J1 to J15 (Acts I and II, driving, flying and sailing) are already built there, along with a 91-second trailer v1.

This repo holds everything designed **after** that: plans for the next phases, working reference code for the new models, ten playable HTML demos, blueprint sheets and screenshots. All of it was written as hand-off material for a Claude Code account to port into the main game, one task at a time.

Konoha, your Naruto village, is planned as Phase 17 (Region II, explored on foot). It exists today as a complete **playable standalone demo** (`konoha/konoha.html`). None of its 14 port tasks (17.0 to 17.13) are ticked, so it has not been moved into the main game yet.

---

## 2. Top level

| Path | What it is |
|---|---|
| `INDEX.md` | Index of all 12 items with their claude.ai artifact links. Notes the phase-number clash (Konoha 17.x vs the UI kit's Phase 17). |
| `trailer/trailer-v2-prompt.md` (15 KB) | Paste-ready prompt for a 4K60 trailer v2, with a teardown of trailer v1 (black cards, static camera, quiet audio, shimmer). The video itself is not in the repo. |
| `hinterland-plan/` | Expansion plan v2 (Phases 8 to 18) plus 8 concept demos. |
| `konoha/` | The Naruto village: demo, plan zip, roster, 104 blueprint PNGs. |
| `ninja-village/` | Hinoki, the earlier ninja village with original names. Fallback only. |
| `hinterland-all/` | Everything bundled offline: all 10 artifacts as HTML with a local three.js r128, plus a 32 MB zip of the whole set. |

---

## 3. Konoha: the Naruto village (the day 1 material)

### Files
- `konoha/konoha.html` (583 KB): the playable demo with two modes, **Model Lab** and **Village**. Loads three.js r128 from cdnjs and fonts from Google. The offline copy is `hinterland-all/artifacts/11-konoha-village.html`.
- `konoha/konoha-plan.zip` (30 MB), unpacked in `extracted/konoha-plan/`:
  - `docs/plan/KONOHA.md`: the spec (look rules, toon kit, actions, village layout, player, camera, talk, map, tone).
  - `docs/plan/KONOHA-ROSTER.md`: all 104 models with size, what they wear, actions, jutsu and where they stand.
  - `docs/plan/TASKS-17.md`: 14 port tasks, all unticked.
  - `reference/src/konoha/` (5,672 lines of plain JS on three.js r128):

| File | Lines | What it holds |
|---|---|---|
| `toon.js` | 617 | Toon kit: cel shading, ink outline, loft/tube/ellipse geometry, character builder (18-bone skinned rig, painted face decals) |
| `anim.js` | 155 | About 45 procedural actions plus jutsu FX (rasengan, chidori, clones, smoke, fire, sand) |
| `cast1.js` to `cast4.js` | 117 / 375 / 482 / 707 | 42 characters (Team 7, teachers, Hokage, clans, Sand siblings, villagers) |
| `beasts.js` | 816 | 9 tailed beasts (Kurama up to 80k triangles), summons (Gamabunta, Katsuyu), animals |
| `landmarks.js` | 789 | Hokage Rock, Hokage Building, Great Gate, Ichiraku, Academy, Hospital, Naka Shrine |
| `town.js` | 801 | 35 homes, shops, clan gates and street props |
| `village.js` | 497 | Village runtime: terrain, roads, red wall, colliders, baking, people stations |
| `app.js` | 259 | Model Lab UI and Village HUD |
| `dialog.js` | 57 | Three-line talk dialogue per character |
| `shell.html`, `KIT.md` | | Page shell and the kit's how-to-add-models guide |

  - `reference/screens/`: 9 shots (below) plus `sheets/` with 104 blueprint PNGs.
- `konoha/blueprints/` (104 PNGs, about 27 MB): one blueprint sheet per model, front, side, back and top on a real-scale grid, with a registry card (size, triangle count, palette, actions, jutsu, role in the village).
- `konoha/KONOHA-ROSTER.md`: same roster as in the zip.
- `konoha/how-to-use.md`: how to unzip it into the main project, and the paste-once prompt for the other account.

### What the demo does today
- **Village:** you play Naruto. Walk 5.2, dash 13, double jump, and "chakra climbing" up walls, roofs and the Hokage Rock. Jutsu keys: 1 Rasengan, 2 Shadow Clones, 3 hand signs, 4 wave. E talks to people, with "Show me" buttons that make them perform. Shinobi journal (0/41 met). Map with fast travel. Day, sunset and night, with lantern strings that glow from sunset. Falling leaves. Japanese and English place captions.
- **Layout:** Great Gate in the south, Main Street north to the Hokage Building and the 45 m Hokage Rock, about 270 homes, Ichiraku, market street, Hyuga and Uchiha districts, training ground, Cloud-Watching Hill, and the Valley of the Tailed Beasts outside the east gate.
- **Model Lab:** searchable registry of all 104 models, turntable, ¾/front/side/back/top views, Blueprint and Line-up modes, action buttons per model.
- **Tone:** cozy, no combat, no timers. Jutsu are a joy button.

### Ready-made screenshots (`extracted/konoha-plan/reference/screens/`)
| File | Shows |
|---|---|
| `village-gate.png` | Naruto at the Great Gate, market stalls both sides |
| `village-mainstreet-sunset.png` | Main Street at sunset |
| `village-mainstreet-night.png` | Main Street at night, lanterns lit, "大通り Main Street" caption |
| `village-ichiraku.png`, `village-ichiraku-street.png` | Ichiraku Ramen, caption "Teuchi's broth has simmered since four" |
| `village-aerial.png` | Top-down view of the whole town |
| `village-valley.png` | Valley of the Tailed Beasts |
| `beasts-lineup.png`, `kurama-front.png` | The nine tailed beasts in a row, Kurama close up |

All are 1280×720 or 1400×800, landscape.

---

## 4. Hinoki village (fallback)
- `ninja-village/hinoki-village.html` (179 KB): playable demo of a ninja village with original names that need no licence.
- `ninja-village/hinoki-plan.zip`, unpacked in `extracted/hinoki-plan/`: `NINJA.md` spec, `TASKS-16.md` (14 tasks, unticked), `hinoki.js` and `hinoki-runtime.js`.
- Your own plan says to use it only if Konoha can't ship publicly.

---

## 5. Expansion plan v2 (Phases 8 to 18)
- `hinterland-plan/hinterland-plan.zip`, unpacked in `extracted/hinterland-plan/`:
  - `docs/plan/` (14 files): PLAN, TASKS (97 task blocks, 1 ticked), SOFT, WORLD, REGIONS, MAP, MODELS, JOURNEYS2, SEASONS, ACTIVITIES, VEHICLES, UI, FESTIVAL, FEEL.
  - `reference/src/kit/`: soft.js, nature2.js, japan.js, vehicles2.js, vehicles3.js, festival.js, feel.js (working model code).
- Phases: 8 soft look, 9 big streamed worlds, 10 bigger regions, 11 seasons and sky, 12 Japan kit, 13 activities, 14 Act III (nine Japan-inspired journeys), 15 the J25 finale continent, 16 the garage (12 vehicles), 17 UI kit, 18 Lantern Matsuri.

### Concept demos (`hinterland-plan/demos/`, offline copies in `hinterland-all/artifacts/`)
| Demo | What it shows |
|---|---|
| `softlab.html` (vision page) | Every new soft-look model on a turntable, linking all demos |
| `garage.html` (Harbour Garage) | Drive 12 new vehicles with working suspension |
| `ui-kit.html` | 30 HUD and menu components, including the festival UI |
| `sakura.html` (Sakura Line) | Cherry-blossom railway journey |
| `whales.html` (Whale Sky) | Cloud whales journey |
| `gates.html` (Thousand Gates) | Torii path with tea stops |
| `seasons.html` (Compass of Seasons) | One place through four seasons |
| `matsuri.html` (Lantern Matsuri) | Festival you walk, cycle or drive through |

---

## 6. Day 1 reel: what exists and what's missing

**Ready now**
- A playable Konoha village with a playable Naruto, jutsu, day/sunset/night and captions.
- 9 village and beast screenshots.
- 104 blueprint sheets, ideal for a fast "every model in my village" flick-through.
- The Model Lab's Blueprint and Line-up views.

**Missing**
- No screen recording or video of the village. The reel needs footage captured from the demo running in a browser.
- No reel script, music or edit.
- Screenshots are landscape. A reel is 9:16 portrait, so footage should be captured in a tall window or cropped.
- Konoha is not yet in the main Hinterland game. "Day 1" footage would come from the standalone demo.

**Note from your own plan:** the Konoha files use real Naruto names, faces and places, and KONOHA.md §KN.0 says a public release needs a licence from Shueisha / Studio Pierrot / VIZ, with Hinoki as the fallback.

**Not checked here:** the demo could not be run in this workspace, because its headless browser download is blocked by the network settings. Everything above about the demo comes from its code, spec and the existing screenshots.

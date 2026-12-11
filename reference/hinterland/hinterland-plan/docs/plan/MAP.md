# MAP v2 — what's in docs/plan and the new kit files
_Token rule: TASKS.md lists exactly what each task reads. This page is only for finding things. Never open reference/demos/._

| File | KB | What's in it | Headings to grep |
|---|---|---|---|
| docs/plan/PLAN.md | 5 | vision, acts, unlocks, multiplayer-ready rules, launch bar, token rules | `## 0`…`## 6` |
| docs/plan/TASKS.md | 30 | the queue, Phases 8–18 | `## [ ] 8.1` … |
| docs/plan/SOFT.md | 7 | why models look faceted/lined + the fix, per area | `## S.0`…`## S.7` |
| docs/plan/WORLD.md | 7 | region sizes, chunk streaming, exploration rules, region recipe | `## W.1`…`## W.4` |
| docs/plan/REGIONS.md | 7 | growth plan for the 12 regions + 2 new ones | `## R.valley` … `## R.villages` |
| docs/plan/JOURNEYS2.md | 14 | Act III J16–J24 + finale J25 | `## J16` … `## J25` |
| docs/plan/MODELS.md | 14 | sheets: dims, palette, front/back/side/top | `### V1`, `### N2`, `### S1`, `- **B2` … |
| docs/plan/SEASONS.md | 7 | seasons, 8 light states, weather moments, sky calendar | `## 1`…`## 5` |
| docs/plan/VEHICLES.md | 9 | the garage: realism + cozy rules, runtime contract, V3–V14 sheets, V15–V22 spec | `## G.0`…`## G.3`, `### V7` |
| docs/plan/FEEL.md | 8 | detail, suspension, natural scatter, calm pace (sam's feedback) | `## FL.0`…`## FL.5` |
| docs/plan/FESTIVAL.md | 8 | J26 Lantern Matsuri: map, on-foot mode, stalls, activities, original cast, festival UI FU1–FU12 | `## F.0`…`## F.6` |
| docs/plan/UI.md | 7 | UI kit U1–U18, tokens, the glass-chip unlock | `## U.0`…`## U.3`, rows `U1`… |
| docs/plan/ACTIVITIES.md | 5 | 20 activities + shared UI rules | rows `A1`…`A20` |
| reference/src/kit/soft.js | 12 | soft helpers (weld, rbox, rcyl, pill, blob, cloudCrown, paintSmooth, softMat, sway) | header lists the API |
| reference/src/kit/nature2.js | 11 | N1 cloud pine · N2 sakura · N3 momiji · N4 sugi · N5 bamboo · N6 mochi rocks · N7 ajisai · N8 mossling | `/* ============ N3` |
| reference/src/kit/japan.js | 19 | S1 torii · S2 tōrō · S3 hokora · S4 vending · S5 pole · S6 crossing · S7 jizō · S8 chōchin · S9 yatai · S10 post box · S11 bus shelter · S12 minka · S13 lantern jelly · S14 cloud whale | `/* ============ S9` |
| reference/src/kit/vehicles2.js | 6 | V0 soft wheel · V1 Hako kei truck · V2 local train car | `/* ============ V1` |
| reference/src/kit/vehicles3.js | 38 | body kit (sideBody, cabin, interior, lamps, plates, wheels) + V3 Mame · V4 Pebble · V5 Cub · V6 Ridge · V7 Nest · V8 Mamachari · V9 Tilly · V10 Kissa · V11 Kai · V12 Midget · V13 Woody · V14 Tandem | `/* ============ V9` |
| reference/src/kit/festival.js | 20 | P0 person · P1 crowd · C1 Pon · C2 Kenta · C3 Hoshino family + Daifuku · C4 Kaze Troupe · S20 stalls · L1 fairy lights · Y1 yagura · T1 temple + stage | `/* ============ C1` |
| reference/demos/*.html | — | the user's viewers and playable concept demos (never read) | — |

Dependencies: the new kit files use core.js helpers (`C`, `mixC`, `rng`, `h3`, `n3`, `add`, `glow`, `catenary`) — in TS these are already in src/game/art/kit.ts.

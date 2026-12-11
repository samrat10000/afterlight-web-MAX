# reference/hinterland · Sam's earlier Hinterland + Konoha work (reference base)

The AFTERLIGHT lab (`../../lab/`) is forked from this code (toon kit, rig, actions, model lab, camera director).
Read-only reference: do not build AFTERLIGHT features here. Copied 2026-12-11 from github.com/samrat10000/Hinterland-
and from Duet's working folder. Konoha uses Naruto names and designs: keep it out of AFTERLIGHT.

| Path | What | Open first |
|---|---|---|
| `konoha/` | Konoha village: playable demo, its kit source, plans, roster, 9 screenshots + 104 blueprint sheets | `README-konoha.md`, demo `reference/demos/konoha.html` |
| `konoha/reference/src/konoha/` | Konoha kit: toon.js (renderer, rig), cast1-4, beasts, town, village, landmarks, dialog, anim, app; `KIT.md` = map | `KIT.md` |
| `konoha/docs/plan/` | KONOHA.md (plan), KONOHA-ROSTER.md, TASKS-17.md (14 port tasks, none done) | - |
| `reels/konoha-reel.html` | Konoha Day 1 reel page = konoha.html + Reel mode (R panel, T tour, V 9:16, H clean, C captions) | `reels/REEL-PLAN.md` |
| `reels/hinterland-reel.html` | Hinterland Day 1 reel, original cast (Riku, Genzo, 7 guardians), ~34 s one camera move | - |
| `reels/hinterland-reel-src/` | its sources: head.html + app1..6.js + tail.html, concatenated in order; h.js/check.js = headless camera check | - |
| `hinterland-plan/` | expansion plan (97 tasks, phases 8-18), demos (garage, gates, matsuri, sakura, seasons, softlab, ui-kit, whales), kit | `README-plan-v2.md` |
| `hinoki-plan/` | Hinoki = original-names fallback village (no Naruto names), demo + kit | `README-hinoki.md` |
| `artifacts/` | the 10 published Hinterland pages as HTML (03 vision ... 12 Hinoki), lib/three.min.js; `INDEX.md` lists links | `INDEX.md` |
| `INDEX-everything-so-far.md` | Sam's own index of the Hinterland- repo | - |
| `INVENTORY.md` | Duet's inventory of all of the above | - |
| `trailer-v2-prompt.md` | 4K60 trailer prompt | - |

Not copied (duplicates, would only add size): the zips in Hinterland- (`konoha-plan.zip`, `hinterland-plan.zip`,
`hinoki-plan.zip`, `hinterland-all.zip`; their contents are unpacked here) and `konoha/blueprints/` (same 104 sheets
as `konoha/reference/screens/sheets/`, re-encoded). The main Hinterland game (R3F, J1-J15) was never in that repo.

# Konoha — Phase 17 for Hinterland (Region II, the Hidden Leaf on foot)

## 1. Unzip
Unzip into the Hinterland project folder (the one with `CLAUDE.md`, `src/`, `docs/`). It only **adds** files:
- `docs/plan/KONOHA.md` (the spec), `docs/plan/KONOHA-ROSTER.md` (all 104 models with sizes, actions and what they do in the village) and `docs/plan/TASKS-17.md` (14 tasks; task 17.0 moves them into TASKS.md)
- `reference/src/konoha/*.js`: the toon kit, actions and jutsu FX, 42 characters, 20 creatures, 7 landmarks, 35 town models, the Model Lab and the village runtime. Every block has a banner id (KT, KA, KB, KV) so a task reads only what it needs.
- `reference/screens/sheets/<id>.png`: one blueprint sheet per model (front, side, back, top on a real-scale grid) plus village shots in `reference/screens/`
- `reference/demos/konoha.html`: the playable demo (Model Lab + Village). Open it in a browser; never read it in a task.

Phase 17 replaces Phase 16 (Hinoki). If you already built 16.2 (walking on foot), 17.7 reuses it.

## 2. Paste this to your other Claude account, once
```
I unzipped the Konoha plan into the project. Read docs/plan/KONOHA.md §KN.0 only, then do TASK 17.0 from docs/plan/TASKS-17.md. After that, Phase 17 tasks are in docs/plan/TASKS.md like the rest: every time I say "next", do the first unchecked task: read only the files and banners its READ line names, build, screenshot, tick it, update STATUS.md, and report in the CLAUDE.md DONE format. Never touch git.
```

## 3. What's in Phase 17 (14 tasks)
17.0 install · 17.1 toon kit (cel shading + ink lines) · 17.2 faces + Naruto · 17.3 actions + jutsu FX · 17.4 the cast · 17.5 tailed beasts, summons, animals · 17.6 Model Lab with blueprint view · 17.7 ground, roads, wall, forest + walking · 17.8 landmarks (Hokage Rock, Hokage Building, Great Gate, Ichiraku, Academy) · 17.9 homes, shops, clan places · 17.10 everyone in their place + talking · 17.11 Valley of the Tailed Beasts · 17.12 your jutsu, leaves, lanterns, map · 17.13 polish + performance.

## 4. Names
Real Naruto names, faces and places are used, which is fine for a private fan build. A public release needs a licence from the rights holders (Shueisha / Studio Pierrot / VIZ); without one, KONOHA §KN.0 says how to swap back to the Hinoki originals.

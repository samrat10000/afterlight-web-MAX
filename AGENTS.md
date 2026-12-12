# afterlight-web-MAX · read this first (any AI: Claude, Codex, Gemini, Duet)

Browser (three.js r128) build of AFTERLIGHT, Sam's original animated series: model lab + UI kit now, then the
railway town, then Episode 1 played part by part as 9:16 reels. Separate from `../afterlight/` (the Blender series repo).
Lives in the studio umbrella at `studio/afterlight-web-MAX/` (git submodule). Public repo (Sam chose public, 12-11): github.com/samrat10000/afterlight-web-MAX

## Read order (stop when you have enough)
0. New to the project (fresh Claude, any app)? `docs/NEW-CLAUDE.md` first: repos to clone, how to check and publish, Chrome, voices.
   Voices and ElevenLabs settings (locked): `docs/VOICES.md`.
1. `STATE.md`: where it stands, the Next task, who is working on what. Always.
2. This file's map below. Open source files only for the lines you need.
3. `docs/DECISIONS.md`: Sam's locked rules. Read before changing any look or story detail.
4. `docs/STORY-BIBLE.md` (25 KB, spoilers): only for story, cast, continuity questions. Section 4 = Episode 1.
5. `docs/BUILD-PLAN.md` (15 KB): only when starting a new phase. Section 6 = order of work.

## Map
| Path | What | Size |
|---|---|---|
| `lab/index.html` | UI kit + model lab page. Open in Chrome; loads three r128 + fonts from CDN, then `js/` in order | 19 KB |
| `lab/js/kit.js` | AK0 toon kit: `TK.def(kind,id,meta,build)` registry -> `MODELS`, soft-block materials, loft/tube/rounded box, 18-bone rig | 38 KB |
| `lab/js/anim.js` | AA0 actions: `fn(t,rig) -> {bones,hipY,face,props,fx}` | 19 KB |
| `lab/js/cast.js` | AC0 cast builders (Kagari to blueprint B01, then Mina, Haru, Kade, Nia, Sugi, crowd kit) | 27 KB |
| `lab/js/vehicles.js` | AV0 hatchback (normal/crushed/repair/REDLINE), cockpit, train, rift carriage | 22 KB |
| `lab/js/creatures.js` | the Collector (boss) + yellow slit eyes | 9 KB |
| `lab/js/props.js` | AP0 hand props, ledger, guild kit | 21 KB |
| `lab/js/world.js` | AW0 diorama sets + effects (rain, upward rain, rift) | 19 KB |
| `lab/js/catalog.js` | AK9 every model's file card (`rigDef`/`TK.def` calls with num, name, src, status, palette, parts) | 17 KB |
| `lab/js/screens.js` | 19 in-show 2D screens (system plates, phones, CRT news, title cards, rank badges, fuel gauge), HTML/CSS | 22 KB |
| `lab/js/app.js` | AL0 lab UI: views, turnaround/blueprint sheets, finishes, exploded view, states, lights, bloom | 38 KB |
| `showcase/` | 30-second town film: `index.html` loads `js/film.js` (shots, lightning, fire) then the town scripts from `../city/js/` | 48 KB |
| `reference/hinterland/` | Sam's earlier Hinterland + Konoha work, the code base the lab forks from. Read-only reference; its README maps it | 38 MB |
| `docs/ARTIFACTS.md` | published pages (links) and how to republish | small |
| `docs/LOG.md` | dated one-line history, newest first | small |

Add a model: builder in the matching js file (returns a THREE.Group in metres, base at y=0), then one `TK.def`/`rigDef`
line in `catalog.js` with `status: "art"` (from Sam's sheets) or `"bible"` (from text only = proposal).

## Reference art for AFTERLIGHT (NOT in this repo, too big)
- Every AFTERLIGHT image (sheets, blueprints, Ep1 references, site images): github.com/samrat10000/ASSESTS-MAX,
  checked out here as the `assets/` git submodule (tracks its main; characters/ creatures/ props/ sets/ vehicles/ episodes/ site/ wip/).
  Code only: plain `git clone` (assets/ stays empty, skips 1.4 GB). With the art: `git clone --recursive`, or later
  `git submodule update --init assets`. New images are committed and pushed inside assets/ (to ASSESTS-MAX), then
  `git add assets` here moves the pointer.
- Approved sheets, keyframes, `shots.json` (all 51 shots P1-P7): github.com/samrat10000/Hinterland- , folder `afterlight/`
  (`01-EP1-Keyframes-P1-P4/.../shots.json`, `03-EP1-Continuity`, `05-Kagari-Art-and-Head-Studies`, `06-CP01-02-Hatchback`).
- Blender series repo `../afterlight/` has `BIBLE.md` and `assets/REGISTRY.md`. Bible tie-breaker: `docs/STORY-BIBLE.md`.

## Rules for every agent
- Start: `git pull --rebase`. Before you start a task, write your name on the `Working now` line in STATE.md, commit, push.
  Another name there for that area = pick something else or ask Sam.
- Keep commits small, one area each. Message: `<area>: <what changed> (<agent>)`, area = lab|city|episode|docs.
  Example: `lab: Mina gets the STARLIGHT shield action (codex)`.
- End of session: update STATE.md (status + Next) and add one line to docs/LOG.md. Push. Then from the studio root:
  `git add afterlight-web-MAX && git commit -m "afterlight-web-MAX: <what>" && git push` (moves the umbrella pointer).
- Never commit renders, videos or .blend/.glb: they stay on disk (see .gitignore). All PNG/JPG images live in their own repo, github.com/samrat10000/ASSESTS-MAX, reached as the `assets/` submodule (see its README.md). Never add images to this repo itself.
- Quality floor: equal to or better than the approved sheets and the current lab. Never a downgrade.
- Hand-offs between agents go in STATE.md, not only in chat.
- Write `awaiting Sam` in the Next line when the task needs Sam (the studio runner stops on it).

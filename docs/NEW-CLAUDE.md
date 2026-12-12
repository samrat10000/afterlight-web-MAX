# Start here if you are a new Claude (any app: Claude Code, Claude Do It, desktop, web) and know nothing about AFTERLIGHT

Written 2026-12-12 by Claude for a fresh Claude session. Read this page, then `STATE.md`, then do the task Sam gives you.

## 1. What AFTERLIGHT is
Sam's original animated series (vertical 9:16 reels). A railway town where, ever since the sky cracked ten years ago, rifts open and every
kid is tested for a power at thirteen. Kagari Ishida (he/him, the hero) tested blank; his younger sister Mina tested S (STARLIGHT);
their father Haru Ishida drove into the light at Lantern Crossing ten years ago and 204 people never came home.
Story, cast and continuity: `docs/STORY-BIBLE.md`. Sam's locked rules: `docs/DECISIONS.md`. "Sam" in notes is the creator, not a character.

## 2. Repos to clone (all github.com/samrat10000, Sam's account)
| Repo | What it is | Needed for |
|---|---|---|
| **afterlight-web-MAX** (this repo, public) | The browser build: three.js r128 model lab, UI kit, town set, Episode 1 player, the trailer | all web work |
| **ASSESTS-MAX** | Every image and all audio (voices `audio/ep01/vo/`, trailer `audio/ep01/tr/`, effects `audio/ep01/sfx/`). Checked out here as the `assets/` submodule | images, voices, building a publish folder |
| **afterlight** | The Blender series repo: `BIBLE.md` (dialogue rules + voice cast), `episodes/ep01-the-last-train/story/SCRIPT.md` (every line), `assets/REGISTRY.md` | story, script, voice lines |
| **Hinterland-** | Approved sheets, keyframes and `shots.json` (51 shots of Ep1), folder `afterlight/` | matching a shot to Sam's keyframes |
| **studio** | Sam's umbrella repo: every repo above as a git submodule, plus Night Terror / 5 O'CLOCK series and the skills | working inside Sam's PC layout |
| **claude-skills** | Sam's Claude skills (= `~/.claude/skills`) | optional |

Fast start: `git clone --recursive https://github.com/samrat10000/studio` (gets everything), or just this repo plus
`git submodule update --init assets` for the art and audio (1.4 GB). Work branch: `claude/project-thread-7j0jmd`.

## 3. How to see and check the work
- Open pages locally: from the repo root run `python -m http.server 8765 --bind 127.0.0.1`, then open in Chrome:
  `http://127.0.0.1:8765/lab/` (model lab), `/city/` (town), `/episode/` (Episode 1), `/trailer/` (trailer), `/trailer/deer.html` (creature viewer).
- Player keys (episode and trailer): click the stage first, then Space play, Right/Left = ±1 s, `.`/`,` = ±1 frame, shot buttons under the stage.
- Headless check, no browser needed: `ROOT=trailer node tools/episode-check.js <three@0.128.0 npm package dir> 1` (or no ROOT and a part
  number for the episode). Wants 0 errors, plays to the end, every shot subject `in: true`, `occ: null` (else it names what blocks the camera).
- The trailer page takes about 50 s to load (the town builds); a grey frame means it is still busy.

## 4. Published pages (claude.ai artifacts, private to Sam)
Full list with slugs: `docs/ARTIFACTS.md`. The current first post is **AFTERLIGHT · trailer** (36 s),
https://claude.ai/artifact/S3HyykEcRb3ajUav3GkzCV, slug `cac66b78-74b3-4af2-937a-a069fbf63c46`.
Republish: `sh tools/trailer-dist.sh <empty dir>`, then publish the changed files to that slug in patch mode (trailer js goes at `js/`,
not `trailer/js/`). The Episode 1 player: `EP_AUDIO=1 sh tools/episode-dist.sh <dir>`, slug in ARTIFACTS.md.
Only a Claude with the claude.ai artifacts tool on Sam's account can republish; otherwise tell Sam the page needs a refresh.

## 5. Chrome and ElevenLabs
- Browser work uses the **Claude in Chrome** extension in Sam's own Chrome, where Sam is already signed in to ElevenLabs and claude.ai.
  Never type a password, never look for API keys; if a site wants a sign-in, ask Sam to do it.
- Voices are made in ElevenLabs text-to-speech (elevenlabs.io/app/speech-synthesis/text-to-speech): pick the voice under My voices,
  model Eleven v4, set the sliders, paste the line, Generate, download Generation 1. Sam has already authorized generating and downloading.
- **The locked voices and every slider setting: `docs/VOICES.md`.** Method, cutting and wiring: `docs/HANDOFF-VOICES.md`.

## 6. Where each piece of work stands (12-12)
- Lab, UI kit, town set: built and published (STATE.md status list).
- Episode 1: Parts 1-2 voiced and published (`docs/HANDOFF-EPISODE.md`, `docs/HANDOFF-VOICES.md`); Parts 3-7 next.
- Trailer (`trailer/`): 36 s, narrator Sarah naming Haru, Mina and Kagari; Mina's STARLIGHT throw; a skull-faced reindeer on the rails
  with glaring lava eyes; the lookout rift's lava eyeball. How it is built: `docs/HANDOFF-TRAILER.md` (read "Round 7-8" first).

## 7. Sam's working rules (follow without being told)
- Sam wants finished work and short answers. Do the obvious next step yourself; don't stop to ask "go?".
- Look at your own result (screenshot in Chrome or the headless check) before calling it done; fix what looks wrong first.
- Every line of dialogue must sound human, never AI or trailer voice (`../afterlight/BIBLE.md`).
- Never commit images, renders, video, .blend/.glb or secrets to this repo. Images and audio go to ASSESTS-MAX.
- Commits: `<area>: <what> (<agent>)`, area = lab|city|episode|docs. End of session: update `STATE.md` (status + Next) and one line in
  `docs/LOG.md`, push, then move the studio umbrella pointer (`git add afterlight-web-MAX` in studio, commit, push).
- Keep `lab/js/town.js` and `city/js/town.js` identical.

# AFTERLIGHT web: one-page hand-off (12-12)

Read `AGENTS.md`, then `STATE.md`, then this page. Voices and sound: `docs/HANDOFF-VOICES.md`. Kagari is **he/him** (never "Sam" on screen). Sam's locked rules are in
`docs/DECISIONS.md`. Sam wants speed: short replies, finished work, no questions that the repo can answer.

## Where the code is
- Branch `claude/project-thread-7j0jmd` now holds everything: main (home), the episode, the overland cars and hill plan
  (`claude/project-thread-dxhled`), and the showcase film (`claude/project-thread-est5al`). main can fast-forward to it.
- Shared files must stay identical in `lab/js/` and `city/js/`: kit, look, post, anim, props, cast, vehicles, town.
- Checks (headless, no GPU): `node tools/headless.js lab|city|showcase` and `node tools/episode-check.js <built dir>`
  after `sh tools/episode-dist.sh <dir>`. At this merge all four pass with 0 errors (lab: 136 models; episode plays to the end).
- Nobody has looked at any page in a real browser since these changes, and nobody has listened to the audio.

## Areas
| Area | State | Next |
|---|---|---|
| Episode 1 player (`episode/`) | Part 1 done and reviewed ("It looks cool"), P1_S06 restaged as two shots | Parts 1 and 2 published with all voices (12-12), seen in Chrome; Parts 3 to 7 the same way |
| Episode Part 2 | `episode/js/sets2.js` (garage, schoolyard, kiosk, raid chart, pay slip, phone alert) and `episode/js/part2.js` (12 shots, 60 s) written and parse, never run | Steps in `docs/HANDOFF-EPISODE.md`: add both scripts to `episode/index.html`, set Part 2 to 60 s in EP.INFO, run episode-check, fix, publish |
| Voices and sounds | Done 12-12: the published page carries Part 1's voices and effects (own audio/ folder, built with `EP_AUDIO=1 sh tools/episode-dist.sh <dir>` + audio fetched from ASSESTS-MAX audio/ep01); plays on the Play click, Add sound button no longer shown. Narrator not recorded | Someone must listen once. Parts 2+ use K/G/S voice takes already in the build |
| Showcase film (`showcase/`) | Built and published | Sam says it looks bad and needs a real overhaul; ask Sam what to change before touching it |
| Overland cars (lab) | V-05 to V-16 from TREX_HILL on a test page | awaiting Sam's look |
| Hill country | Planned in `docs/HILL-COUNTRY-PLAN.md` (Sam said yes), nothing built | Build in the plan's order |
| Kagari and Mina's home (town) | Done on its test page; story details are proposals Sam hasn't confirmed | awaiting Sam; then onto the main town and lab pages |
| Hatchback | Version 7, Sam: "Car looks right" | none |
| ASSESTS-MAX repo | Images and audio live there (`assets/` submodule) | Sam can set its default branch to main in GitHub settings |

## Pages (private to Sam's claude.ai account; slugs in `docs/ARTIFACTS.md`)
- Episode 1: https://claude.ai/artifact/8QJeUtM5QYTngJTnhu6Sv2
- Lab (current): https://claude.ai/artifact/JiR8r1TXXAaZ3owTePE87r
- Town (current): https://claude.ai/artifact/WygmhjkvTJHAvv4Z74Kv4b
- Town car test: https://claude.ai/artifact/WaysnxVcrKyf1n5ZUDVLtG
- Home test: https://claude.ai/artifact/Et4AQgPArz5QEwvpb6oQ2U
- Overland cars test: https://claude.ai/artifact/NTj7K3pDycY8J9ZZpTSSBp
- The Hill Kit: https://claude.ai/artifact/63acP3M79ZSvRXTqhkXMam
- Showcase film: https://claude.ai/artifact/4M2xGdznBYPuLyDE3za8cR

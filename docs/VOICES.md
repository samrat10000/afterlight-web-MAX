# AFTERLIGHT voices: the locked ElevenLabs settings (every Claude reads this before making a voice)

Sam picked every voice and setting here by ear. Never re-cast a role or change a setting because a tool or metric says so.
Before any line is voiced it must pass the human-dialogue rules in `../afterlight/BIBLE.md` (no AI or trailer voice).

## Cast (locked 2026-12-06, trailer narrator added 2026-12-12)
| Role | ElevenLabs voice | Model | Stability | Similarity | Text style |
|---|---|---|---|---|---|
| Narrator (episodes) | **Bill**, voice_id `pqHfZKP75CvOlQylNhV4`, "test C" | Eleven v4 | **40%** | 75% | `[warm, slow]` tag at the start, `...` for pauses, no whisper tags |
| Narrator (trailer / showcase reels) | **Sarah** (same voice as the anchor) | Eleven v4 | 50% | 75% | `[warm, slow]` + `...` pauses |
| News anchor | Sarah | Eleven v4 | 50% | 75% | plain TV-news read |
| Kagari (the hero, he/him) | Will | Eleven v4 | 50% | 75% | |
| Kade | Eric | Eleven v4 | 50% | 75% | |
| Sugi | Roger | Eleven v4 | 50% | 75% | |

Night Terror's voices (Jack John etc.) are never used in AFTERLIGHT.

## Where a take goes
- Download Generation 1 from ElevenLabs (lands in `Downloads\ElevenLabs_<time>_<voice>_..._v4.mp3`).
- Cut per caption with ffmpeg (`silencedetect` to find pauses), fade in/out, loudness about -16 LUFS (trailer) or mean -22 dB (episode).
- Upload to github.com/samrat10000/ASSESTS-MAX: `audio/ep01/vo/` (episode, files end `_v2.mp3`) or `audio/ep01/tr/` (trailer TN1-TN8).
- Full how-to: `docs/HANDOFF-VOICES.md`.

## Lessons (do not repeat)
- 12-12: `earshot` (the "ear" tool, `studio/_tools/earshot`) scores "speech synthesizer vs male speech". It picked flat Multilingual v2
  reads as "most human" and Sam rejected them ("it is just reading the line"). Use earshot only to catch defects (clicks, cut words),
  never to choose a delivery or a model. Keep the settings above exactly.
- The free ElevenLabs plan blocks Sound Effects and Music downloads; make effects with ffmpeg lavfi instead.
- Each generation costs credits (about 6,000 left on 12-12). Generate one take per line unless Sam asks for options.

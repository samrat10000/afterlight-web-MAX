# Hinterland trailer v2: prompt for your Claude Code account

Copy everything between the two lines below and paste it into Claude Code on the account that has the repo. Notes for you (skills, tools, what I found) are at the bottom and are not part of the prompt.

---8<--- COPY FROM HERE ---8<---

TASK 8.1 — Trailer v2 (4K60 master)
GOAL: A trailer that makes someone stop scrolling and want to park on the ridge: every journey seen, real camera moves, legible titles, a scored soundtrack, rendered at the best quality this machine can produce.

READ: CLAUDE.md §0, §1, §4 (Camera, Time of day, Quality presets, UI language), docs/STATUS.md (Trailer, Camp fireworks), docs/MAP.md, tools/trailer.mjs, tools/play.mjs, the live.director hooks it uses, src/game/journeys/journeys.ts (ids + names), and the journey names/subtitles in reference/ui/screens.html ("All 14 journeys"). Nothing else unless a step needs it.

CONTEXT — what is wrong with trailer v1 (docs/hinterland-trailer.mp4, I measured it):
- 91 s, 1920×1080, 30 fps, H.264 ~11 Mbps, AAC 192k. Pixel format is yuvj420p (full-range JPEG), which means frames went through JPEG screenshots: banding, mushy grass, and colours that shift on some players.
- 20 s of the 91 (22%) is black text cards: 0–5.9, 11.2–14.6, 21.4–24.2, 31.9–34.6, 55.5–60.4. The opening 6 s is black. Momentum dies at every card.
- Only 7 of the 15 journeys appear (The Overlook valley, The Long Way Up, Sky Road, First Snow, The Salt Mirror, Slow Coast, Lake of Islands), plus camp. "Eight ways to travel" is claimed but not all eight vehicles are shown.
- Most shots are a locked or near-static camera. The opening valley shot is reused three times in a row behind the title.
- Journey subtitles under the place names and the tagline under "Hinterland" are tiny, thin and grey: unreadable at 1080p, invisible on a phone.
- Grass and tree edges shimmer and stair-step (SMAA only, MSAA off in headless).
- First Snow dips to near black mid-shot; Sky Road is washed out with no contrast.
- Audio is quiet: −22.1 LUFS integrated (platforms normalise to about −14, so it sounds weak next to anything else).
- What works and must survive: the story copy, the golden-hour valley, the night camp with aurora, sky lanterns and fireworks finale, the Tortoise with string lights. Keep that ending energy.

CODE FACTS (checked against the repo as last pushed, commit "feat: add time lock setting and fireworks feature"; your local copy may be newer, so verify each one):
- tools/trailer.mjs and the live.director camera hooks are not in the pushed repo. If they exist locally, extend them. If not, build the trailer tool on top of tools/play.mjs (puppeteer-core, Chrome at C:/Program Files/Google/Chrome/Application/chrome.exe, already launched with --use-angle=d3d11 --enable-gpu).
- Almost everything already runs on live.clock (advanced in Director.tsx by useFrame dt at priority −60), so stepping dt is the right lever. Known leaks to route through the stepped clock or a seeded RNG for the trailer: src/game/vehicle/decor.ts:42 (scarf sway uses performance.now), src/game/environment/Fireworks.tsx:37 (Math.random, so every show is different: seed it so the draft and the final match and the booms line up), src/game/audio/audio.ts:314 (bird chirp timing uses Math.random), and SkyExtras.tsx:70 (aurora uTime += dt is fine if dt is stepped). Seeds.tsx uses Date.now but won't appear in shots.
- App.tsx Canvas: preserveDrawingBuffer is already true, antialias true, dpr = min(devicePixelRatio, QUALITY[q].pr) × resScale/100. Supersampling = raise that dpr for the trailer only (or set deviceScaleFactor in puppeteer), not a new render path.
- environment/Post.tsx: EffectComposer has multisampling={0}, so MSAA is off even though the Canvas asks for it; SMAA, Bloom, N8AO, ACES tone mapping and Vignette are on. For the trailer try multisampling={4} or {8} on the real GPU, keep SMAA.
- Fonts load from Google Fonts in index.html (Jost 300/400/500, Marcellus). Await document.fonts.ready before the first frame so titles never render in the fallback font.
- Audio lives in src/game/audio/audio.ts and sound.ts on a realtime AudioContext. For a sample-accurate soundtrack, render the score and ambience offline (OfflineAudioContext or Node) from the shot list timings rather than recording the live context.

DO:
1. Shot list first. Write docs/TRAILER.md (under 80 lines): shot number, journey id, time of day, weather, vehicle, camera move, duration, the line of copy over it (if any), the music bar it lands on. Structure, about 95–110 s total:
   1.1 Cold open (0–12 s): no black screen. Fade up from black in under 1 s onto a slow push-in at dawn across grass tips moving in the wind, the valley and Highfall coming into focus behind. First story line appears over the footage.
   1.2 Act one (12–35 s): the valley and The Overlook. Long, slow shots (4–6 s). Remaining story lines play over footage. Title "Hinterland" + tagline over one fresh crane-up reveal of the valley (not a reused frame).
   1.3 Act two montage (35–75 s): all 15 journeys, shots of 2–3 s cut on the beat, each with its place name and subtitle as a caption. Show all eight vehicles at least once, including flight unfold, the boat, the bus, the Snowcat, the winch. Vary weather and light: rain, first snow, fog in the cloud band, golden hour on the salt flat, dragons and balloons where they exist. "No timers. No scores. Nothing to lose." and "Fifteen journeys. Eight ways to travel." go over this footage, not on black.
   1.4 The breath (about 4 s): music drops to near silence; the Rover parked on the ridge at golden hour, nothing moving but grass, clouds and birds. This is the vibe check shot.
   1.5 Act three (75–100 s): "And when the day is done, you make camp." over dusk falling at camp, headlights, string lights, lanterns rising, aurora; then the fireworks show with booms on real burst times, building to the title.
   1.6 End card over the fireworks: "Hinterland", "A cozy game about slowing down.", "Made after hours, to keep a mind quiet. Plays in your browser." Hold 4 s, slow fade to black.
   At most one dip to black in the whole trailer (before Act three). Everything else is a hard cut on the beat or a match cut (horizon line, colour, motion direction); crossfades only between acts.
2. Camera. Extend live.director, do not touch gameplay cameras. Every move is a centripetal Catmull-Rom spline for position and a separate one for look-at, driven by easeInOutCubic or easeInOutSine over the shot, constant speed in the middle. No springs, no overshoot, no shake (except a real landing if a shot needs one). Clamp camera y ≥ height(x,z) + 1.7 along the whole path. Cap rotation at about 20°/s. Vocabulary to use across the shot list: slow push-in, lateral truck with foreground trees for parallax, low tracking shot at wheel height alongside a moving vehicle, crane-up reveal, quarter-speed orbit, top-down drift following the Kettle Peak spiral, flight chase through the cloud sea with the sun low. Vehicle driving in shots uses scripted, deterministic inputs.
3. Time. Render at 60 fps with the game clock stepped exactly 1/60 s per frame. Grep for performance.now, Date.now, clock.getDelta, and requestAnimationFrame timestamps used by any system (water, grass wind, clouds, particles, birds, fireworks, Rapier step, audio scheduling); route them through the stepped clock so nothing jitters at 60. Prove it with one static-camera test shot of water + grass + birds that plays smooth.
4. Image quality. Trailer-only overrides (behind the director/trailer flag, game presets unchanged):
   4.1 Run Chrome on the real GPU, not SwiftShader. Use headed mode or `--headless=new` with `--enable-gpu --ignore-gpu-blocklist --use-angle=d3d11` (Windows) and log the WebGL UNMASKED_RENDERER string at start; stop if it says SwiftShader.
   4.2 Supersample: render the canvas at 2× the output size (or the largest the GPU handles, at least 1.5×) and downscale with Lanczos. Try MSAA now that the GPU is real; keep SMAA too.
   4.3 Ultra preset plus trailer extras: 4096 shadow map (8192 if it holds), max grass, LOD distances pushed out, AO at spec (1.4 / 1.6) if it no longer spikes at this resolution.
   4.4 Optional, only if it looks better on a test shot: motion blur by averaging 4–8 subframes per output frame (180° shutter). Skip it for fireworks if sparks smear.
   4.5 Depth of field (trailer-only postprocessing DepthOfField) on the cold open and the breath shot only, subtle.
   4.6 Fix First Snow exposure dip and Sky Road haze: per-shot exposure / fog override in the shot list.
   4.7 Add a fine static dither or very light grain (amplitude about 1–2 code values) at the end to kill sky banding at dusk.
5. Capture. Never JPEG. Read frames as lossless PNG or raw RGBA and pipe them straight into ffmpeg on stdin (no 100 GB frame folders). Render shot by shot into per-shot master clips so a crash only loses one shot, then assemble.
   5.1 Masters: ProRes 422 HQ (`-c:v prores_ks -profile:v 3 -pix_fmt yuv422p10le`) or FFV1, 3840×2160 at 60 fps. If one 4K frame with 2× supersampling takes so long the full render would exceed about 10 hours, drop to 2560×1440 at 60 fps with 2× supersampling and say so.
   5.2 Delivery file: H.264 High, `-pix_fmt yuv420p -crf 14 -preset slow -tune film -x264-params keyint=120`, `-vf scale=...:flags=lanczos,format=yuv420p` with `-color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709`, `-movflags +faststart`, AAC 320k 48 kHz (or `-c:a alac` in a .mov master). Target at least 60 Mbps for 4K60.
   5.3 Also export a 1080p60 version from the same master for quick sharing.
6. Titles. Rendered in the browser overlay at output resolution, not burned at 1080p and upscaled. Marcellus for "Hinterland" and place names, Jost 300/400 for every other line; ink #F4EFE5, sun accent #E9C47E only for a thin rule under the title; sentence case; no boxes. Sizes as a share of frame height: title about 9%, place names about 3.4%, story lines and subtitles at least 2.2% (Jost 400 for subtitles), all inside 90% title-safe. Legibility comes from a soft veil gradient (rgba(16,22,28,.52) fading to 0) behind the text, not a drop shadow. Text animates in with opacity + 8 px rise over 0.6 s easeInOutCubic, out with opacity only. Copy is exactly the v1 lines and the journey names/subtitles from screens.html. Do not write new copy.
7. Music and sound, rendered offline (OfflineAudioContext or Node), 48 kHz, 24-bit WAV stems: score, ambience, SFX.
   7.1 Score: extend the existing synthesized soundtrack into a real cue with a fixed tempo (about 72–80 BPM) so every cut in the shot list sits on a beat or bar. Sparse piano or plucked tones and a warm pad in the cold open, a gentle pulse entering at Act two, near silence at the breath, a slow swell through camp, resolving on the title. Calm, never epic-trailer drums or braams.
   7.2 Ambience per shot from the game's own synths: wind with altitude, water by proximity, birds, rain, crickets at night, engine under driving shots, the Tortoise horn once if it fits. Crossfade ambience across cuts (about 0.3 s) so cuts do not click.
   7.3 Fireworks booms on real burst times, with a short delay for distance.
   7.4 Mix: duck ambience under story lines. Master with two-pass ffmpeg loudnorm to −14 LUFS integrated, true peak ≤ −1 dBTP.
   7.5 If I later hand you a licensed music file (CC0 or with its licence noted), make the score swappable with `MUSIC=path.wav`, cuts staying on its beats.
8. Pipeline. Extend tools/trailer.mjs; split into at most two extra files (shots and score) only if trailer.mjs gets unreadable. Keep `PREVIEW=1` (one still per shot) and add `DRAFT=1` (720p30, no supersampling, fast). Write outputs to trailer-out/ (masters, delivery, stems, preview contact sheet), not docs/, and tell me if that folder needs adding to .gitignore. Update the Trailer section of docs/STATUS.md.
9. Order of work: shot list → PREVIEW contact sheet → DRAFT render → report and wait for my "go" → final master render → delivery encodes → verification.

KEEP: Never touch git. Smooth, never springy (§1.4). Calm tone (§0 vibe check). Fonts, colours, sentence case and copy from §4 UI language. Game presets, gameplay cameras and journey logic unchanged; everything new is trailer-only. Restraint rule: no new abstractions beyond what the trailer needs.

DONE WHEN:
- `ffprobe` on the delivery file shows 3840×2160 (or 2560×1440, explained), 60/1 fps, yuv420p, bt709, tv range, ≥ 60 Mbps for 4K.
- ffmpeg `ebur128` reports −14 ± 1 LUFS integrated and true peak ≤ −1 dBTP.
- `blackdetect` finds black only in the intended fade-in, the one act dip and the end.
- `mpdecimate` finds no duplicated frames outside intentional holds (proves the clock steps every frame).
- All 15 journeys and all 8 vehicles appear; every caption matches screens.html spelling.
- Contact sheet (one frame every 2 s) in trailer-out/ shows no shimmering grass, no exposure dips, every line readable at phone size.
- `npm run build` passes.

OUT OF SCOPE: gameplay, presets, menus, journey content, new copy, git.

Report in the CLAUDE.md DONE shape. NEEDS EYES: the contact sheet, three stills at full resolution (cold open, montage, fireworks title), and the final file path + size + render time.

---8<--- COPY TO HERE ---8<---

## Notes for you (not part of the prompt)

**Before you paste.** The task asks Claude to stop after the draft and wait for your "go", because the final 4K render can run for hours. Look at the draft and the contact sheet before saying go. If your other account has Plan Mode (Shift+Tab), turn it on first so you approve the shot list before any code changes.

**Skills and tools worth using**
- **ffmpeg** (already in your pipeline) does everything needed: ProRes master, Lanczos downscale, loudnorm, ebur128 checks. Make sure the build has `libx264`, `prores_ks` and `libsvtav1` (`ffmpeg -encoders`).
- **DaVinci Resolve (free)** is optional. If you want to hand-tweak cuts or colour, import the ProRes master plus the WAV stems and you can re-cut without re-rendering the game.
- **Remotion** (React video framework, has `@remotion/three`) is an alternative if you ever want titles and editing in code on top of game footage. You don't need it for this task; your trailer.mjs approach is already the right shape.
- **Music.** The prompt keeps the synthesized score (your CLAUDE.md says synthesized first). If you want a real piano track instead, the YouTube Audio Library and Pixabay Music have free tracks; check each track's licence and give the file to Claude with `MUSIC=`.
- **Make it a skill afterwards.** Once the render works, ask that account: "Save this trailer pipeline as a project skill in .claude/skills/trailer/SKILL.md so a future trailer is one command." Next time you add a journey you just re-run it.
- **Upload settings.** Upload the 4K60 file to YouTube even if most people watch in 1080p: YouTube gives 4K uploads a much higher bitrate codec, so the 1080p stream looks better too.

**What I checked:** frame grids every 2 s, full-res crops, `ffprobe`, `blackdetect` and `ebur128` on /mnt/project-files/hinterland-trailer.mp4. The timings and numbers in the prompt come from those.

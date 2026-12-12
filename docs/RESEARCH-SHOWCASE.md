# The 30-second town film: what the research said, and what the page does with it

Short notes for `showcase/`. Sources at the end.

## How the best reveal trailers are cut
- **Hook in the first 1 to 2 seconds.** On a feed the viewer decides almost at once. Open on the strongest contrast
  you have (a bolt hitting the tower at night), not on a logo or a slow sky. Our shot 1 does this at 0.14 s.
- **Highs and lows.** A trailer that is loud all the way through goes flat. Spike, then breathe, then build:
  storm hook, then quiet dawn, train, dusk, then rain, fire, storm, then the hero beat and title.
- **Show what is unique early, simple to complex.** The tower, the river, the train and the lamps say "this is a
  real town"; the fire and the storm say "something is wrong in it"; the rift at the end is the only thing that is ours alone.
- **One idea per shot, 3 to 4 seconds each**, cut on movement or on a flash (a white frame hides any cut).
- **End on a held frame**: a figure looking at the place, then the name. Leave 1 s of black-ish air for the voice.

## Camera moves that sell a place (drone grammar)
Fly-over, pull-back reveal, pedestal rise (camera rises straight up past a street to the skyline), orbit, push-in,
tilt reveal, low tracking shot beside a moving thing (train, car). Keep every move slow and eased; add a little
handheld noise so it does not feel like a CAD flythrough. The 9:16 reel needs a wider lens (we use 1.38x the fov).

## Making fire and lightning convincing in real time
- **Lightning**: a midpoint-displacement channel (each segment split, middle pushed sideways, about 8 times), with
  branches that thin and die. Draw it as camera-facing ribbons: a hard white core and a wide blue glow, additive.
  Real strokes come in 3 to 5 return strokes tens to hundreds of ms apart, after a fast leader. The flash must light
  the whole world (sky, clouds, fog, water, buildings) for 1 to 3 frames, then decay; that sells it more than the bolt.
- **Sheet lightning**: no bolt, just the cloud lit from inside in one direction. Cheap and adds rhythm.
- **Fire**: flame cards turned to the camera with noise flowing upward and a black-body colour ramp (white-yellow core,
  orange, deep red, smoke); embers as small bright points pushed by wind; smoke sprites lit orange from below; a real
  light that flickers on nearby walls. Keep the light count fixed so shaders never recompile mid-shot.
- **Rain**: wet ground reflections and drops on the lens matter more than the falling streaks.

## Sources
- PC Gamer, how game trailers are made (hook, pacing, highs and lows)
- The Drone U, drone shot types (reveal, pedestal, orbit, fly-over)
- three.js `LightningStrike` example (subdivision, ramification, birth and death times)
- aldis.at, lightning facts (leader, 3 to 5 return strokes, timing)
- dev.to, short-video hooks (the first 2 seconds)

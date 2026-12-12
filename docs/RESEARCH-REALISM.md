# Realism research for Version 6 (Claude, 2026-12-12)

What makes browser 3D read as "a real game" or a high-end anime film, and what we apply in AFTERLIGHT.
Engine stays three.js r128 (DECISIONS.md). Every pass named here ships in r128's `examples/js` (checked in the
npm package: SAOPass, SSAOPass, BokehPass, SMAAPass, SSRPass, Lensflare, Sky, Reflector all exist).
Cost column: D = desktop, P = phone. "Full" and "Lighter" are the two quality settings the town already has.

## 1. Light and colour (biggest win per line of code)
| Do | How | Cost |
|---|---|---|
| Light everything from the sky you see | Render the time-of-day sky (Sky.js style scattering) into a cube, PMREM it, use it as `scene.environment`. Re-bake only when the hour changes. Low res is fine when the env is not the background (three.js Journey, Realistic render). | D low, P low (bake every few seconds, not per frame) |
| Filmic tone map, then grade | ACES filmic + exposure that follows the sun; a final colour-grade pass (lift/gamma/gain, warm highlights, cool shadows). Genshin bakes its tone curve and grade into one lookup table and even re-adds the "orange goes yellow" hue shift artists expect. | D/P low |
| Sun + sky + bounce, not sun + grey ambient | Hemisphere light tinted sky-blue over ground-warm, sun colour from the sun's height. | free |

## 2. Shadows and occlusion (what makes things sit on the ground)
| Do | How | Cost |
|---|---|---|
| Sharp near, cheap far | Genshin runs 8 shadow cascades, updating the near 4 every frame and the far ones in turn. We have one sun map that follows the player; keep it tight on Full, wider and softer on Lighter. | D med |
| Ambient occlusion | Baked per-vertex AO (already in look.js) + screen-space SAO on Full only. Genshin uses half-res HBAO plus baked AO volumes plus capsule AO under characters: the same "bake the big, screen-space the small" split. | SAO: D med, P off |
| Contact shadows under feet and wheels | Soft radial decal under every walker and car. | free |

## 3. Air: fog, haze, god rays
- Exponential height fog (Unreal's model): density falls with height, a start distance keeps the near view clean, and the fog colour turns toward the sun colour when you look at the sun (directional inscattering). This one effect gives depth to every street. Cost: a few shader lines, D/P low.
- Genshin adds a ray-marched god-ray pass on top of voxel fog because the fog alone looked muddy. We fake shafts with a screen-space radial blur from the sun, only when the sun is low and on screen.

## 4. Rain and wet streets (AFTERLIGHT lives in the rain)
From ATI's ToyShop rain talk (Tatarchuk, SIGGRAPH 2006) and the MotoGP road-reflection note:
- No single trick sells rain; viewers notice the missing cue. Layer: streaks at several depths and speeds, splashes on
  the ground, ripples in puddles, drips from eaves, wet darkening, glow halos around lights, misty light falloff.
- Rain is pushed brighter and more opaque than physics (film crews add milk to the water).
- The wet road is not a mirror: long vertical streaks of every bright light, strength broken up by a blotchy mask so it
  reads as puddles and rivulets. MotoGP flipped the already-drawn screen for road reflections instead of drawing the world twice.
- Apply: a screen-space wet pass that smears bright pixels downward on wet ground (cheap streak reflection), puddle mask from
  the existing look.js puddles, ripple rings in puddles, splash sprites, two rain layers, halo around lamps via bloom.

## 5. The anime film look (Animation Obsessive, "Dangerous light"; Genshin; Hi-Fi Rush)
- Glow is built from several blurs at different radii, not one: hot near the source, then a wide soft falloff. UnrealBloomPass already stacks five mips; we tune its radius and feed it only hot pixels.
- Halation: a warm red/orange fringe around the brightest edges (film's red layer). Bloom picks up a faint cyan haze.
- Grain over everything so the glow never looks sterile. Use the effects only on hot sources (lamps, rift light, eyes), never as a general haze.
- Hi-Fi Rush and Genshin: stylised shading still sits on a full modern pipeline (deferred lights, GI, shadow maps). Style is a layer on top of good light, not a replacement for it.
- Guilty Gear Xrd / Arc System Works: limited animation (held poses, fewer drawings) and a posed model per shot. Option for the reels later: step the cast's animation on twos for cutscenes.

## 6. Camera (what sells a shot)
From CreativeBloq "Behind the virtual lens":
- Pick angle of view, not focal length; 40 to 60 degrees horizontal feels natural. Wide and low for drama and scale, long lens to compress streets.
- Foreground objects fill a frame cheaply. Keep verticals straight.
- Film effects add life but overdone they look fake: keep vignette, grain, aberration and shake small.
- Apply: depth of field (BokehPass) in the cinematic cameras only, a little handheld drift, slight chromatic aberration at the frame edge, a letterbox option.

## 7. Free asset libraries (licence read on each library's own page)
| Library | Licence (checked) | Notes |
|---|---|---|
| Poly Haven (polyhaven.com/license) | CC0, no credit needed, redistribution allowed. Site text/renders and the API have separate terms; no scraping. | HDRIs, scanned textures, models |
| ambientCG (docs.ambientcg.com/license) | CC0 1.0, no credit needed, may ship raw files in a game | PBR textures |
| Quaternius | CC0 per GameFromScratch's write-up; not yet read on quaternius.com itself, so not used until checked | low-poly rigged characters, city kits |

How they fit here: the published pages may only load images from their own artifact files, and this repo never holds
images (AGENTS.md). So scanned textures would go into ASSESTS-MAX and be shipped beside the page. Version 6 keeps
surfaces procedural (look.js already draws 22 surface types in the shader) and lights them from the real sky;
scanned CC0 textures are a Version 7 step.

## Sources read
- three.js Journey, Realistic render lesson: https://threejs-journey.com/lessons/realistic-render
- Genshin Impact console pipeline notes: https://nugglet.github.io/posts/2022/12/console_graphics_rendering_pipeline_genshin_impact
- Animation Obsessive, "Dangerous light": https://animationobsessive.substack.com/p/dangerous-light
- MotoGP road reflections, Shawn Hargreaves: https://www.shawnhargreaves.com/blog/motogp-road-reflections.html
- Tatarchuk, ToyShop rain, SIGGRAPH 2006: https://advances.realtimerendering.com/s2006/Tatarchuk-Rain.pdf
- Unreal exponential height fog: https://dev.epicgames.com/documentation/unreal-engine/exponential-height-fog-in-unreal-engine
- Behind the virtual lens: https://www.creativebloq.com/3d/behind-virtual-lens-get-know-your-cg-camera-71412345
- Hi-Fi Rush toon rendering (80.lv): https://80.lv/articles/the-making-of-hi-fi-rush-s-3d-toon-rendering-style
- Kotaku on Guilty Gear / Dragon Ball FighterZ animation: https://kotaku.com/breaking-down-the-animation-of-guilty-gear-and-dragonba-1836849279
- Poly Haven licence: https://www.polyhaven.com/license
- ambientCG licence: https://docs.ambientcg.com/license
- Quaternius (GameFromScratch): https://gamefromscratch.com/quaternius-free-3d-assets/

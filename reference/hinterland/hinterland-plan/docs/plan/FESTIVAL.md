# FESTIVAL — J26 Lantern Matsuri (a festival you can walk through)
_The night J20's bus was heading for. Free-roam, no goal but wandering. Builders: `reference/src/kit/festival.js` (people, cast, stalls, temple, yagura, fairy lights). Playable concept: `reference/demos/matsuri.html` (never read). UI: §F.6 here + `reference/demos/ui-kit.html` "Festival" section._

## F.0 The idea in one breath
A river town's summer festival at blue hour into night. Park the car at the edge, then walk, or take a bicycle, through a street of 60 stalls under fairy lights, up 120 stone steps to a hill temple whose wooden stage wraps all the way round the top, down a bamboo park trail lit with lanterns to a pond, and onto the riverbank for fireworks. Hundreds of people in yukata, kids with goldfish bags, a bon-odori circle round a drum tower, and a cast of original characters you keep bumping into. Cozy, never busy: the crowd always makes room.

## F.1 Map (900 × 700 m, river along the south edge)
| Zone | Size | What's there |
|---|---|---|
| Car park + bike rack (west gate) | 80 × 60 | where vehicles stop; a Mamachari (V8) rental stand; the festival map board |
| Stall street (Omotesandō) | 420 m long, 12 m wide | 60 stalls both sides (F.3), chōchin strings every 6 m, fairy lights criss-crossing overhead |
| Bon-odori plaza | 70 m circle | the yagura drum tower in the middle, dancers circling, taiko, a kakigori queue |
| Shrine hill + temple | hill 46 m high | big torii, 120 stone steps (3 landings with stone lanterns), the hall on top with a wooden **stage you can walk all the way round** (Kiyomizu-style, on tall timber legs over the slope), omikuji stand, bell, the best fireworks view |
| Park trail | 900 m loop | bamboo grove with paper lanterns, fairy lights in the maples, a pond with a red arched bridge and floating lanterns, benches, fireflies |
| Riverbank | 600 m | picnic mats, lantern release point, fireworks barge offshore |
Vehicles may drive the outer ring road and the car park; inside the festival zone they drop to walking pace and the crowd parts (CLAUDE.md feel: smooth). A gentle sign at the gate: "Most people walk from here."

## F.2 Getting around (new: on foot)
- **On foot (new mode):** third-person walker, 1.4 m/s walk, 3.2 m/s jog (hold Shift), camera 4.2 m back, 1.7 m up, same smooth chase rules. Steps and stage are walkable; slopes > 35° are not. Enter/leave any vehicle with **F** within 3 m.
- **Bicycle (V8 Mamachari):** rent at the west gate; fits the stall street, the park trail and the riverbank path; not the temple steps (leave it at the bike rack at the bottom).
- **Any vehicle:** to the car park and along the riverbank road; the Kissa coffee van (V10) can park in the plaza and open its hatch.
- Multiplayer later: every visitor is the same walker rig with a different yukata.

## F.3 Stalls (12 types × 5 = 60; builder `buildStall(type)` on the S9 yatai cart)
takoyaki · taiyaki · yakisoba · kakigori (shave ice, syrup bottles) · ringo-ame (candy apples) · wata-ame (cotton candy bags) · choco-banana · ramune (bottles in an ice tub) · kingyo-sukui (goldfish tub) · shateki (cork-gun shelf of prizes) · wanage (ring toss) · omen (wall of masks). Each: a noren curtain with a hand-painted sign, warm bulb, a vendor (buildPerson), steam or sparkle where it fits.

## F.4 Things to do (no score, no fail)
Goldfish scooping (paper poi tears softly) · cork-gun gallery · ring toss · yo-yo balloon fishing · wear a mask (your walker wears it) · eat (each food adds a page to the Journal's food diary) · join the bon-odori circle (follow the dancer in front: left, right, clap, gently timed, can't fail) · tie a wish to the bamboo (type a tanzaku) · draw an omikuji at the temple · ring the temple bell · release a floating lantern · photo booth with the cast · fireworks at 21:00 game-time from anywhere (best from the temple stage) · festival stamp rally (10 stamps → a paper fan for your cab).

## F.5 The cast (ORIGINAL characters; a warm nod to classic Saturday-morning anime, never a copy)
**Rule (write it into CLAUDE.md in 18.9):** no names, faces, outfits, catchphrases or gadgets from existing franchises. Our cast must stand on its own on a public launch.
| Who | Look | What they do |
|---|---|---|
| **Pon** (helper robot) | round mint-and-cream robot the size of a child, cat-like ears, a paper-lantern antenna that glows, carries a furoshiki bundle of odd inventions | pops up at stalls with a gadget that "helps" (a bubble fan, a pocket umbrella for the sun shower, a lantern drone that follows you for a while) |
| **Kenta** (cheeky kid, 5) | big round head, green dinosaur hoodie, shorts, sticky-plaster on the knee | dances badly at the yagura, steals your takoyaki once, then gives you his best goldfish |
| **The Hoshino family** | Mum Yui (blue yukata, fan), Dad Taro (work shirt, tie in pocket, sleepy), baby Momo in a sling, Daifuku the round brown shiba | lose Kenta every 10 minutes; you help find him (he is always somewhere silly) |
| **The Kaze Troupe** (festival ninja performers) | Raiden (indigo jacket, red scarf, loud), Sora (teal braid, first-aid satchel, calm), Kage (grey cloak, sketchbook, says little) | rooftop performance on the stall street; challenge you to "find the hidden ninja" five times round the festival; at the finale they light the fireworks barge |
| **Grandpa Gen** | old man, folding stool, harmonica | sits at the top of the temple steps; tells you where the best fireworks view is |
| **Kitsune** | small foxes in festival masks | appear only on the park trail, vanish when you look straight at them |
A **character parade** at 20:30: balloon floats of Pon, Daifuku and the Kaze Troupe's paper dragon walk the stall street.

## F.6 Festival UI (task 18.10; drawn in ui-kit.html "Festival")
| ID | Name | Spec |
|---|---|---|
| FU1 | Festival map | a folding paper fan (uchiwa) that opens bottom-left on M: hand-drawn zones, stall icons, a pin where your bike/car is, fireworks time |
| FU2 | Stall board | when stopped at a stall: a wooden menu board with a noren top edge; items in Marcellus; price in festival tokens (no real money, tokens refill daily); Enter buys |
| FU3 | Stamp rally card | wooden card with 10 circles, each a red seal stamp (red ink spread .8 s); completes into a paper fan |
| FU4 | Mode switch | small radial (hold Tab): On foot · Bicycle · Vehicle (greyed if none nearby); icons line-drawn |
| FU5 | Goldfish meter | poi paper ring that thins as you scoop; fish count beside it; tear = "Oh! one more?" |
| FU6 | Cast card | when you meet a character: portrait in a round frame, name, one line, a stamp if first meeting; goes to Journal → People |
| FU7 | Fireworks timetable | top-centre chip counts down the last 10 minutes ("Fireworks in 4 min"); camera button "Watch" eases to the best angle |
| FU8 | Wish tanzaku | a vertical paper strip you type on (max 40 chars), ties onto the bamboo with a soft swing |
| FU9 | Yukata wardrobe | the camp/garage menu gets a wardrobe: 8 yukata patterns, 4 masks, geta or sneakers |
| FU10 | Food diary | eating stamps a watercolour sketch of the food into the Journal |
| FU11 | Bon-odori guide | three soft footprints + hand icons around your walker, lighting in turn; no score |
| FU12 | Lantern release | hold E: the lantern lifts from your hands; your wish shows on it for a moment |

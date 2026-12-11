# SEASONS — four seasons, eight lights, weather moments, the sky calendar
_Extends docs/TIME.md and WEATHER.md; doesn't replace them. All values blend (k = 1.1/s), nothing snaps._

## 1. Seasons (task 11.1)
One module `environment/season.ts`: `season` is a number 0..4 (0 spring, 1 summer, 2 autumn, 3 winter, 4 = spring again) and `seasonState(season, region, x, z)` returns the values below. Journeys fix a season; Wander lets you pick it in the Atlas (unlocked per region after its journey). In J25 the season is a function of position (`atan2` from the ridge: N winter, E spring, S summer, W autumn, blended over 300 m).

| | Spring | Summer | Autumn | Winter |
|---|---|---|---|---|
| Grass base / tip | `#6F8A4A` / `#B8C878` | `#4F6E36` / `#93A85A` | `#8A7F4A` / `#C9B26A` | under snow: `#7A7A62` |
| Broadleaf (N2 crown) | sakura `#F2B8C8`; others fresh `#9DBA62` | deep `#5F8449` | momiji `#D9573B`, ginkgo `#E8C04A`, larch `#D9A441` | bare + snow caps |
| Pines / sugi | +5% lighter tips | base | base, 5% warmer | snow on top surfaces (`patchGround` snow, n.y > .55) |
| Ground cover | wildflowers 4%, violets, dandelions | clover, tall grass, cicada shells | fallen leaves (decal clusters), mushrooms | snow 100% above 0 m; drifts on windward sides |
| Particles | petals (sakura/plum), pollen motes | fireflies (dusk), dragonflies, heat shimmer | falling leaves, red dragonflies, seed fluff | snowflakes, breath + exhaust steam |
| Sky | soft haze, pale blue, low cirrus | tall cumulus, deep blue | very clear, high cirrus, long shadows | crisp, low sun, ice-blue zenith |
| Sounds | warbler, skylark, stream loud (melt) | cicadas (day), frogs (night) | crickets, wind in dry leaves | silence, snow crunch, distant bell |
| Water | high, milky melt | clear, sparkly | dark, leaves floating | edges frozen (ice plates), lakes iced in pass/onsen |
Implementation: build each foliage model in 4 season variants at load (only the active one(s) are instanced); snow cover and grass tint are shader uniforms. Changing season in Wander = a 6 s calm fade (like campfire time skip).

## 2. Eight light states (task 8.6) — extends TIME §1 (tod: 0 dawn … 3 golden … 5 night)
| tod | State | Sky top / horizon | Sun (or moon) colour × intensity, elevation | Hemi sky / ground | Fog | Exposure | Rim (softMat) |
|---|---|---|---|---|---|---|---|
| 0.0 | Dawn | `#4A5F8E` / `#F3B49A` | `#FFB48C` ×1.15, 4° E | `#9DB0D0` / `#5A4A48` | `#E2BBA8` | 1.0 | `#FFC9B0` |
| 1.0 | Morning | `#5C8FD0` / `#E4EEF2` | `#FFF1DA` ×1.8, 25° | `#C4D8EA` / `#5A5444` | `#D6E4EC` | 1.0 | `#FFF4E0` |
| 2.0 | Noon | `#3D79C4` / `#CFE3EE` | `#FFF4E2` ×2.0, 60° | `#BBD3EA` / `#5A5644` | `#C6DAE6` | 1.0 | `#FFFFFF` |
| 2.5 | Afternoon | `#4A7FC0` / `#DDE6E2` | `#FFE9C8` ×1.95, 35° W | `#C8D6E4` / `#64584A` | `#D2DDE0` | 1.02 | `#FFF0D4` |
| 3.0 | Golden | `#5E77A6` / `#F2C18E` | `#FFC27A` ×1.9, 10° W | `#C9D4EA` / `#8A6A58` | `#E9C7A4` | 1.08 | `#FFD9A6` |
| 3.6 | Sunset (magic hour) | `#4B4F86` / `#F59E7A` | `#FF9A62` ×1.3, 1° W | `#B7A6C8` / `#6E4E4A` | `#E8A890` | 1.12 | `#FFB18E` |
| 4.2 | Blue hour | `#24356A` / `#8E8FB8` | moon rising `#B7C4F0` ×.3 | `#5A6AA0` / `#2A2A3C` | `#5C6290` | 1.25 | `#9FB0E8` |
| 5.0 | Night | `#050A18` / `#1B2846` | moon `#A9BCF0` ×.42, 40° | `#34477A` / `#141420` | `#152038` | 1.3 | `#8FA8D8` |
Rules: lamps (TIME §1) follow: off at noon/afternoon, 30% golden, 70% sunset, 100% blue hour + night. Blue hour is the anime hour: windows warm, sky deep blue, first stars. Settings → Time of day gains "Sunset" and "Blue hour" (TIME_LOCK values 3.6, 4.2).

## 3. Weather moments (task 11.3) — added to WEATHER §1's four states
| Moment | When | Look | Sound | Notes |
|---|---|---|---|---|
| **Sun shower** ("fox's wedding") | spring/summer, golden hour, 4% of clear afternoons; scripted in J18 | rain curtain with the sun out, every drop lit, a rainbow at 42° from the anti-sun point | light rain on leaves, no thunder | rain uses existing system with sun intensity unchanged |
| **Cloud sea morning** (unkai) | dawn after a clear night, valleys < 40 m height | fog layer as a flat glowing sea in valleys, peaks above | hush, birds | height fog layer with a soft top (cloud sea material) |
| **Petal storm** | spring, windy, near sakura | 2000-particle petal gusts, petals settle on the vehicle (dirt system tint pink) | wind swell | scripted in J17 |
| **Summer downpour** | summer afternoon, 3% | heavy rain 4 min, steam rising from roads after, cicadas stop then restart | drumming on the roof | ends into the "after-rain" golden light |
| **Hoarfrost** | winter dawn | grass + trees frosted white-blue (shader), breath steam | crisp | melts by morning (tod > 1.2) |
| **First snow** | late autumn → winter transition | big slow flakes, settling over 2 min of game time | soft | J8 and J25 north |
| **Heat shimmer** | salt/dunes noon | refraction band near the horizon (post) | wind | mirages (J11) |
| **Rainbow, double rainbow** | after any rain with the sun out | existing rainbow + a faint second bow, colours reversed | — | |
| **Moonbow** | night after rain, full moon | a pale white rainbow | — | rare (1 in 10 rainy nights) |

## 4. Sky calendar (task 11.4)
A world calendar runs through Wander (1 in-game day = 40 min real, TIME §1; 1 season = 7 days; 1 year = 28 days). Events are pure functions of the day number (shared later in multiplayer).
| Event | When | What |
|---|---|---|
| Meteor shower | autumn, 3 nights | 1 shooting star every ~8 s; WEATHER backlog's "spot 3 = star charm" |
| Aurora | winter, clear nights in the north (pass, J25 N) | curtains (skyextras.js aurora), reflections on ice |
| Whale migration | full-moon nights (every 7th day) | cloud whales cross the cloud sea in every high region; J24's journey |
| Firefly nights | early summer, dusk | fireflies ×3 near water and paddies |
| Red dragonflies | autumn afternoons | swarms over grass, they land on the antenna |
| Swallows / cranes | spring / winter | swallows skim fields; cranes dance in snowy fields (J25 N) |
| Lantern festival | last day of each season | sky lanterns from every village at blue hour |
| Dragon festival | first full moon of the year | dragons + lanterns over every village visited (JOURNEYS2 "Later") |
| Walking island | once a year (day 18) | the island crosses the horizon of every coastal region |
| Hanabi | summer weekends in towns | fireworks shows at 4.6 tod |

## 5. Times of day by place (defaults when the player hasn't locked time)
Valley: morning · Kettle: progress-driven · Forest: night · Coast: afternoon→night · Salt: dawn · Flowers: morning · Act III: per journey · J25: travelers-home-driven (0 → morning, 12 → midnight).

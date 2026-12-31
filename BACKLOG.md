# Bloodwake release backlog

Bloodwake 1.0.0 runs on macOS, Windows and in a WebGL 2 browser. **CLEAR** means the feature exists and has passed the check in that row. The checks below cover one campaign across all platforms.

## Campaign and controls

- [x] **CLEAR** · Blood simulation. 47 tests cover combat, orders, mission outcomes, refits and captain progression. Check and lint pass.
- [x] **CLEAR** · Three linked stages with briefings, supply selection, objectives, losses, victory, reward settlement and route choices. A Standard run with Overdrive won all three stages and retained the victory and 3,618 CR after reload. A separate Standard run lost at the Rift.
- [x] **CLEAR** · Three city contracts, three kaiju, the Helix Combine fleet and mixed attacks. Different approach directions, a quiet entry and telegraphed warp reinforcements. Tested offscreen arrival and scouting clocks.
- [x] **CLEAR** · Independent enemy objectives. City raids, district attacks, quakes and relay sabotage can all cost the player the fight. The raid interrupt test awards points and protects the objective.
- [x] **CLEAR** · Free flight, pursuit, orbit, camera rotation, zoom, mouse pan, recenter and interactive tactical navigation. Flight controls and position changes checked in city and orbit.
- [x] **CLEAR** · Five main batteries, three sub-weapons, ballistic automation, manual heavy fire, pin and release, laser and rail weak points, staggered barrage, bombing, shield and mech orders. Input and critical-hit tests passed.
- [x] **CLEAR** · Six flagship designs, physical turrets, gun alignment, muzzle origins, recoil and blocked fire handling. Inspected the models in the dock and in flight.
- [x] **CLEAR** · Captain skill branches, rank and equipment bonuses, hull growth, upgrades, interchangeable weapon models, repair kits, cutaways, workshop animation and three unlockable wing ships. Confirmed escort fire and persistence.
- [x] **CLEAR** · Four escalating threat tiers gated by clearances and system ranks. Verified rank limits and a commissioned squadron in tier IV.
- [x] **CLEAR** · Crewed dry dock with service effects, rotating and zooming camera, animated cranes and four viewpoints. Tested the service cycle and switching ships.
- [x] **CLEAR** · Eight archive entries connect the pilot, Pacific Guard, Helix, Sounders, relay history, evacuation and final gate. Mission radio uses a dedicated part of the HUD.
- [x] **CLEAR** · Verified three pilot slots, new players, manual saves, five-second autosaves, active shots, free camera, refit recovery, old saves and corrupt-slot isolation in Chromium and WebKit. Transient smoke, sparks and sounds restart after loading.

## Art, scale and sound

- [x] **CLEAR** · Reviewed the official store listing, trailer, development logs and supplied visual references. The ships, characters and story use original designs.
- [x] **CLEAR** · Dark rotating Earth with real surface relief, moving cloud shells, night lights, deployment markers, map scale and live activity in tactical view. Verified zoom, rotation and camera descent.
- [x] **CLEAR** · Eight urban battlefields based on Tokyo, San Francisco, Seoul, Jakarta, Hong Kong, Singapore, Mumbai and Rio. All eight render in Chrome and WebKit, including regional hills, waterways, districts and landmarks. Road geometry and architecture are procedural.
- [x] **CLEAR** · Dense low-rise streets, tall towers, linked retail and housing, public spaces, rail, stadiums, moving traffic, ground batteries, fighters and mechs. Inspected wide city views and close combat.
- [x] **CLEAR** · Anime armor shading, reflected light, cannon flashes, moving ship shadows, depth effects, low cloud, mist, rain, wind and orbital parallax. Checked all three internal rendering caps through 3840 × 2160.
- [x] **CLEAR** · Airship, fighter and creature motion, attacks, stagger, armor loss, breakup, fall, debris and orbital drift. The isolated unit test recorded 53 ground contacts from 53 losses.
- [x] **CLEAR** · Physical projectiles, missile and torpedo steering, 2D ink accents, fire, blast clouds, pressure rings and persistent beam and engine trails. Across 401,899 repeated position checks in three moving-camera tests no previously emitted trail point drifted.
- [x] **CLEAR** · Impact indicators, core-hit feedback, knockback and optional floating damage values. Checked weak-point kills and the saved toggle.
- [x] **CLEAR** · Compact mecha interface, Japanese lettering, status bars, animated hologram schematics, portrait and radio panel. Measured the radio against the navigation controls.
- [x] **CLEAR** · Original music, synthesized battle effects, weather, mute and separate volume controls. Captured stereo gameplay audio and measured the mix for clipping.

## Scope and release

- [x] **CLEAR** · Buildings, trees, elevated routes, bridges and riverboats take damage. Verified collapses, burning and sinking, traffic removal, reset and saved damage in Chrome and WebKit. Road surfaces remain part of the terrain. Cars react in groups on damaged sections.
- [x] **CLEAR** · Live descent from Earth to the selected city. The camera blends a spinning globe into streamed terrain through clouds. The spherical map and battle use separate levels of detail and local collision geometry.
- [x] **CLEAR** · Geographic scale and adapted city scale. Earth uses real coordinates and elevation. Each city compresses a 30 km terrain sample for combat. Compared the walking Titan's height against independent terrain intersections in Hong Kong. Ground batteries and tanks also follow the surface.
- [x] **CLEAR** · Public GitHub project with the MIT license, credits and reproducible build instructions.
- [x] **CLEAR** · The standalone file and all three desktop bundles share the same SHA-256 for Bloodwake.html. Rebuilding from the source archive produced identical bytes. Both balance runs finished with zero timeouts.
- [x] **CLEAR** · Ran fullscreen and combat checks on Apple Silicon locally, Intel Mac through Rosetta and Windows x64 on GitHub Actions. The [GitHub flight checks](https://github.com/time7676/Bloodwake-Isometric/actions/runs/52983125114) also verified that the Intel executable restored a checkpoint and flew from the title screen into a 3D battle with keyboard input.
- [x] **CLEAR** · One game and one release. The Mac archives have ad hoc signatures without Apple notarization. The Windows executable is unsigned. Use arm64 on Apple Silicon. First launch under Rosetta can take several minutes.
- [x] **CLEAR** · README with a first-person introduction, Steam wishlist link, tools and references, three desktop downloads, offline browser download, collaboration contact, four stills and an animated gameplay preview. Verified motion in Chromium and WebKit.
- [x] **CLEAR** · [GitHub release](https://github.com/time7676/Bloodwake-Isometric/releases/tag/v1.0.0) with the complete game, illustrated field guide, gameplay movie, source archive and checksums.

# Bloodwake release backlog

[Game and downloads](README.md) · [Flight manual](GUIDE.md) · [Desktop checks](https://github.com/time7676/bloodwake/actions/workflows/desktop.yml)

## 1.3.1 · Sunda Rift

- [x] **CLEAR** · Reduce early escort pressure and overlapping damage in the first Cadet and Standard Rift. Keep the second phase dangerous, preserve Veteran and higher tiers.
- [x] **CLEAR** · Teach orbit and shield at first contact. Show when to shield, leave the ring or stay outside. Preserve the selected contact across inspection and radio calls.
- [x] **CLEAR** · Add all three Sounders to the illustrated and animated Fleet Bay. Match the flagship registry to the HUD and distinguish permanent escorts, hostile capitals, support, fighters and ground units. Keep Badger’s tracks independent from its turret.
- [x] **CLEAR** · Replay 48 finale scenarios and 12 mid-strike restores. Test scouting and inspection on desktop and touch, plus 30 interactive entries. Keep previous pilot slots compatible.

## 1.3.0 · Fleet command

- [x] **CLEAR** · Give Tetsu, Tsubame and Hōrai distinct movement, attack, reload and 2.5× damage windows. Keep walkers out of orbit.
- [x] **CLEAR** · Launch Halberd or Petrel alongside three existing support options. Keep the active unit, cooldown and pilot preferences through save and load.
- [x] **CLEAR** · Add 27 illustrated entries with live, rotatable 3D inspections. Test deployment, hold, exit and destruction cycles. Verify nine independent support muzzles.
- [x] **CLEAR** · Add inked armor, cel shadows, gun detail, engine light and layered hull markings. Slim and shorten missile wakes.
- [x] **CLEAR** · Add visible-contact cannon cycling, held part tracking, localized breach sound, pressure waves, damage aggregation and remaining district health. Keep manual weapons on the pointer.
- [x] **CLEAR** · Check 82 Blood tests, three new regression suites and the held-lock extension. Keep existing flight and save checks.

## 1.2.3 · Mina’s guard

- [x] **CLEAR** · Earn one guard by recovering all three Lantern Six transmissions. Block a real hull breach and preserve E. Reload before and after the rescue to rule out a duplicate guard.
- [x] **CLEAR** · Compare shield, hull and repair kits before supplies across both routes. Check 384 refit combinations per engine against the actual next mission.
- [x] **CLEAR** · Verify targeting, scouting, marked raids, weapon pressure, saves, controls and both story outcomes. Pass 69 Blood tests. Check ten browser suites apiece in Chrome and Playwright WebKit.
- [x] **CLEAR** · Force a WebGL disconnect during combat and check that both browser engines stop the simulation, preserve the checkpoint and wait for Resume after recovery.
- [x] **CLEAR** · Replay the 63% Tokyo run and twelve impact cases against the final build. Zero flat images in 469 scene samples per engine.
- [x] **CLEAR** · Check the shipped ripple shader at 63% zoom in [native Safari 27.2 on macOS 15](https://github.com/time7676/bloodwake/actions/runs/53003765333). Ten impacts produced zero flat frames across 42 GPU readbacks. This test uses a checkerboard without the full battlefield.
- [ ] **OPEN** · Complete a post-fix full battle replay in native Safari. The original failure reproduced in Safari 27.4. The isolated macOS 15 and 26 runners lost WebGL at startup. See [Safari checks](GUIDE.md#save-and-recovery-checks) for the full replay and the separate shader test.

## 1.2.2 · Precision intercept

- [x] **CLEAR** · Inspect the nearest priority contact without changing aim or moving the flagship. Repeat J to cycle and use H to follow. Verify the raid button on desktop and touch layouts.
- [x] **CLEAR** · Match the gold raid icon to the inbound target, pin it and keep the mark through destruction. Protect the flagship for 2.4 seconds. Keep the existing emergency cooldown, score and stronger protection.
- [x] **CLEAR** · Run 66 Blood tests, compare marked and unmarked campaign runs, test Tokyo and Pacific Arc with mouse clicks, and check help, refit and both endings.

## 1.2.1 · Watch the radar

- [x] **CLEAR** · Reproduce a gray scene with active markers in isolated Mac Safari using the 1.2.0 Pages build. Trace the failure to invalid ripple lifetimes on raid events and ship breakups. Correct the arguments and guard the rendering inputs.
- [x] **CLEAR** · Replay the Tokyo approach, movement and barrage at 63% zoom. Check all three sectors through a raid, interception and both flagship and cruiser destruction. WebKit and Chrome each passed 13 scenarios with zero flat samples out of 469. [Repeat on a Mac](GUIDE.md#save-and-recovery-checks).
- [x] **CLEAR** · Check radar clicks with a rotated camera. Test pan, zoom, camera return, part locks, barrage, quick help and plotted courses. Check the new cockpit in landscape, portrait and critical alerts.
- [x] **CLEAR** · Follow hardpoint fire to contact, keep old trails in place and prevent a second launch flash after resuming. Confirm the optical displacement adds no glow and respects reduced motion.
- [x] **CLEAR** · Chain kills to recharge the railgun. Test the boost thresholds, expiry and cap. Pass 63 Blood tests, legacy slot recovery and both Lantern Six outcomes.

## 1.2.0 · Lantern Six

- [x] **CLEAR** · Zoom from the port to individual stations. Pan away from the ship, rotate around the target and return to tracking. Check city shadows, night highways, clouds and the orbital horizon.
- [x] **CLEAR** · Track the long twin hull, rear exhaust, fighter formation, ground column and evacuation ferries in the same view.
- [x] **CLEAR** · Follow white aim rings into a red lock. Select a head, arm, engine or gun array. Check the localized outline, hit and loss of the corresponding attack or ability.
- [x] **CLEAR** · Follow a shot from a turning hardpoint. Compare tracer arcs, missile wakes and the heavy beam. Move the ship and watch the old trajectory remain behind.
- [x] **CLEAR** · Check optical pressure, smoke layers, flames, fragments, ground scars and glowing crater edges. Pixel tests check for spill, tint and residual refraction in Chrome and WebKit.
- [x] **CLEAR** · Compare wing patrol, focus and resupply. Check repair and jamming feedback. At HQ use Hardpoints to open a weapon blueprint from the mounted station.
- [x] **CLEAR** · Select a contract and inspect the faction mark, target, location and optional rescue objective before launch. Use the [player story](GUIDE.md#player-story) to follow the three transmissions.
- [x] **CLEAR** · Complete both endings, carry earned repair kits through refits and resume older 1.0 and 1.1 pilots. The Blood suite passed 60 tests. See [flight checks](GUIDE.md#save-and-recovery-checks) for repeatable browser tests.

## 1.1.0 · What to try

| Area | Player check |
| --- | --- |
| Approach | Steer through the quiet approach or use Enter to skip. Keep an eye on the edge of the screen for the first contact. |
| Target selection | Hover and fire at the head, either arm, engines or gun array. Check the lock, hit flash and disabled part. Use L to release. |
| Ground and air | Look for the road column during a kaiju attack. In orbit, check for three classes of aircraft and a cruiser braking out of warp. |
| First launch | Select **Start game → Launch mission** and follow the tutorial. Use **Mission setup** to choose a different city, opponent or supply package. |
| Getting back into battle | Pause and choose **Save & return**. Select **Load game** and the pilot marked **Resume**. Try **Retry** after a defeat. |
| Radio and introductions | Listen for Lt. Kurose’s Japanese calls and read the English captions. Check the voice and tutorial settings. Skip a boss introduction by clicking or pressing Enter, Space or Esc. |
| Damage control | Watch **District damage** separately from hull. Interrupt a district strike with a railgun. Press **K** to spend a kit for up to 165 hull or **V** to pause and repair a station. |
| First watch | Compare Cadet and Standard with Veteran. Look for a later first wave, fewer simultaneous attackers and faster shield recovery on the first two difficulties. |
| Permanent upgrades | Open **Upgrades** before a run. Train Fortification, reinforce the hull and upgrade the cannon. Check the projected stats and local save. Open **Full shipyard** for other choices. |
| Field refits | After city defense, choose a free module and a route. Check the hull preview and recommended choices. Save and resume the refit, then continue to Pacific Arc. |
| City and orbit | Look for painted cloud banks, wind, blast smoke and different weapon trails. Fly past the orbital dock, stations and debris at sunrise. Check target visibility against both backgrounds. |

### 1.1.0 checks completed during development

- [x] **CLEAR** Verified a moving, steerable approach with the boss offscreen at launch. First contact appeared after about six seconds. The introduction paused the simulation.
- [x] **CLEAR** Clicked the head and engines in Chrome and WebKit. Rail hits disabled only the marked part. Blood tests covered independent arm breaks and torpedoes retaining their original target.
- [x] **CLEAR** Checked the cyan lock, gold hit flash, barrel glow, blast debris and reduced-motion behavior. Watched smoke follow a broken part. Checked recoil across 544 frames in Chrome and WebKit and sampled 72 frames for exposed edges.
- [x] **CLEAR** Restricted walking units to cities. Checked the three orbital aircraft, a thruster-equipped mech, streaks on warp arrival and cosmetic tanks on roads.

- [x] **CLEAR** Chrome and WebKit resumed a 1.0.0 Standard battle in 1.1.0. Ship, city damage, camera and shots survived the update and a second save and reload.
- [x] **CLEAR** Chrome and WebKit preserved all three pilots, the current refit and the route into orbit. The simulation snapshot stayed frozen during the Ash Titan introduction.
- [x] **CLEAR** All 58 Blood tests passed, including opening-wave timing, escort limits, shield recovery, route repairs and required warp arrivals.
- [x] **CLEAR** In the integrated build, Chrome followed **Start game → Upgrades → Full shipyard**, returned to Earth, launched from the briefing and resumed the saved battle from **Load game**. The pilot kept all three starter upgrades.
- [x] **CLEAR** Chrome and WebKit both disabled the tutorial and voice, skipped the opening contact and tested a damaged Vanguard. With 800 of 1,100 hull, **K** restored 165 and the on-screen repair button restored the remaining 135. Pressing **K** at full hull kept the last kit.
- [x] **CLEAR** Chrome and WebKit both ran the city battle effects test through 198 rendered frames without browser or shader errors. Compared matched frames for muzzle flashes, projectiles, rail impacts, smoke and clouds.
- [x] **CLEAR** In isolated Chrome and WebKit tests, the guided upgrade screen spent the starter point and 600 CR, showed the shortfall for the next purchase and retained the ranks after reload. A funded test pilot completed the remaining 49 upgrades. The shipyard damage and hull estimates matched after purchase.

## 1.0.0 · Original release checks

The checks below describe the [original release](https://github.com/time7676/bloodwake/releases/tag/v1.0.0). **CLEAR** records a feature and its test result for that version.

### Campaign and controls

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

### Art, scale and sound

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

### Scope and release

- [x] **CLEAR** · Buildings, trees, elevated routes, bridges and riverboats take damage. Verified collapses, burning and sinking, traffic removal, reset and saved damage in Chrome and WebKit. Road surfaces remain part of the terrain. Cars react in groups on damaged sections.
- [x] **CLEAR** · Live descent from Earth to the selected city. The camera blends a spinning globe into streamed terrain through clouds. The spherical map and battle use separate levels of detail and local collision geometry.
- [x] **CLEAR** · Geographic scale and adapted city scale. Earth uses real coordinates and elevation. Each city compresses a 30 km terrain sample for combat. Compared the walking Titan's height against independent terrain intersections in Hong Kong. Ground batteries and tanks also follow the surface.
- [x] **CLEAR** · Public GitHub project with the MIT license, credits and reproducible build instructions.
- [x] **CLEAR** · The standalone file and all three desktop bundles share the same SHA-256 for Bloodwake.html. Rebuilding from the source archive produced identical bytes. Both balance runs finished with zero timeouts.
- [x] **CLEAR** · Ran fullscreen and combat checks on Apple Silicon locally, Intel Mac through Rosetta and Windows x64 on GitHub Actions. The [GitHub flight checks](https://github.com/time7676/bloodwake/actions/workflows/desktop.yml) also verified that the Intel executable restored a checkpoint and flew from the title screen into a 3D battle with keyboard input.
- [x] **CLEAR** · One game and one release. The Mac archives have ad hoc signatures without Apple notarization. The Windows executable is unsigned. Use arm64 on Apple Silicon. First launch under Rosetta can take several minutes.
- [x] **CLEAR** · README with a first-person introduction, Steam wishlist link, tools and references, three desktop downloads, offline browser download, collaboration contact, four stills and an animated gameplay preview. Verified motion in Chromium and WebKit.
- [x] **CLEAR** · [GitHub release](https://github.com/time7676/bloodwake/releases/tag/v1.0.0) with the complete game, illustrated field guide, gameplay movie, source archive and checksums.

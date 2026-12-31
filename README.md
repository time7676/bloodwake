# Bloodwake

![A railgun strike over the evacuation corridor](docs/battle.jpg)

**Created with the help of Codex.** I built this experimental game in under eight hours to see how far I could take [Blood](https://blood-lang.org/) from a first idea to a playable campaign. Blood runs the battle simulation, enemy decisions and progression. The same compiled game runs on Mac, Windows and the web.

A big shout-out to [Dreadnought Tartarus](https://store.steampowered.com/app/4175180/DREADNOUGHT_TARTARUS/) for the inspiration and to the people building the Blood programming language. I hope you enjoy flying these ships.

[Download the game](https://github.com/time7676/Bloodwake-Isometric/releases/latest) · [Release backlog and checks](BACKLOG.md) · [MIT license](LICENSE)

## First launch

- **macOS** — Choose arm64 for Apple Silicon or x64 for Intel. Extract the ZIP and open Bloodwake.app. Launching the Intel app through Rosetta can take several minutes. These builds are signed locally and have no Apple notarization.
- **Windows x64** — Extract the entire ZIP and run Bloodwake.exe inside the Bloodwake folder. Keep the DLLs and resource folders together. The executable is unsigned.
- **Browser** — Download [Bloodwake.html](https://github.com/time7676/Bloodwake-Isometric/releases/latest/download/Bloodwake.html) and open it locally. It contains the same game as the desktop packages. If your system blocks an unverified executable, the HTML runs without installing software.

![The eight-port command globe](docs/earth.jpg)

Command a flying dreadnought in an original single-player campaign. Protect one of eight cities, escort the last ferries through low orbit and close the Sunda Rift. Spend your earnings on the flagship and its escorts, then fly again against stronger waves.

## Play offline

Open **Bloodwake.html** in a desktop browser with WebGL 2 and hardware acceleration enabled. The soundtrack, fonts and artwork are included. Click or press Enter to start audio. **Settings** has separate music and effects levels, cinematic motion, damage numbers and difficulty. Choose Cadet, Standard or Veteran before launch. Difficulty stays fixed during the campaign.

1. Open **Shipyard → Captain skills**. Spend your free first point. Fortification gives you 55 more hull. Return to the shipyard to choose your flagship, power routing and mech.
2. Choose **Start campaign**. Drag Earth to rotate it and scroll to zoom. Start at mission 1 for the full campaign, or jump to mission 2 or 3. Keys **1–3** select missions here. For a first flight, try **JP** and **First watch**.
3. Open **Mission briefing**. Choose **Kaiju**, keep Ash Titan selected and take **Overdrive** for a charged railgun. Every briefing offers one free supply package.
4. Launch. Fly with **WASD**. Press **1** and click the incoming target to lock your cannon. Press **2** and click the target again for guided missiles. Save **5** for a district warning. Aim at the Titan and fire before the countdown ends.

**Fleet archive** on the main menu contains eight files covering your service record, factions, timeline, threats and mission logs. Select a location on its chart to read the matching file. During missions, Lt. Kurose sends short on-screen radio messages about raids, warp arrivals, attacks and the evacuation.

Enter advances through start, briefing and launch. Press Enter during descent to skip the zoom. The scouting period lasts **up to 12 seconds** and leaves the mission clock stopped. Press Enter, fire or close on the patrol to engage early. You can launch a mech while scouting, but its deployment timer starts immediately.

## Controls

| Input | Action |
| --- | --- |
| WASD or arrow keys | Fly relative to the camera. Steering cancels a plotted course or automatic orbit. |
| Shift + left drag, middle drag, or move the pointer to an edge | Pan independently of the ship. Watch the PAN indicator, coordinates and speed. |
| H | Return to ship follow. |
| Z / X or right drag | Rotate the combat camera. |
| Wheel or + / − | Zoom the battlefield. On Earth, use the wheel or on-screen buttons. |
| 0 or 360° | Reset the battlefield camera. |
| 1 / 2 / 3 / 4 / 5 | Select cannon, missiles, torpedoes, arc or railgun. Click to fire. |
| Left click or hold | Fire at the pointer. Click an enemy within range to mark it. Hold to fire again as the selected weapon reloads. |
| L | Release the marked contact. |
| Space | Aim first. Tap for a staggered volley of ready weapons at that point. Hold and move the pointer to direct subsequent launches. |
| T | Toggle automatic cannon fire. If Gun lock is active, T releases it and turns automatic fire off. Weapons 2–5 require your aim. |
| Q | Cycle automatic Gatling, automatic flak and manual laser. Hold fire over a contact to use the laser. |
| E | Refill the shield, clear incoming shots and block damage for 2.4 seconds. |
| R | Launch the equipped mech for 12 seconds. |
| B, then click | Mark a five-bomb run. Press B again or Esc to cancel before committing. |
| V | Pause for damage control. Choose a numbered station or subsystem and spend a kit. Press V again to return. |
| C | Pursue or circle an active boss. |
| G | Open the live tactical map at quarter speed. Click the grid to plot a course. Press G again to return. Combat continues on the map. |
| Esc or P | Pause, resume or go back. Esc first cancels an armed strike or queued barrage. |
| M / F | Toggle sound or fullscreen. |

### Targets and weak points

**Mark a contact.** Hover over an enemy to see its name and health. RANGE means you need to move closer. Click to fire and pin it. The cyan LOCK brackets follow your target. A mark made with gun **1** also keeps that cannon firing after you let go. Use **L** to clear the mark, or fire at another contact to change targets. With automatic fire enabled by **T**, the cannon can find another target on its own.

**Hit the core.** Move the pointer onto the orange diamond. When it turns yellow and reads CORE, select **5** and click the diamond, or cycle **Q** to Laser and hold fire there. The railgun tracks a marked core through its charge. A gray diamond means the critical bonus is cooling down. Watch the moving armor and reactor shutters on Helix warships, then use the diamond to line up the shot.

| Target | Laser core bonus | Railgun core bonus |
| --- | --- | --- |
| Scouts, marauders and gunships | Lethal | Lethal |
| Helix cruiser | 25% of maximum health | Lethal |
| Sounders, Red Crown and Devourer | 4.4% of maximum health | 12.5% of maximum health |

Critical damage adds to the regular hit. After a boss critical, the bonus needs 3.6 seconds to recover. After a cruiser critical it needs 0.65 seconds. **Settings → Damage numbers → Off** hides floating values and CORE HIT text while keeping hit flashes and targeting brackets.

**Aiming.** Cannon rounds fly a ballistic arc. Lead a moving target. Missiles and torpedoes track only a contact you designate at launch. Aim at empty space and they fly to the marked point. Arc needs a direct target to chain to up to six nearby enemies. The railgun charges for 0.65 seconds, then pierces along the firing line. Aim through several enemies for a stronger opening.

**Firing arcs.** Turrets turn before firing. If your hull blocks the shot, click another point to retarget or maneuver to expose a battery. A fully blocked cannon or railgun order eventually cancels and refunds the unused shot. A barrage fires in sequence. Switch weapons or click to take direct control.

**Touch.** Landscape works best. Drag on the left to move and hold on the right to aim. Tap a weapon and then its target. For a volley, tap Full barrage and then mark the strike point. Use the labeled buttons for camera, repairs and tactical orders.

## Missions and contracts

Before deploying, select mission **1** on Earth and choose a **Defense zone**. The eight zones share the evacuation objective. Each uses a regional layout, landmarks, signs and approach directions.

| Code | City | Code | City |
| --- | --- | --- | --- |
| JP | Tokyo Bay | HK | Hong Kong |
| US | San Francisco | SG | Singapore |
| KR | Seoul | IN | Mumbai |
| ID | Jakarta | BR | Rio de Janeiro |

Losing the hull ends the mission. An intact flagship can still lose the city or miss a deadline. Watch the objective panel. The following limits apply after scouting.

| Mission limit | Cadet | Standard | Veteran |
| --- | ---: | ---: | ---: |
| City falls at this many lost buildings | 540 | 420 | 340 |
| Pacific Arc clearance time after the 40-second defense | 36 s | 26 s | 18 s |
| Sunda Rift breach deadline from engagement | 210 s | 180 s | 150 s |

**City defense.** Keep building losses below 220 and clear the mission for a 200 CR bonus. Footsteps, strikes, heavy impacts and your own bombs can level buildings. Operational ground batteries intercept inbound fire. Allied fighters and ground crews support your attack.

| Contract | Objective |
| --- | --- |
| Kaiju | Destroy your chosen Sounder. Interrupt a district strike with a railgun hit. Move away from a quake. |
| Helix fleet | Sink the Helix Combine flagship Red Crown. Watch its turrets and evade marked strikes. |
| Crossfire | Defeat the selected Sounder and the incoming Helix cruiser. Track their health separately. |

For **Kaiju** and **Crossfire**, click the creature name in the briefing to cycle through three Sounders. **Ash Titan** mixes direct attacks, district strikes and quakes. **Rimeback** walks more slowly and hits a wider area with quakes. **Sickle Maw** moves fastest and repeatedly targets districts. A railgun hit anywhere on a Sounder interrupts a charging district strike. Move outside the quake ring or shield before impact.

**Interceptions.** Follow Kurose’s warning to the marked bomber or raider. Once in position, it needs four seconds to finish the attack. Shoot it down in time for **350 extra points**. A city bomber can destroy a block. In orbit and at the Rift, raiders can jam the relay for six seconds, stopping fighter and escort fire. Your mech can still attack. Watch for walking mechs among the Marauders.

**Pacific Arc.** Hold for 40 seconds, then destroy all survivors before the clearance window closes. Use flak against tight formations. Stations and wreckage help you judge movement. The Convoy route restores up to 500 hull before the last fight. Siege draws extra attackers and grants 25% more ship damage in the final mission.

**Sunda Rift.** Survive the opening wave and destroy the Devourer before the Rift breaches. The Siege route also brings a Helix escort. Leave marked strike zones or shield before impact. The Devourer attacks faster below half health.

**Reinforcements.** Watch the approach indicators for incoming formations. Some cruisers warp in after a **2.5-second warning**. The gate stays fixed once marked. Move clear and aim at the arrival point.

**Refits.** Each intermission offers one free module for the rest of the run. A module can only be installed once. Hull and system damage carry between missions. A refit restores up to 220 hull, or up to 500 before the Rift on the Convoy route. Choose a supply package again at each briefing.

| Refit | Effect for the rest of this run |
| --- | --- |
| Hot barrels | 25% more ship weapon damage. |
| Bulwark | 250 more hull, 160 more shield capacity and 4% more ship size. |
| Swarm bay | A base salvo of 18 missiles every 6 seconds instead of 12 every 8 seconds. |
| Escort wing | Two extra fighters cover the flanks. |

## Grades and captain progression

Each mission pays one credit per 32 points and one XP per 60 points earned in that mission, rounded down. Intermediate clears pay another 250 CR. Victory pays another 600 CR. The city bonus and the speed bonuses below also count on a successful clear.

| Mission | Bonus goal | Elite goal |
| --- | --- | --- |
| City defense | Fewer than 220 buildings lost, +200 CR | Fewer than 110 lost |
| Pacific Arc | Clear within 12 seconds after defense, +3,200 points | Clear within 7 seconds |
| Sunda Rift | Seal within 105 seconds, +3,200 points | Seal within 85 seconds |

- **S** requires the elite goal and at least 85% hull. Earn 100 extra XP.
- **A** requires the bonus goal and at least 60% hull. Earn 50 extra XP.
- **B** requires either the bonus goal or at least 60% hull. Other clears receive **C**.

### Captain skills

Every 500 XP raises the captain by one level, up to level 30. Start with one skill point and gain another per level through level 12. In **Shipyard → Captain skills**, spend one point per node, working down any branch. Rank III grants both the regular increase and the branch bonus. Skills apply across the fleet. Refund all points for free before launch.

| Branch | Per rank | Extra at rank III |
| --- | --- | --- |
| Gunnery | +4% weapon power | Crossfire adds 4% plus 1% per Sub guns rank. |
| Fortification | +55 hull | Bulkhead adds 60 hull plus 20 per Hull rank. |
| Field control | +25 shield | Aegis adds 35 shield plus 8 per Allies rank. |
| Helm | +4% thrust | Vector adds 5% thrust, doubled on Vanguard and Vesper. |

### Threat tiers

Win the Rift fight to earn clearance for the next tier. Buy the required system ranks in the shipyard, then choose an unlocked tier on Earth before starting a run. This choice stacks with the difficulty in Settings. Higher tiers bring tougher enemies, more frequent waves and heavier incoming damage. The extra credits apply to the mission payout. XP uses the same rules at every tier.

| Tier | Clearance required | Hull rank | Allies rank | Credit bonus |
| --- | --- | ---: | ---: | ---: |
| I · First watch | None | 0 | 0 | 0% |
| II · Breach II | Win I | 1 | 0 | +25% |
| III · Breach III | Win II | 3 | 1 | +50% |
| IV · Last light | Win III | 5 | 2 | +75% |

## Shipyard and engineering

![Vanguard entering the maintenance dock](docs/dock.jpg)

Drag the ship on the main menu to rotate it. Open **Shipyard → HQ dock** or select the ship picture to enter the crewed hangar. Drag to orbit 360° and change the viewing angle. Scroll to zoom or use the Hull, Crew, Engines and Bow presets. Buy a new ship or equip one you own. On your equipped ship, **Repair** restores all damaged stations at one credit per missing point. When everything is healthy, **Run check** plays the 3.5-second inspection.

Choose **Line fleet** for the first three ships or **Specialists** for the last three. Compare live stats in the shipyard. These base values exclude captain skills, power routing and equipment. Specialty weapon bonuses multiply the ship damage bonus.

| Ship | Level | Cost | Hull | Shield | Thrust | Specialty |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Vanguard | 1 | Starter | 1,100 | 200 | 100% | Balanced speed and firepower |
| Ironclad | 1 | 1,800 CR | 1,420 | 200 | 79% | 19% more ship weapon damage and reduced recoil |
| Skylance | 1 | 2,400 CR | 880 | 255 | 122% | 80% more allied damage and 18-second mech cooldown |
| Vesper | 3 | 3,150 CR | 1,020 | 275 | 132% | 7.5% more ship weapon damage, 28% more rail damage and 32% shorter rail recharge |
| Citadel | 5 | 4,250 CR | 1,810 | 320 | 72% | 15% more ship weapon damage, 22% more cannon damage, 15% shorter cannon reload and reduced recoil |
| Eidolon | 7 | 5,400 CR | 1,210 | 310 | 106% | 2.15× allied damage and 15-second mech cooldown |

### Escorts

**Shipyard → Escorts** commissions permanent support ships. Meet both the captain level and Hull rank requirement. Every commissioned ship joins the formation automatically. All three can fly together and take turns firing. These base effects scale with Allies rank, fighter bay condition, Command routing and carrier bonuses.

| Escort | Level | Hull rank | Cost | Base effect |
| --- | ---: | ---: | ---: | --- |
| Shrike · Patrol frigate | 2 | 1 | 1,000 CR | Prioritizes raiders. Deals 106 damage per burst. |
| Lumen · Shield tender | 4 | 2 | 1,850 CR | Restores 24 shield and deals 32 damage per pulse against a target. |
| Maul · Siege destroyer | 6 | 3 | 2,700 CR | Deals 228 damage to a target and nearby enemies. |

### Mechs, power and armory

- **Mech bay** offers Raptor for rapid single-target fire, Bastion for area damage and Kestrel for 9 shield restored per hit.
- **Power routing** gives one bonus. Gunnery adds 10% gun damage, Barrier adds 135 shield capacity and Command adds 45% allied damage.
- **System blueprints** open eight stations. Inspect rotates the selected hull or component. Cutaway shows its location, condition and stats. Drag the schematic or focus it and use the left and right arrows.
- **Fleet upgrades** have five ranks per system, costing 300, 520, 740, 960 and 1,180 CR. Check the next-rank preview before spending credits. Upgrades, installed weapon models and station condition carry across hulls. Buying a model unlocks it for that station. Reinstalling an owned model is free.
- **Hull** adds 115 hull per rank and increases the size of the flagship and its collision area. Each rank adds 5% of the original length. At Hull 5 the ship is 25% longer. Main weapons gain 16% damage per rank, Allies gain 18% and Sub guns gain 15%.
- **Weapon comparisons** show gains in green and tradeoffs in orange against the fitted model. Watch the parts move into place during installation, upgrades and service. Turn off Cinematic motion in Settings to skip the animation.
- **Matching models** add 5% gun damage for each extra main weapon using the same nonstandard model. Three total main weapon ranks and at least 75% condition on all five grant another 8% at launch.

| Model | Cost per station | Effect |
| --- | --- | --- |
| Standard | Free | Base damage and reload time. |
| Siege | 240 CR | 35% more damage, 20% longer reload. |
| Rapid | 240 CR | 14% less damage, 25% shorter reload. |
| Ion | 360 CR | Area burst for 18% of damage and 4 shield restored per enemy hit. Reload takes 15% longer. |

**Damage control.** A shield breach can damage a station near the hit. At zero condition a station still deals half damage. Each mission starts with three kits. A kit restores one station to full or repairs up to 165 hull. After a mission, the shipyard stores at least 40% condition per station. Select a damaged blueprint and choose **Service to 100%**. Service costs one credit per missing point.

**Mission supplies.** Shield Reserve adds 150 shield capacity and starts fully charged. Repair Kit adds a fourth kit. Overdrive starts with full rail charge and speeds main weapon reloads by 30% for the first 20 seconds.

## Saves and limits

Open **Save slots** on the title screen. The first pilot is ready immediately. Select **New player** in an empty slot to name another pilot. Use Rename → Replace pilot to clear a slot after confirmation. The defense map tracks each pilot’s best grade across all eight ports. Each of the three slots has its own fleet, skills, upgrades, level, credits, settings, high score and active campaign. Select a pilot, then **Continue**.

The game saves every five seconds in battle, on pause, at refits, on upgrade purchases and at mission changes. **Esc → Save & return** suspends a flight. **Abandon campaign** clears the current flight and keeps your pilot. A checkpoint restores the simulation, active projectiles, camera and city losses. Transient particles and sounds start fresh. Already collapsing structures return as rubble.

Progress stays local. Desktop and browser saves are separate. A new browser, a moved file or clearing application data may change the available records. **NO SAVE** means storage is unavailable and progress may last only until you close the window.

In Settings choose a render limit of 900p, 1440p or 4K. Actual resolution depends on the viewport and display scale. Lower it if the city stutters.

Earth is a pale 3D globe with moving clouds, night lights and a live tactical overlay. Surface texture detail is finite. The camera descent transitions to a separate battlefield for each mission. The eight cities use compressed 30 km regional elevation samples from [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) with procedural streets. Ground units may clip on steep slopes. Streets, waterways and towers vary by region. The game streams blocks around the camera, casts moving shadows over the city and keeps destruction for the mission. Elevated roads, trees, bridges and rail collapse in sections. Passing river craft can sink. Traffic is grouped by road section. Surface pavement remains a texture. Only the active mission runs. The first deployment can briefly pause while the browser prepares graphics.

## Build from source

Use Node.js 22.12 or newer, [Blood 0.0.28](https://github.com/anomalyco/blood/releases/tag/v0.0.28) and LLVM's wasm-ld. This build was tested with the linker from WASI SDK 35. The compiler and linker executables are not bundled. Put blood on PATH or set BLOOD to its absolute path. Set BLOOD_WASM_LD to the absolute linker path if wasm-ld is outside PATH. Once installed, the build needs no package downloads.

Run the following from this directory.

    node build.mjs

The build checks and lints the Blood package, runs its tests, builds core.wasm, derives the memory layout from the flat Blood records and writes the self-contained Bloodwake.html.

### Desktop

The desktop wrapper uses Electron. The standalone game file is included at repository root. After changing game code, rebuild it with the command above before packaging.

    cd desktop
    npm ci
    npm start
    npm run package -- darwin arm64
    npm run package -- darwin x64
    npm run package -- win32 x64

Use a Mac to package macOS. These commands write bundles under desktop/dist. For local testing of an unsigned Mac bundle, apply an ad hoc signature with codesign. For a packaged smoke test pass `--test-flight` to the executable. This launches an isolated profile and checks fullscreen, Earth, deployment and combat. The Windows workflow runs this test automatically.

The GitHub Actions workflow tests the packaged simulation on Intel macOS and opens combat on both desktop platforms. Hosted machines use software rendering for the graphics check. Mac release downloads use Metal.

### Save and recovery checks

From the repository root, install Playwright for tests. The game itself runs offline without Playwright.

    npm install --no-save --package-lock=false playwright@1.59.1
    npx playwright install --with-deps chromium webkit
    node tests/slots.cjs

Use `node tests/slots.cjs chrome` to test an installed copy of Google Chrome. Each run uses isolated browser storage. The suite exercises pilot switching, checkpoints, camera recovery, active shots, refits and damaged saves.

### Optional balance checks

After a successful build, generate layout.json and run either simulation.

    node build.mjs --probe
    node probe.cjs
    node loop-check.cjs
    APPROACH=1 node loop-check.cjs
    APPROACH=1 RANK=1 node loop-check.cjs

- **probe.cjs** prints sector, elapsed seconds, remaining hull, cumulative kills, peak active enemies and phase for each fight across three difficulties.
- **loop-check.cjs** compares five tactics across all three contracts and difficulties, three supply choices and both routes. Use `node loop-check.cjs --json` for per-mission records. Optional environment variables include `CONTRACTS=0,1,2` for Kaiju, Helix fleet and Crossfire, `TACTICS=barrage,escort,orbit,strike,maneuver` and `REPS=1`. Set `DEFAULT_RAID=1` to disable synthetic city targets.
- **APPROACH=1** includes the quiet approach, checks that combat clocks and weapons stay idle while scouting, and tracks warp arrivals. **RANK=1** starts every system at rank 1. Use any integer from 0 to 5. The examples use a POSIX shell.

Both scripts drive the simulation directly. They omit the browser's camera, 3D obstruction checks and fighter collisions. The campaign check assumes ideal turret alignment and starts with a fresh ship at the selected upgrade rank. It omits rendered building losses. Phase 1 means still in battle, 2 means refit, 3 means defeat and 4 means victory.

## Source map and credits

- **bloodwake/** runs the Blood simulation at 60 updates per second. main.blood handles state, launch and refit. Arsenal, wings and swarm handle combat, movement, aiming, enemies, projectile flight and support units. Approach handles scouting and warp gates. Precision handles targeting and core hits. Sabotage handles raids. Command handles escort commissions, threat tiers and squadron fire. Missions enforces stage limits. Dock handles purchases, mission grades and rewards. Captain handles skill points and launch bonuses. Systems handles weapon models, power routing, recoil, damage, supplies and repairs.
- **src/interface.js** connects WebAssembly memory to the browser. **game.js** handles controls, saves, mission transitions and the HUD. **engineering.js**, **schematics.js** and **brief.js** provide shipyard diagrams, repairs and mission briefings. **archive.js** holds the interactive mission files. **hangar.js** renders the crewed HQ dock.
- **src/theater.js** coordinates the camera, contact checks and battles. **vessels.js**, **kaiju.js**, **forces.js** and **metro.js** construct the models. **crown.js** animates Helix armor. **support.js** handles escorts and hit numbers. **relay.js** shows raids and relay warnings. **optics.js** handles depth effects and city shading. **weather.js** renders volumetric clouds, mist, wind and rain. **parallax.js** places orbital landmarks and debris.
- **src/tracers.js**, **impact.js** and **bombing.js** provide 3D ordnance trails, explosions and procedural smoke. **ink.js** adds animated 2D contact flashes, dust, debris and ash. The HUD, reticles, warnings and some lighting accents also use a canvas overlay.
- **src/globe.js** and **atlas.js** render Earth, mission selection, descent and the tactical map. **sounds.js** synthesizes effects and weather with Web Audio.
- **src/three.min.js** bundles Three.js r180. **assets/** contains the original score generated with Sound, NASA-derived Earth textures, typefaces, credits and licenses. The game constructs its models at runtime. **src/terrain.js** samples the regional DEMs. **src/profiles.js** manages pilot slots and checkpoints.

The standalone HTML includes the full credits and license texts in the `credits-and-licenses` element.


## License

The original software and documentation are available under [MIT](LICENSE). Third-party components, fonts, imagery and elevation data retain their original terms. See [asset credits](assets/CREDITS.txt), the licenses in assets/ and the Electron notices in each desktop archive.

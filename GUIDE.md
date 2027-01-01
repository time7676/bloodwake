# Bloodwake 1.3.1 flight manual

[Play online](https://time7676.github.io/bloodwake/) · [Back to Bloodwake](README.md) · [First flight](#play-offline) · [Controls](#controls) · [Missions](#missions-and-contracts) · [Shipyard](#shipyard-and-engineering) · [Save slots](#saves-and-limits) · [Build from source](#build-from-source)

## First launch

- **macOS** — Choose arm64 for Apple Silicon or x64 for Intel. Extract the ZIP and open Bloodwake.app. Launching the Intel app through Rosetta can take several minutes. These builds are signed locally and have no Apple notarization.
- **Windows x64** — Extract the entire ZIP and run Bloodwake.exe inside the Bloodwake folder. Keep the DLLs and resource folders together. The executable is unsigned.
- **Browser** — [Play online](https://time7676.github.io/bloodwake/) or download [Bloodwake.html](https://github.com/time7676/bloodwake/releases/latest/download/Bloodwake.html) and open it locally. It contains the same game as the desktop packages. If your system blocks an unverified executable, the HTML runs without installing software.

![The eight-port command globe](docs/earth.jpg)

Command a flying dreadnought in an original single-player campaign. Protect one of eight cities, escort the last ferries through low orbit and close the Sunda Rift. Spend your earnings on the flagship and its escorts, then fly again against stronger waves.

## Player story

> As a former rescue pilot commanding a Pacific Guard dreadnought, I want to clear the ferry lane and find the source of a false distress call so my old deckhand Mina can bring the last children home.

**2168** · You’re at the controls of a rescue tug when you hear your own voice requesting docking clearance. Six seconds later you say the words. Mina, your deckhand, switches off the radio. You teach her to steer by the ferry lights.

**3 November 2186** · You have a flagship now. Mina has a command of her own, the ferry Lantern Six. The last children from the quay are aboard. Her warning comes over the rescue channel.

> “If you hear me twice, only answer the second call.”

Watch for the small gold **LANTERN 06** label on approach. Check the three signal marks at the top right. Each belongs to a different leg of this campaign.

| Mission | How to recover the transmission | What you carry forward |
| --- | --- | --- |
| City defense | On Kaiju break the **head**. On Helix break Red Crown’s **gun array**. Either works in Crossfire. Disable the part while the target is alive. | Mina clears the harbor and sends an extra repair kit for orbit. |
| Pacific Arc | Destroy the marked relay raider before its jamming countdown finishes. Use a cannon mark to bring the fighters with you. | Recover the original signal and get an extra repair kit at the Rift. |
| Sunda Rift | Score a critical hit on the Devourer’s **core**. Aim **5** at the active diamond or switch **Q** to Laser and hold fire on it. | Cut the echo. If you recovered both earlier signals, arm Mina’s guard. Win to hear her reply. |

Each signal adds **1,600 points** once. Recover all three in one campaign for a further **3,200** and a different ending. That’s **8,000** rescue points in total. Normal interception and district bonuses still count. A missed signal leaves the primary mission open. For all three, start in a city and continue through both field refits.

**Mina’s guard.** When you collect the third signal, look for **Armed** beside Mina’s name. Your shield still absorbs damage first. Mina blocks the next hit that would cost you hull, then gives you 2.4 seconds of cover. The cockpit reports the hull saved. This works once per rescue and leaves the cooldown of **E** unchanged. A checkpoint remembers whether you used the guard. Earlier saves that already had three signals keep their original rewards.

**First decision.** Let the automatic cannon cover you while you line up a shot on the head. Aiming for the exposed core first can kill the Titan faster. Disabling its breath gives you more room to protect the ferries and earns that kit for the next fight.

## Play offline

The game includes the music, radio audio, fonts and artwork. For the browser version, open **Bloodwake.html** with WebGL 2 and hardware acceleration enabled. Click or press Enter to start audio.

1. Pick **Start game**. Your first pilot already has Vanguard, one skill point and 600 CR. **Load game** resumes an existing pilot’s checkpoint.
2. On Earth, select **Launch mission** to go straight into city defense. New pilots start on **Cadet** with automatic cannon fire. If you want to customize the flight, open **Mission setup**. Drag Earth to rotate and scroll to zoom. Choose mission **1** for the full campaign or jump to **2** or **3**. For a first flight, try **JP** and **First watch**.
3. For more options, choose **Mission setup → Mission briefing**. Pick **Kaiju**, keep **Ash Titan** and try **Overdrive** to speed up your opening volley. Then select **Launch mission**. Each briefing offers one free [supply package](#mechs-power-and-armory).
4. Fly with **WASD** or press **C** to circle the boss. Press **1** and click it to lock the cannon. Press **2** and click again to guide your missiles. Aim and hold **Space** for a barrage. It can spend your rail charge, so keep **5** in reserve if a district strike is imminent.
5. Watch your hull and the **District health** meter separately. Press **5** and click the kaiju while it charges a district strike. A railgun hit before the countdown ends protects the city. If your hull drops to 35% or less, an alarm reminds you to press **K** to repair.

**Flight tutorial.** Four prompts cover steering, firing, barrage and shielding. Finish the prompts or select **Skip** to turn them off for this pilot. To repeat them, open **Settings → Flight tutorial → On** on Earth or from the pause menu.

**Radio.** Lt. Kurose calls out threats and weapon readiness in Japanese. **Settings → Japanese voice → Off** keeps the English captions. The **Effects** slider also controls radio volume. The **Fleet archive** on Earth contains eight files covering your service record, factions, timeline, threats and mission logs. Select a location on its chart to read the matching file.

**Scouting and introductions.** Press Enter during descent to skip the zoom. Combat pauses during boss and Helix cruiser introductions. Each one shows the contact’s name and a combat tip. Click the introduction or press **Enter**, **Space** or **Esc** to skip it. Your ship cruises in for up to 10 seconds while the combat clock and automatic guns wait. Steer with **WASD**. A contact usually appears near the edge of the screen around six seconds in. Press **Enter** to jump ahead. Firing or closing on the patrol can start combat early. If you launch a mech while scouting, its timer starts immediately.

**Difficulty.** Choose Cadet, Standard or Veteran before launching a new campaign. Difficulty stays fixed for the run. On the first threat tier, Cadet and Standard delay the first city reinforcements and limit the number of ships attacking at once. Veteran and higher tiers keep the faster opening.

## Controls

| Input | Action |
| --- | --- |
| WASD or arrow keys | Fly relative to the camera. Steering cancels a plotted course or automatic orbit. |
| Shift + left drag, middle drag, horizontal scroll, Shift + scroll or move the pointer to an edge | Pan independently. Watch the PAN indicator and the viewport on the radar. |
| Click radar | Look at a contact or location without firing or steering. |
| J or Scout | Look at a priority contact without firing. Press J again to cycle. Click the gold raid button to return to that threat. |
| H or radar center | Follow your ship again. |
| ? or / | Pause to check flight, weapon and support controls. |
| Z / X or right drag | Rotate the combat camera. |
| Wheel, trackpad pinch or + / − | Zoom the battlefield from about 48% to 351%. On Earth, use the wheel or on-screen buttons. |
| 0 or 360° | Reset the battlefield camera. |
| 1 / 2 / 3 / 4 / 5 | Select cannon, missiles, torpedoes, arc or railgun. Click to fire. |
| Left click or hold | Fire at the pointer. Click an enemy within range to mark it. Hold to fire again as the selected weapon reloads. |
| L or Clear mark | Release the marked contact. |
| Space | Aim first. Tap for a staggered volley of ready weapons at that point. Hold and move the pointer to direct subsequent launches. |
| T | Toggle automatic cannon fire. If Gun lock is active, T releases it and turns automatic fire off. Weapons 2–5 require your aim. |
| Q | Cycle automatic Gatling, automatic flak and manual laser. Hold fire over a contact to use the laser. |
| E | Refill the shield, clear incoming shots and block damage for 2.4 seconds. |
| U or Fleet bay | Pause to inspect units, choose support or deploy. Also available on Earth and from the pause menu. |
| R | Launch the equipped unit for 12 seconds. |
| I or Mark | Mark a visible contact in range for the cannon. Press I again to cycle. |
| B, then click | Mark a five-bomb run. Press B again or Esc to cancel before committing. |
| K | Spend one repair kit immediately for up to 165 hull. A full hull uses no kit. |
| V | Pause for damage control. Click a station or subsystem to repair with a kit. Press V again to return. |
| C | Pursue or circle an active boss. |
| G | Open the live tactical map at quarter speed. Click the grid to plot a course. Press G again to return. Combat continues on the map. |
| Esc or P | Pause, resume or go back. Esc first cancels an armed strike or queued barrage. |
| Enter | Start a new game from the title screen, deploy from Earth, skip descent or engage during scouting. On the Field refit screen, accept the current choices. |
| M / F | Toggle sound or fullscreen. |

### Reading the cockpit

**Lower left.** The green arrow sits on your ship. The pale rectangle shows where your camera is looking. A gold ring identifies the raider, a large red diamond marks a heavy contact and a white ring marks your target. Click a contact on the radar to look at it. Then click the target in the battle view to attack. If you want to move the ship there, open **G** and plot a course instead.

**Precision intercept.** Release the trigger and press **J** to see a gold bomber or raider. Press **1** and click the enemy itself to apply a mark. If the mark stays on the raider until its destruction, your ship gains 2.4 seconds of protection, even if an ally fires the final shot. This leaves the cooldown on **E** alone. You still get the intercept points for an unmarked kill.

**Lower right.** The lit hexagon is the selected weapon. Use **1** to mark the boss. Switch to **2** and click an incoming bomber to move the mark and fire missiles. Press **L** to release a mark. Tap **Space** to commit a volley or hold to guide the next guns. Once fired, a shot keeps its own path.

**Upper right.** The chain bar counts down 2.4 seconds from each kill. Keep it alive with small targets. Kills three, six and nine each add 12 percentage points of rail charge, capped at full. Try **4** against a tight formation while **5** is recharging. Look for **Rail boost** or **Rail ready**. The three Lantern marks above the wing readout track the rescue across missions.

### Targets and weak points

**Cannon tracking.** Press I with a clear view. The first mark favors the gold threat, then exposed contacts, then capital ships. Further presses cycle through visible contacts within 1,650 m. Hold the cannon trigger on a part to keep tracking while the ship or camera moves. Drag away to aim freely. Press L to release. Missiles, torpedoes, arc and railgun still require a firing order.

**Hit feedback.** Numbers show damage actually taken, limited by remaining hull. Quick hits on the same contact add together. A cross marks a hit, CORE HIT identifies a precision hit and DOWN confirms a kill. Open armor gives a separate 2.5× BREACH cue with a short metallic crack. Turn off damage numbers to retain just the cross and sound. Disable cinematic motion to remove camera shake and screen ripples.

**Mark a contact.** Hover over an enemy to see its name and health. RANGE means you need to move closer. Click to fire and pin it. The white rings turn red over a contact. Brackets close around the mark and the label changes from ENEMY to TGT. A mark made with gun **1** also keeps that cannon firing after you let go. Use **L** to clear the mark, or fire at another contact to change targets. With automatic fire enabled by **T**, the cannon can find another target on its own.

**Wing status.** Watch the fighter count under the signal marks. Fighters on patrol concentrate on your marked enemy while it is in range. Check for **Focused**. Release with **L** to send them back on patrol. A jam or a resupply countdown can interrupt support. The green confirmation tells you when a resupply finishes or a repair succeeds.

**Pick a part.** Hover over a large target and click a labeled marker. Watch the local outline, part name and integrity bar. A hit flashes at the selected point. If motion is off, the brackets appear in place. A projectile already in flight keeps its original assignment. Changing targets redirects later shots. Release a mark with **L**.

| Aim here | What happens when the part breaks |
| --- | --- |
| Kaiju head | Interrupts the breath attack and disables it. Watch for footfalls and slams. |
| Left or right arm | Reduces quake power by 32% per arm. Both arms broken leave 36% power. |
| Engines | Slows the vessel, making follow-up shots easier. |
| Gun array | Stops regular volleys. A flagship can still fire its heavy weapon. |

**Hit the core.** Move the pointer onto the orange diamond. When it turns yellow and reads CORE, select **5** and click the diamond, or cycle **Q** to Laser and hold fire there. The railgun tracks a marked core through its charge. A gray diamond means the critical bonus is cooling down. Watch the moving armor and reactor shutters on Helix warships, then use the diamond to line up the shot.

| Target | Laser core hit | Railgun core bonus |
| --- | --- | --- |
| Scouts, marauders and gunships | Lethal | Lethal |
| Helix cruiser | 25% of maximum health | Lethal |
| Sounders, Red Crown and Devourer | 4.4% of maximum health | 12.5% of maximum health |

A laser critical replaces the regular hit. A railgun critical adds the bonus to its regular hit. After a boss critical, the bonus needs 3.6 seconds to recover. After a cruiser critical it needs 0.65 seconds. **Settings → Damage numbers → Off** hides floating values and CORE HIT text while keeping hit flashes and targeting brackets.

**Aiming.** Cannon rounds fly a ballistic arc. Lead a moving target. Missiles and torpedoes track only a contact you designate at launch. Aim at empty space and they fly to the marked point. Arc needs a direct target to chain to up to six nearby enemies. The railgun charges for 0.65 seconds, then pierces along the firing line. Aim through several enemies for a stronger opening.

**Follow the shot.** Pan with Shift and drag, zoom out to see both fleets, then press **H** to follow your ship again. Watch the muzzle, the tracer or missile wake, then the hit. Heavy impacts briefly bend the view. Turn off motion in Settings to suppress the pressure wave. Old trails stay where they were fired. Smoke, fires and craters help you see where the fighting has been.

**Firing arcs.** Turrets turn before firing. If your hull blocks the shot, click another point to retarget or maneuver to expose a battery. A fully blocked cannon or railgun order eventually cancels and refunds the unused shot. A barrage fires in sequence. Switch weapons or click to take direct control.

**Touch.** Landscape works best. Drag in the left 40% of the screen to move. Hold anywhere else to aim. Tap a weapon and then its target. For a volley, tap Aim barrage and then mark the strike point. Use the labeled buttons for camera, repairs and tactical orders.

## Missions and contracts

Open **Mission setup** on Earth, select mission **1** and choose a **Defense zone**. The eight zones share the evacuation objective. Each uses a regional layout, landmarks, signs and approach directions.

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

**City defense.** District health starts at 100%. Each fallen building consumes one point of the remaining loss allowance. At zero the evacuation fails, even if you have full hull. The bonus is a separate goal. Finish with fewer than 220 buildings lost for 200 CR. Footsteps, strikes, heavy impacts and your own bombs can level buildings. Operational ground batteries intercept inbound fire. Allied fighters and ground crews support your attack. Up to 16 tanks fire from roads during kaiju encounters. Their shots are cosmetic and never change damage or score.

| Contract | Objective |
| --- | --- |
| Kaiju | Destroy your chosen Sounder. Interrupt a district strike with a railgun hit. Move away from a quake. |
| Helix fleet | Sink the Helix Combine flagship Red Crown. Watch its turrets and evade marked strikes. |
| Crossfire | Defeat the selected Sounder and the incoming Helix cruiser. Track their health separately. |

For **Kaiju** and **Crossfire**, click the creature name in the briefing to cycle through three Sounders. **Ash Titan** mixes direct attacks, district strikes and quakes. **Rimeback** walks more slowly and hits a wider area with quakes. **Sickle Maw** moves fastest and repeatedly targets districts. A railgun hit anywhere on a Sounder interrupts a charging district strike. Move outside the quake ring or shield before impact.

**Interceptions.** Follow Kurose’s warning to the marked bomber or raider. Once in position, it needs four seconds to finish the attack. Shoot it down in time for **350 extra points**. A city bomber can destroy a block. In orbit and at the Rift, raiders can jam the relay for six seconds, stopping fighter and escort fire. Your mech can still attack. In cities, watch for walking mechs among the Marauders. In space, look for Kite interceptors, Ibis heavy fighters and Osprey gunships. The deployed mech uses thrusters in orbit.

**Pacific Arc.** Hold for 40 seconds, then destroy all survivors before the clearance window closes. Use flak against tight formations. Watch the sunrise, dock and stations. Nearby debris moves faster across your view than distant solar arrays, so you can judge your heading and speed. The Convoy route restores up to 500 hull before the last fight. Siege draws extra attackers and grants 25% more ship damage in the final mission.

**Sunda Rift.** Survive the opening wave and destroy the Devourer before the Rift breaches. The Siege route also brings a Helix escort. Leave marked strike zones or shield before impact. The Devourer attacks faster below half health.

**If stage three keeps ending your run**, pick Bulwark after the city and Hot barrels after orbit. The Convoy route gives your hull a larger repair before the Rift. Once the Devourer arrives, press **C** to circle it. The moment **Strike locked** appears, press **E**. Protection lasts 2.4 seconds. When the shield is charging, steer your ship’s center outside the ring and stay there until the strike lands. Steering cancels orbit. Press **C** again to resume. Use **K** before the next volley if you’re low.

On Cadet and Standard at the first command tier, up to six hostiles can occupy the Rift at once, including the boss, inbound contacts and a reserved cruiser slot on Siege. The first beam still has a 2.2-second warning. Before half health, later beams come every 10.8 seconds on Cadet and 10.5 on Standard while in range. The shield takes 13 seconds to recharge, so keep moving. Expect faster reinforcements and beams in the second half. Standard also widens its gun spread to five rounds.

![The Devourer’s strike warning and target portrait](docs/rift.jpg)

**Reinforcements.** Watch the approach indicators for incoming formations. Some cruisers warp in after a **2.5-second warning**. Look for parallel streaks and a braking wake. Move clear of the projected arrival point and turn your guns toward it.

### Field refits

After a mission, pick one free module for the rest of this campaign. Each module can be installed once. Select a card to compare hull after repairs, shield capacity and repair kits. These numbers include rescue rewards. You pick launch supplies separately. The first recommendation is **Bulwark**. After the city, choose **Convoy** for slower waves and extra repairs before the Rift, or **Siege** for faster waves and 25% more damage in the Rift. Press **Enter** to accept the selected options or choose **Save & return** to finish later.

Your shield refills between missions. Hull and station damage carry over after repairs. The table shows how much hull a normal refit can restore and how fast shields recover during combat after the last hit.

| Difficulty and tier | Hull restored at refit | Shield delay | Shield per second |
| --- | ---: | ---: | ---: |
| Cadet · First watch | Up to 410 | 1.9 s · 1.75 s in Rift | 19 |
| Standard · First watch | Up to 300 | 2.4 s · 1.9 s in Rift | 16 |
| Veteran or any higher tier | Up to 220 | 3 s | 13 |

The Convoy refit before the Rift restores up to 500 hull at any difficulty. Pick supplies again in the next briefing. Banked credits stay with your pilot. Spend them on [permanent upgrades](#permanent-upgrades) outside the campaign.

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

### Permanent upgrades

Open **Upgrades** on Earth before a campaign or from a victory or defeat screen. Each recommendation shows the cost and the change for your equipped ship. On a fresh pilot, the starting point and credits cover these three steps.

| Step | Cost | What changes on Vanguard |
| --- | ---: | --- |
| Train Fortification | 1 skill point (SP) | Hull rises from 1,100 to 1,155. |
| Reinforce hull | 300 CR | Hull rises from 1,155 to 1,270. |
| Upgrade cannon | 300 CR | With the starting equipment, each shell goes from 72 to 84 displayed damage. |

The guide suggests one affordable upgrade at a time. If you need more credits, it shows the shortfall. **Full shipyard** lets you choose equipment, develop another system or commission a ship. Permanent upgrades apply across your fleet on new launches. A suspended mission keeps its saved loadout.

### Captain skills

Every 500 XP raises the captain by one level, up to level 30. Start with one skill point and gain another per level through level 12. In **Full shipyard → Captain skills**, spend one point per node, working down any branch. Rank III grants both the regular increase and the branch bonus. Skills apply across the fleet. Refund all points for free before launch.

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

Select **Hardpoints** in HQ dock and rotate the model to trace each station to its mounting point. Select a station on your equipped flagship to open the matching blueprint. A hull you’re previewing is read-only.

Drag the ship on the main menu to rotate it. Open **Upgrades → Full shipyard → HQ dock** or select a ship picture in the shipyard to enter the crewed hangar. Drag to orbit 360° and change the viewing angle. Scroll to zoom or use the Hull, Crew, Engines and Bow presets. Buy a new ship or equip one you own. On your equipped ship, **Repair** restores all damaged stations at one credit per missing point. When everything is healthy, **Run check** plays the 3.5-second inspection.

Choose **Line fleet** for the first three ships or **Specialists** for the last three. Compare live stats in the shipyard. These base values exclude captain skills, power routing and equipment. Specialty weapon bonuses multiply the ship damage bonus.

| Ship | Level | Cost | Hull | Shield | Thrust | Specialty |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Vanguard | 1 | Starter | 1,100 | 200 | 100% | Balanced speed and firepower |
| Ironclad | 1 | 1,800 CR | 1,420 | 200 | 79% | 19% more ship weapon damage and reduced recoil |
| Skylance | 1 | 2,400 CR | 880 | 255 | 122% | 80% more allied damage and 18-second support cooldown |
| Vesper | 3 | 3,150 CR | 1,020 | 275 | 132% | 7.5% more ship weapon damage, 28% more rail damage and 32% shorter rail recharge |
| Citadel | 5 | 4,250 CR | 1,810 | 320 | 72% | 15% more ship weapon damage, 22% more cannon damage, 15% shorter cannon reload and reduced recoil |
| Eidolon | 7 | 5,400 CR | 1,210 | 310 | 106% | 2.15× allied damage and 15-second support cooldown |

### Escorts

**Full shipyard → Escorts** commissions permanent support ships. Meet both the captain level and Hull rank requirement. Every commissioned ship joins the formation automatically. All three can fly together and take turns firing. These base effects scale with Allies rank, fighter bay condition, Command routing and carrier bonuses.

| Escort | Level | Hull rank | Cost | Base effect |
| --- | ---: | ---: | ---: | --- |
| Shrike · Patrol frigate | 2 | 1 | 1,000 CR | Prioritizes raiders. Deals 106 damage per burst. |
| Lumen · Shield tender | 4 | 2 | 1,850 CR | Restores 24 shield and deals 32 damage per pulse against a target. |
| Maul · Siege destroyer | 6 | 3 | 2,700 CR | Deals 228 damage to a target and nearby enemies. |

### Fleet bay

Press **U**. Select a unit and choose **Equip** for a later launch. In battle, **Deploy** or **R** launches immediately when ready. Use the number keys or arrows to browse, **Enter** to equip, and **Esc** or **U** to return. Browse all 30 entries. Left and right change tabs. Up and down select units. **V** toggles artwork and **Inspect 3D**. Drag the model to rotate it. Use **Action** or **Roar** to preview its animation.

In combat, press **J** to scout or **I** to mark a contact. Its portrait shares the left side with Kurose’s radio. Click the portrait to pause and open that unit’s entry. **Esc** returns to the same fight. Scouting alone leaves your guns free.

Each launch lasts 12 seconds including arrival. The shared timer runs from launch for 24 seconds, 18 with Skylance or 15 with Eidolon. You can change units once the previous team withdraws. Switching preserves the timer. All five units are available to new pilots. Permanent escorts still require commissioning.

| Reserve | Base attack | When to launch |
| --- | --- | --- |
| Raptor | 41 every 0.21 s | Pin a fast, lightly armored target. |
| Bastion | 109 every 0.78 s | Catch contacts within 320 m of a blast. Bastion switches to flight propulsion in orbit. |
| Kestrel | 52 every 0.50 s | Recover 9 shield per hit while you focus on survival. |
| Halberd | 3 × 84 every 1.40 s | Mark a subsystem for a concentrated broadside. Without a mark the frigate seeks a capital ship. |
| Petrel | 3 × 56 every 0.90 s | Split three corvettes across up to three contacts. Each deals double damage to the gold threat and half to capital ships. |

![Petrel taking station in low orbit](docs/wing.jpg)

**Watch the enemy.** Tetsu plants its legs to fire and cannot engage inside 360 m. Tsubame dives, fires a pair and turns away. Hōrai fires three guns in succession before reloading. Hit these units during **OPEN ×2.5** to exploit their exposed armor. Time the arrival of your shells. Walking enemies stay on the surface.

### Power and armory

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

**Damage control.** A shield breach can damage a station near the hit. At zero condition a station still deals half damage. The base allowance is three kits. Completing the previous Lantern Six objective grants one extra kit at the next launch. **K** or the on-screen **Repair kit** button uses one kit for up to 165 hull without pausing. The button shows how much you can restore and how many kits remain. **V** pauses combat for a closer look. Use the same stock of kits to restore a station to full condition or repair the hull. After a mission, the shipyard stores at least 40% condition per station. Select a damaged blueprint and choose **Service to 100%**. Service costs one credit per missing point.

**Mission supplies.** Shield Reserve adds 150 shield capacity and starts fully charged. Repair Kit adds one more kit. Overdrive starts with full rail charge and speeds main weapon reloads by 30% for the first 20 seconds.

## Saves and limits

Open **Load game** on the title screen. The first pilot is ready immediately. Select **New player** in an empty slot to name another pilot. **Rename → Replace pilot** creates a fresh pilot in the same slot after confirmation. It erases that pilot’s fleet, progress and active flight. The defense map tracks each pilot’s best grade across all eight ports. Each of the three slots has its own fleet, skills, upgrades, level, credits, settings, high score and active campaign. Select a pilot marked **Resume** to load that checkpoint directly. A pilot without a current flight opens the Earth map. **Start game** opens the map for the active pilot. Launching a new campaign asks for confirmation before replacing a suspended flight.

After a defeat, **Retry** brings you back to the map for that mission with your pilot’s banked upgrades. It starts a fresh run without the previous campaign’s refit modules.

The game saves every five seconds in battle, on pause, at refits, on upgrade purchases and at mission changes. **Esc → Save & return** suspends a flight. **Abandon campaign** clears the current flight and keeps your pilot. Checkpoints from 1.0 and 1.1 resume with no retroactive signals. A checkpoint restores the simulation, active projectiles, camera and city losses. Transient particles and sounds start fresh. Already collapsing structures return as rubble.

If you see **Flight suspended**, the browser lost the graphics context. Combat stops while the game waits for the browser to restore it. Select **Resume** when you see **Graphics restored · Paused**. If the browser cannot recover, the most recent successful checkpoint is available under **Load game** in the same browser.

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
    node tests/formation.cjs
    node tests/rivals.cjs
    node tests/finale.cjs
    node tests/rift-trials.cjs
    node tests/contacts.cjs
    node tests/sortie.cjs
    node tests/slots.cjs
    node tests/targeting.cjs
    node tests/lantern.cjs
    node tests/pressure.cjs
    node tests/visibility.cjs
    node tests/controls.cjs
    node tests/intercept.cjs
    node tests/guard.cjs
    node tests/refit.cjs
    node tests/recovery.cjs

The finale test exercises both routes on each difficulty with stock and upgraded fleets. It also resumes from a save during a strike warning. The Rift trials compare fixed reaction and aim patterns over 108 runs per difficulty and pilot style. Set `GAME_FILE` to another release’s HTML to repeat the trials against it. These scripted pilots omit browser input lag and physical turret alignment. The contacts test checks portrait inspection and shield prompts with mouse and touch.

The formation and rivals tests run with Node alone. They cover animated mounts, fracture cycles, hostile firing patterns, exposed hulls, replays and two campaign routes. The sortie test renders the fleet directory, issues orders, switches units, restores a live deployment and measures district health.

Use `node tests/slots.cjs chrome` to test an installed copy of Google Chrome. Use `node tests/targeting.cjs chrome` to verify head and engine locks with mouse clicks. Each run uses isolated browser storage. The suite exercises pilot switching, checkpoints, camera recovery, active shots, refits and damaged saves.

The Lantern test completes both outcomes, checks score and supply transfers, and imports earlier checkpoints. The pressure test measures shader displacement on a checkerboard, checks for light added on black and verifies that reduced motion leaves the image untouched.

The controls test covers pointer and keyboard input, simulated gestures, part locks, radar clicks after rotating the camera, camera recovery and waypoints. The visibility test samples the 3D scene before the HUD appears. It drives movement and weapons in Tokyo Bay at 63% zoom and checks raid outcomes and ship breakups across all three sectors. It fails on a flat scene, a lost graphics context or invalid ripple data.

The guard test saves and reloads before and after the rescue and checks the single use. The refit test compares 384 previews with launch stats. The recovery test requires the WebGL extension `WEBGL_lose_context`. It interrupts a live battle and checks the pause, checkpoint and manual restart. Losing the graphics context is a separate failure from a flat but active ripple shader.

**Isolated Safari checks.** In [Native Safari flight check](https://github.com/time7676/bloodwake/actions/workflows/safari.yml), choose a disposable Mac runner. Select `flight` for a full game replay. Select `paced` to replay the same flight with additional GPU flushes on the virtual Mac. Select `pressure` to test the shipped impact code against a checkerboard with ten impact events and 42 graphics readbacks. The smaller test cannot establish that the whole scene works. Without Safari, `node tests/safari-pressure.cjs --source-only` checks the argument order and timing without drawing.

**Manual Mac Safari check for a separate test machine.** Run `node tests/safari.cjs` and open the printed loopback URL in a new private Safari window. Leave it visible until the result appears. The four test flights use in-memory pilots and print their sample counts to the terminal. Expect 13 scenarios and zero flat images. Press Control+C in the terminal when finished. For a shorter replay, use `node tests/safari.cjs --tokyo`. The manual test needs Node and a Mac with WebGL 2. It does not require Playwright or changes to your Safari settings.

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

- **bloodwake/** runs the Blood simulation at 60 updates per second. main.blood handles state, launch and refit. Arsenal, wings and swarm handle combat, movement, aiming, enemies, projectile flight and support units. Approach handles scouting and warp arrivals. Precision handles targeting and core hits. Parts tracks damage to individual limbs and ship systems. Sabotage handles raids. Command handles escort commissions, threat tiers and squadron fire. Missions enforces stage limits. Dock handles purchases, mission grades and rewards. Captain handles skill points and launch bonuses. Systems handles weapon models, power routing, recoil, damage, supplies and repairs.
- **src/interface.js** connects WebAssembly memory to the browser. **game.js** handles controls, saves, mission transitions and the HUD. **instruments.js** draws the radar, maps clicks to camera movement and shows chain timing. **command.js** handles the launch controls, tutorial, radio and introductions. **academy.js** guides permanent upgrades and **refit.js** handles campaign refits. **engineering.js**, **schematics.js** and **brief.js** provide shipyard diagrams, repairs and mission briefings. **archive.js** holds the interactive mission files. **hangar.js** renders the crewed HQ dock.
- **src/theater.js** coordinates the camera, contact checks and battles. **vessels.js**, **kaiju.js**, **forces.js** and **metro.js** construct the models. **crown.js** animates Helix armor. **support.js** handles escorts and hit numbers. **relay.js** shows raids and relay warnings. **optics.js** handles depth effects and city shading. **weather.js** combines volumetric clouds with painted crests, mist, wind and rain. **parallax.js** places orbital landmarks, debris and the sunrise.
- **src/tracers.js**, **impact.js** and **bombing.js** provide 3D ordnance trails, explosions and procedural smoke. **ink.js** adds animated 2D contact flashes, dust, debris and ash. The HUD, reticles, warnings and some lighting accents also use a canvas overlay.
- **src/globe.js** and **atlas.js** render Earth, mission selection, descent and the tactical map. **sounds.js** synthesizes effects and weather with Web Audio.
- **src/three.min.js** bundles Three.js r180. **assets/** contains the original score and Japanese radio voice generated with Sound, NASA-derived Earth textures, typefaces, credits and licenses. The game constructs its models at runtime. **src/terrain.js** samples the regional DEMs. **src/profiles.js** manages pilot slots and checkpoints.

The standalone HTML includes the full credits and license texts in the `credits-and-licenses` element.


## License

The original software and documentation are available under [MIT](LICENSE). Third-party components, fonts, imagery and elevation data retain their original terms. See [asset credits](assets/CREDITS.txt), the licenses in assets/ and the Electron notices in each desktop archive.

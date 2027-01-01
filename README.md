# Bloodwake

**[Play Bloodwake now](https://time7676.github.io/bloodwake/)** · [Download for Mac or Windows](https://github.com/time7676/bloodwake/releases/latest) · [Watch 18 seconds of gameplay](https://github.com/time7676/bloodwake/releases/latest/download/Bloodwake-Gameplay.mp4)

![Vanguard disables Ash Titan’s breath weapon over Tokyo Bay.](docs/first-salvo.webp)

I saw [DREADNOUGHT TARTARUS](https://store.steampowered.com/app/4175180/DREADNOUGHT_TARTARUS/) and honestly, I couldn't wait for the game to be finished. I wanted to know how it would feel to fly a ship that big over a city and fire everything at a kaiju. So I tried making my own version to experience it firsthand.

Big shout-out to **benkimchi**, the dev behind DREADNOUGHT TARTARUS. This game is heavily inspired by yours. I hope you don't mind my little copycat experiment. I'm still waiting to play yours!

If this looks like your kind of game and you want to experience the real thing, **[please wishlist DREADNOUGHT TARTARUS on Steam](https://store.steampowered.com/app/4175180/DREADNOUGHT_TARTARUS/)**.

I also wanted to see how far I could get building a game with the [Blood programming language](https://blood-lang.org/) in under eight hours.

This is the result. Blood handles the combat, enemy AI, missions and progression. It compiles to WebAssembly. Three.js renders the ships, kaiju and cities. Created with the help of Codex.

## Want to try it?

**[Play in your browser](https://time7676.github.io/bloodwake/)** with a mouse and keyboard, or download it below. You don't need to install Blood or build anything.

| Your machine | Download | How to play |
| --- | --- | --- |
| Mac with Apple Silicon | [Mac arm64](https://github.com/time7676/bloodwake/releases/latest/download/Bloodwake-macOS-arm64.zip) | Unzip and open Bloodwake.app. |
| Mac with Intel | [Mac x64](https://github.com/time7676/bloodwake/releases/latest/download/Bloodwake-macOS-x64.zip) | Unzip and open Bloodwake.app. |
| Windows x64 | [Windows](https://github.com/time7676/bloodwake/releases/latest/download/Bloodwake-Windows-x64.zip) | Extract the whole ZIP. Open the Bloodwake folder and run Bloodwake.exe. |
| Desktop browser | [Bloodwake.html](https://github.com/time7676/bloodwake/releases/latest/download/Bloodwake.html) | Save the file and open it in a browser with WebGL 2 enabled. |

Every download runs the same full game offline. The Mac apps aren't notarized and the Windows app is unsigned, so you may see a warning. The HTML file is handy if your machine blocks the app.

There are three pilot slots. The game autosaves every five seconds in battle. Saves stay local to the app or browser you play in. Choose **Load game** and pick your pilot to get back into the fight.

## First flight

Choose **Start game → Launch mission**. New pilots start on **Cadet** with the cannon on auto. The tutorial walks you through the fight. If you want to choose a different city, enemy or supply package, open **Mission setup** first.

- Enjoy a few seconds of quiet on the way in. Your ship is already moving. Steer with **WASD** or skip the approach with **Enter**.
- Press **C** to circle the kaiju. Press **2**, aim at it and click to fire guided missiles.
- Watch **District health**. It starts full and drops as buildings fall. When the Titan charges a district strike, press **5** and click the Titan. A railgun hit stops the attack. Keep your bombs away from the buildings.
- Press **E** to block a hit or **K** to spend a repair kit for up to **165 hull**. Want to fire everything? Point at the target and press **Space**.

If you want a little extra armor before you go, open **Upgrades** on Earth. Try **Fortification → Hull → Cannon**. Your first skill point and 600 starting credits cover all three.

**My Tokyo Bay challenge** — Can you get the ferries out with fewer than **220 buildings lost**? You’ll earn 200 extra credits. [Show me your loadout and the damage count](https://github.com/time7676/bloodwake/issues/new).

## Surviving the Sunda Rift · 1.3.1

I kept dying on stage 3. Sometimes the Devourer hit me just as the escorts arrived and I barely had time to use a kit. I gave the fight a bit more breathing room on Cadet and Standard. It still gets angry at half health.

My tip if you’re stuck here too. Take **Bulwark** first, then **Hot barrels**. Press **C** to orbit, aim for the core and wait for the red ring before you hit **E**. Shield still charging? Fly out of the ring. Try **Kestrel** if you need help keeping your shield up.

![Vanguard marked the Devourer and has two seconds to evade or shield](docs/rift.jpg)

Press **J** to scout. Click the little portrait on the left and the fight pauses. You can look at the enemy, read how to fight it and come right back with your mark intact.

![Rimeback in the Fleet Bay](docs/sounders.jpg)

## Fleet command

I wanted the little ships around you to do more. Now you get to decide who comes with you.

Try this in Tokyo. Press **U**, choose **Halberd** and equip it. Click Ash Titan’s head with the cannon, then press **R**. Watch where those three guns fire. If you’re struggling to keep the bombers away from Mina, try **Petrel** on the next launch.

![Halberd in the Fleet Bay, with three independently aimed gun mounts](docs/fleet.jpg)

There's a little **Inspect 3D** button on every illustration. Drag the model around and hit **Action**. Try **Roar** on the kaiju. There are 30 entries to explore, including the enemy fleet.

**I** cycles cannon marks. **J** lets you look around without firing. Watch for **OPEN ×2.5** when a walker plants its feet, an interceptor turns or a cruiser reloads. That's your shot.

![Petrel corvettes covering the flagship above Earth](docs/wing.jpg)

[Compare the five support units and three new enemies](GUIDE.md#fleet-bay)

## [1.2.3 · Mina’s guard](https://github.com/time7676/bloodwake/releases/tag/v1.2.3)

I kept wondering what would happen if the tiny ferry you’ve been protecting got a chance to save you.

Recover the three **Lantern Six** transmissions in one run. The next time an attack gets through your shield, Mina takes the hit for you. You get **2.4 seconds** to get clear. Your **E** shield is still yours to use.

![Mina blocks 11 hull damage while Vanguard fights the Devourer in the Sunda Rift](docs/guard.jpg)

Between battles, try selecting different refit cards. You can see your hull, shields and kits for the next mission before you decide. The launch supplies come on top of that.

### Catch the bomber

Try **J** to check a threat without moving your ship. Keep a gold bomber or raider marked until it goes down. You get 2.4 seconds of cover and can still use your emergency shield. Press **J** again to cycle through the other contacts.

While you’re fighting Ash Titan, watch for a gold contact on the radar. That’s the bomber going after the city. Click it to move the camera, then click the bomber itself with **1** to send the fighters after it. **H** brings the camera home. **?** opens the controls mid-flight.

Here’s a trick. Use **4** on a pack of small ships. Get three kills in quick succession and you’ll get an extra 12% rail charge. Keep going for another boost at six and nine. Save **5** for the Titan’s next district strike.

I fixed a ripple effect that could turn the battlefield gray. If your browser loses its graphics connection during a battle, the fight now pauses. Wait for **Graphics restored** and choose **Resume**. If you’re already playing in a browser, save and return to the title screen before reloading the page. Pick **Load game** in the same browser.

## Lantern Six

I wanted you to have a reason to care about one of those tiny ships flying under your guns.

Mina used to work on your rescue tug. Now she’s flying the last kids out of the city. Her ferry is called **Lantern Six**. You hear her ask for permission to dock. Six seconds later, you hear the exact same call again.

Try to bring her home. Break the kaiju’s head armor or take out the gun array on Red Crown. Intercept the marked raider in orbit. Then find the Devourer’s core. Each transmission is worth 1,600 points. Get all three in one run for an extra 3,200 and a different ending.

![Vanguard and Red Crown trade fire above the waterfront in Hong Kong](docs/night.jpg)

Roll the wheel back to see the whole fight. Move your mouse over a target and click the part you want to hit. Watch your fighters change from **Patrol** to **Focused**. Look closely when the railgun fires and you’ll see the city bend for a split second around the impact.

I also added a **Hardpoints** view at HQ. Pick a gun on your ship and open its blueprint to see what you can change.

[Read the captain’s story and flight manual](GUIDE.md#player-story) · [Download the illustrated field guide](https://github.com/time7676/bloodwake/releases/latest/download/Bloodwake-Review.html)

## What can you do?

| Pick your city on Earth | Fight a kaiju over Tokyo Bay |
| --- | --- |
| ![Earth with the Tokyo Bay, Pacific Arc and Sunda Rift mission markers](docs/earth.jpg) | ![A railgun hit disables Ash Titan’s breath weapon over Tokyo Bay](docs/battle.jpg) |
| **Protect the evacuation in low orbit** | **Take your ship back to HQ** |
| ![Vanguard fires between stations along the Pacific Arc at sunrise](docs/orbit.jpg) | ![A docked flagship and maintenance crew at Yokosuka HQ](docs/dock.jpg) |

- Defend one of eight cities, from Tokyo to Jakarta to Rio. Fight a kaiju, a corporate fleet, or both. Your own bombs can flatten buildings too.
- Fly around the target. Let the cannons fire while you aim missiles, torpedoes and the railgun. Hit an exposed core and you can take a ship down in one shot.
- Deploy a mech, artillery frigate or corvette wing, call in a bombing run or open the hull cutaway to repair a damaged gun mid-fight.
- Start with Vanguard and work your way up to six flagships. Upgrade individual weapons, unlock captain skills and bring up to three escort ships into the next fight.
- Get the evacuation through orbit and close the Sunda Rift. Clear it to unlock a harder run.

## What I used

| Job | Tools and references |
| --- | --- |
| Combat, AI and progression | [Blood](https://blood-lang.org/) 0.0.28, [WebAssembly](https://webassembly.org/), LLVM wasm-ld from [WASI SDK](https://github.com/WebAssembly/wasi-sdk) |
| 3D world, effects and cockpit | [Three.js](https://threejs.org/), WebGL 2, JavaScript, HTML, CSS, Canvas 2D and Web Audio |
| Development and artwork | [Codex](https://openai.com/codex/) with parallel agents, OpenAI image generation for the illustrated fleet bay, concept art and the radio portrait, Sound for the original music and Lt. Kurose’s Japanese voice |
| Earth and terrain | [NASA Blue Marble](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/), [night lights](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/), [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), Python, NumPy and Pillow |
| Desktop apps | [Node.js](https://nodejs.org/), npm, [Electron](https://www.electronjs.org/), Electron Packager, macOS codesign and ZIP |
| Testing and release | Blood tests, [Playwright](https://playwright.dev/), Chrome, Chromium, WebKit, Safari, SwiftShader, Rosetta, Git, GitHub CLI, GitHub Actions and GitHub Pages |
| Gameplay capture and type | [FFmpeg](https://ffmpeg.org/), img2webp, Barlow, Barlow Condensed, IBM Plex Mono and Noto Serif JP |

I kept going back to benkimchi's [devlog](https://www.youtube.com/watch?v=TR2IKv5xa-0), [kaiju battle](https://www.youtube.com/watch?v=TpX8BFUnHwQ) and [weapons footage](https://www.youtube.com/watch?v=w5IffKhXDZM). The part I wanted to get right was how slowly a ship that big should move while all those guns are going off.

[Controls, ship stats and build instructions](GUIDE.md) · [Release checklist](BACKLOG.md) · [MIT license](LICENSE) · [Asset credits](assets/CREDITS.txt)

Hope you guys have fun!

If you want to collaborate on something, send me an email at [lohchupeng.jp@gmail.com](mailto:lohchupeng.jp@gmail.com).

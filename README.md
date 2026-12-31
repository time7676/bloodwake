# Bloodwake

**[Play Bloodwake now](https://time7676.github.io/bloodwake/)** · [Download for Mac or Windows](https://github.com/time7676/bloodwake/releases/latest) · [Watch 14 seconds of gameplay with sound](https://github.com/time7676/bloodwake/releases/download/v1.1.0/Bloodwake-Gameplay.mp4)

![Vanguard disables Ash Titan’s breath weapon over Tokyo Bay, then intercepts raiders above Earth.](docs/first-salvo.webp)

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
- Watch **District damage**. When the Titan charges a district strike, press **5** and click the Titan. A railgun hit stops the attack. Keep your bombs away from the buildings.
- Press **E** to block a hit or **K** to spend a repair kit for up to **165 hull**. Want to fire everything? Point at the target and press **Space**.

If you want a little extra armor before you go, open **Upgrades** on Earth. Try **Fortification → Hull → Cannon**. Your first skill point and 600 starting credits cover all three.

**My Tokyo Bay challenge** — Can you get the ferries out with fewer than **220 buildings lost**? You’ll earn 200 extra credits. [Show me your loadout and the damage count](https://github.com/time7676/bloodwake/issues/new).

## What changed in [1.1.0](https://github.com/time7676/bloodwake/releases/tag/v1.1.0)?

Try shooting Ash Titan in the head. Break its jaw and it can’t use its breath attack anymore. Break an arm and its next slam gets weaker. Fighting a ship? Aim for the engines to slow it down, or the gun array to stop its volleys. The cyan brackets show exactly what you’ve locked onto.

I also put tanks on the roads around the city. They fire at the kaiju for atmosphere. You still have to bring it down yourself. Walkers stay on the ground. In orbit you’ll see interceptors, heavy fighters and gunships, with cruisers streaking in at warp.

Lt. Kurose now calls out threats in Japanese, with English captions. You can skip the boss introductions, turn off the tutorial and go straight into battle. On First watch, Cadet and Standard give you more time to deal with the first district strike before reinforcements arrive.

Look for the sunrise over Earth in Pacific Arc. As you fly, nearby wreckage slips past the stations in the distance. Back in the city, wind streaks cross the clouds and each weapon has its own burst, trail and impact. Between battles, the field refit shows how much hull you’ll take into the next fight.

[Read the flight manual](GUIDE.md) for controls, difficulty settings and upgrade paths.

## What can you do?

| Pick your city on Earth | Fight a kaiju over Tokyo Bay |
| --- | --- |
| ![Earth with the Tokyo Bay, Pacific Arc and Sunda Rift mission markers](docs/earth.jpg) | ![A railgun hit disables Ash Titan’s breath weapon over Tokyo Bay](docs/battle.jpg) |
| **Protect the evacuation in low orbit** | **Take your ship back to HQ** |
| ![Vanguard fires between stations along the Pacific Arc at sunrise](docs/orbit.jpg) | ![A docked flagship and maintenance crew at Yokosuka HQ](docs/dock.jpg) |

- Defend one of eight cities, from Tokyo to Jakarta to Rio. Fight a kaiju, a corporate fleet, or both. Your own bombs can flatten buildings too.
- Fly around the target. Let the cannons fire while you aim missiles, torpedoes and the railgun. Hit an exposed core and you can take a ship down in one shot.
- Launch a mech, call in a bombing run or open the hull cutaway to repair a damaged gun mid-fight.
- Start with Vanguard and work your way up to six flagships. Upgrade individual weapons, unlock captain skills and bring up to three escort ships into the next fight.
- Get the evacuation through orbit and close the Sunda Rift. Clear it to unlock a harder run.

## What I used

| Job | Tools and references |
| --- | --- |
| Combat, AI and progression | [Blood](https://blood-lang.org/) 0.0.28, [WebAssembly](https://webassembly.org/), LLVM wasm-ld from [WASI SDK](https://github.com/WebAssembly/wasi-sdk) |
| 3D world, effects and cockpit | [Three.js](https://threejs.org/), WebGL 2, JavaScript, HTML, CSS, Canvas 2D and Web Audio |
| Development and artwork | [Codex](https://openai.com/codex/) with parallel agents, OpenAI image generation for concept art and the radio portrait, Sound for the original music and Lt. Kurose’s Japanese voice |
| Earth and terrain | [NASA Blue Marble](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/), [night lights](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/), [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), Python, NumPy and Pillow |
| Desktop apps | [Node.js](https://nodejs.org/), npm, [Electron](https://www.electronjs.org/), Electron Packager, macOS codesign and ZIP |
| Testing and release | Blood tests, [Playwright](https://playwright.dev/), Chrome, Chromium, WebKit, SwiftShader, Rosetta, Git, GitHub CLI, GitHub Actions and GitHub Pages |
| Gameplay capture and type | [FFmpeg](https://ffmpeg.org/), img2webp, Barlow, Barlow Condensed, IBM Plex Mono and Noto Serif JP |

I kept going back to benkimchi's [devlog](https://www.youtube.com/watch?v=TR2IKv5xa-0), [kaiju battle](https://www.youtube.com/watch?v=TpX8BFUnHwQ) and [weapons footage](https://www.youtube.com/watch?v=w5IffKhXDZM). The part I wanted to get right was how slowly a ship that big should move while all those guns are going off.

[Controls, ship stats and build instructions](GUIDE.md) · [Release checklist](BACKLOG.md) · [MIT license](LICENSE) · [Asset credits](assets/CREDITS.txt)

Hope you guys have fun!

If you want to collaborate on something, send me an email at [lohchupeng.jp@gmail.com](mailto:lohchupeng.jp@gmail.com).

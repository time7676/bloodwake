# Bloodwake

I saw [DREADNOUGHT TARTARUS](https://store.steampowered.com/app/4175180/DREADNOUGHT_TARTARUS/) and honestly, I couldn't wait for the game to be finished. I wanted to know how it would feel to fly a ship that big over a city and fire everything at a kaiju. So I tried making my own version to experience it firsthand.

Big shout-out to **benkimchi**, the dev behind DREADNOUGHT TARTARUS. This game is heavily inspired by yours. I hope you don't mind my little copycat experiment. I'm still waiting to play yours!

If this looks like your kind of game and you want to experience the real thing, **[please wishlist DREADNOUGHT TARTARUS on Steam](https://store.steampowered.com/app/4175180/DREADNOUGHT_TARTARUS/)**.

**[Download the full game](https://github.com/time7676/Bloodwake-Isometric/releases/latest)** · [Launch announcement](https://github.com/time7676/Bloodwake-Isometric/releases/tag/v1.0.0) · [48 seconds of gameplay with sound](https://github.com/time7676/Bloodwake-Isometric/releases/latest/download/Bloodwake-Gameplay.mp4)

![In-game footage of a dreadnought firing missiles and a railgun at the Ash Titan over Tokyo Bay](docs/first-salvo.webp)

I also wanted to see how far I could get building a game with the [Blood programming language](https://blood-lang.org/) in under eight hours.

This is the result. Blood handles the combat, enemy AI, missions and progression. It compiles to WebAssembly. Three.js renders the ships, kaiju and cities. Created with the help of Codex.

## Want to try it?

Just download it. You don't need to install Blood or build anything.

| Your machine | Download | How to play |
| --- | --- | --- |
| Mac with Apple Silicon | [Mac arm64](https://github.com/time7676/Bloodwake-Isometric/releases/latest/download/Bloodwake-macOS-arm64.zip) | Unzip and open Bloodwake.app. |
| Mac with Intel | [Mac x64](https://github.com/time7676/Bloodwake-Isometric/releases/latest/download/Bloodwake-macOS-x64.zip) | Unzip and open Bloodwake.app. |
| Windows x64 | [Windows](https://github.com/time7676/Bloodwake-Isometric/releases/latest/download/Bloodwake-Windows-x64.zip) | Extract the whole ZIP. Open the Bloodwake folder and run Bloodwake.exe. |
| Desktop browser | [Bloodwake.html](https://github.com/time7676/Bloodwake-Isometric/releases/latest/download/Bloodwake.html) | Save the file and open it in a browser with WebGL 2 enabled. |

Every download runs the same full game offline. The Mac apps aren't notarized and the Windows app is unsigned, so you may see a warning. The HTML file is handy if your machine blocks the app.

There are three pilot slots and the game autosaves every five seconds in battle. Saves stay local to the app or browser you play in.

## What can you do?

| Pick your city on Earth | Interrupt a kaiju attack over Tokyo Bay |
| --- | --- |
| ![Earth with the Tokyo Bay, Pacific Arc and Sunda Rift mission markers](docs/earth.jpg) | ![Vanguard stops the Ash Titan's district strike with its railgun](docs/battle.jpg) |
| **Protect the evacuation in low orbit** | **Take your ship back to HQ** |
| ![Missiles crossing the Pacific Arc convoy route above Earth](docs/orbit.jpg) | ![A docked flagship and maintenance crew at Yokosuka HQ](docs/dock.jpg) |

- Defend one of eight cities, from Tokyo to Jakarta to Rio. Fight a kaiju, a corporate fleet, or both. Your own bombs can flatten buildings too.
- Fly around the target. Let the cannons fire while you aim missiles, torpedoes and the railgun. Hit an exposed core and you can take a ship down in one shot.
- Launch a mech, call in a bombing run or open the hull cutaway to repair a damaged gun mid-fight.
- Start with Vanguard and work your way up to six flagships. Upgrade individual weapons, unlock captain skills and bring up to three escort ships into the next fight.
- Get the evacuation through orbit and close the Sunda Rift. Clear it to unlock a harder run.

## First flight

Try **Start campaign → Tokyo Bay → Mission briefing → Kaiju → Overdrive → Launch mission**.

Fly with **WASD**. Press **C** to circle the kaiju. Pick a weapon with **1–5**, aim and click. When the Titan starts charging a district strike, hit it with **5** and a click. If you just want to see what the whole ship can do, point at the target and press **Space**.

## What I used

| Job | Tools and references |
| --- | --- |
| Combat, AI and progression | [Blood](https://blood-lang.org/) 0.0.28, [WebAssembly](https://webassembly.org/), LLVM wasm-ld from [WASI SDK](https://github.com/WebAssembly/wasi-sdk) |
| 3D world, effects and cockpit | [Three.js](https://threejs.org/), WebGL 2, JavaScript, HTML, CSS, Canvas 2D and Web Audio |
| Development and artwork | [Codex](https://openai.com/codex/) with parallel agents, OpenAI image generation for concept art and the radio portrait, Sound for the original music |
| Earth and terrain | [NASA Blue Marble](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/), [night lights](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/), [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), Python, NumPy and Pillow |
| Desktop apps | [Node.js](https://nodejs.org/), npm, [Electron](https://www.electronjs.org/), Electron Packager, macOS codesign and ZIP |
| Testing and release | Blood tests, [Playwright](https://playwright.dev/), Chrome, Chromium, WebKit, SwiftShader, Rosetta, Git, GitHub CLI and GitHub Actions |
| Gameplay capture and type | [FFmpeg](https://ffmpeg.org/), img2webp, Barlow, Barlow Condensed, IBM Plex Mono and Noto Serif JP |

I kept going back to benkimchi's [devlog](https://www.youtube.com/watch?v=TR2IKv5xa-0), [kaiju battle](https://www.youtube.com/watch?v=TpX8BFUnHwQ) and [weapons footage](https://www.youtube.com/watch?v=w5IffKhXDZM). The part I wanted to get right was how slowly a ship that big should move while all those guns are going off.

[Controls, ship stats and build instructions](GUIDE.md) · [Release checklist](BACKLOG.md) · [MIT license](LICENSE) · [Asset credits](assets/CREDITS.txt)

Hope you guys have fun!

If you want to collaborate on something, send me an email at [lohchupeng.jp@gmail.com](mailto:lohchupeng.jp@gmail.com).

Julian

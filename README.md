# 3D Elemental Reaction Simulator

An interactive 3D Computer Graphics course project built with **Three.js (WebGL2)**, **Vite**, and **Electron** (standalone desktop app).

## Download (Windows Standalone)
**[Download Latest Release (Portable `.exe`)](https://github.com/prioraj/elemental-reaction-simulator/releases/latest)** — no installation required, just double-click to run. *(If Windows SmartScreen shows an unsigned app notice, click **More info → Run anyway**.)*

## Screenshots

| Steam & Shock (`Fire + Water` & `Water + Electric`) | Block (`Earth + Water`) |
| --- | --- |
| ![Steam and Shock reactions](screenshots/shock-lightning.png) | ![Block reaction and overview](screenshots/block-and-overview.png) |

| Burn (`Fire + Nature`) | Spread (`Wind + Any`) |
| --- | --- |
| ![Burn reaction with rising flames](screenshots/burn-embers.png) | ![Spread helical vortex](screenshots/spread-vortex.png) |

## Elements (`1`–`7`)
| Key | Element | Appearance |
| --- | --- | --- |
| `1` | Fire | Solid glowing red sphere |
| `2` | Water | Solid glossy blue sphere |
| `3` | Ice | Solid light-blue crystalline sphere |
| `4` | Electric | Solid glowing purple sphere with orbiting arc ring |
| `5` | Wind | Semi-transparent white/pale-green sphere with swirling ring |
| `6` | Earth | Solid yellow-brown procedural stone sphere |
| `7` | Nature | Solid bright green sphere |

## The 6 Core Reactions
- **Steam** (`Fire + Water`): Fluffy white smoke puff; both orbs push apart.
- **Melt** (`Fire + Ice`): Cyan splash droplets; Ice orb flashes and shrinks temporarily (recovers smoothly).
- **Shock** (`Water + Electric`): Jagged multi-layer lightning arc connects the two orbs for 1.8s.
- **Burn** (`Fire + Nature`): Rising orange/amber flames engulf the Nature orb for 4s.
- **Spread** (`Wind + Any`): Helical vortex swirl tinted in the **other element's** color.
- **Block** (`Earth + Any`): Yellow flash "clink" and shock ring; orbs bounce apart without reacting.

## Controls
- **`1`–`7`** or click bottom bar: Select active element (shown in top-left corner badge)
- **Click any orb**: Force a reaction between your active element and that orb
- **Drag / Scroll**: Orbit and zoom the 3D camera
- **`Space`**: Pause / Resume simulation
- **Speed pills (`0.25×` – `2×`)**: Slow-motion or fast-forward
- **`+` / `−`**: Spawn active element orb or remove last orb
- **`G`**: Toggle Reaction Guide & live log (click any reaction card to preview it center-stage!)
- **`M`**: Mute / Unmute synthesized Web Audio sound effects
- **`R`**: Reset camera

## Computer Graphics Concepts Used
- **PBR Shading & Materials**: `MeshPhysicalMaterial` with clearcoat (Water/Ice), bump maps (Earth/Nature), emissives, and transparency (Wind)
- **Procedural Canvas Textures**: Generated stone albedo, noise bump maps, and soft radial particle sprites at runtime
- **Post-Processing**: `EffectComposer` + `UnrealBloomPass` + `ACESFilmicToneMapping` for smooth emissive glow
- **3D Raycasting**: Hover prediction tooltip and click-to-react interaction integrated with `OrbitControls`
- **Particle & Curve VFX**: Sprite-based smoke/splash/ember systems, dynamic `Line` lightning bolts, and `CatmullRomCurve3` helical `TubeGeometry` vortices
- **3D Collision Physics**: Axis-aligned bounding cube wall bounces with normal ripples and elastic sphere-sphere impulse resolution
- **World-to-Screen Projection**: Floating reaction badges projected from 3D coordinates into the HUD overlay

## Running & Building
```bash
# Browser dev server
npm run dev

# Build production web bundle
npm run build

# Launch as Electron desktop app
npm start

# Package standalone Windows portable executable (.exe)
npm run dist:win
```

# 3D Elemental Reaction Simulator — Genshin Impact Edition

An interactive 3D Computer Graphics course project built with **Three.js (WebGL2)**, **Vite**, and **Electron** (standalone desktop app), featuring the full **7-element Genshin Impact reaction system**.

## Download (Windows Standalone)
**[Download Latest Release (Portable `.exe`)](https://github.com/prioraj/elemental-reaction-simulator/releases/latest)** — no installation required, just double-click to run. *(If Windows SmartScreen shows an unsigned app notice, click **More info → Run anyway**.)*

## Screenshots

| Frozen (`Hydro + Cryo`) & Bloom (`Hydro + Dendro`) | Shatter (`Frozen + Geo`) |
| --- | --- |
| ![Frozen ice shell and Dendro Core](screenshots/genshin-frozen-bloom.png) | ![Shatter flying 3D ice shards](screenshots/genshin-shatter.png) |

| Electro-Charged & Vaporize | Burning (`Pyro + Dendro`) |
| --- | --- |
| ![Steam and Shock reactions](screenshots/shock-lightning.png) | ![Burn reaction with rising flames](screenshots/burn-embers.png) |

## Elements (`1`–`7`)
| Key | Element | Appearance |
| --- | --- | --- |
| `1` | **Pyro** | Solid glowing red sphere |
| `2` | **Hydro** | Solid glossy blue sphere |
| `3` | **Cryo** | Solid cyan / light-blue sphere |
| `4` | **Electro** | Solid glowing purple sphere with orbiting ring |
| `5` | **Anemo** | Semi-transparent pale green / white sphere with swirling ring |
| `6` | **Geo** | Solid yellow / amber procedural stone sphere |
| `7` | **Dendro** | Solid bright green sphere |

## Full Elemental Reaction System

### Core & Transformative
- **Vaporize** (`Pyro + Hydro`): Fluffy white steam puff + push apart
- **Melt** (`Pyro + Cryo`): Cyan splash burst + Cryo orb flashes and shrinks temporarily
- **Overloaded** (`Pyro + Electro`): Fiery purple/orange blast + strong AoE knockback
- **Frozen** (`Hydro + Cryo`): Encases orb in a translucent faceted ice shell, halts motion, applies Frozen aura
  - **Shatter** (`Frozen + Geo` or heavy impact): Ice shell explodes into flying 3D shards
- **Electro-Charged** (`Hydro + Electro`): Jagged purple/blue lightning arcs between orbs for 1.8 s + Electro-Charged aura
- **Superconduct** (`Cryo + Electro`): Icy-purple shockwave burst
- **Burning** (`Pyro + Dendro`): Rising orange flames + persistent Burning aura (4.5 s)

### Anemo & Geo
- **Swirl** (`Anemo + Pyro / Hydro / Cryo / Electro`): Helical vortex colored by the absorbed element
- **Crystallize** (`Geo + Pyro / Hydro / Cryo / Electro`): Spawns a floating glowing elemental shield shard crystal

### Dendro Multi-Element Chains
- **Bloom** (`Hydro + Dendro`): Spawns a temporary floating green **Dendro Core** (seed) with countdown ring
  - **Burgeon** (`Dendro Core + Pyro`): Large AoE orange/green explosion + knockback
  - **Hyperbloom** (`Dendro Core + Electro`): Homing green/purple beam projectile curving to the nearest target
- **Quicken** (`Electro + Dendro`): Applies a pulsing **Quicken** aura (6 s)
  - **Aggravate** (`Quicken + Electro`): Bright purple spark burst
  - **Spread** (`Quicken + Dendro`): Bright green spark burst

### Intentional No-Reaction Feedback
- `Anemo + Geo`, `Anemo + Dendro`, `Geo + Dendro`, and same-element pairs play a subtle gray fizzle & bounce ("No Reaction").

## Controls & Modes
- **`1`–`7`**: Select active element (shown in top-left corner badge)
- **`Tab`** (or bottom toolbar button): Toggle **React Mode** ↔ **Spawn Mode**
  - *React Mode*: Click any orb or Dendro Core to trigger a reaction
  - *Spawn Mode*: Click anywhere in the arena to spawn a new orb of the active element for chain-reaction testing
- **`H`** (or top-right button): Toggle the grouped **Reaction Cheatsheet** (click any card to stage a live demo!)
- **`Space`**: Pause / Resume • **`0.25×`–`2×`**: Slow-Mo / Speed
- **`+` / `−`**: Spawn active orb / remove last orb • **`Reset`**: Restore all 7 orbs
- **`M`**: Mute / Unmute Web Audio SFX • **`R`**: Reset Camera • **Drag / Scroll**: Orbit & zoom

## Running & Building
```bash
npm run dev       # Browser dev server
npm run build     # Build production web bundle
npm start         # Launch as Electron desktop app
npm run dist:win  # Package standalone Windows portable .exe
```

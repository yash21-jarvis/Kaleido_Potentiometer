# Kaleido Potentiometer — The Tidal Prism (G1183)

An atmospheric 2D stained-glass physics puzzle game built with HTML5 Canvas, CSS3, and vanilla ES6+ JavaScript—zero frameworks, zero build step, and zero external image or audio dependencies.

## Story & Overview

You are the last **Prism Engineer** of the **Sunken Glass Kingdom**. Beneath the waves, five ancient stained-glass rose-window chambers power the realm through twin-motor crystalline circuits (**Motor A** and **Motor B**). As **Ebb** and **Flood** tides reverse current flow and symmetry axes drift out of alignment, you must slide glowing crystal shards along their tracks to balance voltage precisely and ignite the **Eternal Tidal Prism**.

## Features

- **5 Distinct Stained-Glass Chambers** with unique visual themes, mechanics, and music moods
- **Deterministic & Solvable Voltage Model** (`V_total` split across Twin Motors A & B with tide modifiers and axis alignment error)
- **Ebb & Flood Tide System** with Crystal Blue / Violet Prism current streaks, countdown badge, and 3-second Golden Glass pre-reversal warning
- **Symmetry Axes System** supporting fixed, offset, rotating, shifting, and interconnected axes, plus optional `[Q]` Alignment Assist guides
- **Stained-Glass UI/UX** with Gothic-arch panels, pearl stars, shell toggles, live HUD counters, and procedural Web Audio API sound & music
- **Desktop & Mobile Ready** with keyboard, mouse drag, and touch controls, `localStorage` persistence, and a Reduced Motion accessibility option

## Controls

| Action | Keyboard | Mouse / Touch |
|---|---|---|
| Slide selected shard | `A` / `D` or `◀` / `▶` | Drag shard along track or tap **SLIDE** buttons |
| Select shard | `W` / `S` or `▲` / `▼` | Click / tap shard |
| Switch network | `E` | Tap **NETWORK [E]** |
| Confirm & snap axis | `Space` | Tap **CONFIRM** |
| Toggle alignment assist | `Q` | Tap **ASSIST [Q]** |
| Restart chamber | `R` | Pause → **RESTART LEVEL** |
| Pause / Back | `ESC` | Tap Pause / Back button |

## The Five Chambers

1. **The Pearl Atrium (Easy — Tutorial):** Calm chamber, single rose window, fixed axis, contextual onboarding callouts.
2. **The Twin Current Gallery (Medium):** Two split glass lanes, two independent twin-motor circuits, Ebb & Flood tide reversals, offset axes.
3. **The Prism Labyrinth (Hard):** Three colour-tagged networks, multi-shard tracks, rotating symmetry axes.
4. **The Drowned Observatory (Very Hard):** Four connected lens systems, rapid tides, strong current nudges, shifting observatory axes.
5. **The Eternal Tidal Prism (Extreme — Finale):** Five interconnected networks, multi-stage restoration objective, and the kingdom restoration finale.

## Running Locally

Because the game uses ES6 modules (`<script type="module">`), serve the folder over a local static HTTP server:

```bash
# Using Node.js
npx serve .

# Or using Python 3
python -m http.server 8080
```

Then open `http://localhost:8080` (or the port printed by `serve`) in your browser.

## Project Structure

```
kaleido-potentiometer/
├── index.html
├── README.md
├── .gitignore
├── css/
│   ├── style.css
│   ├── interface.css
│   ├── menu.css
│   ├── gameplay.css
│   ├── animations.css
│   └── responsive.css
└── js/
    ├── main.js
    ├── game.js
    ├── interface.js
    ├── particles.js
    ├── potentiometer.js
    ├── controls.js
    ├── shards.js
    ├── collision.js
    ├── physics.js
    ├── voltage.js
    ├── twinMotors.js
    ├── player.js
    ├── symmetry.js
    ├── tides.js
    ├── levels.js
    ├── hud.js
    ├── scoring.js
    ├── storage.js
    └── audio.js
```

## Credits & Licensing

All visual artwork is rendered procedurally via HTML5 Canvas and CSS3. All sound effects and ambient music are synthesized procedurally via the Web Audio API. No external copyrighted assets are used.

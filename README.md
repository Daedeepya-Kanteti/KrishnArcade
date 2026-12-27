<div align="center">

<img src="public/logo.png" alt="KrishnArcade Logo" width="120" />

# KrishnArcade

*Relive the Wonder of Vrindavan.*

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=0b091f)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-0.188-f59e0b?style=for-the-badge&logo=threedotjs&logoColor=0b091f)](https://threejs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=0b091f)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-8-a855f7?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge)](LICENSE)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-Play%20Now-fbbf24?style=for-the-badge)](https://your-deployment-url.vercel.app)

</div>

---

## Table of Contents

1. [Project Overview and Objectives](#project-overview-and-objectives)
2. [Festival Theme and Concept](#festival-theme-and-concept)
3. [Game Features and Gameplay Mechanics](#game-features-and-gameplay-mechanics)
4. [Technology Stack and Tools Used](#technology-stack-and-tools-used)
5. [System Architecture and Project Structure](#system-architecture-and-project-structure)
6. [Installation, Setup, and Execution Instructions](#installation-setup-and-execution-instructions)
7. [Screenshots and Screen Recordings](#screenshots-and-screen-recordings)
8. [Project Documentation](#project-documentation)
9. [Credits and References](#credits-and-references)
10. [License](#license)

---

## Project Overview and Objectives

**KrishnArcade** is a browser-based 3D festival arcade built solo in **12 hours** for **Round 2 of the Unstop Igniters Club Festival-Based Game Development Challenge** (December 27, 2026).

It brings together **5 distinct Three.js mini-games**—totaling **50 handcrafted stages**—inside a single cohesive nocturnal Vrindavan hub that runs smoothly on both desktop and mobile browsers without downloads, external plugins, or mandatory sign-up.

### Key Objectives

- **Reimagine Classic Festival Folklore:** Translate five beloved childhood tales of Bal Krishna into quick, replayable 3D arcade loops with clear risk–reward mechanics.
- **Zero-Barrier Accessibility:** Launch instantaneously in any modern browser with Guest play, mouse/keyboard + swipe/touch controls, and safe-area mobile layout support.
- **Procedural Efficiency:** Construct 3D scenes, PBR surface textures, lighting, and sound effects procedurally to keep bundles lean, fast to load, and visually unified.
- **Rewarding Replayability:** Motivate mastery across all 50 levels with a 3-star rating system, Golden Makhan Drops economy, Wardrobe cosmetics, local leaderboard, and one-tap score sharing.

---

## Festival Theme and Concept

Rooted in **Krishnashtami (Janmashtami)** celebrations across **nocturnal Vrindavan**, every visual, musical, and interactive detail supports a warm, nostalgic festival mood:

- **Midnight-Indigo & Amber-Gold Palette:** Deep twilight skies (`#08132e`–`#150d2b`) contrasted with warm earthen diya illumination, shimmering Yamuna river reflections, drifting marigold petals, and twinkling stars.
- **Custom Scalloped Lotus Emblem:** A golden lotus mandala framing a peacock feather, bansuri flute, and glowing diya (`public/logo.png`) anchors the brand identity across the header and hero.
- **Bal Krishna Motif:** An animated low-poly Bal Krishna greets players inside the live 3D courtyard Hub backdrop—dynamically wearing whichever outfit is equipped from the Wardrobe—and returns as the hero across the arcade.
- **Nostalgic Storytelling:** Each mini-game evokes a distinct moment of Vrindavan folklore—racing through midnight lanes, shattering hanging clay matkas, building human Govinda pyramids, sneaking past watchful villagers for butter, and dancing across lotus pads on the moonlit Yamuna.

---

## Game Features and Gameplay Mechanics

### Mini-Games and Core Mechanics

All five featured mini-games are presented below in exact **Hub order** (10 levels each, 50 levels total):

| # | Mini-Game | Genre | Levels | Core Gameplay Mechanic |
| :-: | :--- | :--- | :-: | :--- |
| 1 | **Gokul Dash 3D** | 3D Lane Runner | 10 Levels | Sprint through three lantern-lit village lanes, dodge carts and barriers, leap over obstacles, and collect butter pots along each escalating stage. |
| 2 | **Matka Smash 3D** | 3D Slingshot · Combos | 10 Levels | Pull back and release the courtyard slingshot to shatter swaying earthen clay matkas, chain hits for combo bonuses, and avoid bronze decoys. |
| 3 | **Dahi Handi 3D** | 3D Pyramid Builder | 10 Levels | Interpret indirect height and wind clues to select the right Govinda human pyramid formation, spend a shared **3-hint budget** wisely across all 10 levels, and watch Bal Krishna climb to smash the hanging handi—or tumble dramatically on a wrong pick. |
| 4 | **Makhan Chor** | 3D Isometric Stealth | 10 Levels | Navigate a 6×6 courtyard grid with varied start/goal positions, weave past obstacles and patrolling guards' vision cones, toss peacock feathers as distractions, and claim the golden Makhan pot within the move limit. |
| 5 | **Kaliya Dodge 3D** | 3D River Survival | 10 Levels | Hop swiftly across seven floating lotus pads on the moonlit Yamuna to dodge lunging serpent strikes while collecting crisp golden flutes for streak multipliers. |

### Progression, Economy, and Key Features

- **3-Star Mastery System:** Every level awards `1–3` stars (`★ ★ ★`) based on performance (**150 stars maximum** across all 50 levels), displayed on level cards, the 10-level selector grid, and win modals.
- **Golden Makhan Drops Economy:** New players and Guests begin with **250 Golden Makhan Drops** and earn a flat **+5 Golden Makhan Drops** per level cleared, saved immediately to `localStorage` and displayed live in the Hub header, every active game HUD, the Wardrobe, and every win modal.
- **Bal Krishna Wardrobe:** Spend Golden Makhan Drops to unlock and equip festive outfits that visibly update Bal Krishna inside the live 3D Vrindavan Hub courtyard.
- **Festival Score & Local Leaderboard:** Combined scores across all mini-games update the overall Festival Score and local leaderboard alongside thematic sample rankings.
- **Guest & Local Profile Switcher (with Delete Account):** Play immediately as a Guest or create/switch local username profiles with isolated progress, drops, stars, unlocks, and Dahi Handi hint budgets—plus an inline confirmation **Delete Account** option that permanently clears a player's data and leaderboard entries.
- **One-Tap WhatsApp Sharing & Copy Score:** Share either an individual level win or your overall Festival Score directly to WhatsApp using pre-formatted emoji cards, paired with a **Copy Score** button for Discord and other platforms.
- **Ambient Flute Music & Procedural Web Audio SFX:** Embedded YouTube flute music looping from `0:10` paired with zero-asset Web Audio API sound effects (wooden button taps, ceramic shatters, chimes, footsteps, water ripples, pyramid tumbles, slingshot creaks, and victory/fail stingers), each independently toggleable.
- **High / Low Quality Mode:** High mode enables Three.js `UnrealBloomPass` + `OutputPass` post-processing, dynamic shadows, and the full animated 3D Hub courtyard; Low mode gracefully falls back to lightweight gradients and reduced particles for smooth FPS on low-end devices.
- **Interactive 3D Orbit Camera & Juice:** Mouse/trackpad drag and touch orbit controls across 3D scenes, paired with crisp micro-hitstop frames and camera shake on big impacts.

---

## Technology Stack and Tools Used

| Category | Technology / Tool | Role in KrishnArcade |
| :--- | :--- | :--- |
| **Frontend Framework** | React 19 + TypeScript | Component architecture, game shell, modals, and state management |
| **3D Engine & Post-Processing** | Three.js (`0.188`) | Real-time 3D scenes, `EffectComposer`, `UnrealBloomPass`, procedural geometry & PBR maps |
| **Styling & Iconography** | Tailwind CSS v4 + Lucide React | Responsive layout, glass/indigo styling, safe-area utilities, crisp icons |
| **Build Tool & Dev Server** | Vite 8 | Fast bundling, TypeScript builds, and local preview |
| **Audio** | Web Audio API + YouTube IFrame API | Synthesized SFX and looping ambient bansuri flute soundtrack |
| **Persistence** | Browser `localStorage` | Per-profile progress, stars, Golden Makhan Drops, Wardrobe, hints, and audio/quality preferences |
| **Hosting & Tooling** | Vercel, GitHub, Google AI Studio | Source control, deployment pipeline, and rapid prototyping |

---

## System Architecture and Project Structure

### High-Level Architecture

```text
┌──────────────────────────────────────────────────────────────────────┐
│                         src/App.tsx (Hub Shell)                      │
│   Profile Switcher · Festival Score · Drops · Wardrobe · Audio/GFX   │
└───────────┬──────────────────────────┬───────────────────────┬───────┘
            │                          │                       │
            ▼                          ▼                       ▼
┌───────────────────────┐  ┌───────────────────────┐  ┌────────────────┐
│  Live 3D Hub Backdrop │  │  5 Modular Mini-Games │  │ Shared Modals  │
│ VrindavanHubBackdrop  │  │  (own scene lifecycle │  │ LevelSelect,   │
│  (pauses on launch)   │  │   & GPU disposal)     │  │ Wardrobe,      │
│                       │  │  • GokulDash          │  │ Leaderboard,   │
│                       │  │  • MatkaSmash         │  │ PlayerName,    │
│                       │  │  • DahiHandi          │  │ StarRating     │
│                       │  │  • MakhanChor         │  │                │
│                       │  │  • KaliyaDodge        │  │                │
└───────────┬───────────┘  └───────────┬───────────┘  └────────┬───────┘
            └──────────────────┬───────┘                       │
                               ▼                               ▼
                 ┌───────────────────────────┐   ┌─────────────────────┐
                 │  src/three/ Asset Layer   │   │  src/utils/ Layer   │
                 │  cameraRig · models ·     │   │  storage · share ·  │
                 │  pbrMaterials ·           │   │  leaderboard ·      │
                 │  humanCharacter ·         │   │  cosmetics · sfx ·  │
                 │  per-game asset builders  │   │  sound              │
                 └───────────────────────────┘   └─────────────────────┘
```

### Repository Folder Structure

```text
KrishnArcade/
├── public/
│   ├── assets/
│   │   └── aistudio/                  # Static media assets
│   └── logo.png                       # Scalloped golden lotus emblem (256×256 PNG)
├── src/
│   ├── assets/
│   │   └── images/                    # Source image assets
│   ├── components/
│   │   ├── BackgroundMusic.tsx        # YouTube flute music player (loops from 0:10)
│   │   ├── ControlsCheatSheet.tsx     # Compact desktop & touch control guide
│   │   ├── FestiveArtwork.tsx         # Custom festive SVG icons & motifs
│   │   ├── FestiveBackdrop.tsx        # Lightweight fallback ambient backdrop
│   │   ├── GameHeader.tsx             # Shared compact HUD (level, stats, Drops, audio)
│   │   ├── LeaderboardModal.tsx       # Festival Score rankings & overall WhatsApp share
│   │   ├── LevelSelectModal.tsx       # 10-level grid selector with 3-star indicators
│   │   ├── NightSkyCanvas.tsx         # Procedural starfield canvas helper
│   │   ├── PlayerNameModal.tsx        # Profile switcher, Guest mode & Delete Account
│   │   ├── StarRating.tsx             # Star badges, WhatsApp share & Copy Score UI
│   │   ├── VrindavanHubBackdrop.tsx   # Live 3D nocturnal Vrindavan Hub courtyard
│   │   └── WardrobeModal.tsx          # Bal Krishna cosmetics shop & balance display
│   ├── games/
│   │   ├── DahiHandi.tsx              # Dahi Handi 3D (Govinda pyramid builder)
│   │   ├── GokulDash.tsx              # Gokul Dash 3D (3-lane midnight runner)
│   │   ├── KaliyaDodge.tsx            # Kaliya Dodge 3D (Yamuna river survival)
│   │   ├── MakhanChor.tsx             # Makhan Chor (isometric stealth puzzle)
│   │   └── MatkaSmash.tsx             # Matka Smash 3D (slingshot combo game)
│   ├── three/
│   │   ├── cameraRig.ts               # Mouse/trackpad & touch 3D orbit camera rig
│   │   ├── dahiPyramidAssets.ts       # Govinda rigs, formations & courtyard builder
│   │   ├── gokulDashAssets.ts         # Village lanes, carts & butter pot models
│   │   ├── humanCharacter.ts          # Articulated low-poly character builder & anims
│   │   ├── kaliyaAssets.ts            # Lotus pads, Kaliya hoods, flutes & lantern buoys
│   │   ├── makhanThemes.ts            # Courtyard themes, walls & stealth props
│   │   ├── matkaSmashAssets.ts        # Slingshot stand, hanging clay & bronze matkas
│   │   ├── models.ts                  # Bal Krishna, handi pot & shared 3D models
│   │   ├── pbrMaterials.ts            # Procedural bump/roughness maps & 3-point lights
│   │   └── sceneUtils.ts              # Renderer setup, fireflies, stars & disposal
│   ├── utils/
│   │   ├── cosmetics.ts               # Wardrobe outfit definitions & pricing
│   │   ├── leaderboard.ts             # Local leaderboard persistence & demo seeds
│   │   ├── sfx.ts                     # Procedural Web Audio API sound effects
│   │   ├── share.ts                   # WhatsApp share formatter & clipboard helper
│   │   ├── sound.ts                   # Shared festival audio triggers
│   │   └── storage.ts                 # Player profiles, stars, drops & hint saves
│   ├── App.tsx                        # Hub shell, routing, modals & state sync
│   ├── index.css                      # Tailwind CSS import & safe-area utilities
│   └── main.tsx                       # Application entry point
├── .env.example                       # Environment variable template (no secrets)
├── index.html                         # HTML entry point with metadata & viewport
├── LICENSE                            # MIT License
├── metadata.json                      # App name & description metadata
├── package.json                       # Scripts & dependencies
├── README.md                          # Project documentation
├── tsconfig.json                      # TypeScript configuration
└── vite.config.ts                     # Vite build configuration
```

---

## Installation, Setup, and Execution Instructions

### Prerequisites

- **Node.js** `v18+` (recommended `v20+`)
- **npm** `v9+`
- A modern WebGL-capable browser (Chrome, Edge, Firefox, or Safari)

### Local Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/<your-username>/KrishnArcade.git
   cd KrishnArcade
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open **`http://localhost:3000`** in your browser.

4. **Type-check and build for production:**
   ```bash
   npm run lint
   npm run build
   ```

5. **Preview the production build locally (optional):**
   ```bash
   npm run preview
   ```

### Deployment (Vercel)

KrishnArcade is a static Vite single-page app (`dist/`) requiring no backend server or API keys:

1. Push the repository to GitHub.
2. Import the repository into **Vercel** (auto-detected as Vite).
3. Build command: `npm run build` · Output directory: `dist`.

### Troubleshooting Notes

- **Audio autoplay:** Browsers block sound until the first click/tap/key press; interacting once unlocks both Web Audio SFX and the flute soundtrack.
- **Performance on older GPUs:** Toggle **Quality** to **Low** in the Hub top bar to disable `UnrealBloomPass` and simplify the Hub backdrop.

---

## Screenshots and Screen Recordings

> Place captured PNG/JPG screenshots and an optional GIF/MP4 demo inside `docs/screenshots/` using the filenames below so they render automatically on GitHub.

### Gameplay Demo / Screen Recording

- **Walkthrough Video / GIF:** Add `docs/screenshots/gameplay-demo.gif` or link your unlisted demo recording here:
  - ![KrishnArcade Gameplay Demo](docs/screenshots/gameplay-demo.gif)

### Screenshots

| Hub & Nocturnal Vrindavan 3D Backdrop | Gokul Dash 3D |
| :---: | :---: |
| ![KrishnArcade Hub](docs/screenshots/hub.png) | ![Gokul Dash 3D](docs/screenshots/gokul-dash.png) |

| Matka Smash 3D | Dahi Handi 3D |
| :---: | :---: |
| ![Matka Smash 3D](docs/screenshots/matka-smash.png) | ![Dahi Handi 3D](docs/screenshots/dahi-handi.png) |

| Makhan Chor | Kaliya Dodge 3D |
| :---: | :---: |
| ![Makhan Chor](docs/screenshots/makhan-chor.png) | ![Kaliya Dodge 3D](docs/screenshots/kaliya-dodge.png) |

---

## Project Documentation

### Controls Reference (Desktop & Mobile)

| Mini-Game | Desktop Controls | Mobile / Touch Controls | Camera |
| :--- | :--- | :--- | :--- |
| **Gokul Dash 3D** | `A`/`D` or `←`/`→` to switch lanes · `Space`/`W`/`↑` to jump | Swipe left/right to dodge · Swipe up to jump | Follow runner |
| **Matka Smash 3D** | Click & drag slingshot to aim, release to throw | Touch drag slingshot & release | Drag orbit / Reset |
| **Dahi Handi 3D** | Click a formation card, then **Build & Climb!** · **Hint** button | Tap a formation card, then **Build & Climb!** | Drag orbit / Reset |
| **Makhan Chor** | `WASD`/Arrows to move · `F` to toss distraction feather · Click tiles | Swipe, tap adjacent tiles, or on-screen D-pad | Drag orbit / Reset |
| **Kaliya Dodge 3D** | `WASD`/Arrows to hop between adjacent lotus pads | Swipe or tap adjacent lotus pads | Drag orbit / Reset |

### Economy, Hints, and Quality Tiers

| System | Rule / Behavior |
| :--- | :--- |
| **Starter Balance** | `250` Golden Makhan Drops for every new profile and Guest session |
| **Level Clear Reward** | Flat `+5` Golden Makhan Drops per level cleared (saved immediately) |
| **Star Mastery** | Up to `3` stars per level (`150` stars max across 5 games × 10 levels) |
| **Dahi Handi Hints** | Shared pool of `3` hints total per player across all 10 levels (persisted per username) |
| **High Quality Mode** | `UnrealBloomPass` + `OutputPass`, soft shadows, full live 3D Vrindavan Hub courtyard |
| **Low Quality Mode** | Direct rendering without bloom, lightweight Hub gradient fallback for high FPS |

### Additional Repository Files

- [`LICENSE`](LICENSE) — MIT License terms.
- [`package.json`](package.json) — Dependency versions and npm scripts (`dev`, `build`, `preview`, `lint`, `clean`).
- [`tsconfig.json`](tsconfig.json) — TypeScript strict compiler settings.
- [`metadata.json`](metadata.json) — Application name and description metadata.

---

## Credits and References

- **Ambient Background Music:** Bansuri flute track streamed via YouTube ([Watch on YouTube](https://www.youtube.com/watch?v=PW9bcDZ4hr0)), looped starting from `0:10`. All musical rights belong to the original creator/publisher.
- **3D Rendering & Libraries:** [Three.js](https://threejs.org/), [React](https://react.dev/), [Tailwind CSS](https://tailwindcss.com/), [Vite](https://vite.dev/), and [Lucide Icons](https://lucide.dev/).
- **Original Procedural Assets:** All 3D character models, courtyard environments, lotus pads, matkas, Govinda pyramids, procedural PBR surface textures, synthesized Web Audio API sound effects, and the scalloped lotus logo artwork (`public/logo.png`) were created specifically for KrishnArcade.

---

## License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for full details.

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

## Project Overview & Objectives

**KrishnArcade** is a browser-based 3D festival arcade built solo in **12 hours** for **Round 2 of the Unstop Igniters Club Festival-Based Game Development Challenge** (December 27, 2026).

The objective was to transform classic stories from Lord Krishna's childhood into crisp, joyful, bite-sized 3D web games that play effortlessly on both desktop and mobile browsers—no downloads, no external game engine bloat, and no sign-up barrier. Every courtyard, lotus pad, earthen matka, Govinda pyramid, and lantern-lit ripple is procedurally constructed in Three.js for fast loading and cohesive visual storytelling.

---

## Festival Theme & Concept

Inspired by **Krishnashtami (Janmashtami)** celebrations across **nocturnal Vrindavan**, KrishnArcade wraps all five games in a warm, nostalgic festival palette:

- **Midnight-Indigo & Amber-Gold Aesthetic:** Deep twilight skies (`#08132e`–`#150d2b`), shimmering river reflections, floating fireflies, marigold petals, and warm earthen diya glow.
- **Custom Scalloped Lotus Emblem:** A golden lotus mandala framing a peacock feather, bansuri flute, and glowing diya serves as the centerpiece brand mark across the header and hero.
- **Bal Krishna Motif:** An animated stylized Bal Krishna character greets players inside the live 3D Hub courtyard—wearing whichever cosmetic outfit is equipped from the Wardrobe—and returns across all mini-games.
- **Nostalgic Storytelling:** Each game reimagines a beloved pastime of little Krishna: dashing down Gokul lanes, smashing hanging earthen pots, climbing Dahi Handi human pyramids, sneaking past watchful villagers for butter, and dancing across lotus pads on the Yamuna river.

---

## Mini-Games & Gameplay Mechanics

KrishnArcade features **50 handcrafted stages** across **5 mini-games** (presented in exact Hub order):

| # | Mini-Game | Genre | Levels | Core Mechanic |
| :-: | :--- | :--- | :-: | :--- |
| 1 | **Gokul Dash 3D** | 3D Lane Runner | 10 Levels | Dodge village carts and barriers across three midnight lanes, leap obstacles, and collect butter pots before the finish line. |
| 2 | **Matka Smash 3D** | 3D Slingshot · Combos | 10 Levels | Pull back the courtyard slingshot to shatter swaying clay matkas, build combo chains for bonus points, and avoid metallic bronze decoys. |
| 3 | **Dahi Handi 3D** | 3D Pyramid Builder | 10 Levels | Read indirect height and wind clues to pick the right Govinda human pyramid formation, use a shared 3-hint budget wisely, and watch Bal Krishna climb to smash the hanging handi—or tumble on a wrong pick. |
| 4 | **Makhan Chor** | 3D Isometric Stealth | 10 Levels | Weave through lantern-lit courtyard grids, navigate around obstacles and patrolling guards' vision cones, toss peacock feathers as distractions, and claim the golden butter pot. |
| 5 | **Kaliya Dodge 3D** | 3D River Survival | 10 Levels | Hop swiftly across seven floating lotus pads on the moonlit Yamuna to evade lunging serpent strikes while collecting glowing golden flutes for streak multipliers. |

---

## Key Features

- **3-Star Mastery System:** Every level awards up to 3 stars (`★ ★ ★`) based on performance (up to 150 total stars across all 50 levels), tracked per game card, level selector, and win modal.
- **Golden Makhan Drops Economy:** New players and Guests start with **250 Golden Makhan Drops** and earn a flat **+5 Golden Makhan Drops** for every level cleared, displayed live inside the Hub bar, active game HUDs, Wardrobe, and win modals.
- **Wardrobe Cosmetics:** Spend Golden Makhan Drops to unlock and equip festive outfits for Bal Krishna that update live inside the 3D nocturnal Vrindavan Hub backdrop.
- **Festival Score & Leaderboard:** Cumulative scores across all mini-games feed into the overall Festival Score and local leaderboard alongside thematic sample rankings.
- **Guest & Local Profile Switcher:** Play immediately as a Guest or create/switch between local username profiles with isolated `localStorage` saves, plus an inline **Delete Account** confirmation flow that permanently removes a profile's progress, drops, stars, unlocks, and leaderboard entries.
- **One-Tap WhatsApp Sharing & Copy Score:** Share either an individual level win or your overall Festival Score directly to WhatsApp via pre-formatted emoji cards, with a **Copy Score** button alongside it for Discord and other apps.
- **Ambient Flute Music & Procedural SFX:** Seamless YouTube flute background music looping from `0:10` paired with zero-asset Web Audio API sound effects (taps, ceramic shatters, chimes, footsteps, water ripples, topples, and stingers), each with its own independent mute toggle.
- **High / Low Quality Toggle:** High mode enables Three.js post-processing (`UnrealBloomPass` + `OutputPass`), dynamic lighting, and the full animated 3D Hub courtyard; Low mode gracefully falls back to lightweight gradients and lower particle overhead for smooth performance on any device.
- **Responsive Desktop & Mobile Controls:** Full keyboard, mouse/trackpad drag, swipe, and touch support with interactive 3D orbit cameras, micro-hitstop/screen-shake impacts, safe-area inset padding, and an on-screen controls cheat sheet.

---

## Tech Stack & Tools Used

| Category | Technology |
| :--- | :--- |
| **UI Framework** | React 19 & TypeScript |
| **3D Graphics & Post-Processing** | Three.js (`UnrealBloomPass`, `EffectComposer`, procedural PBR textures & geometry) |
| **Styling & Icons** | Tailwind CSS v4 & Lucide React |
| **Build Tool** | Vite 8 |
| **Audio** | Web Audio API (procedural SFX) + YouTube IFrame API (ambient flute loop) |
| **Persistence** | Browser `localStorage` |
| **Hosting & Tooling** | Vercel, GitHub, and Google AI Studio |

---

## System Architecture & Project Structure

KrishnArcade follows a clean modular React + Three.js architecture where each mini-game owns its scene lifecycle, disposes GPU resources cleanly on exit, and reports scores/stars/drops back to the centralized app shell:

```text
KrishnArcade/
├── public/
│   ├── assets/
│   │   └── aistudio/
│   └── logo.png                       # Scalloped golden lotus emblem
├── src/
│   ├── assets/
│   │   └── images/
│   ├── components/
│   │   ├── BackgroundMusic.tsx        # YouTube flute music player (loops from 0:10)
│   │   ├── ControlsCheatSheet.tsx     # Compact desktop & touch control overlay
│   │   ├── FestiveArtwork.tsx         # Custom festive SVG icons & motifs
│   │   ├── FestiveBackdrop.tsx        # Lightweight fallback ambient backdrop
│   │   ├── GameHeader.tsx             # Shared compact HUD with Drops & audio toggles
│   │   ├── LeaderboardModal.tsx       # Festival Score leaderboard & overall share
│   │   ├── LevelSelectModal.tsx       # 10-level grid selector with 3-star display
│   │   ├── NightSkyCanvas.tsx         # Starfield canvas helper
│   │   ├── PlayerNameModal.tsx        # Profile switcher, Guest mode & Delete Account
│   │   ├── StarRating.tsx             # Star badges, WhatsApp share & Copy Score UI
│   │   ├── VrindavanHubBackdrop.tsx   # Live 3D nocturnal Vrindavan courtyard behind Hub
│   │   └── WardrobeModal.tsx          # Bal Krishna cosmetics shop & balance pill
│   ├── games/
│   │   ├── DahiHandi.tsx              # Dahi Handi 3D (pyramid builder)
│   │   ├── GokulDash.tsx              # Gokul Dash 3D (3-lane runner)
│   │   ├── KaliyaDodge.tsx            # Kaliya Dodge 3D (Yamuna river survival)
│   │   ├── MakhanChor.tsx             # Makhan Chor (isometric stealth puzzle)
│   │   └── MatkaSmash.tsx             # Matka Smash 3D (slingshot combo game)
│   ├── three/
│   │   ├── cameraRig.ts               # Mouse/trackpad & touch 3D orbit camera rig
│   │   ├── dahiPyramidAssets.ts       # Govinda rigs, formations & courtyard builder
│   │   ├── gokulDashAssets.ts         # Village lane tiles, carts & butter pot props
│   │   ├── humanCharacter.ts          # Articulated low-poly character builder & anims
│   │   ├── kaliyaAssets.ts            # Lotus pads, Kaliya hoods, flutes & lantern buoys
│   │   ├── makhanThemes.ts            # Courtyard themes, walls & stealth level props
│   │   ├── matkaSmashAssets.ts        # Slingshot stand, hanging clay/bronze matkas
│   │   ├── models.ts                  # Bal Krishna, handi pot & shared 3D models
│   │   ├── pbrMaterials.ts            # Procedural bump/roughness maps & 3-point lights
│   │   └── sceneUtils.ts              # Renderer setup, fireflies, stars & disposal
│   ├── utils/
│   │   ├── cosmetics.ts               # Wardrobe outfit definitions & pricing
│   │   ├── leaderboard.ts             # Local leaderboard storage & demo seed entries
│   │   ├── sfx.ts                     # Procedural Web Audio API sound effects
│   │   ├── share.ts                   # WhatsApp share URL builder & clipboard helper
│   │   ├── sound.ts                   # Shared festival audio triggers
│   │   └── storage.ts                 # Player profiles, stars, drops & hint saves
│   ├── App.tsx                        # Hub shell, routing, modals & state sync
│   ├── index.css                      # Tailwind CSS import & safe-area utilities
│   └── main.tsx                       # Application entry point
├── .env.example
├── index.html
├── LICENSE                            # MIT License
├── metadata.json
├── package.json
├── README.md
├── tsconfig.json
└── vite.config.ts
```

---

## Installation & Local Setup

### Prerequisites
- **Node.js** `v18+` (recommended `v20+`)
- **npm** `v9+`

### Steps

1. **Clone the repository:**
   ```bash
   git clone https://github.com/<your-username>/KrishnArcade.git
   cd KrishnArcade
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

4. **Type-check and build for production:**
   ```bash
   npm run lint
   npm run build
   ```

5. **Preview the production build locally (optional):**
   ```bash
   npm run preview
   ```

---

## Screenshots

> Drop PNG or JPG captures inside `docs/screenshots/` matching the filenames below so they render automatically on GitHub.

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

## Credits & References

- **Ambient Background Music:** Bansuri flute background track streamed via YouTube ([Watch on YouTube](https://www.youtube.com/watch?v=PW9bcDZ4hr0)), looped starting from `0:10`. All musical rights belong to the original creator/publisher.
- **3D Rendering Engine:** [Three.js](https://threejs.org/)
- **Frontend & Styling:** [React](https://react.dev/), [Tailwind CSS](https://tailwindcss.com/), [Vite](https://vite.dev/), and [Lucide Icons](https://lucide.dev/)
- **Original Procedural Assets:** All 3D models, courtyard environments, procedural PBR surface textures, synthesized Web Audio SFX, and the scalloped lotus emblem artwork (`public/logo.png`) were created specifically for KrishnArcade.

---

## License

This project is released under the **MIT License**. See the [LICENSE](LICENSE) file for the full text.

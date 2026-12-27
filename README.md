<div align="center">

<img src="public/logo.png" alt="KrishnArcade Logo" width="120" />

# 🦚 KrishnArcade — Relive the Wonder of Vrindavan.
### *A Festive 3D Web Arcade Celebrating Krishnashtami Across 50 Interactive Levels*

[![Live Demo](https://img.shields.io/badge/Live_Demo-krishn--arcade.vercel.app-F59E0B?style=for-the-badge&logo=vercel&logoColor=white)](https://krishn-arcade.vercel.app)
[![Tech Stack](https://img.shields.io/badge/Stack-React_19_%7C_Three.js_%7C_Tailwind_CSS_4_%7C_Vite_8-4F46E5?style=for-the-badge)](https://krishn-arcade.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=for-the-badge)](./LICENSE)
[![Challenge](https://img.shields.io/badge/Unstop_Round_2-12--Hour_Solo_Build-EC4899?style=for-the-badge)](https://krishn-arcade.vercel.app)

</div>

---

## 🔗 Live Published Game

> **Play directly in your browser (desktop & mobile — no install required):**
> ### 🌐 **https://krishn-arcade.vercel.app**

---

## ⚡ Quick Start & Evaluation Guide

KrishnArcade uses **100% client-side storage (`localStorage`)** so every evaluator begins with a completely clean, isolated session with no login walls or backend setup.

1. Open **[krishn-arcade.vercel.app](https://krishn-arcade.vercel.app)**.
2. Enter any username (e.g., `VrindavanPlayer`, `LotusRunner`) or click **Play as Guest**.
3. You immediately start with **250 Golden Makhan Drops (Coins)** so you can test both arcade progression and the **Wardrobe** cosmetics right away.
4. Pick any of the **5 mini-games** from the live 3D Vrindavan Hub, earn up to **3 stars** per level, and share your scores directly via **WhatsApp** (or **Copy Score**).

---

## 💡 Project Overview & Objectives

Built solo in **12 hours** for **Round 2 of the Festival-Based Game Development Challenge** (Unstop Igniters Club, SRM University-AP — December 27, 2026), **KrishnArcade** reimagines **Krishnashtami** as a cohesive, browser-based **3D mini-game anthology** rather than a single static game.

### Core Objectives
- **Cultural Storytelling Through Gameplay:** Translate iconic childhood legends of Bal Krishna—stealthy butter raids, river dances, Dahi Handi human pyramids, slingshot matka smashing, and midnight sprints—into distinct, tactile 3D game mechanics.
- **High Accessibility & Instant Play:** Zero downloads, zero logins, responsive desktop + touch mobile controls, and a **High/Low visual quality toggle** so it runs smoothly across both laptops and phones.
- **Arcade Polish & Replayability:** Unify all 5 games under a single economy (**Golden Makhan Drops**), a **3-star mastery system** across **50 total levels**, cosmetic unlocks, and a local **Leaderboard**.

---

## 🪔 Festival Theme & Concept

**Festival:** **Krishnashtami (Janmashtami)** — celebrating the birth, mischief, courage, and joy of Lord Krishna.

- **Nocturnal Vrindavan Aesthetic:** Warm **amber-gold** and **midnight-indigo** palette paired with a live 3D courtyard backdrop illuminated by glowing diyas, floating fireflies, drifting marigold petals, rippling water, and moonlit temple silhouettes.
- **Custom Emblem & Identity:** Features a bespoke scalloped golden lotus emblem (`public/logo.png`) paired with the hero tagline *"Relive the Wonder of Vrindavan."*
- **Ambient Soundscape:** Loops a calming classical bamboo flute track softly in the background alongside synthesized Web Audio API sound effects (SFX) for hops, smashes, button clicks, and level clears.

---

## 🎮 Mini-Games & Gameplay Mechanics

KrishnArcade features **5 distinct 3D mini-games**, each with **10 escalating levels (50 levels total)** and a **3-star performance rating**, listed in exact **Hub order**:

| # | Mini-Game | Genre & Levels | Core Gameplay Mechanic |
| :-: | :--- | :--- | :--- |
| **1** | **Gokul Dash 3D** | 3D Lane Runner · 10 Levels | Sprint across moonlit Vrindavan lanes, dodge wooden carts and barriers, leap obstacles, collect butter pots, and activate your Peacock Shield. |
| **2** | **Matka Smash 3D** | 3D Slingshot · Combos · 10 Levels | Pull back, arc your pebble across moonlit arches, shatter swaying clay matkas while chaining high-score combos, and avoid bronze decoys. |
| **3** | **Dahi Handi 3D** | 3D Pyramid Builder · 10 Levels | Read indirect height and wind clues (plus a shared **3-hint budget** across all 10 levels) to assemble the right Govinda human pyramid formation so Baby Krishna can climb upward and break the hanging Handi pot. |
| **4** | **Makhan Chor** | 3D Isometric Stealth · 10 Levels | Navigate a 6×6 sandstone courtyard with varied start/goal layouts, evade patrolling guards' vision cones, toss peacock feathers to distract, and claim the golden butter pot undetected. |
| **5** | **Kaliya Dodge 3D** | 3D River Survival · 10 Levels | Hop across 7 moonlit Yamuna lotus pads, outdance Kaliya's telegraphed strikes, and collect floating golden flutes for streak multipliers. |

---

## ✨ Key Platform Features

### 1. 🏠 Live 3D Vrindavan Hub & Centered HUD
- Real-time Three.js background scene with soft bloom lighting (`UnrealBloomPass` in **High** quality mode), pausing cleanly when a mini-game launches.
- Clean, centered translucent pill bar with **Festival Score**, **Golden Makhan Drops**, **Wardrobe**, **Leaderboard**, **Player Switcher**, **Quality Toggle (High/Low)**, **Flute Audio Toggle**, and **SFX Bell**.
- Custom scalloped lotus `public/logo.png` acting as a one-tap Home button.

### 2. 🧈 Golden Makhan Drops Economy & Wardrobe
- **Default Starter Balance:** Every new player and Guest profile starts with **250 Golden Makhan Drops**.
- **Consistent Level Rewards:** Clearing any level across all 5 mini-games awards a flat **+5 Golden Makhan Drops**, shown clearly in the top bar, active game HUD, Wardrobe, and every Win modal.
- **Wardrobe Cosmetics:** Spend earned Drops to unlock and equip festive Bal Krishna outfits that update live inside the 3D Vrindavan Hub courtyard and persist automatically per player in `localStorage`.

### 3. 🏆 Scoring, Profiles & Privacy
- **Local Multi-Profile Support:** Switch between usernames on the same device or play anonymously as a **Guest**.
- **Delete Account Control:** Permanently remove any saved profile's progress, stars, Golden Makhan Drops, Wardrobe unlocks, and Leaderboard entry in two taps with an inline confirmation step.
- **Zero Data Collection:** No external servers, trackers, or database credentials—everything stays safely inside the user's browser.

### 4. 📲 One-Tap WhatsApp Score Sharing
- Dedicated `src/utils/share.ts` utility generating formatted **WhatsApp** share links (`wa.me`) plus a one-click **Copy Score** fallback for both:
  - **Overall Festival Score** (from the Hub & Leaderboard).
  - **Individual Level Wins** (from every Level Complete modal).

### 5. 🎵 Audio & Performance Controls
- **Ambient Flute Player:** Embedded looping classical flute background track (`PW9bcDZ4hr0`, starting from `0:10`) with independent mute control.
- **Web Audio SFX:** Synthesized crisp chimes, ceramic shatters, footsteps, water ripples, topples, and feedback cues with a dedicated SFX toggle.
- **Adaptive Rendering:** Switch seamlessly between **High** (with `UnrealBloomPass` glow and live 3D Hub courtyard) and **Low** (battery/mobile-friendly fallback) modes.
- **Responsive Controls:** Supports keyboard, mouse/trackpad drag 3D orbit controls, swipe gestures, micro-hitstop/camera-shake impacts, and mobile touch/safe-area layouts.

---

## 🛠️ Technology Stack & Tools Used

| Category | Technology / Tool | Role |
| :--- | :--- | :--- |
| **Frontend Framework** | React 19 + TypeScript | Modular SPA architecture, Hub shell, modals, and state sync |
| **3D Engine & Post-Processing** | Three.js (`0.188`) | Real-time 3D scenes, `EffectComposer`, `UnrealBloomPass`, procedural geometry & PBR maps |
| **Styling & Icons** | Tailwind CSS v4 + Lucide React | Responsive glass/indigo styling, safe-area utilities, crisp icons |
| **Build Tool** | Vite 8 | Fast dev server, production bundling, and previews |
| **Audio** | Web Audio API + YouTube IFrame API | Synthesized SFX and looping ambient bansuri flute music |
| **Persistence** | Browser `localStorage` | Isolated player profiles, stars, Drops, Wardrobe, hints, and preferences |
| **Deployment & Tooling** | Vercel, GitHub, Google AI Studio | Live hosting, source control, and rapid development |

---

## 🏗️ System Architecture & Project Structure

```text
┌────────────────────────────────────────────────────────────────────────┐
│                       KrishnArcade Architecture                        │
└────────────────────────────────────────────────────────────────────────┘
                                    │
           ┌────────────────────────┴────────────────────────┐
           ▼                                                 ▼
┌───────────────────────────┐                     ┌───────────────────────────┐
│   UI & Hub Presentation   │                     │   3D Rendering & Audio    │
├───────────────────────────┤                     ├───────────────────────────┤
│ • React 19 SPA (Vite)     │                     │ • Three.js Scene Engine   │
│ • Tailwind CSS v4 Styling │◄───────────────────►│ • UnrealBloomPass (High)  │
│ • Centered Pill Header    │                     │ • 5 Mini-Game Modules     │
│ • Wardrobe & Leaderboard  │                     │ • Web Audio SFX + Flute   │
└───────────────────────────┘                     └───────────────────────────┘
           │                                                 │
           ▼                                                 ▼
┌───────────────────────────┐                     ┌───────────────────────────┐
│  Persistence & Profiles   │                     │     Sharing & Utilities   │
├───────────────────────────┤                     ├───────────────────────────┤
│ • localStorage Isolation  │                     │ • WhatsApp Share (wa.me)  │
│ • 250 Starter Drops       │                     │ • Copy Score Fallback     │
│ • +5 Drops / Level Clear  │                     │ • Delete Account Cleanup  │
│ • Guest & Multi-User      │                     │ • High/Low Quality State  │
└───────────────────────────┘                     └───────────────────────────┘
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
│   │   └── WardrobeModal.tsx          # Bal Krishna cosmetics shop & balance pill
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

## 💻 Installation, Setup & Execution

### Prerequisites
- **Node.js** `v18+` (recommended `v20+`)
- **npm** `v9+`
- Any modern WebGL-enabled browser (Chrome, Edge, Firefox, or Safari)

### Local Commands

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/KrishnArcade.git
cd KrishnArcade

# 2. Install dependencies
npm install

# 3. Start the local dev server (http://localhost:3000)
npm run dev

# 4. Type-check and build for production
npm run lint
npm run build

# 5. Preview the production build locally (optional)
npm run preview
```

---

### Gameplay Demo Video
https://drive.google.com/file/d/1nqu5L_9qmSF8pzWQGTE0YvZRC1fiXOV5/view?usp=drivesdk

### 📸 Screenshots

<table>
  <tr>
    <th width="50%">Hub &amp; Nocturnal Vrindavan 3D Backdrop</th>
    <th width="50%">Gokul Dash 3D</th>
  </tr>
  <tr>
    <td align="center"><img src="https://github.com/user-attachments/assets/be106392-52b0-4f21-b0ea-8a4a7766bd9d" width="100%" alt="KrishnArcade Hub" /></td>
    <td align="center"><img src="https://github.com/user-attachments/assets/d79b8f6f-bd64-4319-820d-70fa20cb51fe" width="100%" alt="Gokul Dash 3D" /></td>
  </tr>
  <tr>
    <th>Matka Smash 3D</th>
    <th>Dahi Handi 3D</th>
  </tr>
  <tr>
    <td align="center"><img src="https://github.com/user-attachments/assets/e5b3e5b6-7cef-48dc-bbd1-bb81e105b6c2" width="100%" alt="Matka Smash 3D" /></td>
    <td align="center"><img src="https://github.com/user-attachments/assets/95356e65-5939-4ea0-96b7-6eaf9f604650" width="100%" alt="Dahi Handi 3D" /></td>
  </tr>
  <tr>
    <th>Makhan Chor</th>
    <th>Kaliya Dodge 3D</th>
  </tr>
  <tr>
    <td align="center"><img src="https://github.com/user-attachments/assets/7eba5e17-d902-4747-bf08-41a0e82cf445" width="100%" alt="Makhan Chor" /></td>
    <td align="center"><img src="https://github.com/user-attachments/assets/d3d2b29b-bcfb-4614-ab20-9e9a8942a85c" width="100%" alt="Kaliya Dodge 3D" /></td>
  </tr>
</table>

---

## 📖 Controls & Documentation Summary

| Mini-Game | Desktop Controls | Mobile / Touch Controls |
| :--- | :--- | :--- |
| **Gokul Dash 3D** | `A`/`D` or `←`/`→` to switch lanes · `Space`/`W`/`↑` to jump | Swipe left/right to dodge · Swipe up to jump |
| **Matka Smash 3D** | Click & drag slingshot to aim, release to throw | Touch drag slingshot & release |
| **Dahi Handi 3D** | Select formation card · **Build & Climb!** · **Hint** (3 shared total) | Tap formation card · **Build & Climb!** |
| **Makhan Chor** | `WASD`/Arrows to move · `F` to distract · Click tiles | Swipe, tap adjacent tiles, or D-pad |
| **Kaliya Dodge 3D** | `WASD`/Arrows to hop across lotus pads | Swipe or tap adjacent lotus pads |

Additional project docs: [`LICENSE`](LICENSE) · [`package.json`](package.json) · [`tsconfig.json`](tsconfig.json) · [`metadata.json`](metadata.json)

---

## 🙏 Credits & References

- **Ambient Background Music:** Classical bansuri flute track streamed via YouTube ([Watch on YouTube](https://www.youtube.com/watch?v=PW9bcDZ4hr0)), looped starting from `0:10`. All musical rights belong to the original creator/publisher.
- **Libraries & Frameworks:** [React](https://react.dev/), [Three.js](https://threejs.org/), [Tailwind CSS](https://tailwindcss.com/), [Vite](https://vite.dev/), and [Lucide Icons](https://lucide.dev/).
- **Original Procedural Assets:** All 3D character models, courtyard environments, lotus pads, matkas, Govinda pyramids, procedural PBR textures, synthesized Web Audio API sound effects, and the custom scalloped lotus emblem (`public/logo.png`) were created specifically for KrishnArcade.

---

## 📜 License

This project is released under the **MIT License**. See [`LICENSE`](./LICENSE) for full details.

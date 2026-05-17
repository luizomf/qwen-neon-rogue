# Neon Rogue Grid

A fast-paced, neon-styled top-down arena survival game built with plain HTML, CSS, and JavaScript.

## How to Run

1. Clone or copy this folder to your local machine.
2. Open `index.html` in any modern web browser (Chrome, Firefox, Safari, Edge).
3. No server needed — just double-click the file!

> **Tip:** For the best experience, open it fullscreen in Chrome/Firefox on desktop, or play directly on mobile.

## Objective

**Collect all CORES (yellow diamonds) in each level to complete it.** Each level has a HUD counter showing how many cores you've collected out of the total needed (e.g., `CORES 2/5`). Once you collect them all, a "Level Complete" screen appears and you advance to the next, harder level.

## Controls

### Desktop
| Key | Action |
|-----|--------|
| `W` / `↑` / `Arrow Up` | Move up |
| `S` / `↓` / `Arrow Down` | Move down |
| `A` / `←` / `Arrow Left` | Move left |
| `D` / `→` / `Arrow Right` | Move right |
| `SPACE` or `K` | Dash (your attack!) |
| `ESC` or `P` | Pause / Resume |

### Mobile
- Use the **on-screen D-pad** to move.
- Tap the **DASH** button to dash and destroy enemies.
- Tap the **⏸** button to pause.

## Gameplay

### Dash = Your Attack
You do not have a separate weapon — your **dash is your attack**. Press SPACE/K (or tap the DASH button on mobile) to surge forward at high speed. While dashing, you are invulnerable to damage and **passing through an enemy will destroy them instantly** with an explosive particle effect. Dashes have a cooldown (shown by the purple/blue bar in the HUD).

Timing is key: dash *through* enemies rather than away from them to fight back!

### Collecting Cores
Each level spawns several yellow diamond-shaped cores scattered across the arena rooms. Walk over them to collect all of them. The required number scales with the level (at least 3, increasing by +1 per level). The HUD shows your progress as `CORES X/Y`.

### Enemies
| Enemy | Color | Shape | Behavior |
|-------|-------|-------|----------|
| **Chaser** | 🔴 Red | Triangle | Relentlessly pursues you |
| **Bouncer** | 🟠 Orange | Square | Moves in straight lines, bounces off walls unpredictably |
| **Spawner** | 🟣 Purple | Hexagon | Stays at range, spawns additional chasers periodically |
| **Shooter** | 🟢 Green | Pentagon | Keeps distance and fires projectiles at you |

### Tips
- Use dashes to destroy enemies — dash through them!
- Dash also makes you invulnerable for its brief duration — use it to slip past enemies or dodge projectiles.
- The dash cooldown bar (purple/blue) shows when you can dash again.
- Collecting all cores before losing all your health is the key to survival.

### Scoring

- Collecting a core: `5 × current level` points.
- Completing a level: `50 × current level` bonus points.
- Destroying an enemy with dash: double score (`2 × base value`).
- Your high score is saved in your browser's localStorage.

## Features

- Procedurally generated levels with rooms and obstacles
- 4 distinct enemy AI types with different behaviors
- Dash ability with cooldown — used as both attack and dodge
- Particle effects on damage, collection, dashing, spawning, and kills
- Responsive design — plays on both desktop and mobile
- Smooth neon visual style with glow effects
- HUD displays cores collected, health, dash cooldown, score, level, and high score
- Pause, restart, and next-level flow

## Tech

Built entirely with vanilla HTML5 Canvas, CSS3, and JavaScript ES6+. No frameworks, no libraries, no build tools.

## Development & Credits

- **Model:** `qwen3.6:35b-a3b-mxfp8` (high reasoning effort)
- **Harness:** Codex CLI (all single shot ephemeral)
- **Environment:** Debian Trixie Slim (Docker container)

### Generation Prompts

Built across these prompts:

#### Prompt 1

```bash
cat <<'EOF' | just run codex-ollama exec --ephemeral --yolo
Create a complete playable browser game in a new folder named qwen-neon-rogue.

Build it with plain HTML, CSS, and JavaScript only. No npm, no external assets, no CDN.

Game idea: "Neon Rogue Grid"
- Top-down arena game on a canvas.
- Player moves with WASD/arrows and can also be controlled with touch buttons on mobile.
- Player collects energy cores.
- Enemies chase the player with simple but believable AI.
- Add at least 3 enemy types with different behavior.
- Add obstacles/walls and collision.
- Add a dash ability with cooldown.
- Add score, health, level, high score via localStorage.
- Add pause, game over, restart, and next-level flow.
- Add particles or visual effects when collecting cores, dashing, or taking damage.
- Add simple procedural level generation so each level feels different.
- Make it responsive and playable on desktop and mobile.
- Keep the visual style polished: dark background, neon colors, readable HUD, smooth animations.

Files:
- index.html
- styles.css
- game.js
- README.md with run instructions and control list.

Important:
- Make it actually playable by opening index.html in a browser.
- Keep code readable and organized.
- Do not ask questions. Implement the full game.
EOF
```

#### Prompt 2

```bash
cat <<'EOF' | just run codex-ollama exec --ephemeral --yolo
Open the existing qwen-neon-rogue project and improve it as a real playable game.

Do not rewrite everything from scratch unless necessary. Preserve the plain HTML/CSS/JS setup.

Focus on:
- Better game feel: smoother movement, fair enemy speed, clear dash feedback.
- Make the arena fit the viewport better without hiding HUD or controls.
- Add a title/start screen and a short controls panel.
- Make enemies visibly different by shape, color, movement, and behavior.
- Ensure enemies do not spawn too close to the player.
- Make walls/collisions feel solid and predictable.
- Add a clear next-level moment when all cores are collected.
- Add game-over screen with restart.
- Add simple sound effects using Web Audio API only, no external files.
- Add comments only where they clarify non-obvious logic.
- Update README.md with what changed.

After editing, review the code yourself and fix obvious bugs.
EOF
```

#### Prompt 3

Via chat: add sound.

### Technical Notes

- **Tech Stack:** Pure HTML5 Canvas + CSS3 + Vanilla JS ES6+. Zero external assets, CDNs, or build tools. Fully offline-capable after initial load.

/* ============================================================
 *  NEON ROGUE GRID - Complete Game Engine
 * ============================================================ */

(function() {
    'use strict';

    // ===== CONSTANTS =====
    const TILE = 32;
    const CANVAS_WIDTH = 960;
    const CANVAS_HEIGHT = 640;
    const PLAYER_SIZE = 18;
    const ENEMY_SIZE = 16;
    const CORE_SIZE = 10;
    const WALL_COLOR = '#1a1a3a';
    const WALL_BORDER = '#2a2a5a';
    const FLOOR_COLOR = '#0d0d22';

    // Neon colors
    const COLORS = {
        player: '#00e5ff',
        playerDash: '#7c4dff',
        enemy1: '#ff1744',    // Chaser - red
        enemy2: '#ff6d00',    // Bouncer - orange
        enemy3: '#e040fb',    // Spawner - purple
        enemy4: '#76ff03',    // Shooter - green
        core: '#ffeb3b',
        wall: '#2a2a5a',
        floor: '#0d0d1a',
        dashTrail: '#7c4dff',
        particles: ['#ff1744', '#ff6d00', '#ffeb3b', '#00e5ff', '#7c4dff', '#76ff03']
    };

    
// ===== AUDIO SYSTEM =====
const AudioManager = (() => {
    let ctx = null;
    
    function getCtx() {
        if (!ctx) {
            ctx = new (window.AudioContext || window.webkitAudioContext)();
          }
        return ctx;
      }
    
     let masterGain = null;
    function initMaster() {
        if (!masterGain) {
            masterGain = getCtx().createGain();
            masterGain.gain.value = 0.5;
            masterGain.connect(getCtx().destination);
          }
        return masterGain;
      }
    
     let masterMuted = false;
    
    function playTone(freq, duration, type = 'sine', volume = 0.3, detune = 0) {
        const ctx = getCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        if (detune) osc.detune.value = detune;
        gain.gain.setValueAtTime(volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(initMaster());
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + duration);
      }
    
    function playNoise(duration, volume = 0.3, highpass = 100) {
        const ctx = getCtx();
        const bufferSize = ctx.sampleRate * duration;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
          }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = highpass;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        source.connect(filter);
        filter.connect(gain);
        gain.connect(initMaster());
        source.start(ctx.currentTime);
      }
    
    function playGlissando(startFreq, endFreq, duration, type = 'sine', volume = 0.3) {
        const ctx = getCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(startFreq, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(Math.max(endFreq, 20), ctx.currentTime + duration);
        gain.gain.setValueAtTime(volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(initMaster());
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + duration);
      }
    
    function playArpeggio(notes, speed = 80, volume = 0.25, type = 'square') {
        notes.forEach((freq, i) => {
            setTimeout(() => {
                const ctx = getCtx();
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = type;
                osc.frequency.value = freq;
                gain.gain.setValueAtTime(volume, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
                osc.connect(gain);
                gain.connect(initMaster());
                osc.start(ctx.currentTime);
                osc.stop(ctx.currentTime + 0.25);
              }, i * speed);
          });
      }
    
    return {
        playDash: () => playGlissando(400, 1200, 0.15, 'sine', 0.3),
        
        playCoreCollect: () => {
            playArpeggio([523.25, 659.25, 783.99, 1046.5], 50, 0.25, 'sine');
          },
        
        playEnemyDestroyed: () => {
            playNoise(0.25, 0.4, 200);
            setTimeout(() => playTone(80, 0.3, 'sawtooth', 0.3), 50);
          },
        
        playDamage: () => {
            playGlissando(300, 100, 0.15, 'square', 0.35);
            setTimeout(() => playNoise(0.1, 0.2, 500), 30);
          },
        
        playShoot: () => {
            playGlissando(800, 200, 0.2, 'sawtooth', 0.2);
          },
        
        playLevelComplete: () => {
            playArpeggio([261.63, 329.63, 392.00, 523.25, 659.25, 783.99], 100, 0.2, 'square');
          },
        
        playGameOver: () => {
            playArpeggio([392, 349.23, 329.63, 261.63, 196], 150, 0.25, 'sawtooth');
          },
        
        playMenuClick: () => {
            playTone(800, 0.08, 'sine', 0.15);
          },
        
        toggleMute: function() {
            masterMuted = !masterMuted;
            if (masterGain) {
                masterGain.gain.setValueAtTime(masterMuted ? 0 : 0.5, getCtx().currentTime);
              }
            return masterMuted;
          },
        
        init: () => { initMaster(); }
      };

      // ===== AUDIO UI CONTROLS =====
    document.getElementById('mute-btn').addEventListener('click', () => {
        const muted = AudioManager.toggleMute();
        document.getElementById('mute-btn').querySelector('.hud-label').textContent = muted ? '🔇' : '🔊';
     });

      // Audio feedback on menu buttons  
    document.querySelectorAll('.menu-btn, #resume-btn, #restart-btn-pause, #restart-btn-over, #next-level-btn').forEach(btn => {
        btn.addEventListener('click', () => AudioManager.playMenuClick());
     });

})();

// Start audio on first interaction
document.addEventListener('click', function() { AudioManager.init(); }, { once: true });
document.addEventListener('keydown', function() { AudioManager.init(); }, { once: true });

// ===== GAME STATE =====
    const STATE = {
        MENU: 0,
        PLAYING: 1,
        PAUSED: 2,
        GAME_OVER: 3,
        LEVEL_COMPLETE: 4,
        TRANSITION: 5
    };

    let state = STATE.MENU;
    let score = 0;
    let highScore = parseInt(localStorage.getItem('neonRogueHighScore')) || 0;
    let health = 100;
    const MAX_HEALTH = 100;
    let level = 1;
    let coresCollected = 0;
    let coresNeeded = 5;
    let playerDashCooldown = 0;
    const DASH_COOLDOWN_MAX = 3000; // ms
    let isDashing = false;
    let dashTimer = 0;

    // ===== CANVAS SETUP =====
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    function resizeCanvas() {
        const container = document.getElementById('game-container');
        const cw = container.clientWidth;
        const ch = container.clientHeight;
        const aspect = CANVAS_WIDTH / CANVAS_HEIGHT;

        let w, h;
        if (cw / ch > aspect) {
            h = ch;
            w = h * aspect;
        } else {
            w = cw;
            h = w / aspect;
        }

        canvas.style.width = Math.floor(w) + 'px';
        canvas.style.height = Math.floor(h) + 'px';
        canvas.width = CANVAS_WIDTH;
        canvas.height = CANVAS_HEIGHT;
    }

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    // ===== INPUT HANDLING =====
    const keys = {};
    const touchInput = { up: false, down: false, left: false, right: false };

    window.addEventListener('keydown', (e) => {
        keys[e.key.toLowerCase()] = true;
        if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key.toLowerCase())) {
            e.preventDefault();
        }
        handleKeyAction(e.key);
    });

    window.addEventListener('keyup', (e) => {
        keys[e.key.toLowerCase()] = false;
    });

    function handleKeyAction(key) {
        const k = key.toLowerCase();
        if (k === 'escape' || k === 'p') {
            togglePause();
        } else if ((k === ' ' || k === 'k') && state === STATE.PLAYING) {
            tryDash();
        } else if (k === 'enter' && state === STATE.MENU) {
            startGame();
        } else if (k === 'enter' && state === STATE.GAME_OVER) {
            restartGame();
        } else if (k === 'enter') {
            nextLevel();
        }
    }

    // Mobile touch controls
    const dpadButtons = document.querySelectorAll('.dpad-btn');
    dpadButtons.forEach(btn => {
        const dir = btn.dataset.dir;
        const start = () => { touchInput[dir] = true; btn.classList.add('active'); };
        const end = () => { touchInput[dir] = false; btn.classList.remove('active'); };

        btn.addEventListener('touchstart', (e) => { e.preventDefault(); start(); });
        btn.addEventListener('touchend', (e) => { e.preventDefault(); end(); });
        btn.addEventListener('touchcancel', (e) => { end(); });
        btn.addEventListener('mousedown', start);
        btn.addEventListener('mouseup', end);
        btn.addEventListener('mouseleave', end);
    });

    // Dash button (mobile)
    const dashBtn = document.getElementById('dash-btn');
    if (dashBtn) {
        const dStart = (e) => { e.preventDefault(); touchInput.dash = true; tryDash(); };
        const dEnd = () => { touchInput.dash = false; };
        dashBtn.addEventListener('touchstart', dStart);
        dashBtn.addEventListener('touchend', dEnd);
        dashBtn.addEventListener('mousedown', dStart);
        dashBtn.addEventListener('mouseup', dEnd);
    }

    // Pause button (mobile)
    const pauseBtn = document.getElementById('pause-btn');
    if (pauseBtn) {
        pauseBtn.addEventListener('click', togglePause);
    }

    // Menu buttons
    document.getElementById('start-btn').addEventListener('click', startGame);
    document.getElementById('resume-btn').addEventListener('click', togglePause);
    document.getElementById('restart-btn-pause').addEventListener('click', restartGame);
    document.getElementById('restart-btn-over').addEventListener('click', restartGame);
    document.getElementById('next-level-btn').addEventListener('click', nextLevel);

    // ===== ENTITY ARRAYS =====
    let player = null;
    let enemies = [];
    let cores = [];
    let particles = [];
    let walls = [];
    let projectiles = [];

    // ===== LEVEL MAP DATA =====
    const MAP_HEIGHT = Math.floor(CANVAS_HEIGHT / TILE);
    const MAP_WIDTH = Math.floor(CANVAS_WIDTH / TILE);

    /**
     * Check if a grid cell (x, y) is walkable floor.
     */
    function isFloorCell(gx, gy) {
        if (gx < 0 || gx >= MAP_WIDTH || gy < 0 || gy >= MAP_HEIGHT) return false;
        for (const w of walls) {
            const wx = Math.floor(w.x / TILE);
            const wy = Math.floor(w.y / TILE);
            if (wx === gx && wy === gy) return false;
        }
        return true;
    }

    /**
     * BFS pathfinding from grid start to grid end.
     * Returns true if a path exists through floor tiles.
     */
    function hasPath(gx1, gy1, gx2, gy2) {
        const visited = new Set();
        const queue = [{x: gx1, y: gy1}];
        visited.add(gx1 + ',' + gy1);

        while (queue.length > 0) {
            const cur = queue.shift();
            if (cur.x === gx2 && cur.y === gy2) return true;

            const dirs = [[0,-1],[0,1],[-1,0],[1,0]];
            for (const [dx, dy] of dirs) {
                const nx = cur.x + dx;
                const ny = cur.y + dy;
                const key = nx + ',' + ny;
                if (!visited.has(key) && isFloorCell(nx, ny)) {
                    visited.add(key);
                    queue.push({x: nx, y: ny});
                }
            }
        }
        return false;
    }

    /**
     * Try to find a floor cell in a room that has a valid path from the
     * player's starting room. Returns null if no spot found after retries.
     */
    function pickSpawnCell(room, startRoom) {
        const playerGx = Math.floor(player.x / TILE);
        const playerGy = Math.floor(player.y / TILE);
        let bestCell = null;
        const maxRetries = 30;

        for (let attempt = 0; attempt < maxRetries; attempt++) {
            const gx = room.x + Math.floor(Math.random() * room.w);
            const gy = room.y + Math.floor(Math.random() * room.h);
            if (!isFloorCell(gx, gy)) continue;

            // Check path from player's room center to this cell
            if (hasPath(playerGx, playerGy, gx, gy)) {
                return {gx, gy};
            }
        }

        // Fallback: just pick any valid floor cell in the room
        for (let attempt = 0; attempt < maxRetries * 3; attempt++) {
            const gx = room.x + Math.floor(Math.random() * room.w);
            const gy = room.y + Math.floor(Math.random() * room.h);
            if (isFloorCell(gx, gy)) return {gx, gy};
        }

        // Ultimate fallback: pick center of room
        const gx = Math.floor(room.x + room.w / 2);
        const gy = Math.floor(room.y + room.h / 2);
        if (isFloorCell(gx, gy)) return {gx, gy};
        return null;
    }

    function generateLevel(lvl) {
        walls = [];
        enemies = [];
        cores = [];
        projectiles = [];

        // Initialize floor map
        const map = [];
        for (let y = 0; y < MAP_HEIGHT; y++) {
            map[y] = [];
            for (let x = 0; x < MAP_WIDTH; x++) {
                map[y][x] = 0; // 0=floor, 1=wall
            }
        }

        // Outer walls
        for (let x = 0; x < MAP_WIDTH; x++) {
            map[0][x] = 1;
            map[MAP_HEIGHT-1][x] = 1;
        }
        for (let y = 0; y < MAP_HEIGHT; y++) {
            map[y][0] = 1;
            map[y][MAP_WIDTH-1] = 1;
        }

        // Procedural inner walls using room-based generation
        const numRooms = 3 + Math.min(lvl, 6);
        const rooms = [];

        for (let i = 0; i < numRooms; i++) {
            const rw = 2 + Math.floor(Math.random() * 5);
            const rh = 2 + Math.floor(Math.random() * 4);
            const rx = 1 + Math.floor(Math.random() * (MAP_WIDTH - rw - 2));
            const ry = 1 + Math.floor(Math.random() * (MAP_HEIGHT - rh - 2));

            // Check overlap
            let overlaps = false;
            for (const room of rooms) {
                if (rx < room.x + room.w + 1 && rx + rw + 1 > room.x &&
                    ry < room.y + room.h + 1 && ry + rh + 1 > room.y) {
                    overlaps = true;
                    break;
                }
            }

            if (!overlaps) {
                rooms.push({ x: rx, y: ry, w: rw, h: rh });
                for (let dy = 0; dy < rh; dy++) {
                    for (let dx = 0; dx < rw; dx++) {
                        map[ry + dy][rx + dx] = 0;
                    }
                }
            }
        }

        // Add random wall obstacles in open floor space
        const numObstacles = 3 + Math.floor(lvl * 1.5);
        for (let i = 0; i < numObstacles; i++) {
            const ox = 1 + Math.floor(Math.random() * (MAP_WIDTH - 2));
            const oy = 1 + Math.floor(Math.random() * (MAP_HEIGHT - 2));
            if (map[oy][ox] === 0 && !(ox >= 2 && ox <= 4 && oy >= 2 && oy <= 4)) {
                map[oy][ox] = 1;
            }
        }

        // Draw walls from map data
        for (let y = 0; y < MAP_HEIGHT; y++) {
            for (let x = 0; x < MAP_WIDTH; x++) {
                if (map[y][x] === 1) {
                    walls.push({
                        x: x * TILE,
                        y: y * TILE,
                        w: TILE,
                        h: TILE
                    });
                }
            }
        }

        // Player start in first room center
        player.x = (rooms[0].x + rooms[0].w / 2) * TILE;
        player.y = (rooms[0].y + rooms[0].h / 2) * TILE;

        // Spawn cores: exactly coresNeeded, each on a valid reachable tile in other rooms.
        // Cycle through non-starting rooms; multiple cores can be in same room if needed.
        coresNeeded = Math.max(3, 4 + lvl); // At least 3, scales with level
        const nonStartRooms = [];
        for (let r = 1; r < rooms.length; r++) {
            nonStartRooms.push(rooms[r]);
         }
        if (nonStartRooms.length === 0) {
             // Fallback: use the first room if there is only one
            nonStartRooms.push(rooms[0]);
         }
        for (let i = 0; i < coresNeeded; i++) {
            const room = nonStartRooms[i % nonStartRooms.length];
            const cell = pickSpawnCell(room, rooms[0]);
            if (cell) {
                cores.push({
                    x: (cell.gx + 0.5) * TILE,
                    y: (cell.gy + 0.5) * TILE,
                    size: CORE_SIZE,
                    pulse: Math.random() * Math.PI * 2,
                    collected: false
                 });
             }
         }
        // Spawn enemies in farthest rooms (not the starting room)
        const numEnemies = 2 + lvl;
        for (let i = 0; i < numEnemies && i < rooms.length - 1; i++) {
            const room = rooms[rooms.length - 1 - Math.min(i, rooms.length - 2)];
            const cell = pickSpawnCell(room, rooms[0]);
            if (cell) {
                const ex = (cell.gx + 0.5) * TILE;
                const ey = (cell.gy + 0.5) * TILE;

                // Choose enemy type based on level
                let type = 'chaser';
                if (lvl >= 2 && Math.random() < 0.3) type = 'bouncer';
                if (lvl >= 3 && Math.random() < 0.25) type = 'spawner';
                if (lvl >= 4 && Math.random() < 0.2) type = 'shooter';

                enemies.push(createEnemy(type, ex, ey));
            }
        }
    }

    // ===== ENEMY FACTORY =====
    function createEnemy(type, x, y) {
        const base = {
            x, y, type,
            size: ENEMY_SIZE,
            alive: true,
            flashTimer: 0,
            spawnAnim: 1.0
        };

        switch (type) {
            case 'chaser':
                return Object.assign(base, {
                    speed: 60 + level * 5,
                    hp: 2,
                    maxHp: 2,
                    color: COLORS.enemy1,
                    scoreValue: 10,
                    hitTimer: 0
                });
            case 'bouncer':
                return Object.assign(base, {
                    speed: 90 + level * 3,
                    hp: 3,
                    maxHp: 3,
                    color: COLORS.enemy2,
                    scoreValue: 20,
                    hitTimer: 0,
                    bounceDirX: (Math.random() - 0.5) * 2,
                    bounceDirY: (Math.random() - 0.5) * 2,
                    bounceTimer: 0
                });
            case 'spawner':
                return Object.assign(base, {
                    speed: 35 + level * 2,
                    hp: 4,
                    maxHp: 4,
                    color: COLORS.enemy3,
                    scoreValue: 30,
                    hitTimer: 0,
                    spawnTimer: 3 + Math.random() * 2,
                    spawnRadius: 180,
                    spawnCooldown: 5
                });
            case 'shooter':
                return Object.assign(base, {
                    speed: 40 + level * 3,
                    hp: 2,
                    maxHp: 2,
                    color: COLORS.enemy4,
                    scoreValue: 25,
                    hitTimer: 0,
                    shootTimer: 2 + Math.random(),
                    shootCooldown: 2.5,
                    shootSpeed: 180
                });
        }
    }

    // ===== PARTICLE SYSTEM =====
    function spawnParticles(x, y, count, color, speed = 120, life = 0.6) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = speed * (0.5 + Math.random() * 0.5);
            particles.push({
                x, y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                size: 2 + Math.random() * 3,
                color: Array.isArray(color) ? color[Math.floor(Math.random() * color.length)] : color,
                life: life * (0.5 + Math.random() * 0.5),
                maxLife: life * (0.5 + Math.random() * 0.5)
            });
        }
    }

    function updateParticles(dt) {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 0.97;
            p.vy *= 0.97;
            p.life -= dt;
            if (p.life <= 0) {
                particles.splice(i, 1);
            }
        }
    }

    function drawParticles() {
        for (const p of particles) {
            const alpha = Math.max(0, p.life / p.maxLife);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 6;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
    }

    // ===== PLAYER =====
    function initPlayer() {
        player = {
            x: CANVAS_WIDTH / 2,
            y: CANVAS_HEIGHT / 2,
            size: PLAYER_SIZE,
            speed: 160,
            invincibleTimer: 0,
            angle: 0,
            dashTrail: [],
            trailTimer: 0
        };
    }

    function updatePlayer(dt) {
        if (!player) return;

        let dx = 0, dy = 0;

        // Keyboard input
        if (keys['w'] || keys['arrowup']) dy -= 1;
        if (keys['s'] || keys['arrowdown']) dy += 1;
        if (keys['a'] || keys['arrowleft']) dx -= 1;
        if (keys['d'] || keys['arrowright']) dx += 1;

        // Touch input
        if (touchInput.up) dy -= 1;
        if (touchInput.down) dy += 1;
        if (touchInput.left) dx -= 1;
        if (touchInput.right) dx += 1;

        // Normalize diagonal
        if (dx !== 0 && dy !== 0) {
            dx *= 0.707;
            dy *= 0.707;
        }

        // Dash active - dash timer is tracked by dashTimer from outer scope
        if (isDashing) {
            dashTimer -= dt * 1000;
            if (dashTimer <= 0) {
                isDashing = false;
            }
            // Trail particles
            player.trailTimer += dt;
            if (player.trailTimer > 0.03) {
                spawnParticles(player.x, player.y, 1, COLORS.dashTrail, 20, 0.3);
                player.trailTimer = 0;
            }
        }

        const spd = isDashing ? player.speed * 2.5 : player.speed;

        // Move X
        let nx = player.x + dx * spd * dt;
        if (!checkWallCollision(nx, player.y, player.size)) {
            player.x = nx;
        } else {
            // Try sliding along walls
            const wallHit = getCollidingWalls(nx, player.y, player.size);
            if (wallHit) {
                for (const w of wallHit) {
                    if (dx > 0 && player.x + player.size / 2 < w.x) {
                        player.x = w.x - player.size / 2;
                    } else if (dx < 0 && player.x - player.size / 2 > w.x + w.w) {
                        player.x = w.x + w.w + player.size / 2;
                    }
                }
            }
        }

        // Move Y
        let ny = player.y + dy * spd * dt;
        if (!checkWallCollision(player.x, ny, player.size)) {
            player.y = ny;
        } else {
            const wallHit = getCollidingWalls(player.x, ny, player.size);
            if (wallHit) {
                for (const w of wallHit) {
                    if (dy > 0 && player.y + player.size / 2 < w.y) {
                        player.y = w.y - player.size / 2;
                    } else if (dy < 0 && player.y - player.size / 2 > w.y + w.h) {
                        player.y = w.y + w.h + player.size / 2;
                    }
                }
            }
        }

        // Keep in bounds
        player.x = Math.max(player.size / 2, Math.min(CANVAS_WIDTH - player.size / 2, player.x));
        player.y = Math.max(player.size / 2, Math.min(CANVAS_HEIGHT - player.size / 2, player.y));

        // Update dash cooldown
        if (playerDashCooldown > 0) {
            playerDashCooldown -= dt * 1000;
            if (playerDashCooldown < 0) playerDashCooldown = 0;
        }

        // Invincibility timer
        if (player.invincibleTimer > 0) {
            player.invincibleTimer -= dt * 1000;
        }

        // Rotate toward movement direction
        if (dx !== 0 || dy !== 0) {
            player.angle = Math.atan2(dy, dx);
        }
    }

    function drawPlayer() {
        if (!player) return;

        const px = player.x;
        const py = player.y;
        const s = player.size;

        // Draw dash trail
        for (const t of player.dashTrail) {
            ctx.globalAlpha = t.alpha * 0.4;
            ctx.fillStyle = COLORS.playerDash;
            ctx.shadowColor = COLORS.playerDash;
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(t.x, t.y, s / 2 * t.alpha, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;

        // Invincibility flash
        if (player.invincibleTimer > 0 && Math.floor(player.invincibleTimer / 80) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }

        // Glow
        const grd = ctx.createRadialGradient(px, py, 0, px, py, s * 1.5);
        grd.addColorStop(0, isDashing ? 'rgba(124,77,255,0.3)' : 'rgba(0,229,255,0.3)');
        grd.addColorStop(1, 'transparent');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(px, py, s * 1.5, 0, Math.PI * 2);
        ctx.fill();

        // Body
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(player.angle);

        // Diamond shape
        ctx.fillStyle = isDashing ? COLORS.playerDash : COLORS.player;
        ctx.shadowColor = isDashing ? COLORS.playerDash : COLORS.player;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(s / 2, 0);
        ctx.lineTo(0, -s / 2);
        ctx.lineTo(-s / 2, 0);
        ctx.lineTo(0, s / 2);
        ctx.closePath();
        ctx.fill();

        // Inner detail
        ctx.fillStyle = isDashing ? '#b388ff' : '#ffffff';
        ctx.globalAlpha *= 0.6;
        ctx.beginPath();
        ctx.moveTo(s / 4, 0);
        ctx.lineTo(0, -s / 4);
        ctx.lineTo(-s / 4, 0);
        ctx.lineTo(0, s / 4);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
    }

    function tryDash() {
        AudioManager.playDash();
        if (playerDashCooldown <= 0 && !isDashing) {
            isDashing = true;
            dashTimer = 200; // 200ms dash duration
            playerDashCooldown = DASH_COOLDOWN_MAX;

            spawnParticles(player.x, player.y, 15, COLORS.dashTrail, 80, 0.5);

            // Store dash trail positions
            const prevTrail = player.dashTrail || [];
            player.dashTrail = prevTrail;
        }
    }

    // ===== ENEMY UPDATE =====
    function updateEnemies(dt) {
        for (const e of enemies) {
            if (!e.alive) continue;

            // Spawn animation
            if (e.spawnAnim > 0) {
                e.spawnAnim -= dt * 2;
                continue;
            }

            const dx = player.x - e.x;
            const dy = player.y - e.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            switch (e.type) {
                case 'chaser':
                    if (dist > 0) {
                        moveEnemyToward(e, dx / dist, dy / dist, e.speed, dt);
                    }
                    break;

                case 'bouncer':
                    e.bounceTimer += dt;
                    if (e.bounceTimer > 1.5) {
                        if (dist > 0) {
                            e.bounceDirX = dx / dist;
                            e.bounceDirY = dy / dist;
                        }
                        e.bounceTimer = 0;
                    }
                    moveEnemyToward(e, e.bounceDirX, e.bounceDirY, e.speed, dt);
                    break;

                case 'spawner':
                    if (dist > 150) {
                        moveEnemyToward(e, dx / dist, dy / dist, e.speed, dt);
                    } else if (dist < 110) {
                        moveEnemyToward(e, -dx / dist, -dy / dist, e.speed * 0.7, dt);
                    }

                    // Spawn logic
                    e.spawnTimer -= dt;
                    if (e.spawnTimer <= 0 && enemies.length < 20) {
                        const angle = Math.random() * Math.PI * 2;
                        const sx = e.x + Math.cos(angle) * 30;
                        const sy = e.y + Math.sin(angle) * 30;
                        enemies.push(createEnemy('chaser', sx, sy));
                        spawnParticles(sx, sy, 8, COLORS.enemy3, 60, 0.4);
                        e.spawnTimer = e.spawnCooldown;
                    }
                    break;

                case 'shooter':
                    // Keep distance and shoot
                    if (dist < 200) {
                        moveEnemyToward(e, -dx / dist, -dy / dist, e.speed * 0.7, dt);
                    } else if (dist > 300) {
                        moveEnemyToward(e, dx / dist, dy / dist, e.speed * 0.5, dt);
                    }

                    e.shootTimer -= dt;
                    if (e.shootTimer <= 0 && dist < 400) {
                        const angle = Math.atan2(dy, dx);
AudioManager.playShoot();
                        projectiles.push({
                            x: e.x, y: e.y,
                            vx: Math.cos(angle) * e.shootSpeed,
                            vy: Math.sin(angle) * e.shootSpeed,
                            size: 5,
                            life: 4,
                            enemy: true
                        });
                        spawnParticles(e.x, e.y, 4, COLORS.enemy4, 30, 0.2);
                        e.shootTimer = e.shootCooldown;
                    }
                    break;
            }

            // Flash timer
            if (e.flashTimer > 0) e.flashTimer -= dt * 1000;

            // Wall collision for enemies - slide along walls
            const exX = e.x;
            const exY = e.y;

            if (checkWallCollision(e.x, e.y, e.size)) {
                // Simple bounce from walls
                const wallHit = getCollidingWalls(e.x, e.y, e.size);
                if (wallHit && wallHit.length > 0) {
                    if (e.type === 'bouncer') {
                        e.bounceDirX = -e.bounceDirX + (Math.random() - 0.5) * 0.5;
                        e.bounceDirY = -e.bounceDirY + (Math.random() - 0.5) * 0.5;
                    } else {
                        // push back
                        e.x -= Math.sin(Date.now() * 0.01) * dt * 30;
                        e.y -= Math.cos(Date.now() * 0.013) * dt * 30;
                    }
                }
            }

            // Keep in bounds
            e.x = Math.max(e.size / 2, Math.min(CANVAS_WIDTH - e.size / 2, e.x));
            e.y = Math.max(e.size / 2, Math.min(CANVAS_HEIGHT - e.size / 2, e.y));

            // ===== PLAYER ENEMY COLLISION =====
            const pdx = player.x - e.x;
            const pdy = player.y - e.y;
            const pDist = Math.sqrt(pdx * pdx + pdy * pdy);
            const collisionDist = (player.size + e.size) / 2.5;

            if (pDist < collisionDist) {
                if (isDashing) {
                    // ===== DASH ATTACK: dash through enemy destroys it =====
                    // Visual feedback: explosion particles at hit point
                    spawnParticles(e.x, e.y, 20, COLORS.playerDash, 150, 0.6);
                    spawnParticles(e.x, e.y, 10, '#ffffff', 100, 0.3);

                    // Flash the enemy white for a moment before it dies
                    AudioManager.playEnemyDestroyed();
                    e.flashTimer = 200;

                    // Deal damage to enemy (dash is instant kill, so max hp damage)
                    e.hp -= e.maxHp + 1; // Ensure death
                    e.alive = false;
                    score += e.scoreValue * 2; // Bonus points for killing with dash

                    // Remove dead enemy after a brief moment
                    setTimeout(() => {
                        const idx = enemies.indexOf(e);
                        if (idx !== -1) enemies.splice(idx, 1);
                    }, 50);
                } else if (player.invincibleTimer <= 0) {
                    // Normal contact: take damage, no invincibility frames from dash
                    takeDamage(10);
                    // Knockback
                    if (pDist > 0) {
                        player.x += (pdx / pDist) * 30;
                        player.y += (pdy / pDist) * 30;
                    }
                }
            }
        }

        // Update projectiles
        for (let i = projectiles.length - 1; i >= 0; i--) {
            const proj = projectiles[i];
            proj.x += proj.vx * dt;
            proj.y += proj.vy * dt;
            proj.life -= dt;

            if (proj.life <= 0 || proj.x < 0 || proj.x > CANVAS_WIDTH ||
                proj.y < 0 || proj.y > CANVAS_HEIGHT || checkWallCollision(proj.x, proj.y, proj.size)) {
                projectiles.splice(i, 1);
                continue;
            }

            // Hit player (projectiles are not blocked by dash)
            if (proj.enemy && !isDashing && player.invincibleTimer <= 0) {
                const pdx = player.x - proj.x;
                const pdy = player.y - proj.y;
                if (Math.sqrt(pdx*pdx + pdy*pdy) < player.size / 2 + proj.size) {
                    takeDamage(8);
                    projectiles.splice(i, 1);
                    spawnParticles(proj.x, proj.y, 6, COLORS.enemy4, 50, 0.3);
                }
            }
        }
    }

    function moveEnemyToward(enemy, dx, dy, speed, dt) {
        const nx = enemy.x + dx * speed * dt;
        const ny = enemy.y + dy * speed * dt;

        if (!checkWallCollision(nx, enemy.y, enemy.size)) {
            enemy.x = nx;
        } else if (enemy.type === 'bouncer') {
            enemy.bounceDirX *= -1;
            enemy.x += dx * speed * dt * 0.5;
        }

        if (!checkWallCollision(enemy.x, ny, enemy.size)) {
            enemy.y = ny;
        } else if (enemy.type === 'bouncer') {
            enemy.bounceDirY *= -1;
            enemy.y += dy * speed * dt * 0.5;
        }
    }

    function drawEnemies() {
        for (const e of enemies) {
            if (!e.alive) continue;
            const alpha = Math.min(1, e.spawnAnim > 0 ? (1 - e.spawnAnim) : 1);
            ctx.globalAlpha = alpha;

            // Glow
            const grd = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.size * 2);
            grd.addColorStop(0, e.color + '44');
            grd.addColorStop(1, 'transparent');
            ctx.fillStyle = grd;
            ctx.beginPath();
            ctx.arc(e.x, e.y, e.size * 2, 0, Math.PI * 2);
            ctx.fill();

            // Body
            ctx.save();
            ctx.translate(e.x, e.y);

            const flash = e.flashTimer > 0;
            ctx.fillStyle = flash ? '#ffffff' : e.color;
            ctx.shadowColor = e.color;
            ctx.shadowBlur = 8;

            switch (e.type) {
                case 'chaser':
                    // Triangle
                    ctx.beginPath();
                    const angle = Math.atan2(player.y - e.y, player.x - e.x);
                    ctx.rotate(angle);
                    ctx.moveTo(e.size / 2 + 4, 0);
                    ctx.lineTo(-e.size / 2, -e.size / 2);
                    ctx.lineTo(-e.size / 3, 0);
                    ctx.lineTo(-e.size / 2, e.size / 2);
                    ctx.closePath();
                    ctx.fill();
                    break;

                case 'bouncer':
                    // Square rotated
                    ctx.rotate(Date.now() * 0.003);
                    ctx.fillRect(-e.size / 2, -e.size / 2, e.size, e.size);
                    break;

                case 'spawner':
                    // Hexagon
                    ctx.beginPath();
                    for (let i = 0; i < 6; i++) {
                        const a = (Math.PI / 3) * i - Math.PI / 6;
                        const r = e.size / 2 + 2;
                        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
                    }
                    ctx.closePath();
                    ctx.fill();
                    break;

                case 'shooter':
                    // Pentagon with eye
                    ctx.beginPath();
                    for (let i = 0; i < 5; i++) {
                        const a = (Math.PI * 2 / 5) * i - Math.PI / 2;
                        const r = e.size / 2 + 2;
                        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
                        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
                    }
                    ctx.closePath();
                    ctx.fill();
                    break;
            }

            ctx.restore();

            // Health bar
            if (e.hp < e.maxHp) {
                const barW = e.size + 4;
                const barH = 3;
                const barX = e.x - barW / 2;
                const barY = e.y - e.size - 8;
                ctx.fillStyle = 'rgba(255,0,0,0.6)';
                ctx.fillRect(barX, barY, barW, barH);
                ctx.fillStyle = '#76ff03';
                ctx.fillRect(barX, barY, barW * (e.hp / e.maxHp), barH);
            }

            // Spawn animation ring
            if (e.spawnAnim > 0) {
                ctx.strokeStyle = e.color + Math.floor((1 - e.spawnAnim) * 255).toString(16).padStart(2, '0');
                ctx.lineWidth = 2;
                const expandRadius = (1 - e.spawnAnim) * 30;
                ctx.beginPath();
                ctx.arc(e.x, e.y, expandRadius, 0, Math.PI * 2);
                ctx.stroke();
            }

            ctx.globalAlpha = 1;
            ctx.shadowBlur = 0;
        }
    }

    // ===== CORES =====
    function updateCores(dt) {
        for (const core of cores) {
            if (core.collected) continue;
            core.pulse += dt * 3;

            // Check collection
            const dx = player.x - core.x;
            const dy = player.y - core.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < (player.size + core.size) / 2) {
                core.collected = true;
                coresCollected++;
                score += 5 * level;

                AudioManager.playCoreCollect();

                spawnParticles(core.x, core.y, 12, COLORS.core, 100, 0.5);

                // Check level complete
                if (coresCollected >= coresNeeded) {
                    score += 50 * level;
                    setTimeout(() => {
                        AudioManager.playLevelComplete();
                    state = STATE.LEVEL_COMPLETE;
                        document.getElementById('level-score-display').textContent = 'Score: ' + score;
                        showOverlay('level-overlay');
                    }, 300);
                }
            }
        }

        // Remove collected cores after a moment
        for (let i = cores.length - 1; i >= 0; i--) {
            if (cores[i].collected) {
                cores.splice(i, 1);
            }
        }
    }

    function drawCores() {
        for (const core of cores) {
            const pulse = 1 + Math.sin(core.pulse) * 0.2;
            const s = core.size * pulse;

            // Glow
            ctx.shadowColor = COLORS.core;
            ctx.shadowBlur = 15;

            // Diamond shape
            ctx.save();
            ctx.translate(core.x, core.y);
            ctx.rotate(Math.PI / 4 + core.pulse * 0.3);
            ctx.fillStyle = COLORS.core;
            ctx.fillRect(-s / 2, -s / 2, s, s);

            // Inner
            ctx.fillStyle = '#fff';
            ctx.globalAlpha = 0.5;
            ctx.fillRect(-s / 4, -s / 4, s / 2, s / 2);
            ctx.restore();

            ctx.shadowBlur = 0;
        }
    }

    // ===== WALLS & MISC DRAWING =====
    function drawWalls() {
        for (const w of walls) {
            ctx.fillStyle = FLOOR_COLOR;
            ctx.fillRect(w.x, w.y, w.w, w.h);

            ctx.strokeStyle = WALL_BORDER;
            ctx.lineWidth = 1;
            ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);

            // Neon edge glow on top
            ctx.fillStyle = 'rgba(42, 42, 90, 0.6)';
            ctx.fillRect(w.x, w.y, w.w, 2);
        }
    }

    function drawProjectiles() {
        for (const proj of projectiles) {
            ctx.shadowColor = COLORS.enemy4;
            ctx.shadowBlur = 8;
            ctx.fillStyle = COLORS.enemy4;
            ctx.beginPath();
            ctx.arc(proj.x, proj.y, proj.size / 2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.shadowBlur = 0;
    }

    // ===== COLLISION HELPERS =====
    function checkWallCollision(x, y, size) {
        const half = size / 2;
        for (const w of walls) {
            if (x + half > w.x && x - half < w.x + w.w &&
                y + half > w.y && y - half < w.y + w.h) {
                return true;
            }
        }
        return false;
    }

    function getCollidingWalls(x, y, size) {
        const half = size / 2;
        const result = [];
        for (const w of walls) {
            if (x + half > w.x && x - half < w.x + w.w &&
                y + half > w.y && y - half < w.y + w.h) {
                result.push(w);
            }
        }
        return result;
    }

    // ===== DAMAGE & HEALTH =====
    function takeDamage(amount) {
        AudioManager.playDamage();
        health -= amount;
        player.invincibleTimer = 800;
        spawnParticles(player.x, player.y, 15, COLORS.playerDash, 100, 0.4);

        if (health <= 0) {
            health = 0;
            gameOver();
        }
    }

    // ===== HUD UPDATE =====
    function updateHUD() {
        document.getElementById('score-display').textContent = score;
        document.getElementById('level-display').textContent = level;
        document.getElementById('cores-display').textContent = coresCollected + '/' + coresNeeded;
        document.getElementById('highscore-display').textContent = highScore;

        const healthPct = (health / MAX_HEALTH) * 100;
        document.getElementById('health-bar').style.width = healthPct + '%';

        const dashPct = Math.max(0, 100 - (playerDashCooldown / DASH_COOLDOWN_MAX) * 100);
        document.getElementById('dash-bar').style.width = dashPct + '%';
    }

    // ===== LEVEL COMPLETE & GAME FLOW =====
    function nextLevel() {
        level++;
        health = Math.min(MAX_HEALTH, health + 25);
        coresCollected = 0;
        coresNeeded = Math.max(3, 4 + level);
        playerDashCooldown = 0;
        isDashing = false;
        dashTimer = 0;
        showOverlay(null);
        generateLevel(level);
        state = STATE.PLAYING;
    }

    function gameOver() {
        state = STATE.GAME_OVER;
        spawnParticles(player.x, player.y, 40, COLORS.player, 150, 0.8);

        let isNewHigh = false;
        if (score > highScore) {
            highScore = score;
            localStorage.setItem('neonRogueHighScore', highScore);
            isNewHigh = true;
        }

        document.getElementById('final-score').textContent = score;
        document.getElementById('final-level').textContent = level;
        const newHS = document.getElementById('new-highscore');
        if (isNewHigh) {
            newHS.classList.remove('hidden');
        } else {
            newHS.classList.add('hidden');
        }

        showOverlay('game-over-overlay');
    }

    // ===== OVERLAY MANAGEMENT =====
    function showOverlay(id) {
        document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden'));
        if (id) {
            document.getElementById(id).classList.remove('hidden');
        }
    }

    function togglePause() {
        if (state === STATE.PLAYING) {
            state = STATE.PAUSED;
            showOverlay('pause-overlay');
        } else if (state === STATE.PAUSED) {
            state = STATE.PLAYING;
            showOverlay(null);
        }
    }

    // ===== GAME INIT & START =====
    function initGame() {
        score = 0;
        level = 1;
        health = MAX_HEALTH;
        coresCollected = 0;
        coresNeeded = 5;
        playerDashCooldown = 0;
        dashTimer = 0;
        isDashing = false;
        particles = [];
        projectiles = [];
        enemies = [];
        initPlayer();
    }

    function startGame() {
        initGame();
        generateLevel(1);
        state = STATE.PLAYING;
        showOverlay(null);
    }

    function restartGame() {
        startGame();
    }

    // ===== MAIN GAME LOOP =====
    let lastTime = 0;

    function gameLoop(timestamp) {
        const dt = Math.min((timestamp - lastTime) / 1000, 0.05); // cap at 50ms
        lastTime = timestamp;

        if (state === STATE.PLAYING) {
            updatePlayer(dt);
            updateEnemies(dt);
            updateCores(dt);
            updateParticles(dt);
            updateHUD();
        } else if (state === STATE.PAUSED || state === STATE.LEVEL_COMPLETE) {
            // Still draw but don't update
        }

        if (state !== STATE.MENU) {
            render();
        }

        requestAnimationFrame(gameLoop);
    }

    function render() {
        // Clear
        ctx.fillStyle = FLOOR_COLOR;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Grid lines (subtle)
        ctx.strokeStyle = 'rgba(30, 30, 70, 0.5)';
        ctx.lineWidth = 0.5;
        for (let x = 0; x <= CANVAS_WIDTH; x += TILE) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, CANVAS_HEIGHT);
            ctx.stroke();
        }
        for (let y = 0; y <= CANVAS_HEIGHT; y += TILE) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(CANVAS_WIDTH, y);
            ctx.stroke();
        }

        drawWalls();
        drawProjectiles();
        drawCores();

        if (player && player.invincibleTimer <= 0 || Math.floor(player.invincibleTimer / 80) % 2 === 0) {
            drawPlayer();
        }

        drawEnemies();
        drawParticles();

        // Vignette effect
        const vignette = ctx.createRadialGradient(
            CANVAS_WIDTH/2, CANVAS_HEIGHT/2, CANVAS_WIDTH * 0.3,
            CANVAS_WIDTH/2, CANVAS_HEIGHT/2, CANVAS_WIDTH * 0.7
        );
        vignette.addColorStop(0, 'transparent');
        vignette.addColorStop(1, 'rgba(0,0,0,0.4)');
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    // ===== AMBIENT PARTICLES (menu state) =====
    let menuParticles = [];
    function spawnMenuParticle() {
        if (menuParticles.length < 50 && Math.random() < 0.3) {
            menuParticles.push({
                x: Math.random() * CANVAS_WIDTH,
                y: Math.random() * CANVAS_HEIGHT,
                vx: (Math.random() - 0.5) * 20,
                vy: (Math.random() - 0.5) * 20,
                size: 1 + Math.random() * 2,
                color: COLORS.particles[Math.floor(Math.random() * COLORS.particles.length)],
                life: 3 + Math.random() * 4
            });
        }
    }

    function updateMenuParticles(dt) {
        for (let i = menuParticles.length - 1; i >= 0; i--) {
            const p = menuParticles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;
            if (p.life <= 0) menuParticles.splice(i, 1);
        }
    }

    function drawMenuParticles() {
        for (const p of menuParticles) {
            ctx.globalAlpha = Math.min(1, p.life / 2) * 0.6;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }

    // Override render to include menu particles in menu state
    const _origRender = render;
    render = function() {
        ctx.fillStyle = FLOOR_COLOR;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        if (state === STATE.MENU) {
            spawnMenuParticle();
            updateMenuParticles(1/60);
            drawMenuParticles();

            // Grid
            ctx.strokeStyle = 'rgba(30, 30, 70, 0.3)';
            ctx.lineWidth = 0.5;
            for (let x = 0; x <= CANVAS_WIDTH; x += TILE) {
                ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CANVAS_HEIGHT); ctx.stroke();
            }
            for (let y = 0; y <= CANVAS_HEIGHT; y += TILE) {
                ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CANVAS_WIDTH, y); ctx.stroke();
            }

            // Vignette
            const vignette = ctx.createRadialGradient(
                CANVAS_WIDTH/2, CANVAS_HEIGHT/2, CANVAS_WIDTH * 0.3,
                CANVAS_WIDTH/2, CANVAS_HEIGHT/2, CANVAS_WIDTH * 0.7
            );
            vignette.addColorStop(0, 'transparent');
            vignette.addColorStop(1, 'rgba(0,0,0,0.5)');
            ctx.fillStyle = vignette;
            ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        } else {
            _origRender();
        }
    };

    // ===== START =====
    initGame();
    generateLevel(1);
    requestAnimationFrame(gameLoop);

})();

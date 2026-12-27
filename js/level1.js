/* =========================================
   CHRISTMAS QUEST - LEVEL 1
   The Lost Gift Adventure (snowy village action level)
========================================= */
(function () {
    "use strict";

    const CQ = window.CQ = window.CQ || {};
    const W = 960, H = 540, GROUND = 470, WORLD = 4400, TREE_X = 4190;
    const NEED_GIFTS = 8, TOTAL_GIFTS = 10;

    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function rand(a, b) { return a + Math.random() * (b - a); }

    CQ.Level1 = {
        create: function (api) {
            const canvas = api.canvas;
            const g = canvas.getContext("2d");
            const levelData = CQ.LEVELS[0];
            const diff = api.getDifficulty();
            const char = api.getCharacter();
            const totalTime = Math.round(levelData.time * diff.timeMul);

            let timeLeft = totalTime;
            let elapsed = 0;
            let time = 0;
            let lastSec = Math.ceil(totalTime);
            let paused = false;
            let destroyed = false;
            let finished = false;
            let celebrating = 0;
            let raf = 0;
            let lastTs = 0;
            let camX = 0;
            let notice = "";
            let noticeT = 0;
            let shake = 0;
            let giftsGot = 0;
            let starsGot = 0;
            let popups = [];
            let particles = [];
            let nextId = 1;

            const keys = { left: false, right: false };

            /* ---------- World items ---------- */
            const gifts = [
                { x: 430, y: GROUND - 34 }, { x: 790, y: 325 },
                { x: 1180, y: GROUND - 34 }, { x: 1600, y: 330 },
                { x: 1990, y: GROUND - 34 }, { x: 2380, y: 325 },
                { x: 2760, y: GROUND - 34 }, { x: 3140, y: 330 },
                { x: 3520, y: GROUND - 34 }, { x: 3840, y: 330 }
            ].map(function (p, i) {
                return { id: "l1_gift_" + i, x: p.x, y: p.y, taken: false, phase: i * 0.7 };
            });

            const coins = [
                [560, GROUND - 32], [640, GROUND - 100], [720, GROUND - 32],
                [980, GROUND - 32], [1040, GROUND - 104], [1100, GROUND - 32],
                [1760, GROUND - 32], [1830, GROUND - 104], [1900, GROUND - 32],
                [2200, GROUND - 32], [2540, GROUND - 100], [2610, GROUND - 32],
                [2940, GROUND - 100], [3010, GROUND - 32], [3300, GROUND - 96],
                [3670, GROUND - 100], [3740, GROUND - 32]
            ].map(function (p, i) {
                return { id: "l1_coin_" + i, x: p[0], y: p[1], taken: false, phase: i * 0.5 };
            });

            const stars = [
                { id: "l1_star_0", x: 930, y: 292 },
                { id: "l1_star_1", x: 2130, y: 292 },
                { id: "l1_star_2", x: 3340, y: 292 }
            ].map(function (s, i) { s.taken = false; s.phase = i * 1.3; return s; });

            const spikeSpots = [680, 1880, 2520, 3210, 3730];
            const spikes = spikeSpots.map(function (x) { return { x: x, w: 58 }; });

            const enemyStart = [
                { min: 850, max: 1210 }, { min: 1420, max: 1770 },
                { min: 2060, max: 2430 }, { min: 2640, max: 2940 },
                { min: 3080, max: 3400 }, { min: 3620, max: 3980 }
            ];
            const enemies = enemyStart.map(function (e, i) {
                return {
                    id: "l1_enemy_" + i,
                    x: (e.min + e.max) / 2,
                    y: GROUND,
                    min: e.min,
                    max: e.max,
                    dir: i % 2 === 0 ? 1 : -1,
                    speed: (55 + i * 6) * diff.enemySpeed,
                    alive: true
                };
            });

            const player = {
                x: 130, y: GROUND, vx: 0, vy: 0,
                w: 40, h: 62, onGround: true, face: 1, invincible: 0
            };

            /* ---------- Sky decor ---------- */
            const skyStars = [];
            for (let i = 0; i < 70; i++) {
                skyStars.push({ x: Math.random() * W, y: Math.random() * 330, r: Math.random() * 1.6 + 0.5, ph: Math.random() * 6.28 });
            }
            const snowflakes = [];
            for (let i = 0; i < 70; i++) {
                snowflakes.push({
                    x: Math.random() * W, y: Math.random() * H,
                    r: Math.random() * 2 + 1, sp: rand(22, 60), drift: rand(-12, 12), ph: Math.random() * 6.28
                });
            }

            /* ---------- HUD ---------- */
            api.setHUD({
                time: totalTime,
                giftsIcon: "🎁", giftsLabel: "Gifts", giftsValue: 0, giftsMax: TOTAL_GIFTS,
                starsValue: 0, starsMax: 3,
                progress: 0, energyShow: false
            });

            /* ---------- Mobile controls ---------- */
            function bindHold(btn, down, up) {
                btn.addEventListener("pointerdown", function (e) {
                    e.preventDefault();
                    try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
                    down();
                });
                ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) {
                    btn.addEventListener(ev, function (e) {
                        e.preventDefault();
                        if (up) up();
                    });
                });
            }

            api.mobileEl.innerHTML =
                '<div class="touch-group">' +
                '<button type="button" class="touch-btn" data-k="left" aria-label="Move left">◀</button>' +
                '<button type="button" class="touch-btn" data-k="right" aria-label="Move right">▶</button>' +
                '</div>' +
                '<div class="touch-group">' +
                '<button type="button" class="touch-btn jump" data-k="jump" aria-label="Jump">JUMP</button>' +
                '</div>';
            const mL = api.mobileEl.querySelector('[data-k="left"]');
            const mR = api.mobileEl.querySelector('[data-k="right"]');
            const mJ = api.mobileEl.querySelector('[data-k="jump"]');
            bindHold(mL, function () { keys.left = true; }, function () { keys.left = false; });
            bindHold(mR, function () { keys.right = true; }, function () { keys.right = false; });
            bindHold(mJ, function () { tryJump(); });

            /* ---------- Helpers ---------- */
            function showNotice(text, dur) {
                notice = text;
                noticeT = dur || 1.8;
            }

            function popup(x, y, text, color) {
                popups.push({ x: x, y: y, text: text, color: color || "#fff3b0", life: 1, vy: -55 });
            }

            function burst(x, y, color, count, power) {
                for (let i = 0; i < count; i++) {
                    const a = Math.random() * Math.PI * 2;
                    const sp = rand(40, power || 190);
                    particles.push({
                        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
                        life: rand(0.5, 1.0), max: 1, size: rand(2, 5),
                        color: color || "#ffd166", gravity: 260, shape: Math.random() < 0.4 ? "star" : "dot"
                    });
                }
            }

            function spawnConfetti() {
                const colors = ["#ff4d5a", "#ffd166", "#2fa86b", "#7cc7ff", "#fff", "#ff86b3"];
                for (let i = 0; i < 120; i++) {
                    particles.push({
                        x: TREE_X + rand(-160, 160), y: GROUND - rand(60, 380),
                        vx: rand(-160, 160), vy: rand(-260, -40),
                        life: rand(1, 1.8), max: 1.8, size: rand(4, 9),
                        color: colors[i % colors.length], gravity: 280,
                        shape: Math.random() < 0.4 ? "star" : "confetti"
                    });
                }
            }

            function tryJump() {
                if (paused || destroyed || finished) return;
                if (player.onGround) {
                    player.vy = -690;
                    player.onGround = false;
                    CQ.Audio.sfx("jump");
                }
            }

            function hurtPlayer() {
                if (player.invincible > 0 || finished) return;
                player.invincible = 1.6;
                shake = 0.25;
                CQ.Audio.sfx("hit");
                const left = api.loseLife();
                if (left <= 0) {
                    finished = true;
                }
            }

            /* ---------- Update ---------- */
            function updatePlayer(dt) {
                const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
                const accel = 2500, maxSp = 320, fric = 2900;

                if (dir !== 0) {
                    player.vx += dir * accel * dt;
                    player.vx = clamp(player.vx, -maxSp, maxSp);
                    player.face = dir;
                } else {
                    if (player.vx > 0) player.vx = Math.max(0, player.vx - fric * dt);
                    else player.vx = Math.min(0, player.vx + fric * dt);
                }

                player.vy += 1900 * dt;
                if (player.vy > 1100) player.vy = 1100;

                player.x = clamp(player.x + player.vx * dt, 36, WORLD - 36);
                player.y += player.vy * dt;

                if (player.y >= GROUND) {
                    player.y = GROUND;
                    player.vy = 0;
                    player.onGround = true;
                } else {
                    player.onGround = false;
                }

                if (player.invincible > 0) player.invincible = Math.max(0, player.invincible - dt);
            }

            function checkCollectibles() {
                const cx = player.x, cy = player.y - 32;

                for (let i = 0; i < gifts.length; i++) {
                    const it = gifts[i];
                    if (it.taken) continue;
                    if (Math.hypot(cx - it.x, cy - (it.y + Math.sin(time * 3 + it.phase) * 4)) < 48) {
                        it.taken = true;
                        if (api.award(it.id, "gift", CQ.SCORING.GIFT)) {
                            giftsGot++;
                            CQ.Audio.sfx("gift");
                            popup(it.x, it.y - 20, "+" + CQ.SCORING.GIFT + " 🎁", "#ffe08a");
                            burst(it.x, it.y, "#ffd166", 12, 160);
                            api.setHUD({
                                giftsValue: giftsGot,
                                progress: Math.min(1, giftsGot / TOTAL_GIFTS)
                            });
                            if (giftsGot === NEED_GIFTS) {
                                showNotice("The Christmas tree is glowing! Reach it to finish!", 2.6);
                            }
                        }
                    }
                }

                for (let i = 0; i < stars.length; i++) {
                    const st = stars[i];
                    if (st.taken) continue;
                    if (Math.hypot(cx - st.x, cy - (st.y + Math.sin(time * 2.4 + st.phase) * 5)) < 48) {
                        st.taken = true;
                        if (api.award(st.id, "star", CQ.SCORING.STAR)) {
                            starsGot++;
                            CQ.Audio.sfx("star");
                            popup(st.x, st.y - 16, "+" + CQ.SCORING.STAR + " ⭐", "#fff3b0");
                            burst(st.x, st.y, "#ffe066", 16, 200);
                            api.setHUD({ starsValue: starsGot });
                        }
                    }
                }

                for (let i = 0; i < coins.length; i++) {
                    const c = coins[i];
                    if (c.taken) continue;
                    if (Math.hypot(cx - c.x, cy - (c.y + Math.sin(time * 3 + c.phase) * 3)) < 42) {
                        c.taken = true;
                        if (api.award(c.id, "coin", CQ.SCORING.COIN)) {
                            CQ.Audio.sfx("coin");
                            popup(c.x, c.y - 14, "+" + CQ.SCORING.COIN, "#ffe9a8");
                            burst(c.x, c.y, "#ffd84d", 7, 120);
                        }
                    }
                }
            }

            function checkEnemiesAndSpikes(dt) {
                for (let i = 0; i < enemies.length; i++) {
                    const e = enemies[i];
                    if (!e.alive) continue;
                    e.x += e.dir * e.speed * dt;
                    if (e.x < e.min) { e.x = e.min; e.dir = 1; }
                    if (e.x > e.max) { e.x = e.max; e.dir = -1; }

                    const overX = Math.abs(player.x - e.x) < 38;
                    const playerBottom = player.y;
                    if (overX && playerBottom > e.y - 82 && playerBottom - 62 < e.y) {
                        if (player.vy > 90 && player.y - 34 < e.y - 48) {
                            // Stomp defeat
                            e.alive = false;
                            player.vy = -470;
                            player.onGround = false;
                            if (api.award(e.id, "enemy", CQ.SCORING.ENEMY)) {
                                CQ.Audio.sfx("stomp");
                                popup(e.x, e.y - 80, "+" + CQ.SCORING.ENEMY + " 💥", "#c7f0ff");
                                burst(e.x, e.y - 40, "#bfe6ff", 16, 190);
                            }
                        } else if (player.invincible <= 0) {
                            hurtPlayer();
                            CQ.Audio.sfx("enemy");
                            if (finished) return;
                            const push = player.x < e.x ? -1 : 1;
                            player.x = clamp(player.x + push * 46, 36, WORLD - 36);
                            player.vx = push * 180;
                            player.vy = -260;
                        }
                    }
                }

                if (player.invincible <= 0) {
                    const px1 = player.x - 17, px2 = player.x + 17;
                    const py1 = player.y - 58, py2 = player.y;
                    for (let i = 0; i < spikes.length; i++) {
                        const s = spikes[i];
                        const sx1 = s.x - s.w / 2, sx2 = s.x + s.w / 2;
                        if (px2 > sx1 && px1 < sx2 && py2 > GROUND - 26 && py1 < GROUND) {
                            hurtPlayer();
                            if (finished) return;
                            player.x = clamp(player.x < s.x ? s.x - 46 : s.x + 46, 36, WORLD - 36);
                            player.vy = -240;
                            break;
                        }
                    }
                }
            }

            function checkTree() {
                if (finished) return;
                if (player.x > TREE_X - 92) {
                    if (giftsGot >= NEED_GIFTS) {
                        finished = true;
                        celebrating = 1.5;
                        CQ.Audio.sfx("levelClear");
                        spawnConfetti();
                    } else if (noticeT <= 0) {
                        showNotice("The tree needs " + NEED_GIFTS + " gifts! You have " + giftsGot + ".", 2.2);
                    }
                }
            }

            function updateEffects(dt) {
                noticeT = Math.max(0, noticeT - dt);
                shake = Math.max(0, shake - dt);
                for (let i = popups.length - 1; i >= 0; i--) {
                    const p = popups[i];
                    p.life -= dt;
                    p.y += p.vy * dt;
                    p.vy *= 0.96;
                    if (p.life <= 0) popups.splice(i, 1);
                }
                for (let i = particles.length - 1; i >= 0; i--) {
                    const p = particles[i];
                    p.life -= dt;
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.vy += (p.gravity || 260) * dt;
                    if (p.life <= 0) particles.splice(i, 1);
                }
                for (let i = 0; i < snowflakes.length; i++) {
                    const f = snowflakes[i];
                    f.y += f.sp * dt;
                    f.x += Math.sin(time * 1.5 + f.ph) * 14 * dt + f.drift * dt;
                    if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
                    if (f.x < -8) f.x = W + 6;
                    if (f.x > W + 8) f.x = -6;
                }
            }

            function update(dt) {
                time += dt;
                if (finished) {
                    if (celebrating > 0) {
                        celebrating -= dt;
                        updateEffects(dt);
                        if (celebrating <= 0) {
                            api.completeLevel({ elapsed: elapsed, timeLeft: Math.max(0, timeLeft) });
                        }
                    }
                    return;
                }

                elapsed += dt;
                timeLeft -= dt;

                const sec = Math.max(0, Math.ceil(timeLeft));
                if (sec !== lastSec) {
                    lastSec = sec;
                    api.setHUD({ time: Math.max(0, timeLeft) });
                }
                if (timeLeft <= 0) {
                    finished = true;
                    api.gameOver("time");
                    return;
                }

                updatePlayer(dt);
                checkCollectibles();
                checkEnemiesAndSpikes(dt);
                if (finished) return;
                checkTree();
                updateEffects(dt);

                // Camera follows the player smoothly.
                const target = clamp(player.x - W * 0.38, 0, WORLD - W);
                camX += (target - camX) * Math.min(1, dt * 6);
            }

            /* ---------- Drawing helpers ---------- */
            function drawStarShape(cx, cy, outer, inner, points, fill, glowColor) {
                g.save();
                if (glowColor) {
                    g.shadowColor = glowColor;
                    g.shadowBlur = 18;
                }
                g.beginPath();
                for (let i = 0; i < points * 2; i++) {
                    const r = i % 2 === 0 ? outer : inner;
                    const a = -Math.PI / 2 + (i * Math.PI) / points;
                    const x = cx + Math.cos(a) * r;
                    const y = cy + Math.sin(a) * r;
                    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
                }
                g.closePath();
                g.fillStyle = fill;
                g.fill();
                g.restore();
            }

            function drawMoon() {
                const mx = 800 - camX * 0.04, my = 88;
                const rad = g.createRadialGradient(mx, my, 10, mx, my, 120);
                rad.addColorStop(0, "rgba(255,244,200,0.32)");
                rad.addColorStop(1, "rgba(255,244,200,0)");
                g.fillStyle = rad;
                g.fillRect(mx - 130, my - 130, 260, 260);
                g.fillStyle = "#fdf2c8";
                g.beginPath();
                g.arc(mx, my, 42, 0, Math.PI * 2);
                g.fill();
                g.fillStyle = "rgba(220,200,150,0.55)";
                g.beginPath(); g.arc(mx - 12, my - 8, 8, 0, Math.PI * 2); g.fill();
                g.beginPath(); g.arc(mx + 14, my + 10, 6, 0, Math.PI * 2); g.fill();
                g.beginPath(); g.arc(mx + 6, my - 16, 4, 0, Math.PI * 2); g.fill();
            }

            function drawSky() {
                const sky = g.createLinearGradient(0, 0, 0, H);
                sky.addColorStop(0, "#07122e");
                sky.addColorStop(0.45, "#122a55");
                sky.addColorStop(0.75, "#38457c");
                sky.addColorStop(1, "#b8c9ea");
                g.fillStyle = sky;
                g.fillRect(0, 0, W, H);

                drawMoon();

                for (let i = 0; i < skyStars.length; i++) {
                    const s = skyStars[i];
                    const a = 0.35 + 0.45 * Math.abs(Math.sin(time * 1.8 + s.ph));
                    g.globalAlpha = a;
                    g.fillStyle = "#fff8dc";
                    g.beginPath();
                    g.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                    g.fill();
                }
                g.globalAlpha = 1;

                // Far snow hills
                drawHillLayer(0.12, 380, 78, "#1a2b55");
                drawHillLayer(0.22, 405, 62, "#273a68");

                // Soft horizon glow
                const hg = g.createLinearGradient(0, 330, 0, GROUND);
                hg.addColorStop(0, "rgba(255,180,120,0)");
                hg.addColorStop(1, "rgba(255,190,140,0.18)");
                g.fillStyle = hg;
                g.fillRect(0, 330, W, GROUND - 330);

                drawVillage();
            }

            function drawHillLayer(factor, baseY, amp, color) {
                const off = (camX * factor) % 640;
                g.fillStyle = color;
                g.beginPath();
                g.moveTo(-100, H);
                g.lineTo(-100, baseY);
                for (let i = -1; i <= 3; i++) {
                    const x0 = i * 640 - off;
                    g.quadraticCurveTo(x0 + 160, baseY - amp - 18, x0 + 320, baseY - amp * 0.3);
                    g.quadraticCurveTo(x0 + 480, baseY + amp * 0.35, x0 + 640, baseY - amp * 0.2);
                }
                g.lineTo(W + 100, H);
                g.closePath();
                g.fill();
            }

            function drawHouse(x, baseY, scale, wall, roof) {
                g.save();
                g.translate(x, baseY);
                g.scale(scale, scale);
                // wall
                g.fillStyle = wall;
                g.fillRect(-48, -62, 96, 62);
                // roof
                g.fillStyle = roof;
                g.beginPath();
                g.moveTo(-58, -62);
                g.lineTo(0, -112);
                g.lineTo(58, -62);
                g.closePath();
                g.fill();
                // snow on roof
                g.fillStyle = "rgba(244,250,255,0.9)";
                g.beginPath();
                g.moveTo(-58, -62);
                g.lineTo(0, -112);
                g.lineTo(30, -84);
                g.lineTo(10, -90);
                g.lineTo(-10, -80);
                g.lineTo(-34, -88);
                g.closePath();
                g.fill();
                // windows
                g.fillStyle = "#ffd772";
                g.shadowColor = "#ffc85c";
                g.shadowBlur = 14;
                g.fillRect(-30, -48, 20, 22);
                g.fillRect(12, -48, 20, 22);
                g.shadowBlur = 0;
                g.fillStyle = "rgba(120,70,20,0.45)";
                g.fillRect(-21, -48, 2, 22);
                g.fillRect(21, -48, 2, 22);
                // door
                g.fillStyle = "#5d3520";
                g.fillRect(-9, -28, 18, 28);
                g.restore();
            }

            function drawPine(x, baseY, s, color) {
                g.save();
                g.translate(x, baseY);
                g.fillStyle = color;
                for (let i = 0; i < 3; i++) {
                    const y = -i * 26 * s;
                    const w = (34 - i * 8) * s;
                    g.beginPath();
                    g.moveTo(0, y - 46 * s);
                    g.lineTo(w, y + 4 * s);
                    g.lineTo(-w, y + 4 * s);
                    g.closePath();
                    g.fill();
                }
                g.fillStyle = "rgba(240,248,255,0.75)";
                for (let i = 0; i < 3; i++) {
                    const y = -i * 26 * s;
                    g.beginPath();
                    g.moveTo(0, y - 46 * s);
                    g.lineTo(10 * s, y - 24 * s);
                    g.lineTo(-4 * s, y - 28 * s);
                    g.closePath();
                    g.fill();
                }
                g.restore();
            }

            function drawVillage() {
                const factor = 0.5;
                const off = (camX * factor) % 720;
                for (let i = -1; i <= 2; i++) {
                    const x = i * 720 - off;
                    drawHouse(x + 120, 425, 0.8, "#33457e", "#8a2b3f");
                    drawHouse(x + 400, 430, 0.65, "#2c3c70", "#1f5a45");
                    drawPine(x + 265, 432, 0.8, "#1b5a48");
                    drawPine(x + 530, 436, 0.62, "#184a3d");
                    drawPine(x + 20, 438, 0.55, "#1a5044");
                }
            }

            function drawGround() {
                const grad = g.createLinearGradient(0, GROUND, 0, H);
                grad.addColorStop(0, "#f4f9ff");
                grad.addColorStop(1, "#c6d8ef");
                g.fillStyle = grad;
                g.fillRect(camX - 10, GROUND, W + 20, H - GROUND);

                // Snow surface line
                g.fillStyle = "#ffffff";
                g.fillRect(camX - 10, GROUND, W + 20, 8);

                // Snow bumps (world spaced)
                const startK = Math.floor((camX - 60) / 160);
                const endK = Math.ceil((camX + W + 60) / 160);
                for (let k = startK; k <= endK; k++) {
                    const bx = k * 160 + (k % 3) * 37;
                    g.fillStyle = "rgba(255,255,255,0.85)";
                    g.beginPath();
                    g.ellipse(bx, GROUND + 6, 48, 10, 0, 0, Math.PI * 2);
                    g.fill();
                    g.fillStyle = "rgba(170,200,235,0.35)";
                    g.beginPath();
                    g.ellipse(bx + 60, GROUND + 40, 40, 8, 0, 0, Math.PI * 2);
                    g.fill();
                }
            }

            function drawTree() {
                const tx = TREE_X, base = GROUND;
                const lit = giftsGot >= NEED_GIFTS;

                // Glow halo
                const glow = g.createRadialGradient(tx, base - 150, 20, tx, base - 150, lit ? 240 : 190);
                glow.addColorStop(0, lit ? "rgba(255,222,110,0.5)" : "rgba(150,190,255,0.2)");
                glow.addColorStop(1, "rgba(255,222,110,0)");
                g.fillStyle = glow;
                g.fillRect(tx - 250, base - 400, 500, 430);

                // Trunk
                g.fillStyle = "#5f3a20";
                g.fillRect(tx - 15, base - 42, 30, 42);

                // Tiers
                const tiers = [
                    { baseY: base - 34, half: 108, h: 116, c1: "#1d7a4f", c2: "#0e4b31" },
                    { baseY: base - 112, half: 86, h: 108, c1: "#24905d", c2: "#125a3a" },
                    { baseY: base - 188, half: 64, h: 98, c1: "#2da56b", c2: "#166a43" }
                ];
                tiers.forEach(function (t) {
                    const grad = g.createLinearGradient(tx - t.half, 0, tx + t.half, 0);
                    grad.addColorStop(0, t.c1);
                    grad.addColorStop(1, t.c2);
                    g.fillStyle = grad;
                    g.beginPath();
                    g.moveTo(tx, t.baseY - t.h);
                    g.lineTo(tx + t.half, t.baseY);
                    g.lineTo(tx - t.half, t.baseY);
                    g.closePath();
                    g.fill();
                    // Snow cap on the left edge
                    g.fillStyle = "rgba(245,251,255,0.82)";
                    g.beginPath();
                    g.moveTo(tx, t.baseY - t.h);
                    g.lineTo(tx - t.half * 0.55, t.baseY - t.h * 0.3);
                    g.lineTo(tx - t.half * 0.28, t.baseY - t.h * 0.36);
                    g.lineTo(tx - t.half * 0.4, t.baseY - t.h * 0.12);
                    g.lineTo(tx - 4, t.baseY - t.h * 0.5);
                    g.closePath();
                    g.fill();
                });

                // String lights
                const lightColors = ["#ff4d5a", "#ffd166", "#7cc7ff", "#ff86b3", "#ffffff", "#7dffa8"];
                const lights = [
                    [tx - 62, base - 58], [tx - 20, base - 72], [tx + 30, base - 64], [tx + 68, base - 54],
                    [tx - 48, base - 122], [tx - 8, base - 134], [tx + 34, base - 124], [tx + 54, base - 118],
                    [tx - 32, base - 190], [tx, base - 204], [tx + 30, base - 192],
                    [tx - 14, base - 246], [tx + 16, base - 252]
                ];
                lights.forEach(function (p, i) {
                    const tw = lit ? 0.55 + 0.45 * Math.sin(time * 4.5 + i * 1.1) : 0.22;
                    g.globalAlpha = 1;
                    g.fillStyle = lightColors[i % lightColors.length];
                    if (lit) {
                        g.shadowColor = lightColors[i % lightColors.length];
                        g.shadowBlur = 16;
                    }
                    g.beginPath();
                    g.arc(p[0], p[1], lit ? 5.5 : 4, 0, Math.PI * 2);
                    g.fill();
                    g.shadowBlur = 0;
                });
                g.globalAlpha = 1;

                // Star topper
                const starY = base - 302;
                if (lit) {
                    g.save();
                    g.shadowColor = "#ffe066";
                    g.shadowBlur = 30;
                    drawStarShape(tx, starY, 30 + Math.sin(time * 4) * 2, 13, 5, "#ffe066");
                    g.restore();
                } else {
                    drawStarShape(tx, starY, 24, 10, 5, "#8a95b8");
                }

                // Message sign
                if (!finished) {
                    const msg = lit ? "The tree is glowing! Touch it to finish!" : "Collect " + (NEED_GIFTS - giftsGot) + " more gift(s) to light this tree";
                    g.font = "bold 17px Poppins, sans-serif";
                    const tw = g.measureText(msg).width;
                    const bx = tx - tw / 2 - 16, by = base - 378;
                    g.fillStyle = "rgba(8,22,44,0.82)";
                    roundRect(bx, by, tw + 32, 36, 18);
                    g.fill();
                    g.strokeStyle = lit ? "rgba(255,209,102,0.8)" : "rgba(160,190,255,0.4)";
                    g.lineWidth = 1.5;
                    g.stroke();
                    g.fillStyle = lit ? "#ffe08a" : "#dbe7ff";
                    g.textAlign = "center";
                    g.textBaseline = "middle";
                    g.fillText(msg, tx, by + 19);
                }
            }

            function roundRect(x, y, w, h, r) {
                g.beginPath();
                g.moveTo(x + r, y);
                g.arcTo(x + w, y, x + w, y + h, r);
                g.arcTo(x + w, y + h, x, y + h, r);
                g.arcTo(x, y + h, x, y, r);
                g.arcTo(x, y, x + w, y, r);
                g.closePath();
            }

            function drawSpikes() {
                spikes.forEach(function (s) {
                    const base = GROUND;
                    g.save();
                    g.shadowColor = "#bfe9ff";
                    g.shadowBlur = 10;
                    for (let i = -1; i <= 1; i++) {
                        const cx = s.x + i * 19;
                        g.fillStyle = "#dbf3ff";
                        g.beginPath();
                        g.moveTo(cx, base - (i === 0 ? 34 : 24));
                        g.lineTo(cx + 11, base);
                        g.lineTo(cx - 11, base);
                        g.closePath();
                        g.fill();
                        g.fillStyle = "rgba(120,190,240,0.6)";
                        g.beginPath();
                        g.moveTo(cx, base - (i === 0 ? 34 : 24));
                        g.lineTo(cx + 11, base);
                        g.lineTo(cx + 2, base);
                        g.closePath();
                        g.fill();
                    }
                    g.restore();
                });
            }

            function drawGift(x, y, phase) {
                const bob = Math.sin(time * 3 + phase) * 4;
                const gy = y + bob;
                const glow = g.createRadialGradient(x, gy, 2, x, gy, 34);
                glow.addColorStop(0, "rgba(255,220,120,0.38)");
                glow.addColorStop(1, "rgba(255,220,120,0)");
                g.fillStyle = glow;
                g.fillRect(x - 36, gy - 36, 72, 72);
                g.font = "34px serif";
                g.textAlign = "center";
                g.textBaseline = "middle";
                g.fillText("🎁", x, gy);
            }

            function drawCoin(x, y, phase) {
                const cy = y + Math.sin(time * 3 + phase) * 3;
                const squash = 0.45 + 0.55 * Math.abs(Math.cos(time * 4 + phase));
                g.save();
                g.translate(x, cy);
                g.scale(squash, 1);
                g.shadowColor = "#ffd84d";
                g.shadowBlur = 12;
                g.fillStyle = "#ffd84d";
                g.beginPath(); g.arc(0, 0, 12, 0, Math.PI * 2); g.fill();
                g.shadowBlur = 0;
                g.fillStyle = "#e0a91b";
                g.beginPath(); g.arc(0, 0, 8, 0, Math.PI * 2); g.fill();
                g.fillStyle = "#ffe98a";
                g.beginPath(); g.arc(-3, -3, 3, 0, Math.PI * 2); g.fill();
                g.restore();
            }

            function drawItemStar(x, y, phase) {
                const cy = y + Math.sin(time * 2.4 + phase) * 5;
                const glow = g.createRadialGradient(x, cy, 2, x, cy, 38);
                glow.addColorStop(0, "rgba(255,235,130,0.45)");
                glow.addColorStop(1, "rgba(255,235,130,0)");
                g.fillStyle = glow;
                g.fillRect(x - 40, cy - 40, 80, 80);
                drawStarShape(x, cy, 19 + Math.sin(time * 5 + phase) * 1.5, 8, 5, "#ffe066", "#ffe066");
            }

            function drawEnemy(e) {
                const x = e.x, y = e.y;
                g.save();
                // shadow
                g.fillStyle = "rgba(10,20,50,0.28)";
                g.beginPath(); g.ellipse(x, y, 28, 7, 0, 0, Math.PI * 2); g.fill();
                // body
                g.fillStyle = "#eef7ff";
                g.strokeStyle = "#9fc9e8";
                g.lineWidth = 2;
                g.beginPath(); g.arc(x, y - 26, 26, 0, Math.PI * 2); g.fill(); g.stroke();
                g.beginPath(); g.arc(x, y - 58, 19, 0, Math.PI * 2); g.fill(); g.stroke();
                // ice crown
                g.fillStyle = "#a9dcff";
                [-12, -4, 4, 12].forEach(function (dx, i) {
                    g.beginPath();
                    g.moveTo(x + dx, y - (i % 2 === 0 ? 86 : 80));
                    g.lineTo(x + dx + 5, y - 70);
                    g.lineTo(x + dx - 5, y - 70);
                    g.closePath();
                    g.fill();
                });
                // arms
                g.strokeStyle = "#7a5237";
                g.lineWidth = 3;
                g.beginPath(); g.moveTo(x - 24, y - 30); g.lineTo(x - 38, y - 42); g.stroke();
                g.beginPath(); g.moveTo(x + 24, y - 30); g.lineTo(x + 38, y - 42); g.stroke();
                // eyes
                g.fillStyle = "#ff3b4e";
                g.shadowColor = "#ff3b4e";
                g.shadowBlur = 10;
                g.beginPath(); g.arc(x - 7, y - 62, 3.4, 0, Math.PI * 2); g.fill();
                g.beginPath(); g.arc(x + 7, y - 62, 3.4, 0, Math.PI * 2); g.fill();
                g.shadowBlur = 0;
                // mouth
                g.strokeStyle = "#33436b";
                g.lineWidth = 2;
                g.beginPath();
                g.moveTo(x - 8, y - 52);
                g.lineTo(x - 4, y - 48);
                g.lineTo(x + 0, y - 52);
                g.lineTo(x + 4, y - 48);
                g.lineTo(x + 8, y - 52);
                g.stroke();
                g.restore();
            }

            function drawPlayer() {
                const px = player.x, py = player.y;
                g.save();
                // shadow
                g.fillStyle = "rgba(10,20,50,0.3)";
                g.beginPath();
                g.ellipse(px, GROUND, 24, 7, 0, 0, Math.PI * 2);
                g.fill();

                let alpha = 1;
                if (player.invincible > 0) alpha = Math.sin(time * 30) > 0 ? 1 : 0.4;
                g.globalAlpha = alpha;

                // aura
                const aura = g.createRadialGradient(px, py - 34, 4, px, py - 34, 46);
                aura.addColorStop(0, "rgba(255,255,255,0.35)");
                aura.addColorStop(1, "rgba(255,255,255,0)");
                g.fillStyle = aura;
                g.fillRect(px - 50, py - 84, 100, 100);

                g.font = "46px serif";
                g.textAlign = "center";
                g.textBaseline = "middle";
                g.fillText(char.emoji, px, py - 32);
                g.restore();
            }

            function drawParticles() {
                particles.forEach(function (p) {
                    const a = clamp(p.life / p.max, 0, 1);
                    g.globalAlpha = a;
                    if (p.shape === "star") {
                        drawStarShape(p.x, p.y, p.size * 2, p.size, 4, p.color);
                    } else if (p.shape === "confetti") {
                        g.fillStyle = p.color;
                        g.fillRect(p.x, p.y, p.size, p.size * 1.6);
                    } else {
                        g.fillStyle = p.color;
                        g.beginPath();
                        g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                        g.fill();
                    }
                });
                g.globalAlpha = 1;
            }

            function drawPopups() {
                g.textAlign = "center";
                g.textBaseline = "middle";
                g.font = "bold 20px Poppins, sans-serif";
                popups.forEach(function (p) {
                    g.globalAlpha = clamp(p.life * 1.4, 0, 1);
                    g.fillStyle = "rgba(6,18,38,0.75)";
                    const w = g.measureText(p.text).width + 18;
                    roundRect(p.x - w / 2, p.y - 15, w, 30, 15);
                    g.fill();
                    g.fillStyle = p.color;
                    g.fillText(p.text, p.x, p.y);
                });
                g.globalAlpha = 1;
            }

            function drawOverlayText() {
                // Controls hint
                g.font = "600 14px Poppins, sans-serif";
                g.textAlign = "left";
                g.textBaseline = "middle";
                const hint = "← → / A D move   ·   Space / ↑ jump   ·   Collect 8 gifts, then touch the tree";
                const w = g.measureText(hint).width;
                g.fillStyle = "rgba(6,18,38,0.6)";
                roundRect(16, H - 36, Math.min(w + 24, W - 32), 28, 14);
                g.fill();
                g.fillStyle = "#e8f3ff";
                g.fillText(hint, 28, H - 22);

                if (noticeT > 0 && notice) {
                    g.font = "bold 18px Poppins, sans-serif";
                    g.textAlign = "center";
                    const nw = g.measureText(notice).width + 36;
                    g.fillStyle = "rgba(10,26,54,0.9)";
                    roundRect(W / 2 - nw / 2, 86, nw, 42, 21);
                    g.fill();
                    g.strokeStyle = "rgba(255,209,102,0.7)";
                    g.lineWidth = 1.5;
                    g.stroke();
                    g.fillStyle = "#ffe08a";
                    g.fillText(notice, W / 2, 107);
                }
            }

            function drawCelebration() {
                const t = 1.5 - celebrating;
                g.fillStyle = "rgba(4,12,28," + Math.min(0.55, t * 0.6) + ")";
                g.fillRect(0, 0, W, H);
                g.textAlign = "center";
                g.textBaseline = "middle";
                g.font = "900 54px 'Playfair Display', serif";
                g.fillStyle = "#ffe066";
                g.shadowColor = "#ffb703";
                g.shadowBlur = 30;
                g.fillText("LEVEL COMPLETE!", W / 2, H / 2 - 10);
                g.shadowBlur = 0;
            }

            function draw() {
                g.save();
                if (shake > 0) {
                    g.translate((Math.random() - 0.5) * 10 * shake * 4, (Math.random() - 0.5) * 8 * shake * 4);
                }

                drawSky();

                // Snowfall (screen space)
                g.fillStyle = "rgba(255,255,255,0.85)";
                for (let i = 0; i < snowflakes.length; i++) {
                    const f = snowflakes[i];
                    g.globalAlpha = 0.55 + 0.35 * Math.sin(time + f.ph);
                    g.beginPath();
                    g.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                    g.fill();
                }
                g.globalAlpha = 1;

                // Ground
                drawGround();

                // World
                g.save();
                g.translate(-camX, 0);

                drawTree();
                drawSpikes();

                stars.forEach(function (st) {
                    if (!st.taken) drawItemStar(st.x, st.y, st.phase);
                });
                coins.forEach(function (c) {
                    if (!c.taken) drawCoin(c.x, c.y, c.phase);
                });
                gifts.forEach(function (it) {
                    if (!it.taken) drawGift(it.x, it.y, it.phase);
                });
                enemies.forEach(function (e) {
                    if (e.alive) drawEnemy(e);
                });

                drawPlayer();
                drawParticles();
                drawPopups();
                g.restore();

                // Screen-space instructions and notices
                g.save();
                g.translate(0, 0);
                // hint uses camX offset inside
                g.restore();
                drawScreenText();

                if (finished && celebrating > 0) drawCelebration();
                g.restore();
            }

            function drawScreenText() {
                g.save();
                g.translate(-camX + camX, 0);
                drawOverlayText();
                g.restore();
            }

            /* ---------- Main loop ---------- */
            function frame(ts) {
                if (destroyed) return;
                raf = requestAnimationFrame(frame);
                if (!lastTs) lastTs = ts;
                let dt = (ts - lastTs) / 1000;
                lastTs = ts;
                if (dt > 0.05) dt = 0.05;
                if (paused) return;
                update(dt);
                if (destroyed) return;
                draw();
            }

            /* ---------- Controller ---------- */
            const controller = {
                pause: function () { paused = true; },
                resume: function () { paused = false; lastTs = 0; },
                destroy: function () {
                    destroyed = true;
                    cancelAnimationFrame(raf);
                    api.mobileEl.innerHTML = "";
                },
                releaseInput: function () {
                    keys.left = false;
                    keys.right = false;
                },
                onKeyDown: function (e) {
                    const k = e.key;
                    if (k === "ArrowLeft" || k === "a" || k === "A") {
                        e.preventDefault();
                        keys.left = true;
                    } else if (k === "ArrowRight" || k === "d" || k === "D") {
                        e.preventDefault();
                        keys.right = true;
                    } else if (k === "ArrowUp" || k === "w" || k === "W" || k === " " || k === "Spacebar") {
                        e.preventDefault();
                        if (!e.repeat) tryJump();
                    }
                },
                onKeyUp: function (e) {
                    const k = e.key;
                    if (k === "ArrowLeft" || k === "a" || k === "A") keys.left = false;
                    if (k === "ArrowRight" || k === "d" || k === "D") keys.right = false;
                }
            };

            raf = requestAnimationFrame(frame);
            return controller;
        }
    };

})();

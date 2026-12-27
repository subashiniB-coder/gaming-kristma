/* =========================================
   CHRISTMAS QUEST - LEVEL 3
   Save Santa and Restore Christmas
   Phase 1: Santa's workshop gift sorting
   Phase 2: Shadow Monster boss battle
========================================= */
(function () {
    "use strict";

    const CQ = window.CQ = window.CQ || {};
    const W = 960, H = 540, GROUND = 470;

    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function rand(a, b) { return a + Math.random() * (b - a); }
    function randInt(n) { return Math.floor(Math.random() * n); }

    const BINS = [
        { id: "toy", icon: "🧸", name: "Toys", x: 180, color: "#ff6b6b" },
        { id: "candy", icon: "🍬", name: "Candy", x: 480, color: "#ff9ad5" },
        { id: "star", icon: "⭐", name: "Stars", x: 780, color: "#ffd166" }
    ];
    const NEED_SORT = 6, TOTAL_SPAWN = 10;

    CQ.Level3 = {
        create: function (api) {
            const canvas = api.canvas;
            const g = canvas.getContext("2d");
            const levelData = CQ.LEVELS[2];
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
            let completedSent = false;
            let raf = 0;
            let lastTs = 0;
            let shake = 0;

            let phase = "sorting"; // sorting | transition | boss | celebrate
            let transitionT = 0;
            let celebrateT = 0;
            let bannerText = "";
            let bannerT = 0;
            let notice = "";
            let noticeT = 0;

            let sorted = 0;
            let spawned = 0;
            let currentGift = null;
            let spawnSerial = 0;
            let spawnTimer = 0.7;
            let wrongCool = 0;
            let starsGot = 0;

            let energy = 0;
            let orbSerial = 0;
            let orbTimer = 0.8;
            let boltTimer = 1.6;
            let flyTimer = 4;
            let attackCool = 0;
            let boss = null;
            let bolts = [];
            let orbs = [];
            let flying = [];
            let shotStars = [];
            let bossStars = [];

            let popups = [];
            let particles = [];

            const keys = { left: false, right: false };
            const player = {
                x: 480, y: GROUND, vx: 0, vy: 0,
                onGround: true, invincible: 0, face: 1
            };

            const snowflakes = [];
            for (let i = 0; i < 55; i++) {
                snowflakes.push({
                    x: Math.random() * W, y: Math.random() * H,
                    r: Math.random() * 2 + 0.8, sp: rand(20, 55), drift: rand(-12, 12), ph: Math.random() * 6.28
                });
            }

            /* ---------- HUD ---------- */
            api.setHUD({
                time: totalTime,
                giftsIcon: "🎁", giftsLabel: "Sorted", giftsValue: 0, giftsMax: NEED_SORT,
                starsValue: 0, starsMax: 3,
                progress: 0, energyShow: true, energyValue: 0, energyMax: CQ.MAX_ENERGY
            });

            /* ---------- Helpers ---------- */
            function popup(x, y, text, color) {
                popups.push({ x: x, y: y, text: text, color: color || "#fff3b0", life: 1, vy: -55 });
            }

            function burst(x, y, color, count, power) {
                for (let i = 0; i < count; i++) {
                    const a = Math.random() * Math.PI * 2;
                    const sp = rand(40, power || 190);
                    particles.push({
                        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
                        life: rand(0.5, 1.1), max: 1.1, size: rand(2, 5),
                        color: color || "#ffd166", gravity: 240,
                        shape: Math.random() < 0.4 ? "star" : "dot"
                    });
                }
            }

            function showBanner(text, dur) {
                bannerText = text;
                bannerT = dur || 2;
            }

            function showNotice(text, dur) {
                notice = text;
                noticeT = dur || 1.6;
            }

            function updateEffects(dt) {
                bannerT = Math.max(0, bannerT - dt);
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
                    p.vy += (p.gravity || 240) * dt;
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

            function renderMobile(mode) {
                if (mode === "sorting") {
                    api.mobileEl.innerHTML =
                        '<div class="touch-group">' +
                        '<button type="button" class="touch-btn" data-k="left" aria-label="Move left">◀</button>' +
                        '<button type="button" class="touch-btn" data-k="right" aria-label="Move right">▶</button>' +
                        '</div>' +
                        '<div class="touch-group">' +
                        '<button type="button" class="touch-btn jump" data-k="sort" aria-label="Sort gift">SORT</button>' +
                        '</div>';
                } else if (mode === "boss") {
                    api.mobileEl.innerHTML =
                        '<div class="touch-group">' +
                        '<button type="button" class="touch-btn" data-k="left" aria-label="Move left">◀</button>' +
                        '<button type="button" class="touch-btn" data-k="right" aria-label="Move right">▶</button>' +
                        '</div>' +
                        '<div class="touch-group">' +
                        '<button type="button" class="touch-btn" data-k="jump" aria-label="Jump">JUMP</button>' +
                        '<button type="button" class="touch-btn attack" data-k="attack" aria-label="Cast magic star">ATTACK</button>' +
                        '</div>';
                } else {
                    api.mobileEl.innerHTML = "";
                    return;
                }
                const mL = api.mobileEl.querySelector('[data-k="left"]');
                const mR = api.mobileEl.querySelector('[data-k="right"]');
                bindHold(mL, function () { keys.left = true; }, function () { keys.left = false; });
                bindHold(mR, function () { keys.right = true; }, function () { keys.right = false; });
                const mJ = api.mobileEl.querySelector('[data-k="jump"]');
                if (mJ) bindHold(mJ, function () { jumpAction(); });
                const mS = api.mobileEl.querySelector('[data-k="sort"]');
                if (mS) bindHold(mS, function () { sortAction(); });
                const mA = api.mobileEl.querySelector('[data-k="attack"]');
                if (mA) bindHold(mA, function () { attackAction(); });
            }

            /* ---------- Player physics ---------- */
            function updatePlayerPhysics(dt) {
                const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
                const accel = 2600, maxSp = 330, fric = 2900;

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

                player.x = clamp(player.x + player.vx * dt, 40, W - 40);
                player.y += player.vy * dt;

                if (player.y >= GROUND) {
                    player.y = GROUND;
                    player.vy = 0;
                    player.onGround = true;
                } else {
                    player.onGround = false;
                }
            }

            function jumpAction() {
                if (paused || finished || destroyed) return;
                if ((phase === "sorting" || phase === "boss") && player.onGround) {
                    player.vy = -700;
                    player.onGround = false;
                    CQ.Audio.sfx("jump");
                }
            }

            /* =====================================
               PHASE 1 - WORKSHOP GIFT SORTING
            ===================================== */
            function beginTransition() {
                phase = "transition";
                transitionT = 1.9;
                currentGift = null;
                api.setMusic("boss");
                CQ.Audio.sfx("bossRoar");
                showBanner("THE SHADOW MONSTER APPEARS!", 2.6);
                keys.left = false;
                keys.right = false;
                renderMobile("none");
            }

            function sortingFailed() {
                if (phase !== "sorting" || finished || destroyed) return;
                CQ.Audio.sfx("puzzleFail");
                const left = api.loseLife();
                if (left <= 0 || api.isFinished()) {
                    finished = true;
                    return;
                }
                sorted = 0;
                spawned = 0;
                currentGift = null;
                spawnTimer = 0.9;
                wrongCool = 0;
                api.setHUD({ giftsValue: 0, progress: 0 });
                showNotice("The conveyor jammed! A life was lost. Sort 6 gifts to continue.", 2.4);
            }

            function sortAction() {
                if (paused || finished || destroyed || phase !== "sorting") return;
                if (!currentGift) return;

                const bin = BINS.find(function (b) { return Math.abs(player.x - b.x) <= 88; });
                if (bin && bin.id === currentGift.cat.id) {
                    const id = "l3_sort_" + currentGift.serial;
                    if (api.award(id, "gift", CQ.SCORING.GIFT)) {
                        sorted++;
                        popup(currentGift.x, 318, "+" + CQ.SCORING.GIFT + " 🎁", "#ffe08a");
                        burst(currentGift.x, 330, bin.color, 10, 150);
                        api.setHUD({ giftsValue: sorted, progress: Math.min(1, sorted / NEED_SORT) });
                    }
                    CQ.Audio.sfx("gift");
                    CQ.Audio.sfx("sort");
                    currentGift = null;
                    spawnTimer = 0.55;
                    if (sorted >= NEED_SORT) {
                        beginTransition();
                        return;
                    }
                    if (spawned >= TOTAL_SPAWN) {
                        sortingFailed();
                    }
                } else if (wrongCool <= 0) {
                    wrongCool = 0.45;
                    CQ.Audio.sfx("wrong");
                    showNotice(
                        bin
                            ? "Wrong bin! That is " + currentGift.cat.name + " " + currentGift.cat.icon + ". Pack it in the " + currentGift.cat.name + " bin."
                            : "Stand under the matching bin, then press SORT!",
                        1.6
                    );
                }
            }

            function updateSorting(dt) {
                updatePlayerPhysics(dt);
                wrongCool = Math.max(0, wrongCool - dt);

                if (currentGift === null && spawned < TOTAL_SPAWN) {
                    spawnTimer -= dt;
                    if (spawnTimer <= 0) {
                        const cat = BINS[randInt(BINS.length)];
                        currentGift = {
                            cat: cat,
                            x: 34,
                            speed: (110 + spawned * 8) * diff.enemySpeed,
                            serial: spawnSerial++
                        };
                        spawned++;
                    }
                }

                if (currentGift) {
                    currentGift.x += currentGift.speed * dt;
                    if (currentGift.x > 930) {
                        currentGift = null;
                        spawnTimer = 0.5;
                        CQ.Audio.sfx("wrong");
                        showNotice("A gift fell off the conveyor!", 1.3);
                        if (spawned >= TOTAL_SPAWN) {
                            sortingFailed();
                        }
                    }
                }
            }

            /* =====================================
               PHASE 2 - BOSS BATTLE
            ===================================== */
            function startBoss() {
                phase = "boss";
                boss = {
                    x: 480, y: 130, hp: diff.bossHp, maxHp: diff.bossHp,
                    dir: 1, hitFlash: 0, radius: 64
                };
                bossStars = [
                    { x: 160, y: 335, id: 0, taken: false },
                    { x: 480, y: 320, id: 1, taken: false },
                    { x: 800, y: 335, id: 2, taken: false }
                ];
                bolts = [];
                orbs = [];
                flying = [];
                shotStars = [];
                particles = [];
                popups = [];
                energy = 0;
                starsGot = 0;
                orbTimer = 0.7;
                boltTimer = 1.5;
                flyTimer = 3.6;
                attackCool = 0;
                player.x = 480;
                player.y = GROUND;
                player.vx = 0;
                player.vy = 0;
                player.invincible = 1.2;
                keys.left = false;
                keys.right = false;
                api.setHUD({
                    giftsValue: sorted,
                    starsValue: 0,
                    progress: 1,
                    energyShow: true,
                    energyValue: 0,
                    energyMax: CQ.MAX_ENERGY
                });
                renderMobile("boss");
            }

            function bossRatio() {
                if (!boss || boss.maxHp <= 0) return 0;
                return boss.hp / boss.maxHp;
            }

            function hurtBossPlayer() {
                if (player.invincible > 0 || finished || destroyed || phase !== "boss") return;
                player.invincible = 1.7;
                shake = 0.35;
                CQ.Audio.sfx("hit");
                const left = api.loseLife();
                if (left <= 0 || api.isFinished()) {
                    finished = true;
                    return;
                }
                player.vy = -280;
                player.vx = (player.x < boss.x ? -1 : 1) * 170;
                player.onGround = false;
            }

            function attackAction() {
                if (paused || finished || destroyed || phase !== "boss") return;
                if (attackCool > 0 || !boss) return;
                if (energy < 2) {
                    if (noticeT <= 0) {
                        notice = "You need 2 ⚡ energy! Collect the glowing energy orbs.";
                        noticeT = 1.6;
                        CQ.Audio.sfx("wrong");
                    }
                    return;
                }
                energy -= 2;
                api.setHUD({ energyValue: energy });
                attackCool = 0.35;
                const sx = player.x, sy = player.y - 66;
                const dx = boss.x - sx, dy = (boss.y + 10) - sy;
                const len = Math.hypot(dx, dy) || 1;
                const speed = 760;
                shotStars.push({ x: sx, y: sy, vx: (dx / len) * speed, vy: (dy / len) * speed, life: 2.4 });
                CQ.Audio.sfx("attack");
                burst(sx, sy, "#ffe066", 6, 90);
            }

            function bossDefeated() {
                if (phase !== "boss") return;
                phase = "celebrate";
                celebrateT = 2.8;
                try { CQ.Audio.stopMusic(); } catch (e) { /* ignore */ }
                CQ.Audio.sfx("levelClear");
                api.award("l3_boss", "enemy", CQ.SCORING.ENEMY);
                bolts = [];
                flying = [];
                orbs = [];
                shotStars = [];
                shake = 0.45;
                showBanner("THE CHRISTMAS STAR IS RECOVERED!", 2.8);
                for (let i = 0; i < 80; i++) {
                    const a = Math.random() * Math.PI * 2;
                    const sp = rand(80, 380);
                    particles.push({
                        x: boss.x, y: boss.y,
                        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                        life: rand(0.8, 2.2), max: 2.2, size: rand(3, 7),
                        color: i % 2 === 0 ? "#ffe066" : "#ff9ad5", gravity: 80,
                        shape: "star"
                    });
                }
                renderMobile("none");
            }

            function updateShotStars(dt) {
                for (let i = shotStars.length - 1; i >= 0; i--) {
                    const s = shotStars[i];
                    s.life -= dt;
                    if (boss && boss.hp > 0) {
                        const dx = boss.x - s.x;
                        const dy = (boss.y + 10) - s.y;
                        const desired = Math.atan2(dy, dx);
                        let cur = Math.atan2(s.vy, s.vx);
                        let diffA = desired - cur;
                        while (diffA > Math.PI) diffA -= Math.PI * 2;
                        while (diffA < -Math.PI) diffA += Math.PI * 2;
                        const maxTurn = 4.6 * dt;
                        cur += Math.max(-maxTurn, Math.min(maxTurn, diffA));
                        const sp = 760;
                        s.vx = Math.cos(cur) * sp;
                        s.vy = Math.sin(cur) * sp;
                    }
                    s.x += s.vx * dt;
                    s.y += s.vy * dt;

                    if (boss && boss.hp > 0 && Math.hypot(s.x - boss.x, s.y - (boss.y + 10)) < boss.radius + 16) {
                        shotStars.splice(i, 1);
                        boss.hp = Math.max(0, boss.hp - 20);
                        boss.hitFlash = 0.3;
                        shake = 0.28;
                        CQ.Audio.sfx("bossHit");
                        burst(boss.x + rand(-28, 28), boss.y + rand(-28, 28), "#ff8bff", 20, 250);
                        popup(boss.x, boss.y - 46, "-20 HP", "#ffc2ff");
                        api.setHUD({ progress: bossRatio() });
                        if (boss.hp <= 0) {
                            bossDefeated();
                            return;
                        }
                        continue;
                    }
                    if (s.life <= 0 || s.x < -40 || s.x > W + 40 || s.y < -40 || s.y > H + 40) {
                        shotStars.splice(i, 1);
                    }
                }
            }

            function updateBoss(dt) {
                updatePlayerPhysics(dt);
                if (player.invincible > 0) player.invincible = Math.max(0, player.invincible - dt);
                if (attackCool > 0) attackCool -= dt;
                if (boss.hitFlash > 0) boss.hitFlash -= dt;

                const ratio = bossRatio();

                // Boss floats side to side and gets faster as its health drops.
                const bossSpeed = ratio > 0.66 ? 62 : ratio > 0.33 ? 98 : 136;
                boss.x += boss.dir * bossSpeed * dt;
                if (boss.x < 240) { boss.x = 240; boss.dir = 1; }
                if (boss.x > 720) { boss.x = 720; boss.dir = -1; }
                boss.y = 120 + Math.sin(time * 1.7) * 10;

                // --- Spawn and update magical energy orbs ---
                orbTimer -= dt;
                if (orbTimer <= 0 && orbs.length < 6) {
                    orbTimer = diff.orbInterval * rand(0.9, 1.15);
                    orbs.push({
                        x: rand(90, 870),
                        y: GROUND - 26,
                        hoverY: rand(GROUND - 220, GROUND - 95),
                        life: 7.5,
                        phase: Math.random() * 6.28,
                        serial: orbSerial++
                    });
                }

                const pcx = player.x, pcy = player.y - 32;
                for (let i = orbs.length - 1; i >= 0; i--) {
                    const o = orbs[i];
                    o.life -= dt;
                    if (o.y > o.hoverY) o.y = Math.max(o.hoverY, o.y - 130 * dt);
                    else o.y = o.hoverY + Math.sin(time * 2.6 + o.phase) * 8;

                    const dOrb = Math.hypot(pcx - o.x, pcy - o.y);
                    if (dOrb < 44 && energy < CQ.MAX_ENERGY) {
                        energy++;
                        orbs.splice(i, 1);
                        CQ.Audio.sfx("coin");
                        api.award("l3_orb_" + o.serial, "coin", CQ.SCORING.COIN);
                        api.setHUD({ energyValue: energy });
                        popup(o.x, o.y - 18, "+" + CQ.SCORING.COIN + " ⚡", "#9df6ff");
                        burst(o.x, o.y, "#7fe9ff", 10, 150);
                        continue;
                    }
                    if (o.life <= 0) orbs.splice(i, 1);
                }

                // --- Magical stars to collect ---
                for (let i = 0; i < bossStars.length; i++) {
                    const st = bossStars[i];
                    if (st.taken) continue;
                    const sy = st.y + Math.sin(time * 2.5 + st.id) * 5;
                    if (Math.hypot(pcx - st.x, pcy - sy) < 48) {
                        st.taken = true;
                        if (api.award("l3_star_" + st.id, "star", CQ.SCORING.STAR)) {
                            starsGot++;
                            CQ.Audio.sfx("star");
                            popup(st.x, sy - 18, "+" + CQ.SCORING.STAR + " ⭐", "#fff3b0");
                            burst(st.x, sy, "#ffe066", 14, 180);
                            api.setHUD({ starsValue: starsGot });
                        }
                    }
                }

                // --- Boss shadow bolts ---
                boltTimer -= dt * diff.boltRate;
                if (boltTimer <= 0) {
                    const pn = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
                    const rateBase = pn === 1 ? 1.75 : pn === 2 ? 1.35 : 1.0;
                    boltTimer = rateBase * rand(0.9, 1.12);
                    const speed = (pn === 1 ? 225 : pn === 2 ? 285 : 350) * diff.boltSpeed;
                    const count = pn === 1 ? 1 : pn === 2 ? 2 : 3;
                    const baseAng = Math.atan2(pcy - (boss.y + 34), pcx - boss.x);
                    for (let k = 0; k < count; k++) {
                        const ang = baseAng + (k - (count - 1) / 2) * 0.22;
                        bolts.push({
                            x: boss.x, y: boss.y + 38,
                            vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
                            r: 12, trail: []
                        });
                    }
                    CQ.Audio.sfx("bossAttack");
                }

                for (let i = bolts.length - 1; i >= 0; i--) {
                    const b = bolts[i];
                    b.trail.push({ x: b.x, y: b.y });
                    if (b.trail.length > 6) b.trail.shift();
                    b.x += b.vx * dt;
                    b.y += b.vy * dt;

                    if (b.x < -40 || b.x > W + 40 || b.y < -40 || b.y > H + 40) {
                        bolts.splice(i, 1);
                        continue;
                    }
                    if (Math.hypot(pcx - b.x, pcy - b.y) < 28 + b.r) {
                        bolts.splice(i, 1);
                        hurtBossPlayer();
                        if (finished || destroyed || phase !== "boss") return;
                    }
                }

                // --- Flying obstacles (shadow bats) ---
                flyTimer -= dt;
                if (flyTimer <= 0) {
                    flyTimer = (ratio > 0.66 ? 4.6 : ratio > 0.33 ? 3.6 : 2.7) * rand(0.9, 1.15);
                    const fromLeft = Math.random() < 0.5;
                    flying.push({
                        x: fromLeft ? -46 : W + 46,
                        y: rand(GROUND - 220, GROUND - 85),
                        vx: (fromLeft ? 1 : -1) * rand(155, 225),
                        phase: Math.random() * 6.28
                    });
                }

                for (let i = flying.length - 1; i >= 0; i--) {
                    const f = flying[i];
                    f.x += f.vx * dt;
                    f.y += Math.sin(time * 5 + f.phase) * 26 * dt;
                    if (f.x < -90 || f.x > W + 90) {
                        flying.splice(i, 1);
                        continue;
                    }
                    if (Math.hypot(pcx - f.x, pcy - f.y) < 40) {
                        hurtBossPlayer();
                        if (finished || destroyed || phase !== "boss") return;
                    }
                }

                // --- Player magic stars ---
                if (shotStars.length) updateShotStars(dt);
            }

            /* =====================================
               MAIN UPDATE
            ===================================== */
            function update(dt) {
                time += dt;
                updateEffects(dt);
                if (destroyed) return;

                if (phase === "celebrate") {
                    celebrateT -= dt;
                    if (Math.random() < dt * 26) {
                        const a = Math.random() * Math.PI * 2;
                        particles.push({
                            x: 480 + Math.cos(a) * rand(20, 140), y: 200 + Math.sin(a) * rand(20, 100),
                            vx: Math.cos(a) * rand(30, 120), vy: Math.sin(a) * rand(30, 120),
                            life: rand(0.6, 1.4), max: 1.4, size: rand(3, 6),
                            color: Math.random() < 0.5 ? "#ffe066" : "#fff", gravity: 30, shape: "star"
                        });
                    }
                    if (celebrateT <= 0 && !completedSent) {
                        completedSent = true;
                        api.completeLevel({ elapsed: elapsed, timeLeft: Math.max(0, timeLeft) });
                    }
                    return;
                }

                if (finished) return;

                elapsed += dt;
                timeLeft -= dt;
                const sec = Math.max(0, Math.ceil(timeLeft));
                if (sec !== lastSec) {
                    lastSec = sec;
                    api.setHUD({ time: Math.max(0, timeLeft) });
                }
                if (timeLeft <= 0) {
                    finished = true;
                    api.setHUD({ time: 0 });
                    api.gameOver("time");
                    return;
                }

                if (phase === "sorting") {
                    updateSorting(dt);
                } else if (phase === "transition") {
                    transitionT -= dt;
                    updatePlayerPhysics(dt);
                    if (transitionT <= 0) startBoss();
                } else if (phase === "boss") {
                    updateBoss(dt);
                }
            }

            /* =====================================
               DRAWING
            ===================================== */
            function roundRect(x, y, w, h, r) {
                g.beginPath();
                g.moveTo(x + r, y);
                g.arcTo(x + w, y, x + w, y + h, r);
                g.arcTo(x + w, y + h, x, y + h, r);
                g.arcTo(x, y + h, x, y, r);
                g.arcTo(x, y, x + w, y, r);
                g.closePath();
            }

            function drawStarShape(cx, cy, outer, inner, points, fill, glowColor) {
                g.save();
                if (glowColor) {
                    g.shadowColor = glowColor;
                    g.shadowBlur = 20;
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

            function drawSnow(alpha) {
                g.fillStyle = "rgba(255,255,255," + (alpha || 0.8) + ")";
                for (let i = 0; i < snowflakes.length; i++) {
                    const f = snowflakes[i];
                    g.globalAlpha = 0.4 + 0.3 * Math.sin(time + f.ph);
                    g.beginPath();
                    g.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                    g.fill();
                }
                g.globalAlpha = 1;
            }

            function drawPlayerEmoji(px, py, invincible) {
                g.save();
                g.fillStyle = "rgba(0,0,0,0.3)";
                g.beginPath();
                g.ellipse(px, GROUND, 24, 7, 0, 0, Math.PI * 2);
                g.fill();
                if (invincible > 0) g.globalAlpha = Math.sin(time * 30) > 0 ? 1 : 0.35;
                const aura = g.createRadialGradient(px, py - 32, 4, px, py - 32, 46);
                aura.addColorStop(0, "rgba(255,255,255,0.32)");
                aura.addColorStop(1, "rgba(255,255,255,0)");
                g.fillStyle = aura;
                g.fillRect(px - 50, py - 82, 100, 100);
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

            function drawWorkshop() {
                // Warm wooden workshop
                const bg = g.createLinearGradient(0, 0, 0, H);
                bg.addColorStop(0, "#2a160d");
                bg.addColorStop(0.55, "#5b3219");
                bg.addColorStop(1, "#7c4a25");
                g.fillStyle = bg;
                g.fillRect(0, 0, W, H);

                // Plank lines
                g.strokeStyle = "rgba(0,0,0,0.13)";
                g.lineWidth = 2;
                for (let x = 0; x < W; x += 96) {
                    g.beginPath();
                    g.moveTo(x, 0);
                    g.lineTo(x, GROUND);
                    g.stroke();
                }

                // Warm lamp light
                const lamp = g.createRadialGradient(480, 30, 10, 480, 30, 420);
                lamp.addColorStop(0, "rgba(255,214,140,0.35)");
                lamp.addColorStop(1, "rgba(255,214,140,0)");
                g.fillStyle = lamp;
                g.fillRect(0, 0, W, 460);

                // Garland with glowing bulbs
                g.strokeStyle = "#1e6b46";
                g.lineWidth = 3;
                g.beginPath();
                g.moveTo(0, 72);
                g.quadraticCurveTo(240, 118, 480, 76);
                g.quadraticCurveTo(720, 36, 960, 82);
                g.stroke();
                const bulbColors = ["#ff4d5a", "#ffd166", "#7cc7ff", "#7dffa8", "#ff86b3"];
                for (let i = 0; i < 15; i++) {
                    const bx = 30 + i * 64;
                    const t = bx / 960;
                    const by = 72 + Math.sin(t * Math.PI * 2.2) * 28 + 16;
                    const tw = 0.55 + 0.45 * Math.sin(time * 4 + i);
                    g.globalAlpha = tw;
                    g.fillStyle = bulbColors[i % bulbColors.length];
                    g.shadowColor = bulbColors[i % bulbColors.length];
                    g.shadowBlur = 14;
                    g.beginPath();
                    g.arc(bx, Math.max(74, by), 5, 0, Math.PI * 2);
                    g.fill();
                }
                g.globalAlpha = 1;
                g.shadowBlur = 0;

                // Shelves with toys
                g.fillStyle = "#3e2412";
                g.fillRect(70, 168, 820, 12);
                g.fillRect(70, 264, 820, 12);
                const toys = ["🧸", "🚂", "🪀", "🎠", "🥁", "🪅", "🎺", "🤖"];
                g.font = "30px serif";
                g.textAlign = "center";
                g.textBaseline = "middle";
                toys.forEach(function (toy, i) {
                    g.fillText(toy, 120 + i * 104, i < 4 ? 150 : 246);
                    g.fillText(toys[(i + 3) % toys.length], 170 + i * 104, i < 4 ? 110 : 206);
                });

                // Sign
                g.fillStyle = "rgba(18,62,50,0.85)";
                roundRect(330, 84, 300, 40, 20);
                g.fill();
                g.strokeStyle = "rgba(255,200,92,0.8)";
                g.lineWidth = 2;
                g.stroke();
                g.fillStyle = "#ffd166";
                g.font = "bold 17px Poppins, sans-serif";
                g.textAlign = "center";
                g.textBaseline = "middle";
                g.fillText("🎅 SANTA'S WORKSHOP 🎁", 480, 105);

                // Conveyor belt
                g.fillStyle = "#23232f";
                roundRect(14, 352, 932, 46, 12);
                g.fill();
                g.fillStyle = "#454560";
                roundRect(18, 352, 924, 9, 5);
                g.fill();
                // Moving belt stripes
                const off = (time * 140) % 64;
                for (let x = -64; x < 980; x += 64) {
                    g.fillStyle = "rgba(255,255,255,0.08)";
                    g.fillRect(x + off, 364, 26, 24);
                }
                // Rollers
                for (let x = 44; x <= 916; x += 109) {
                    g.fillStyle = "#5d5d78";
                    g.beginPath();
                    g.arc(x, 388, 13, 0, Math.PI * 2);
                    g.fill();
                    g.fillStyle = "#2b2b3a";
                    g.beginPath();
                    g.arc(x, 388, 5, 0, Math.PI * 2);
                    g.fill();
                }

                // Floor
                const floor = g.createLinearGradient(0, GROUND, 0, H);
                floor.addColorStop(0, "#4d2c17");
                floor.addColorStop(1, "#2c180c");
                g.fillStyle = floor;
                g.fillRect(0, GROUND, W, H - GROUND);
                g.fillStyle = "rgba(255,220,170,0.12)";
                g.fillRect(0, GROUND, W, 5);

                // Bins
                const activeBin = currentGift
                    ? BINS.find(function (b) { return Math.abs(player.x - b.x) <= 88; })
                    : null;
                BINS.forEach(function (bin) {
                    const near = activeBin && activeBin.id === bin.id;
                    const match = currentGift && currentGift.cat.id === bin.id;
                    g.save();
                    if (near) {
                        g.shadowColor = bin.color;
                        g.shadowBlur = 22;
                    }
                    g.fillStyle = "rgba(20,12,8,0.6)";
                    roundRect(bin.x - 74, GROUND - 92, 148, 84, 12);
                    g.fill();
                    g.strokeStyle = (near && match) ? "#ffe066" : bin.color;
                    g.lineWidth = near && match ? 4 : 2;
                    g.stroke();

                    // Bin rim
                    g.fillStyle = bin.color;
                    roundRect(bin.x - 64, GROUND - 84, 128, 14, 7);
                    g.fill();

                    g.font = "34px serif";
                    g.textAlign = "center";
                    g.textBaseline = "middle";
                    g.fillText(bin.icon, bin.x, GROUND - 52);
                    g.font = "bold 13px Poppins, sans-serif";
                    g.fillStyle = "#ffe9c9";
                    g.fillText(bin.name.toUpperCase(), bin.x, GROUND - 22);
                    g.restore();

                    if (near) {
                        g.strokeStyle = "rgba(255,224,102,0.8)";
                        g.lineWidth = 2;
                        g.setLineDash([6, 6]);
                        g.beginPath();
                        g.ellipse(bin.x, GROUND + 4, 82, 11, 0, 0, Math.PI * 2);
                        g.stroke();
                        g.setLineDash([]);
                    }
                });

                // Current gift on the belt
                if (currentGift) {
                    const gx = currentGift.x;
                    const gy = 331 + Math.sin(time * 5) * 3;
                    const glow = g.createRadialGradient(gx, gy, 2, gx, gy, 40);
                    glow.addColorStop(0, "rgba(255,236,170,0.55)");
                    glow.addColorStop(1, "rgba(255,236,170,0)");
                    g.fillStyle = glow;
                    g.fillRect(gx - 42, gy - 42, 84, 84);
                    g.font = "44px serif";
                    g.textAlign = "center";
                    g.textBaseline = "middle";
                    g.fillText(currentGift.cat.icon, gx, gy);
                }

                drawPlayerEmoji(player.x, player.y, 0);

                // Hints
                drawBottomHint("Stand under the matching bin and press SPACE / SORT  ·  Sort " + NEED_SORT + " gifts to restart the workshop");

                if (currentGift) {
                    g.font = "bold 15px Poppins, sans-serif";
                    g.textAlign = "center";
                    g.textBaseline = "middle";
                    const tip = "What is on the belt? " + currentGift.cat.icon + "  →  pack it in the " + currentGift.cat.name + " bin!";
                    const tw = g.measureText(tip).width + 30;
                    g.fillStyle = "rgba(10,22,40,0.78)";
                    roundRect(480 - tw / 2, 292, tw, 34, 17);
                    g.fill();
                    g.fillStyle = "#ffe9c9";
                    g.fillText(tip, 480, 309);
                }
            }

            function drawArenaBase() {
                const sky = g.createLinearGradient(0, 0, 0, H);
                sky.addColorStop(0, "#0d0518");
                sky.addColorStop(0.5, "#241033");
                sky.addColorStop(1, "#4a2b57");
                g.fillStyle = sky;
                g.fillRect(0, 0, W, H);

                // Moon
                const mg = g.createRadialGradient(790, 90, 8, 790, 90, 120);
                mg.addColorStop(0, "rgba(220,180,255,0.4)");
                mg.addColorStop(1, "rgba(220,180,255,0)");
                g.fillStyle = mg;
                g.fillRect(660, -40, 260, 260);
                g.fillStyle = "#e6d8ff";
                g.beginPath();
                g.arc(790, 90, 40, 0, Math.PI * 2);
                g.fill();
                g.fillStyle = "rgba(150,120,190,0.5)";
                g.beginPath(); g.arc(776, 82, 8, 0, Math.PI * 2); g.fill();
                g.beginPath(); g.arc(800, 100, 5, 0, Math.PI * 2); g.fill();

                // Jagged dark mountains
                g.fillStyle = "#170a26";
                g.beginPath();
                g.moveTo(0, GROUND);
                g.lineTo(0, 390);
                g.lineTo(110, 290);
                g.lineTo(210, 380);
                g.lineTo(330, 270);
                g.lineTo(430, 375);
                g.lineTo(560, 300);
                g.lineTo(670, 385);
                g.lineTo(800, 280);
                g.lineTo(900, 370);
                g.lineTo(960, 320);
                g.lineTo(960, GROUND);
                g.closePath();
                g.fill();

                // Snowy dark ground
                const gr = g.createLinearGradient(0, GROUND, 0, H);
                gr.addColorStop(0, "#d7d2ef");
                gr.addColorStop(1, "#7f78a8");
                g.fillStyle = gr;
                g.fillRect(0, GROUND, W, H - GROUND);
                g.fillStyle = "#f2efff";
                g.fillRect(0, GROUND, W, 6);
            }

            function drawBoss() {
                const bx = boss.x, by = boss.y;
                const ratio = bossRatio();
                const pulse = 1 + Math.sin(time * 3) * 0.03 + (1 - ratio) * 0.08;

                // Aura
                const aura = g.createRadialGradient(bx, by, 20, bx, by, 140);
                aura.addColorStop(0, "rgba(165,60,255,0.4)");
                aura.addColorStop(1, "rgba(165,60,255,0)");
                g.fillStyle = aura;
                g.fillRect(bx - 150, by - 150, 300, 300);

                // Shadow blobs orbiting
                g.fillStyle = "rgba(30,8,50,0.85)";
                for (let i = 0; i < 6; i++) {
                    const a = time * 1.6 + i * (Math.PI * 2 / 6);
                    const ox = bx + Math.cos(a) * 84 * pulse;
                    const oy = by + Math.sin(a * 1.3) * 42;
                    g.beginPath();
                    g.arc(ox, oy, 15 + Math.sin(time * 4 + i) * 4, 0, Math.PI * 2);
                    g.fill();
                }

                // Horns
                g.fillStyle = "#1b0a2c";
                [-1, 1].forEach(function (s) {
                    g.beginPath();
                    g.moveTo(bx + s * 34, by - 44);
                    g.lineTo(bx + s * 66, by - 104);
                    g.lineTo(bx + s * 52, by - 38);
                    g.closePath();
                    g.fill();
                });

                // Body
                const body = g.createRadialGradient(bx - 20, by - 20, 10, bx, by, boss.radius * pulse);
                body.addColorStop(0, "#4a1a72");
                body.addColorStop(0.65, "#230a3a");
                body.addColorStop(1, "#0d0318");
                g.fillStyle = body;
                g.beginPath();
                g.arc(bx, by, boss.radius * pulse, 0, Math.PI * 2);
                g.fill();
                g.strokeStyle = ratio < 0.34 ? "rgba(255,80,110,0.85)" : "rgba(180,100,255,0.45)";
                g.lineWidth = 3;
                g.stroke();

                // Wavy shadow skirt
                g.fillStyle = "#12051f";
                g.beginPath();
                for (let i = 0; i <= 10; i++) {
                    const x = bx - boss.radius + (i * boss.radius * 2) / 10;
                    const y = by + 40 + Math.sin(time * 4 + i * 1.2) * 10 + Math.cos(i * 2) * 8;
                    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
                }
                g.lineTo(bx + boss.radius, by + 88);
                g.lineTo(bx - boss.radius, by + 88);
                g.closePath();
                g.fill();

                // Eyes
                const eyeColor = ratio < 0.34 ? "#ff4d5a" : "#ffb347";
                g.save();
                g.shadowColor = eyeColor;
                g.shadowBlur = 22;
                g.fillStyle = eyeColor;
                [-1, 1].forEach(function (s) {
                    g.beginPath();
                    g.ellipse(bx + s * 23, by - 8, 13, 9, s * -0.25, 0, Math.PI * 2);
                    g.fill();
                });
                g.restore();
                g.fillStyle = "#1a0526";
                [-1, 1].forEach(function (s) {
                    g.beginPath();
                    g.arc(bx + s * 23 + (player.x - bx) * 0.02, by - 8, 4.5, 0, Math.PI * 2);
                    g.fill();
                });

                // Angry brows
                g.strokeStyle = "#0d0318";
                g.lineWidth = 5;
                g.beginPath(); g.moveTo(bx - 38, by - 24); g.lineTo(bx - 12, by - 16); g.stroke();
                g.beginPath(); g.moveTo(bx + 38, by - 24); g.lineTo(bx + 12, by - 16); g.stroke();

                // Mouth with teeth
                g.fillStyle = "#0a0212";
                g.beginPath();
                g.ellipse(bx, by + 22, 27, 12, 0, 0, Math.PI * 2);
                g.fill();
                g.fillStyle = "#e9dcff";
                for (let i = -2; i <= 2; i++) {
                    g.beginPath();
                    g.moveTo(bx + i * 9 - 4, by + 13);
                    g.lineTo(bx + i * 9 + 4, by + 13);
                    g.lineTo(bx + i * 9, by + 22);
                    g.closePath();
                    g.fill();
                }

                // Hit flash
                if (boss.hitFlash > 0) {
                    g.globalAlpha = Math.min(0.65, boss.hitFlash * 2.2);
                    g.fillStyle = "#ffffff";
                    g.beginPath();
                    g.arc(bx, by, boss.radius * pulse, 0, Math.PI * 2);
                    g.fill();
                    g.globalAlpha = 1;
                }
            }

            function drawBossHud() {
                if (!boss) return;
                const ratio = clamp(bossRatio(), 0, 1);
                const x = 250, y = 22, w = 460, h = 26;
                g.fillStyle = "rgba(8,4,18,0.78)";
                roundRect(x - 6, y - 6, w + 12, h + 12, 15);
                g.fill();
                g.strokeStyle = "rgba(190,130,255,0.6)";
                g.lineWidth = 2;
                g.stroke();

                const fill = g.createLinearGradient(x, 0, x + w, 0);
                if (ratio > 0.66) {
                    fill.addColorStop(0, "#8ef0a1"); fill.addColorStop(1, "#38a86b");
                } else if (ratio > 0.33) {
                    fill.addColorStop(0, "#ffd166"); fill.addColorStop(1, "#ff9f1c");
                } else {
                    fill.addColorStop(0, "#ff8a8a"); fill.addColorStop(1, "#e63946");
                }
                g.fillStyle = fill;
                roundRect(x, y, Math.max(8, w * ratio), h, 12);
                g.fill();

                g.font = "bold 15px Poppins, sans-serif";
                g.textAlign = "center";
                g.textBaseline = "middle";
                g.fillStyle = "#fff";
                g.fillText("👹 SHADOW MONSTER  " + Math.ceil(boss.hp) + " / " + boss.maxHp, x + w / 2, y + h / 2);
            }

            function drawEnergyPips() {
                g.save();
                g.font = "bold 14px Poppins, sans-serif";
                g.textAlign = "left";
                g.textBaseline = "middle";
                g.fillStyle = "rgba(6,12,30,0.7)";
                roundRect(18, 66, 186, 36, 18);
                g.fill();
                g.fillStyle = "#e8f3ff";
                g.fillText("⚡ " + energy + "/" + CQ.MAX_ENERGY, 30, 84);
                for (let i = 0; i < CQ.MAX_ENERGY; i++) {
                    g.beginPath();
                    g.arc(100 + i * 19, 84, 7, 0, Math.PI * 2);
                    if (i < energy) {
                        g.fillStyle = "#7fe9ff";
                        g.shadowColor = "#7fe9ff";
                        g.shadowBlur = 10;
                    } else {
                        g.fillStyle = "rgba(160,190,230,0.25)";
                        g.shadowBlur = 0;
                    }
                    g.fill();
                }
                g.restore();
            }

            function drawBottomHint(text) {
                g.font = "600 14px Poppins, sans-serif";
                g.textAlign = "center";
                g.textBaseline = "middle";
                const w = Math.min(g.measureText(text).width + 28, W - 30);
                g.fillStyle = "rgba(6,12,30,0.62)";
                roundRect(W / 2 - w / 2, H - 34, w, 28, 14);
                g.fill();
                g.fillStyle = "#e8f3ff";
                g.fillText(text, W / 2, H - 20, W - 40);
            }

            function drawBannerAndNotice() {
                if (bannerT > 0 && bannerText) {
                    const a = clamp(bannerT * 1.5, 0, 1);
                    g.save();
                    g.globalAlpha = a;
                    g.textAlign = "center";
                    g.textBaseline = "middle";
                    g.font = "900 38px 'Playfair Display', serif";
                    g.fillStyle = "#c9a5ff";
                    g.shadowColor = "#8b3dff";
                    g.shadowBlur = 26;
                    g.fillText(bannerText, W / 2, 190);
                    g.restore();
                }
                if (noticeT > 0 && notice) {
                    g.font = "bold 17px Poppins, sans-serif";
                    g.textAlign = "center";
                    g.textBaseline = "middle";
                    const nw = g.measureText(notice).width + 36;
                    g.fillStyle = "rgba(10,16,40,0.88)";
                    roundRect(W / 2 - nw / 2, 116, nw, 40, 20);
                    g.fill();
                    g.strokeStyle = "rgba(255,209,102,0.7)";
                    g.lineWidth = 1.5;
                    g.stroke();
                    g.fillStyle = "#ffe08a";
                    g.fillText(notice, W / 2, 136);
                }
            }

            function drawBossPhase() {
                drawArenaBase();
                drawSnow(0.75);

                if (phase === "boss") {
                    // Orbs
                    orbs.forEach(function (o) {
                        const pulse = 1 + Math.sin(time * 6 + o.phase) * 0.12;
                        const glow = g.createRadialGradient(o.x, o.y, 2, o.x, o.y, 34);
                        glow.addColorStop(0, "rgba(127,233,255,0.7)");
                        glow.addColorStop(1, "rgba(127,233,255,0)");
                        g.fillStyle = glow;
                        g.fillRect(o.x - 36, o.y - 36, 72, 72);
                        g.save();
                        g.shadowColor = "#7fe9ff";
                        g.shadowBlur = 16;
                        g.fillStyle = "#bdf6ff";
                        g.beginPath();
                        g.arc(o.x, o.y, 11 * pulse, 0, Math.PI * 2);
                        g.fill();
                        g.restore();
                        g.fillStyle = "#38c9ee";
                        g.beginPath();
                        g.arc(o.x, o.y, 5, 0, Math.PI * 2);
                        g.fill();
                    });

                    // Boss stars
                    bossStars.forEach(function (st) {
                        if (st.taken) return;
                        const sy = st.y + Math.sin(time * 2.5 + st.id) * 5;
                        const glow = g.createRadialGradient(st.x, sy, 2, st.x, sy, 38);
                        glow.addColorStop(0, "rgba(255,235,130,0.45)");
                        glow.addColorStop(1, "rgba(255,235,130,0)");
                        g.fillStyle = glow;
                        g.fillRect(st.x - 40, sy - 40, 80, 80);
                        drawStarShape(st.x, sy, 20 + Math.sin(time * 5 + st.id) * 1.5, 8, 5, "#ffe066", "#ffe066");
                    });

                    drawBoss();

                    // Shadow bolts
                    bolts.forEach(function (b) {
                        b.trail.forEach(function (t, i) {
                            g.globalAlpha = (i + 1) / (b.trail.length * 3);
                            g.fillStyle = "#b14dff";
                            g.beginPath();
                            g.arc(t.x, t.y, b.r * (0.4 + i * 0.08), 0, Math.PI * 2);
                            g.fill();
                        });
                        g.globalAlpha = 1;
                        g.save();
                        g.shadowColor = "#ff2d6f";
                        g.shadowBlur = 18;
                        g.fillStyle = "#6d1bb8";
                        g.beginPath();
                        g.arc(b.x, b.y, b.r, 0, Math.PI * 2);
                        g.fill();
                        g.restore();
                        g.fillStyle = "#ff2d6f";
                        g.beginPath();
                        g.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2);
                        g.fill();
                    });

                    // Flying bats
                    flying.forEach(function (f) {
                        const fy = f.y + Math.sin(time * 6 + f.phase) * 8;
                        g.save();
                        g.translate(f.x, fy);
                        g.scale(f.vx > 0 ? 1 : -1, 1);
                        const glow = g.createRadialGradient(0, 0, 2, 0, 0, 32);
                        glow.addColorStop(0, "rgba(160,80,255,0.35)");
                        glow.addColorStop(1, "rgba(160,80,255,0)");
                        g.fillStyle = glow;
                        g.fillRect(-34, -34, 68, 68);
                        g.font = "36px serif";
                        g.textAlign = "center";
                        g.textBaseline = "middle";
                        g.fillText("🦇", 0, Math.sin(time * 14 + f.phase) * 3);
                        g.restore();
                    });

                    // Player magic stars
                    shotStars.forEach(function (s) {
                        const a = Math.atan2(s.vy, s.vx) + Math.PI / 2;
                        g.save();
                        g.translate(s.x, s.y);
                        g.rotate(a + time * 8);
                        drawStarShape(0, 0, 15, 6, 5, "#fff3b0", "#ffe066");
                        g.restore();
                    });

                    drawPlayerEmoji(Math.round(player.x), player.y, player.invincible);
                    drawParticles();
                    drawPopups();
                    drawBossHud();
                    drawEnergyPips();
                    drawBottomHint("◀ ▶ move  ·  SPACE / JUMP jump  ·  F / ATTACK cast magic star (2 ⚡)  ·  Collect orbs, dodge bolts!");
                } else if (phase === "celebrate") {
                    // The recovered Christmas Star rises over the mountain.
                    const prog = clamp(1 - celebrateT / 2.8, 0, 1);
                    const size = 40 + prog * 70;
                    const sx = 480, sy = 200;
                    const glow = g.createRadialGradient(sx, sy, 10, sx, sy, 280);
                    glow.addColorStop(0, "rgba(255,236,150,0.85)");
                    glow.addColorStop(0.4, "rgba(255,210,90,0.35)");
                    glow.addColorStop(1, "rgba(255,210,90,0)");
                    g.fillStyle = glow;
                    g.fillRect(sx - 300, sy - 300, 600, 600);

                    // Rays
                    g.save();
                    g.translate(sx, sy);
                    g.rotate(time * 0.6);
                    g.fillStyle = "rgba(255,236,150,0.16)";
                    for (let i = 0; i < 12; i++) {
                        g.rotate(Math.PI / 6);
                        g.beginPath();
                        g.moveTo(0, 0);
                        g.lineTo(size * 2.8, -14);
                        g.lineTo(size * 2.8, 14);
                        g.closePath();
                        g.fill();
                    }
                    g.restore();

                    drawStarShape(sx, sy, size + Math.sin(time * 6) * 4, size * 0.45, 5, "#ffe066", "#fff3b0");
                    drawParticles();
                    drawSnow(0.85);
                    g.textAlign = "center";
                    g.textBaseline = "middle";
                    g.font = "900 42px 'Playfair Display', serif";
                    g.fillStyle = "#ffe066";
                    g.shadowColor = "#ffb703";
                    g.shadowBlur = 26;
                    g.fillText("CHRISTMAS MAGIC RESTORED!", W / 2, 420);
                    g.shadowBlur = 0;
                }
            }

            function draw() {
                g.save();
                if (shake > 0) {
                    g.translate((Math.random() - 0.5) * 10 * shake * 4, (Math.random() - 0.5) * 8 * shake * 4);
                }

                if (phase === "sorting" || phase === "transition") {
                    drawWorkshop();
                    drawParticles();
                    drawPopups();
                    if (phase === "transition") {
                        g.fillStyle = "rgba(8,2,18," + clamp(transitionT / 1.9, 0, 1) * 0.85 + ")";
                        g.fillRect(0, 0, W, H);
                    }
                    drawBannerAndNotice();
                } else {
                    drawBossPhase();
                    drawBannerAndNotice();
                }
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

            /* ---------- Input ---------- */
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
                        return;
                    }
                    if (k === "ArrowRight" || k === "d" || k === "D") {
                        e.preventDefault();
                        keys.right = true;
                        return;
                    }
                    if (phase === "sorting") {
                        if (k === " " || k === "Spacebar") {
                            e.preventDefault();
                            if (!e.repeat) sortAction();
                        } else if (k === "ArrowUp" || k === "w" || k === "W") {
                            e.preventDefault();
                            if (!e.repeat) jumpAction();
                        }
                    } else if (phase === "boss") {
                        if (k === " " || k === "Spacebar" || k === "ArrowUp" || k === "w" || k === "W") {
                            e.preventDefault();
                            if (!e.repeat) jumpAction();
                        } else if (k === "f" || k === "F" || k === "Enter") {
                            e.preventDefault();
                            if (!e.repeat) attackAction();
                        }
                    }
                },
                onKeyUp: function (e) {
                    const k = e.key;
                    if (k === "ArrowLeft" || k === "a" || k === "A") keys.left = false;
                    if (k === "ArrowRight" || k === "d" || k === "D") keys.right = false;
                }
            };

            renderMobile("sorting");
            raf = requestAnimationFrame(frame);
            return controller;
        }
    };

})();

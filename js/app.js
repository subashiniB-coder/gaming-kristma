/* =========================================
   CHRISTMAS QUEST - APP CONTROLLER
   Screens, UI, save system, scoring, achievements, leaderboard, settings
========================================= */
(function () {
    "use strict";

    const CQ = window.CQ = window.CQ || {};
    const $ = function (id) { return document.getElementById(id); };

    const els = {};
    let save = null;
    let currentScreen = "menu";
    let controller = null;
    let session = null;
    let paused = false;
    let selectedChar = "santa";
    let confirmCb = null;
    let story = null;

    // Fireworks state
    let fireRaf = 0;
    let fireParticles = [];
    let fireTimer = 0;
    let fireLast = 0;
    let fireCtx = null;

    /* ---------- Small helpers ---------- */
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function rand(a, b) { return a + Math.random() * (b - a); }
    function show(el) { if (el) el.classList.remove("hidden"); }
    function hide(el) { if (el) el.classList.add("hidden"); }
    function isVisible(el) { return !!el && !el.classList.contains("hidden"); }
    function persist() { CQ.Save.save(save); }
    function text(el, value) { if (el) el.textContent = value; }

    function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }

    function formatTime(sec) {
        const total = Math.max(0, Math.round(Number(sec) || 0));
        const m = Math.floor(total / 60);
        const s = total % 60;
        return m + ":" + (s < 10 ? "0" + s : s);
    }

    function hearts(n) {
        const full = Math.max(0, Math.min(3, n));
        return "❤️".repeat(full) + "🖤".repeat(3 - full);
    }

    /* ---------- Caching + boot ---------- */
    function cacheEls() {
        els.menu = $("screen-menu");
        els.charselect = $("screen-charselect");
        els.levels = $("screen-levels");
        els.howto = $("screen-howto");
        els.leaderboard = $("screen-leaderboard");
        els.achievements = $("screen-achievements");
        els.settings = $("screen-settings");
        els.about = $("screen-about");
        els.game = $("screen-game");
        els.victory = $("screen-victory");

        els.overlayStory = $("overlay-story");
        els.overlayPause = $("overlay-pause");
        els.overlayComplete = $("overlay-complete");
        els.overlayGameover = $("overlay-gameover");
        els.overlayConfirm = $("overlay-confirm");
        els.toastContainer = $("toastContainer");

        els.snowLayer = $("snowLayer");
        els.btnPlay = $("btnPlay");
        els.btnContinue = $("btnContinue");
        els.btnHowTo = $("btnHowTo");
        els.btnStory = $("btnStory");
        els.btnLeaderboard = $("btnLeaderboard");
        els.btnAchievements = $("btnAchievements");
        els.btnSettings = $("btnSettings");
        els.btnAbout = $("btnAbout");
        els.menuBest = $("menuBest");

        els.charName = $("charName");
        els.charGrid = $("charGrid");
        els.charError = $("charError");
        els.btnCharBack = $("btnCharBack");
        els.btnCharStart = $("btnCharStart");

        els.levelHero = $("levelHero");
        els.levelCards = $("levelCards");
        els.btnLevelsBack = $("btnLevelsBack");

        els.leaderboardBody = $("leaderboardBody");
        els.btnLeaderboardBack = $("btnLeaderboardBack");
        els.achievementsGrid = $("achievementsGrid");
        els.achCount = $("achCount");
        els.btnAchievementsBack = $("btnAchievementsBack");

        els.btnHowToBack = $("btnHowToBack");
        els.btnAboutBack = $("btnAboutBack");

        els.setMusicVol = $("setMusicVol");
        els.setMusicVolVal = $("setMusicVolVal");
        els.setSfxVol = $("setSfxVol");
        els.setSfxVolVal = $("setSfxVolVal");
        els.setMusicOn = $("setMusicOn");
        els.setSfxOn = $("setSfxOn");
        els.setFullscreen = $("setFullscreen");
        els.setDifficulty = $("setDifficulty");
        els.btnResetProgress = $("btnResetProgress");
        els.btnSettingsBack = $("btnSettingsBack");

        els.hudAvatar = $("hudAvatar");
        els.hudLevelLabel = $("hudLevelLabel");
        els.hudLevelName = $("hudLevelName");
        els.hudScore = $("hudScore");
        els.hudLives = $("hudLives");
        els.hudTimer = $("hudTimer");
        els.hudGiftsIcon = $("hudGiftsIcon");
        els.hudGiftsLabel = $("hudGiftsLabel");
        els.hudGifts = $("hudGifts");
        els.hudStars = $("hudStars");
        els.hudEnergyChip = $("hudEnergyChip");
        els.hudEnergy = $("hudEnergy");
        els.hudProgressFill = $("hudProgressFill");
        els.hudSoundBtn = $("hudSoundBtn");
        els.hudMusicBtn = $("hudMusicBtn");
        els.hudPauseBtn = $("hudPauseBtn");
        els.gameCanvas = $("gameCanvas");
        els.puzzleStage = $("puzzleStage");
        els.mobileControls = $("mobileControls");

        els.storyCard = $("storyCard");
        els.storyIcon = $("storyIcon");
        els.storyCount = $("storyCount");
        els.storyTitle = $("storyTitle");
        els.storyText = $("storyText");
        els.storyDots = $("storyDots");
        els.storySkip = $("storySkip");
        els.storyNext = $("storyNext");

        els.btnResume = $("btnResume");
        els.btnRestart = $("btnRestart");
        els.btnPauseMenu = $("btnPauseMenu");
        els.completeCard = $("completeCard");
        els.gameoverCard = $("gameoverCard");
        els.confirmTitle = $("confirmTitle");
        els.confirmText = $("confirmText");
        els.confirmYes = $("confirmYes");
        els.confirmNo = $("confirmNo");

        els.fireworksCanvas = $("fireworksCanvas");
        els.victoryHero = $("victoryHero");
        els.victoryScore = $("victoryScore");
        els.victoryTime = $("victoryTime");
        els.victoryBest = $("victoryBest");
        els.victoryRatings = $("victoryRatings");
        els.victoryAchievements = $("victoryAchievements");
        els.btnPlayAgain = $("btnPlayAgain");
        els.btnVictoryMenu = $("btnVictoryMenu");
    }

    function boot() {
        cacheEls();
        save = CQ.Save.load();
        selectedChar = save.character;

        CQ.Audio.setConfig(save.settings);
        bindEvents();
        buildSnow();
        renderHowToDynamic();
        syncAudioUI();
        syncSettingsUI();
        renderAchievements();
        updateMenuUI();
        showScreen("menu");
        CQ.Audio.playMusic("menu");

        // Unlock Web Audio on the first user gesture (autoplay policy).
        ["pointerdown", "keydown", "touchstart"].forEach(function (ev) {
            window.addEventListener(ev, function () {
                CQ.Audio.unlock();
            }, { capture: true, passive: true });
        });
    }

    /* ---------- Screen management ---------- */
    const SCREENS = ["menu", "charselect", "levels", "howto", "leaderboard", "achievements", "settings", "about", "game", "victory"];

    function showScreen(name) {
        SCREENS.forEach(function (n) {
            const el = els[n];
            if (el) el.classList.toggle("hidden", n !== name);
        });
        currentScreen = name;
        const active = els[name];
        if (active) active.scrollTop = 0;

        if (name === "victory") {
            startFireworks();
            CQ.Audio.playMusic("victory");
        } else {
            stopFireworks();
            if (name !== "game") CQ.Audio.playMusic("menu");
        }
        if (name === "menu") updateMenuUI();
    }

    function hideAllOverlays() {
        [els.overlayStory, els.overlayPause, els.overlayComplete, els.overlayGameover, els.overlayConfirm].forEach(hide);
    }

    function goMenu() {
        if (controller) {
            try { controller.destroy(); } catch (e) { /* ignore */ }
            controller = null;
        }
        session = null;
        paused = false;
        hideAllOverlays();
        showScreen("menu");
        CQ.Audio.playMusic("menu");
    }

    function hasProgress() {
        return save.unlockedLevel > 1 || save.completedLevels.some(Boolean) || save.totalScore > 0;
    }

    function hasContinue() {
        return !!save.playerName && hasProgress();
    }

    function updateMenuUI() {
        if (els.btnContinue) {
            els.btnContinue.classList.toggle("hidden", !hasContinue());
            if (hasContinue()) {
                els.btnContinue.innerHTML = '<span>▶️</span> CONTINUE GAME · LEVEL ' + save.unlockedLevel;
            }
        }
        if (els.menuBest) {
            if (save.bestScore > 0 || save.achievements.length > 0 || save.lifetimeGifts > 0) {
                els.menuBest.classList.remove("hidden");
                els.menuBest.innerHTML =
                    '<span>⭐ Best Score: <b>' + save.bestScore + '</b></span>' +
                    '<span>🎖️ Achievements: <b>' + save.achievements.length + "/" + CQ.ACHIEVEMENTS.length + '</b></span>' +
                    '<span>🏆 Local Ranks: <b>' + save.leaderboard.length + '</b></span>';
            } else {
                els.menuBest.classList.add("hidden");
            }
        }
    }

    /* ---------- Audio toggles ---------- */
    function syncAudioUI() {
        const s = save.settings;
        document.querySelectorAll(".js-music-toggle").forEach(function (btn) {
            btn.textContent = s.musicEnabled ? "🎵" : "🔇";
            btn.title = s.musicEnabled ? "Music on" : "Music off";
            btn.setAttribute("aria-label", s.musicEnabled ? "Turn music off" : "Turn music on");
            btn.classList.toggle("is-off", !s.musicEnabled);
        });
        document.querySelectorAll(".js-sfx-toggle").forEach(function (btn) {
            btn.textContent = s.sfxEnabled ? "🔊" : "🔇";
            btn.title = s.sfxEnabled ? "Sound on" : "Sound off";
            btn.setAttribute("aria-label", s.sfxEnabled ? "Turn sound off" : "Turn sound on");
            btn.classList.toggle("is-off", !s.sfxEnabled);
        });
        if (els.setMusicOn) els.setMusicOn.checked = s.musicEnabled;
        if (els.setSfxOn) els.setSfxOn.checked = s.sfxEnabled;
    }

    function toggleMusic() {
        save.settings.musicEnabled = !save.settings.musicEnabled;
        CQ.Audio.setConfig(save.settings);
        persist();
        syncAudioUI();
        if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
    }

    function toggleSfx() {
        save.settings.sfxEnabled = !save.settings.sfxEnabled;
        CQ.Audio.setConfig(save.settings);
        persist();
        syncAudioUI();
        if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
    }

    /* ---------- Snow on the start screen ---------- */
    function buildSnow() {
        if (!els.snowLayer) return;
        const count = window.innerWidth < 700 ? 26 : 46;
        for (let i = 0; i < count; i++) {
            const fl = document.createElement("span");
            fl.className = "snowflake";
            fl.textContent = i % 5 === 0 ? "❄" : "•";
            fl.style.left = (Math.random() * 100) + "%";
            fl.style.fontSize = rand(6, 17) + "px";
            fl.style.animationDuration = rand(8, 17) + "s";
            fl.style.animationDelay = (-rand(0, 17)) + "s";
            fl.style.opacity = rand(0.35, 0.9).toFixed(2);
            els.snowLayer.appendChild(fl);
        }
    }

    /* ---------- Confirm dialog ---------- */
    function askConfirm(title, message, onYes) {
        text(els.confirmTitle, title);
        text(els.confirmText, message);
        confirmCb = onYes || null;
        show(els.overlayConfirm);
        if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
    }

    function closeConfirm(yes) {
        hide(els.overlayConfirm);
        const cb = confirmCb;
        confirmCb = null;
        if (yes && cb) cb();
    }

    /* ---------- Story ---------- */
    function openStory(chapterKey, onDone) {
        const slides = chapterKey === "full" ? CQ.getFullStory() : (CQ.STORY[chapterKey] || []);
        if (!slides.length) {
            if (onDone) onDone();
            return;
        }
        story = { slides: slides, index: 0, onDone: onDone || null };
        renderStorySlide();
        show(els.overlayStory);
        if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
    }

    function renderStorySlide() {
        if (!story) return;
        const sl = story.slides[story.index];
        text(els.storyIcon, sl.icon);
        text(els.storyTitle, sl.title);
        text(els.storyText, sl.text);
        text(els.storyCount, "PART " + (story.index + 1) + " / " + story.slides.length);
        els.storyDots.innerHTML = story.slides.map(function (_, i) {
            return '<span class="dot ' + (i === story.index ? "on" : "") + '"></span>';
        }).join("");
        els.storyNext.textContent = story.index === story.slides.length - 1
            ? (story.onDone ? "CONTINUE →" : "FINISH")
            : "NEXT →";
        els.storyCard.classList.remove("slide-in");
        void els.storyCard.offsetWidth;
        els.storyCard.classList.add("slide-in");
        if (save.settings.sfxEnabled && story.index > 0) CQ.Audio.sfx("click");
    }

    function storyNext() {
        if (!story) return;
        if (story.index < story.slides.length - 1) {
            story.index++;
            renderStorySlide();
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
        } else {
            closeStory(true);
        }
    }

    function closeStory(finished) {
        if (!story) return;
        const cb = story.onDone;
        story = null;
        hide(els.overlayStory);
        if (finished && cb) cb();
    }

    /* ---------- Character selection ---------- */
    function openCharSelect() {
        text(els.charError, "");
        els.charName.value = save.playerName || "";
        selectedChar = save.character || "santa";
        renderCharGrid();
        showScreen("charselect");
        setTimeout(function () {
            try { els.charName.focus(); } catch (e) { /* ignore */ }
        }, 60);
    }

    function renderCharGrid() {
        els.charGrid.innerHTML = CQ.CHARACTERS.map(function (c) {
            const sel = c.id === selectedChar;
            return '<button type="button" class="char-card ' + (sel ? "selected" : "") + '" data-char="' + c.id + '" style="--c:' + c.color + '" aria-pressed="' + (sel ? "true" : "false") + '">' +
                '<span class="char-emoji">' + c.emoji + '</span>' +
                '<span class="char-name">' + c.name + '</span>' +
                '<span class="char-desc">' + c.desc + '</span>' +
                '<span class="char-check">✓</span>' +
                '</button>';
        }).join("");

        els.charGrid.querySelectorAll(".char-card").forEach(function (card) {
            card.addEventListener("click", function () {
                selectedChar = card.getAttribute("data-char");
                els.charGrid.querySelectorAll(".char-card").forEach(function (c) {
                    const on = c === card;
                    c.classList.toggle("selected", on);
                    c.setAttribute("aria-pressed", on ? "true" : "false");
                });
                card.classList.remove("picked");
                void card.offsetWidth;
                card.classList.add("picked");
                if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            });
        });
    }

    function startAdventure() {
        const raw = els.charName.value || "";
        const name = raw.trim().replace(/\s+/g, " ");
        if (name.length < 2) {
            text(els.charError, "Please enter your hero name (2 to 16 letters).");
            if (save.settings.sfxEnabled) CQ.Audio.sfx("wrong");
            els.charName.focus();
            return;
        }
        if (!/^[A-Za-z0-9 _.-]+$/.test(name)) {
            text(els.charError, "Use letters, numbers, spaces, dot, dash or underscore only.");
            if (save.settings.sfxEnabled) CQ.Audio.sfx("wrong");
            els.charName.focus();
            return;
        }
        save.playerName = name.slice(0, 16);
        save.character = selectedChar;
        // A new adventure starts a fresh run tracker.
        save.run = { time: 0, livesLost: 0 };
        persist();
        if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
        openStory("prologue", function () {
            showLevelSelect();
        });
    }

    /* ---------- Level select ---------- */
    function showLevelSelect() {
        renderLevels();
        showScreen("levels");
    }

    function renderLevels() {
        const ch = CQ.getCharacter(save.character);
        const diffLabel = (CQ.DIFFICULTY[save.settings.difficulty] || CQ.DIFFICULTY.normal).label;
        els.levelHero.innerHTML =
            '<div class="level-hero-left">' +
            '<span class="level-hero-avatar" style="--c:' + ch.color + '">' + ch.emoji + '</span>' +
            '<div><b>' + escapeHtml(save.playerName || "Christmas Hero") + '</b>' +
            '<small>' + escapeHtml(ch.name) + ' · Difficulty: ' + diffLabel + '</small></div>' +
            '</div>' +
            '<div class="level-hero-stats">' +
            '<span>⭐ Total <b>' + save.totalScore + '</b></span>' +
            '<span>🏆 Best <b>' + save.bestScore + '</b></span>' +
            '<span>🎖️ <b>' + save.achievements.length + '/' + CQ.ACHIEVEMENTS.length + '</b></span>' +
            '</div>';

        els.levelCards.innerHTML = CQ.LEVELS.map(function (lv, i) {
            const num = i + 1;
            const unlocked = num <= save.unlockedLevel;
            const done = save.completedLevels[i];
            const rating = save.ratings[i] || 0;
            const stars = [1, 2, 3].map(function (n) {
                return '<span class="star ' + (n <= rating ? "on" : "") + '">★</span>';
            }).join("");
            const btnLabel = !unlocked
                ? "🔒 LOCKED"
                : done ? "PLAY AGAIN →" : "PLAY LEVEL " + num + " →";
            return '<div class="level-card ' + (unlocked ? "" : "locked ") + (done ? "done" : "") + '">' +
                '<div class="level-card-top">' +
                '<span class="level-number">LEVEL ' + num + '</span>' +
                '<span class="difficulty ' + lv.difficulty.toLowerCase() + '">' + lv.difficulty + '</span>' +
                '</div>' +
                '<div class="level-icon">' + lv.icon + '</div>' +
                '<h3>' + escapeHtml(lv.name) + '</h3>' +
                '<p class="level-place">' + escapeHtml(lv.place) + '</p>' +
                '<p class="level-desc">' + escapeHtml(lv.desc) + '</p>' +
                '<div class="level-rating" aria-label="' + rating + ' of 3 stars">' + stars + '</div>' +
                '<div class="level-meta">' + (done
                    ? "Best Score: " + save.bestLevelScores[i]
                    : unlocked ? "Not completed yet" : "🔒 Complete the previous level first") + '</div>' +
                '<button type="button" class="play-btn small" data-level="' + num + '"' + (unlocked ? "" : " disabled") + '>' + btnLabel + '</button>' +
                '</div>';
        }).join("");

        els.levelCards.querySelectorAll("[data-level]").forEach(function (btn) {
            btn.addEventListener("click", function () {
                if (btn.disabled) return;
                if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
                startLevel(parseInt(btn.getAttribute("data-level"), 10));
            });
        });
    }

    /* ---------- Game session / HUD ---------- */
    function renderHud() {
        if (!session) return;
        const h = session.hud;
        text(els.hudScore, String(session.score));
        text(els.hudLives, hearts(session.lives));
        text(els.hudTimer, String(Math.max(0, Math.ceil(h.time))));
        if (els.hudTimer) els.hudTimer.classList.toggle("low-time", h.time <= 10);
        text(els.hudGiftsIcon, h.giftsIcon);
        text(els.hudGiftsLabel, h.giftsLabel);
        text(els.hudGifts, h.giftsValue + "/" + h.giftsMax);
        text(els.hudStars, h.starsValue + "/" + h.starsMax);
        if (h.energyShow) {
            show(els.hudEnergyChip);
            text(els.hudEnergy, h.energyValue + "/" + h.energyMax);
        } else {
            hide(els.hudEnergyChip);
        }
        if (els.hudProgressFill) {
            els.hudProgressFill.style.width = clamp(h.progress, 0, 1) * 100 + "%";
        }
    }

    function startLevel(num) {
        if (!(num >= 1 && num <= 3)) return;
        if (num > save.unlockedLevel) return;

        hideAllOverlays();
        if (controller) {
            try { controller.destroy(); } catch (e) { /* ignore */ }
            controller = null;
        }
        paused = false;

        const lv = CQ.LEVELS[num - 1];
        const diff = CQ.DIFFICULTY[save.settings.difficulty] || CQ.DIFFICULTY.normal;
        const mySession = {
            level: num,
            score: 0,
            lives: 3,
            gifts: 0,
            stars: 0,
            coins: 0,
            puzzles: 0,
            enemies: 0,
            livesLost: 0,
            elapsed: 0,
            finished: false,
            awarded: new Set(),
            hud: {
                time: Math.round(lv.time * diff.timeMul),
                giftsIcon: "🎁",
                giftsLabel: "Gifts",
                giftsValue: 0,
                giftsMax: 1,
                starsValue: 0,
                starsMax: 0,
                progress: 0,
                energyShow: false,
                energyValue: 0,
                energyMax: CQ.MAX_ENERGY
            }
        };
        session = mySession;

        const ch = CQ.getCharacter(save.character);
        text(els.hudAvatar, ch.emoji);
        text(els.hudLevelLabel, "Level " + num);
        text(els.hudLevelName, lv.shortName);
        els.mobileControls.innerHTML = "";
        els.puzzleStage.innerHTML = "";

        if (num === 2) {
            hide(els.gameCanvas);
            show(els.puzzleStage);
        } else {
            show(els.gameCanvas);
            hide(els.puzzleStage);
            const ctx2d = els.gameCanvas.getContext("2d");
            if (ctx2d) ctx2d.clearRect(0, 0, els.gameCanvas.width, els.gameCanvas.height);
        }

        renderHud();
        showScreen("game");
        CQ.Audio.playMusic("level");

        const api = createApi(mySession);
        try {
            controller = CQ["Level" + num].create(api);
        } catch (err) {
            console.error("Level start error:", err);
            doGameOver(mySession, "error");
        }
    }

    function createApi(mySession) {
        return {
            canvas: els.gameCanvas,
            puzzleStage: els.puzzleStage,
            mobileEl: els.mobileControls,
            getCharacter: function () { return CQ.getCharacter(save.character); },
            getLevel: function () { return CQ.LEVELS[mySession.level - 1]; },
            getDifficulty: function () { return CQ.DIFFICULTY[save.settings.difficulty] || CQ.DIFFICULTY.normal; },
            getDifficultyName: function () { return save.settings.difficulty; },
            setMusic: function (name) {
                if (session === mySession) CQ.Audio.playMusic(name);
            },
            setHUD: function (part) {
                if (session !== mySession) return;
                Object.assign(mySession.hud, part);
                renderHud();
            },
            award: function (id, type, points) {
                return award(mySession, id, type, points);
            },
            loseLife: function () {
                return loseLife(mySession);
            },
            isFinished: function () {
                return mySession.finished || session !== mySession;
            },
            gameOver: function (reason) {
                doGameOver(mySession, reason);
            },
            completeLevel: function (info) {
                completeLevel(mySession, info);
            }
        };
    }

    function award(s, id, type, points) {
        if (!s || s !== session || s.finished || s.awarded.has(id)) return false;
        s.awarded.add(id);
        const pts = Math.max(0, Math.floor(Number(points) || 0));
        s.score += pts;

        if (type === "gift") {
            s.gifts++;
            save.lifetimeGifts = (save.lifetimeGifts || 0) + 1;
            if (save.lifetimeGifts >= 1) unlockAchievement("first_gift");
            if (save.lifetimeGifts >= 10) unlockAchievement("gift_collector");
        } else if (type === "star") {
            s.stars++;
            save.lifetimeStars = (save.lifetimeStars || 0) + 1;
            if (save.lifetimeStars >= 10) unlockAchievement("star_hunter");
        } else if (type === "coin") {
            s.coins++;
        } else if (type === "enemy") {
            s.enemies++;
        } else if (type === "puzzle") {
            s.puzzles++;
            if (s.puzzles >= 3) unlockAchievement("puzzle_master");
        }

        text(els.hudScore, String(s.score));
        return true;
    }

    function addBonus(s, id, points) {
        if (s.awarded.has(id)) return false;
        s.awarded.add(id);
        s.score += points;
        return true;
    }

    function loseLife(s) {
        if (!s || s !== session || s.finished) return 0;
        s.lives = Math.max(0, s.lives - 1);
        s.livesLost++;
        renderHud();
        if (s.lives <= 0) {
            doGameOver(s, "lives");
            return 0;
        }
        return s.lives;
    }

    /* ---------- Achievements ---------- */
    function unlockAchievement(id) {
        if (save.achievements.indexOf(id) !== -1) return;
        const ach = CQ.getAchievement(id);
        if (!ach) return;
        save.achievements.push(id);
        persist();
        showToast(ach);
        if (save.settings.sfxEnabled) CQ.Audio.sfx("unlock");
        renderAchievements();
    }

    function showToast(ach) {
        if (!els.toastContainer) return;
        const t = document.createElement("div");
        t.className = "toast";
        t.innerHTML =
            '<span class="toast-icon">' + ach.icon + '</span>' +
            '<span class="toast-text"><small>ACHIEVEMENT UNLOCKED</small><b></b></span>';
        t.querySelector("b").textContent = ach.name;
        els.toastContainer.appendChild(t);
        requestAnimationFrame(function () { t.classList.add("show"); });
        setTimeout(function () {
            t.classList.remove("show");
            setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 350);
        }, 3600);
        // Keep at most 4 toasts on screen.
        while (els.toastContainer.children.length > 4) {
            els.toastContainer.removeChild(els.toastContainer.firstChild);
        }
    }

    function renderAchievements() {
        if (!els.achievementsGrid) return;
        text(els.achCount, save.achievements.length + " / " + CQ.ACHIEVEMENTS.length + " unlocked");
        els.achievementsGrid.innerHTML = CQ.ACHIEVEMENTS.map(function (a) {
            const on = save.achievements.indexOf(a.id) !== -1;
            return '<div class="ach-card ' + (on ? "unlocked" : "") + '">' +
                '<div class="ach-icon">' + a.icon + '</div>' +
                '<div class="ach-info"><h3>' + escapeHtml(a.name) + '</h3><p>' + escapeHtml(a.desc) + '</p></div>' +
                '<span class="ach-badge">' + (on ? "✓ UNLOCKED" : "🔒 LOCKED") + '</span>' +
                '</div>';
        }).join("");
    }

    /* ---------- Leaderboard ---------- */
    function renderLeaderboard() {
        if (!els.leaderboardBody) return;
        const rows = save.leaderboard || [];
        if (!rows.length) {
            els.leaderboardBody.innerHTML =
                '<div class="empty-state">🏆 No scores yet!<br>Complete all three levels to enter the local leaderboard.</div>';
            return;
        }
        const medals = ["🥇", "🥈", "🥉"];
        els.leaderboardBody.innerHTML =
            '<table class="lb-table">' +
            '<thead><tr><th>Rank</th><th>Player</th><th>Character</th><th>Total Score</th><th>Levels</th><th>Time</th></tr></thead>' +
            '<tbody>' +
            rows.map(function (r, i) {
                const ch = CQ.getCharacter(r.character);
                return '<tr class="' + (i < 3 ? "top" : "") + '">' +
                    '<td>' + (medals[i] || "#" + (i + 1)) + '</td>' +
                    '<td class="lb-name">' + escapeHtml(r.name) + '</td>' +
                    '<td>' + ch.emoji + ' <span class="lb-char">' + escapeHtml(ch.name) + '</span></td>' +
                    '<td><b>' + r.score + '</b></td>' +
                    '<td>' + r.levels + '/3</td>' +
                    '<td>' + formatTime(r.time) + '</td>' +
                    '</tr>';
            }).join("") +
            '</tbody></table>';
    }

    function addLeaderboardEntry() {
        const entry = {
            name: save.playerName || "Christmas Hero",
            character: save.character,
            score: Math.max(0, Math.floor(save.totalScore)),
            levels: 3,
            time: Math.max(0, Math.round(save.run.time || 0)),
            date: new Date().toISOString().slice(0, 10)
        };
        save.leaderboard.push(entry);
        save.leaderboard.sort(function (a, b) {
            if (b.score !== a.score) return b.score - a.score;
            return a.time - b.time;
        });
        save.leaderboard = save.leaderboard.slice(0, 10);
        persist();
    }

    /* ---------- Settings ---------- */
    function syncSettingsUI() {
        if (!els.setMusicVol) return;
        const s = save.settings;
        els.setMusicVol.value = Math.round(s.musicVolume * 100);
        text(els.setMusicVolVal, Math.round(s.musicVolume * 100) + "%");
        els.setSfxVol.value = Math.round(s.sfxVolume * 100);
        text(els.setSfxVolVal, Math.round(s.sfxVolume * 100) + "%");
        els.setMusicOn.checked = s.musicEnabled;
        els.setSfxOn.checked = s.sfxEnabled;
        els.setDifficulty.value = s.difficulty;
    }

    function renderHowToDynamic() {
        const k = $("howtoKeys");
        if (k) k.textContent = CQ.HOW_TO_PLAY.desktop;
        const m = $("howtoTouch");
        if (m) m.textContent = CQ.HOW_TO_PLAY.mobile;
        const tips = $("howtoTips");
        if (tips) tips.innerHTML = CQ.HOW_TO_PLAY.tips.map(function (t) { return "<li>" + escapeHtml(t) + "</li>"; }).join("");
    }

    /* ---------- Pause / Game over / Complete / Victory ---------- */
    function overlayBlocksPause() {
        return isVisible(els.overlayComplete) || isVisible(els.overlayGameover) || isVisible(els.overlayStory) || isVisible(els.overlayConfirm);
    }

    function togglePause(force) {
        if (currentScreen !== "game" || !controller || !session || session.finished) return;
        if (!paused && overlayBlocksPause()) return;
        const next = typeof force === "boolean" ? force : !paused;
        paused = next;
        if (paused) {
            controller.pause();
            show(els.overlayPause);
        } else {
            controller.resume();
            hide(els.overlayPause);
        }
        if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
    }

    function doGameOver(s, reason) {
        if (!s || s !== session || s.finished) return;
        s.finished = true;
        if (controller) {
            try { controller.destroy(); } catch (e) { /* ignore */ }
            controller = null;
        }
        paused = false;
        hide(els.overlayPause);
        persist();
        CQ.Audio.stopMusic();
        if (save.settings.sfxEnabled) CQ.Audio.sfx("gameover");

        const icon = reason === "time" ? "⏰" : reason === "lives" ? "💔" : "⚠️";
        const title = reason === "time" ? "TIME'S UP!" : "GAME OVER";
        const msg = reason === "time"
            ? "Time ran out! Christmas still needs your help."
            : reason === "lives" ? "You ran out of lives. Take a breath and try again!"
                : "Something went wrong while starting the level. Please try again.";

        els.gameoverCard.innerHTML =
            '<div class="result-icon shake">' + icon + '</div>' +
            '<h2 class="result-title">' + title + '</h2>' +
            '<p class="result-sub">' + msg + '</p>' +
            '<div class="result-stats">' +
            '<div><span>Final Score</span><b>' + s.score + '</b></div>' +
            '<div><span>Gifts Collected</span><b>' + s.gifts + '</b></div>' +
            '<div><span>Level Reached</span><b>Level ' + s.level + '</b></div>' +
            '<div><span>Magical Stars</span><b>' + s.stars + '</b></div>' +
            '</div>' +
            '<div class="result-actions">' +
            '<button type="button" class="play-btn" id="btnGameoverRetry">↻ RETRY LEVEL</button>' +
            '<button type="button" class="explore-btn dark" id="btnGameoverMenu">🏠 MAIN MENU</button>' +
            '</div>';
        show(els.overlayGameover);

        const retry = $("btnGameoverRetry");
        const menu = $("btnGameoverMenu");
        if (retry) retry.addEventListener("click", function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            hide(els.overlayGameover);
            startLevel(s.level);
        });
        if (menu) menu.addEventListener("click", function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            hide(els.overlayGameover);
            goMenu();
        });
    }

    function completeLevel(s, info) {
        if (!s || s !== session || s.finished) return;
        s.finished = true;
        s.elapsed = Math.max(0, Number(info && info.elapsed) || 0);
        const timeLeft = Math.max(0, Number(info && info.timeLeft) || 0);

        if (controller) {
            try { controller.destroy(); } catch (e) { /* ignore */ }
            controller = null;
        }
        paused = false;

        const lv = CQ.LEVELS[s.level - 1];

        // Completion bonuses (each awarded once per session).
        const bonuses = [];
        if (addBonus(s, "l" + s.level + "_complete", CQ.SCORING.LEVEL)) {
            bonuses.push({ label: "Level Complete", points: CQ.SCORING.LEVEL });
        }
        if (timeLeft > 0 && addBonus(s, "l" + s.level + "_time", CQ.SCORING.TIME_BONUS)) {
            bonuses.push({ label: "Beat the Timer", points: CQ.SCORING.TIME_BONUS });
        }
        if (s.livesLost === 0 && addBonus(s, "l" + s.level + "_nolife", CQ.SCORING.NO_LIFE_LOST)) {
            bonuses.push({ label: "No Life Lost", points: CQ.SCORING.NO_LIFE_LOST });
        }
        renderHud();

        // Star rating for this level.
        let stars = 1;
        if (s.livesLost === 0) stars++;
        if (s.elapsed <= lv.targetTime) stars++;

        const idx = s.level - 1;
        save.completedLevels[idx] = true;
        save.ratings[idx] = Math.max(save.ratings[idx] || 0, stars);
        save.bestLevelScores[idx] = Math.max(save.bestLevelScores[idx] || 0, s.score);
        save.totalScore = save.bestLevelScores.reduce(function (a, b) { return a + b; }, 0);
        save.bestScore = Math.max(save.bestScore || 0, save.totalScore);
        if (s.level < 3) {
            save.unlockedLevel = Math.max(save.unlockedLevel || 1, s.level + 1);
        }
        save.run.time = Math.max(0, (save.run.time || 0) + s.elapsed);
        save.run.livesLost = Math.max(0, (save.run.livesLost || 0) + s.livesLost);
        persist();

        // Achievements.
        if (s.elapsed <= lv.targetTime) unlockAchievement("speed_runner");
        if (s.level === 3) {
            unlockAchievement("santas_hero");
            if (save.run.livesLost === 0) unlockAchievement("perfect_christmas");
        }
        if (save.totalScore >= CQ.LEGEND_SCORE) unlockAchievement("christmas_legend");
        renderAchievements();

        if (s.level >= 3) {
            addLeaderboardEntry();
            showVictoryScreen();
            return;
        }

        if (save.settings.sfxEnabled) CQ.Audio.sfx("levelClear");

        els.completeCard.innerHTML =
            '<div class="result-icon bounce">' + lv.icon + '</div>' +
            '<p class="section-label">LEVEL ' + s.level + ' COMPLETE!</p>' +
            '<h2 class="result-title">' + escapeHtml(lv.name) + '</h2>' +
            '<div class="rating-big">' + [1, 2, 3].map(function (n) {
                return '<span class="star ' + (n <= stars ? "on" : "") + '">★</span>';
            }).join("") + '</div>' +
            '<p class="result-sub">' + (stars === 3
                ? "Perfect run, Christmas Hero!"
                : stars === 2 ? "Great job! Play again to earn 3 stars."
                    : "Level complete! Can you earn more stars?") + '</p>' +
            '<div class="score-breakdown">' +
            bonuses.map(function (b) {
                return '<div><span>' + b.label + '</span><b>+' + b.points + '</b></div>';
            }).join("") +
            '<div><span>Level Score</span><b>' + s.score + '</b></div>' +
            '<div class="total"><span>Total Score</span><b>' + save.totalScore + '</b></div>' +
            '</div>' +
            '<p class="result-note">' + (s.level === 1
                ? "Level 2 - The Frozen Ice Puzzle is now unlocked!"
                : "Level 3 - Save Santa and Restore Christmas is now unlocked!") + '</p>' +
            '<div class="result-actions">' +
            '<button type="button" class="play-btn" id="btnNextLevel">NEXT LEVEL →</button>' +
            '<button type="button" class="explore-btn dark" id="btnReplayLevel">↻ REPLAY LEVEL</button>' +
            '<button type="button" class="explore-btn dark" id="btnCompleteMenu">🏠 LEVEL SELECT</button>' +
            '</div>';
        show(els.overlayComplete);

        const nextBtn = $("btnNextLevel");
        const replayBtn = $("btnReplayLevel");
        const selectBtn = $("btnCompleteMenu");
        if (nextBtn) nextBtn.addEventListener("click", function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            hide(els.overlayComplete);
            const next = s.level + 1;
            const chapter = s.level === 1 ? "between1" : "between2";
            openStory(chapter, function () { startLevel(next); });
        });
        if (replayBtn) replayBtn.addEventListener("click", function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            hide(els.overlayComplete);
            startLevel(s.level);
        });
        if (selectBtn) selectBtn.addEventListener("click", function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            hide(els.overlayComplete);
            session = null;
            showLevelSelect();
        });
    }

    /* ---------- Victory screen + fireworks ---------- */
    function showVictoryScreen() {
        const ch = CQ.getCharacter(save.character);
        els.victoryHero.innerHTML =
            '<span class="victory-avatar" style="--c:' + ch.color + '">' + ch.emoji + '</span>' +
            '<span><b>' + escapeHtml(save.playerName || "Christmas Hero") + '</b> · ' + escapeHtml(ch.name) + ' saved Christmas!</span>';
        text(els.victoryScore, String(save.totalScore));
        text(els.victoryTime, formatTime(save.run.time));
        text(els.victoryBest, String(save.bestScore));

        els.victoryRatings.innerHTML = CQ.LEVELS.map(function (lv, i) {
            const r = save.ratings[i] || 0;
            return '<div class="v-rate-row">' +
                '<span class="v-rate-icon">' + lv.icon + '</span>' +
                '<span class="v-rate-name">' + escapeHtml(lv.name) + '</span>' +
                '<span class="v-rate-stars">' + [1, 2, 3].map(function (n) {
                    return '<span class="star ' + (n <= r ? "on" : "") + '">★</span>';
                }).join("") + '</span>' +
                '<b class="v-rate-score">' + save.bestLevelScores[i] + '</b>' +
                '</div>';
        }).join("");

        if (save.achievements.length) {
            els.victoryAchievements.innerHTML = save.achievements.map(function (id) {
                const a = CQ.getAchievement(id);
                if (!a) return "";
                return '<span class="v-ach"><span>' + a.icon + '</span>' + escapeHtml(a.name) + '</span>';
            }).join("");
        } else {
            els.victoryAchievements.innerHTML = '<span class="muted">No achievements unlocked yet.</span>';
        }

        showScreen("victory");
        if (save.settings.sfxEnabled) CQ.Audio.sfx("victory");
    }

    function startFireworks() {
        if (!els.fireworksCanvas || fireRaf) return;
        const cv = els.fireworksCanvas;
        fireCtx = cv.getContext("2d");
        if (!fireCtx) return;
        fireParticles = [];
        fireTimer = 0;
        fireLast = 0;

        const colors = ["#ff4d5a", "#ffd166", "#7cc7ff", "#7dffa8", "#ff86b3", "#ffffff", "#ffa94d"];

        function spawnBurst() {
            const cx = rand(90, cv.width - 90);
            const cy = rand(80, cv.height * 0.62);
            const color = colors[Math.floor(Math.random() * colors.length)];
            const n = 42;
            for (let i = 0; i < n; i++) {
                const a = (i / n) * Math.PI * 2 + rand(-0.1, 0.1);
                const sp = rand(60, 250);
                fireParticles.push({
                    x: cx, y: cy,
                    vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                    life: rand(0.8, 1.7), max: 1.7,
                    color: Math.random() < 0.75 ? color : colors[Math.floor(Math.random() * colors.length)],
                    size: rand(1.6, 3.6)
                });
            }
        }

        function frame(ts) {
            if (currentScreen !== "victory") {
                fireRaf = 0;
                return;
            }
            fireRaf = requestAnimationFrame(frame);
            if (!fireLast) fireLast = ts;
            let dt = (ts - fireLast) / 1000;
            fireLast = ts;
            if (dt > 0.05) dt = 0.05;

            fireTimer -= dt;
            if (fireTimer <= 0) {
                fireTimer = rand(0.45, 0.8);
                spawnBurst();
                if (Math.random() < 0.3) spawnBurst();
            }

            // Soft trail fade
            fireCtx.globalCompositeOperation = "source-over";
            fireCtx.fillStyle = "rgba(8,6,24,0.2)";
            fireCtx.fillRect(0, 0, cv.width, cv.height);

            fireCtx.globalCompositeOperation = "lighter";
            for (let i = fireParticles.length - 1; i >= 0; i--) {
                const p = fireParticles[i];
                p.life -= dt;
                if (p.life <= 0) { fireParticles.splice(i, 1); continue; }
                p.vy += 95 * dt;
                p.vx *= (1 - 0.55 * dt);
                p.vy *= (1 - 0.55 * dt);
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                const a = clamp(p.life / p.max, 0, 1);
                fireCtx.globalAlpha = a;
                fireCtx.fillStyle = p.color;
                fireCtx.beginPath();
                fireCtx.arc(p.x, p.y, p.size * (0.5 + a * 0.7), 0, Math.PI * 2);
                fireCtx.fill();
            }
            fireCtx.globalAlpha = 1;
            fireCtx.globalCompositeOperation = "source-over";
        }

        fireRaf = requestAnimationFrame(frame);
    }

    function stopFireworks() {
        if (fireRaf) {
            cancelAnimationFrame(fireRaf);
            fireRaf = 0;
        }
        fireParticles = [];
        if (fireCtx && els.fireworksCanvas) {
            fireCtx.clearRect(0, 0, els.fireworksCanvas.width, els.fireworksCanvas.height);
        }
    }

    /* ---------- Event binding ---------- */
    function bindClick(el, fn) {
        if (el) el.addEventListener("click", function (e) {
            e.preventDefault();
            fn(e);
        });
    }

    function bindEvents() {
        // Menu
        bindClick(els.btnPlay, function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            if (hasProgress()) {
                askConfirm("Start a New Game?",
                    "This resets your unlocked levels, scores and level ratings. Achievements and the local leaderboard stay.",
                    function () {
                        CQ.Save.resetProgress(save, false);
                        persist();
                        updateMenuUI();
                        renderAchievements();
                        openCharSelect();
                    });
            } else {
                openCharSelect();
            }
        });
        bindClick(els.btnContinue, function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            if (!save.playerName) {
                openCharSelect();
                return;
            }
            showLevelSelect();
        });
        bindClick(els.btnHowTo, function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            showScreen("howto");
        });
        bindClick(els.btnStory, function () {
            openStory("full", function () { showScreen("menu"); });
        });
        bindClick(els.btnLeaderboard, function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            renderLeaderboard();
            showScreen("leaderboard");
        });
        bindClick(els.btnAchievements, function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            renderAchievements();
            showScreen("achievements");
        });
        bindClick(els.btnSettings, function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            syncSettingsUI();
            syncAudioUI();
            showScreen("settings");
        });
        bindClick(els.btnAbout, function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            showScreen("about");
        });

        // Audio toggles (menu top bar, HUD and any other static toggle)
        document.querySelectorAll(".js-music-toggle").forEach(function (b) {
            b.addEventListener("click", toggleMusic);
        });
        document.querySelectorAll(".js-sfx-toggle").forEach(function (b) {
            b.addEventListener("click", toggleSfx);
        });

        // Character select
        bindClick(els.btnCharBack, function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            showScreen("menu");
        });
        bindClick(els.btnCharStart, startAdventure);
        if (els.charName) {
            els.charName.addEventListener("keydown", function (e) {
                if (e.key === "Enter") {
                    e.preventDefault();
                    startAdventure();
                }
            });
        }

        // Sub screens back
        bindClick(els.btnLevelsBack, function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            showScreen("menu");
        });
        bindClick(els.btnLeaderboardBack, function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            showScreen("menu");
        });
        bindClick(els.btnAchievementsBack, function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            showScreen("menu");
        });
        bindClick(els.btnHowToBack, function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            showScreen("menu");
        });
        bindClick(els.btnAboutBack, function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            showScreen("menu");
        });
        bindClick(els.btnSettingsBack, function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            showScreen("menu");
        });

        // Story
        bindClick(els.storyNext, storyNext);
        bindClick(els.storySkip, function () { closeStory(true); });

        // Confirm
        bindClick(els.confirmYes, function () { closeConfirm(true); });
        bindClick(els.confirmNo, function () { closeConfirm(false); });

        // Pause
        bindClick(els.hudPauseBtn, function () { togglePause(); });
        bindClick(els.btnResume, function () { togglePause(false); });
        bindClick(els.btnRestart, function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            const lv = session ? session.level : 1;
            hide(els.overlayPause);
            paused = false;
            startLevel(lv);
        });
        bindClick(els.btnPauseMenu, function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            hide(els.overlayPause);
            paused = false;
            goMenu();
        });

        // Victory screen
        bindClick(els.btnPlayAgain, function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            save.run = { time: 0, livesLost: 0 };
            persist();
            startLevel(1);
        });
        bindClick(els.btnVictoryMenu, function () {
            if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            save.run = { time: 0, livesLost: 0 };
            persist();
            goMenu();
        });

        // Settings controls
        if (els.setMusicVol) {
            els.setMusicVol.addEventListener("input", function () {
                save.settings.musicVolume = clamp(Number(els.setMusicVol.value) / 100, 0, 1);
                text(els.setMusicVolVal, Math.round(save.settings.musicVolume * 100) + "%");
                CQ.Audio.setConfig(save.settings);
                persist();
            });
        }
        if (els.setSfxVol) {
            els.setSfxVol.addEventListener("input", function () {
                save.settings.sfxVolume = clamp(Number(els.setSfxVol.value) / 100, 0, 1);
                text(els.setSfxVolVal, Math.round(save.settings.sfxVolume * 100) + "%");
                CQ.Audio.setConfig(save.settings);
                persist();
            });
            els.setSfxVol.addEventListener("change", function () {
                if (save.settings.sfxEnabled) CQ.Audio.sfx("gift");
            });
        }
        if (els.setMusicOn) {
            els.setMusicOn.addEventListener("change", function () {
                save.settings.musicEnabled = els.setMusicOn.checked;
                CQ.Audio.setConfig(save.settings);
                persist();
                syncAudioUI();
            });
        }
        if (els.setSfxOn) {
            els.setSfxOn.addEventListener("change", function () {
                save.settings.sfxEnabled = els.setSfxOn.checked;
                CQ.Audio.setConfig(save.settings);
                persist();
                syncAudioUI();
                if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            });
        }
        if (els.setDifficulty) {
            els.setDifficulty.addEventListener("change", function () {
                const val = els.setDifficulty.value;
                save.settings.difficulty = ["easy", "normal", "hard"].indexOf(val) !== -1 ? val : "normal";
                persist();
                if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
            });
        }
        if (els.setFullscreen) {
            const fsSupported = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
            if (!fsSupported) {
                els.setFullscreen.disabled = true;
                els.setFullscreen.title = "Fullscreen is not supported by this browser";
            }
            els.setFullscreen.addEventListener("change", function () {
                try {
                    if (els.setFullscreen.checked) {
                        const req = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
                        const p = req && req.call(document.documentElement);
                        if (p && p.catch) p.catch(function () { els.setFullscreen.checked = false; });
                    } else {
                        const exit = document.exitFullscreen || document.webkitExitFullscreen;
                        if (document.fullscreenElement || document.webkitFullscreenElement) {
                            const p = exit && exit.call(document);
                            if (p && p.catch) p.catch(function () { /* ignore */ });
                        }
                    }
                } catch (e) {
                    els.setFullscreen.checked = false;
                }
            });
            const syncFs = function () {
                els.setFullscreen.checked = !!(document.fullscreenElement || document.webkitFullscreenElement);
            };
            document.addEventListener("fullscreenchange", syncFs);
            document.addEventListener("webkitfullscreenchange", syncFs);
        }
        bindClick(els.btnResetProgress, function () {
            askConfirm("Reset Game Progress?",
                "This deletes unlocked levels, scores, ratings, achievements, best score and the local leaderboard. Settings and your name stay.",
                function () {
                    CQ.Save.resetProgress(save, true);
                    persist();
                    syncSettingsUI();
                    syncAudioUI();
                    renderAchievements();
                    renderLeaderboard();
                    updateMenuUI();
                    if (save.settings.sfxEnabled) CQ.Audio.sfx("click");
                });
        });

        // Keyboard
        document.addEventListener("keydown", onKeyDown);
        document.addEventListener("keyup", onKeyUp);
        window.addEventListener("blur", function () {
            if (controller && controller.releaseInput) controller.releaseInput();
        });
    }

    function onKeyDown(e) {
        // Confirm dialog has highest priority.
        if (isVisible(els.overlayConfirm)) {
            if (e.key === "Escape") closeConfirm(false);
            if (e.key === "Enter") { e.preventDefault(); closeConfirm(true); }
            return;
        }
        if (isVisible(els.overlayStory)) {
            if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
                e.preventDefault();
                storyNext();
            } else if (e.key === "Escape") {
                closeStory(true);
            }
            return;
        }
        if (currentScreen === "game") {
            if (!session || !controller) return;
            if (e.key === "Escape" || e.key === "p" || e.key === "P") {
                if (!overlayBlocksPause()) {
                    e.preventDefault();
                    togglePause();
                }
                return;
            }
            if (paused || overlayBlocksPause()) return;
            if (controller.onKeyDown) controller.onKeyDown(e);
            return;
        }
        if (e.key === "Escape" && ["charselect", "levels", "howto", "leaderboard", "achievements", "settings", "about"].indexOf(currentScreen) !== -1) {
            showScreen("menu");
        }
    }

    function onKeyUp(e) {
        if (currentScreen === "game" && controller && controller.onKeyUp) {
            controller.onKeyUp(e);
        }
    }

    /* ---------- Start ---------- */
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }

})();

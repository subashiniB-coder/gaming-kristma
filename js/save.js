/* =========================================
   CHRISTMAS QUEST - SAVE MANAGER
   Safe localStorage save with validation
========================================= */
(function () {
    "use strict";

    const CQ = window.CQ = window.CQ || {};
    const KEY = "christmasQuestSave_v1";
    const LEGACY_KEY = "christmasUnlockedLevel";

    const VALID_CHARACTERS = ["santa", "elf", "snowman", "reindeer", "girl", "boy"];
    const VALID_ACHIEVEMENTS = [
        "first_gift", "gift_collector", "star_hunter", "puzzle_master",
        "speed_runner", "santas_hero", "christmas_legend", "perfect_christmas"
    ];

    function defaultSettings() {
        return {
            musicVolume: 0.6,
            sfxVolume: 0.8,
            musicEnabled: true,
            sfxEnabled: true,
            difficulty: "normal"
        };
    }

    function defaultSave() {
        return {
            version: 1,
            playerName: "",
            character: "santa",
            unlockedLevel: 1,
            completedLevels: [false, false, false],
            ratings: [0, 0, 0],
            bestLevelScores: [0, 0, 0],
            totalScore: 0,
            bestScore: 0,
            run: { time: 0, livesLost: 0 },
            lifetimeGifts: 0,
            lifetimeStars: 0,
            achievements: [],
            settings: defaultSettings(),
            leaderboard: []
        };
    }

    function num(v, fallback, min, max) {
        const n = Number(v);
        if (!Number.isFinite(n)) return fallback;
        return Math.min(max, Math.max(min, n));
    }

    function cleanName(v) {
        if (typeof v !== "string") return "";
        return v.replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 16);
    }

    function cleanCharList(v, maxLen) {
        if (!Array.isArray(v)) return new Array(maxLen).fill(0);
        const out = [];
        for (let i = 0; i < maxLen; i++) {
            const n = Number(v[i]);
            out.push(Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
        }
        return out;
    }

    function sanitize(raw) {
        const s = defaultSave();
        if (!raw || typeof raw !== "object") return s;

        s.playerName = cleanName(raw.playerName);
        s.character = VALID_CHARACTERS.includes(raw.character) ? raw.character : "santa";
        s.unlockedLevel = Math.floor(num(raw.unlockedLevel, 1, 1, 3));

        if (Array.isArray(raw.completedLevels)) {
            for (let i = 0; i < 3; i++) s.completedLevels[i] = raw.completedLevels[i] === true;
        }
        if (Array.isArray(raw.ratings)) {
            for (let i = 0; i < 3; i++) {
                s.ratings[i] = Math.floor(num(raw.ratings[i], 0, 0, 3));
            }
        }
        s.bestLevelScores = cleanCharList(raw.bestLevelScores, 3);
        s.bestLevelScores = s.bestLevelScores.map(function (n) { return Math.min(n, 100000); });

        s.totalScore = s.bestLevelScores.reduce(function (a, b) { return a + b; }, 0);
        s.bestScore = Math.min(100000, Math.max(s.totalScore, Math.floor(num(raw.bestScore, 0, 0, 100000))));

        if (raw.run && typeof raw.run === "object") {
            s.run.time = num(raw.run.time, 0, 0, 100000);
            s.run.livesLost = Math.floor(num(raw.run.livesLost, 0, 0, 100000));
        }

        s.lifetimeGifts = Math.floor(num(raw.lifetimeGifts, 0, 0, 1000000));
        s.lifetimeStars = Math.floor(num(raw.lifetimeStars, 0, 0, 1000000));

        if (Array.isArray(raw.achievements)) {
            const seen = new Set();
            raw.achievements.forEach(function (id) {
                if (VALID_ACHIEVEMENTS.includes(id) && !seen.has(id)) {
                    seen.add(id);
                    s.achievements.push(id);
                }
            });
        }

        if (raw.settings && typeof raw.settings === "object") {
            s.settings.musicVolume = num(raw.settings.musicVolume, 0.6, 0, 1);
            s.settings.sfxVolume = num(raw.settings.sfxVolume, 0.8, 0, 1);
            s.settings.musicEnabled = raw.settings.musicEnabled !== false;
            s.settings.sfxEnabled = raw.settings.sfxEnabled !== false;
            if (["easy", "normal", "hard"].includes(raw.settings.difficulty)) {
                s.settings.difficulty = raw.settings.difficulty;
            }
        }

        if (Array.isArray(raw.leaderboard)) {
            s.leaderboard = raw.leaderboard.slice(0, 10).map(function (entry) {
                if (!entry || typeof entry !== "object") return null;
                const name = cleanName(entry.name) || "Christmas Hero";
                const character = VALID_CHARACTERS.includes(entry.character) ? entry.character : "santa";
                const score = Math.floor(num(entry.score, 0, 0, 100000));
                const levels = Math.floor(num(entry.levels, 0, 0, 3));
                const time = Math.round(num(entry.time, 0, 0, 100000));
                const date = typeof entry.date === "string" ? entry.date.slice(0, 30) : "";
                return { name: name, character: character, score: score, levels: levels, time: time, date: date };
            }).filter(Boolean);
        }

        return s;
    }

    function storageGet(key) {
        try { return window.localStorage.getItem(key); } catch (e) { return null; }
    }

    function storageSet(key, value) {
        try { window.localStorage.setItem(key, value); } catch (e) { /* storage can be blocked */ }
    }

    CQ.Save = {
        KEY: KEY,

        load: function () {
            const raw = storageGet(KEY);
            if (raw === null) {
                const s = defaultSave();
                // Migrate progress from the old game version if it exists.
                const legacy = Number(storageGet(LEGACY_KEY));
                if (Number.isFinite(legacy) && legacy >= 1 && legacy <= 3) {
                    s.unlockedLevel = Math.floor(legacy);
                    if (s.unlockedLevel >= 2) s.completedLevels[0] = true;
                    if (s.unlockedLevel >= 3) s.completedLevels[1] = true;
                }
                return s;
            }
            try {
                return sanitize(JSON.parse(raw));
            } catch (e) {
                return defaultSave();
            }
        },

        save: function (data) {
            try {
                storageSet(KEY, JSON.stringify(data));
            } catch (e) { /* ignore quota errors */ }
        },

        defaultSettings: defaultSettings,

        resetProgress: function (save, fullReset) {
            save.unlockedLevel = 1;
            save.completedLevels = [false, false, false];
            save.ratings = [0, 0, 0];
            save.bestLevelScores = [0, 0, 0];
            save.totalScore = 0;
            save.bestScore = 0;
            save.run = { time: 0, livesLost: 0 };
            if (fullReset) {
                save.achievements = [];
                save.lifetimeGifts = 0;
                save.lifetimeStars = 0;
                save.leaderboard = [];
            }
            return save;
        }
    };

})();

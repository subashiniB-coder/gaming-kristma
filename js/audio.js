/* =========================================
   CHRISTMAS QUEST - AUDIO MANAGER
   Original synthesized music + sound effects (Web Audio API).
   No external audio files are required. Audio starts after the first tap or key press.
========================================= */
(function () {
    "use strict";

    const CQ = window.CQ = window.CQ || {};

    const NOTE = {
        "C3": 130.81, "D3": 146.83, "E3": 164.81, "F3": 174.61, "G3": 196.00, "A3": 220.00, "B3": 246.94,
        "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.00, "A4": 440.00, "B4": 493.88,
        "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "G5": 783.99, "A5": 880.00, "B5": 987.77,
        "C6": 1046.50, "D6": 1174.66, "E6": 1318.51, "G6": 1567.98, "C7": 2093.00
    };

    function P(name) { return NOTE[name] || 0; }

    /* ---------- Music tracks (original melodies / public-domain style) ---------- */
    const SONGS = {
        menu: {
            tempo: 138, wave: "triangle", bell: true, bass: true,
            notes: [
                ["E4", 1], ["E4", 1], ["E4", 2],
                ["E4", 1], ["E4", 1], ["E4", 2],
                ["E4", 1], ["G4", 1], ["C4", 1.5], ["D4", 0.5], ["E4", 4],
                ["F4", 1], ["F4", 1], ["F4", 1.5], ["F4", 0.5],
                ["F4", 1], ["E4", 1], ["E4", 1], ["E4", 0.5], ["E4", 0.5],
                ["E4", 1], ["D4", 1], ["D4", 1], ["E4", 1],
                ["D4", 2], ["G4", 2],
                ["E4", 1], ["E4", 1], ["E4", 2],
                ["E4", 1], ["E4", 1], ["E4", 2],
                ["E4", 1], ["G4", 1], ["C4", 1.5], ["D4", 0.5], ["E4", 4],
                ["F4", 1], ["F4", 1], ["F4", 1.5], ["F4", 0.5],
                ["F4", 1], ["E4", 1], ["E4", 1], ["E4", 0.5], ["E4", 0.5],
                ["G4", 1], ["G4", 1], ["F4", 1], ["D4", 1],
                ["C4", 4]
            ]
        },
        level: {
            tempo: 112, wave: "triangle", bell: true, bass: true,
            notes: [
                ["C5", 1], ["E5", 1], ["G5", 1], ["E5", 1],
                ["C5", 1], ["E5", 1], ["G5", 1], ["E5", 1],
                ["A4", 1], ["C5", 1], ["E5", 1], ["C5", 1],
                ["A4", 1], ["C5", 1], ["E5", 1], ["C5", 1],
                ["F4", 1], ["A4", 1], ["C5", 1], ["A4", 1],
                ["F4", 1], ["A4", 1], ["C5", 1], ["A4", 1],
                ["G4", 1], ["B4", 1], ["D5", 1], ["G5", 1],
                ["E5", 1], ["D5", 1], ["B4", 1], ["G4", 1],
                ["C5", 2], ["G5", 2],
                ["E5", 2], ["C5", 2]
            ]
        },
        boss: {
            tempo: 152, wave: "sawtooth", bell: false, bass: true,
            notes: [
                ["A3", 0.5], ["A4", 0.5], ["C5", 0.5], ["A4", 0.5],
                ["E4", 0.5], ["A4", 0.5], ["G4", 0.5], ["E4", 0.5],
                ["F3", 0.5], ["F4", 0.5], ["A4", 0.5], ["F4", 0.5],
                ["C4", 0.5], ["F4", 0.5], ["E4", 0.5], ["C4", 0.5],
                ["G3", 0.5], ["G4", 0.5], ["B4", 0.5], ["G4", 0.5],
                ["D4", 0.5], ["G4", 0.5], ["F4", 0.5], ["D4", 0.5],
                ["E3", 0.5], ["E4", 0.5], ["G4", 0.5], ["E4", 0.5],
                ["B3", 0.5], ["E4", 0.5], ["D4", 0.5], ["B3", 0.5],
                ["A3", 0.5], ["A4", 0.5], ["C5", 0.5], ["A4", 0.5],
                ["E4", 0.5], ["A4", 0.5], ["B4", 0.5], ["C5", 0.5]
            ]
        },
        victory: {
            tempo: 124, wave: "triangle", bell: true, bass: true,
            notes: [
                ["C5", 1], ["E5", 1], ["G5", 1], ["C6", 2], ["G5", 1], ["C6", 2],
                ["D5", 1], ["F5", 1], ["A5", 1], ["D6", 2], ["A5", 1], ["D6", 2],
                ["E5", 1], ["G5", 1], ["C6", 1], ["E6", 2], ["C6", 1], ["G5", 1],
                ["F5", 1], ["A5", 1], ["G5", 1], ["E5", 1], ["C5", 2], ["C5", 2]
            ]
        }
    };

    let ctx = null;
    let musicGain = null;
    let sfxGain = null;
    let wanted = null;
    let active = null;
    let state = {
        musicVolume: 0.6,
        sfxVolume: 0.8,
        musicEnabled: true,
        sfxEnabled: true
    };
    let unlocked = false;
    let noiseBuffer = null;

    function getAC() {
        return window.AudioContext || window.webkitAudioContext;
    }

    function ensure() {
        if (ctx) return ctx;
        const AC = getAC();
        if (!AC) return null;
        try {
            ctx = new AC();
            musicGain = ctx.createGain();
            sfxGain = ctx.createGain();
            musicGain.connect(ctx.destination);
            sfxGain.connect(ctx.destination);
            applyGains();
        } catch (e) {
            ctx = null;
            musicGain = null;
            sfxGain = null;
        }
        return ctx;
    }

    function applyGains() {
        if (!musicGain || !sfxGain) return;
        const mv = state.musicVolume;
        const sv = state.sfxVolume;
        // Small smoothing avoids clicks when a slider moves.
        try {
            const now = ctx ? ctx.currentTime : 0;
            musicGain.gain.setTargetAtTime(state.musicEnabled ? mv * 0.55 : 0, now, 0.03);
            sfxGain.gain.setTargetAtTime(state.sfxEnabled ? sv * 0.9 : 0, now, 0.02);
        } catch (e) {
            musicGain.gain.value = state.musicEnabled ? mv * 0.55 : 0;
            sfxGain.gain.value = state.sfxEnabled ? sv * 0.9 : 0;
        }
    }

    function unlock() {
        const c = ensure();
        if (!c) return;
        unlocked = true;
        if (c.state === "suspended") {
            try { c.resume(); } catch (e) { /* ignore */ }
        }
    }

    function getNoise() {
        if (noiseBuffer || !ctx) return noiseBuffer;
        try {
            const len = Math.floor(ctx.sampleRate * 0.4);
            const buf = ctx.createBuffer(1, len, ctx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
            noiseBuffer = buf;
        } catch (e) {
            noiseBuffer = null;
        }
        return noiseBuffer;
    }

    /* ---------- Music scheduling ---------- */
    function playNote(song, dest, pitch, start, dur) {
        const f = P(pitch);
        if (!f || dur <= 0) return;
        try {
            const osc = ctx.createOscillator();
            const env = ctx.createGain();
            osc.type = song.wave;
            osc.frequency.value = f;
            const peak = song.wave === "sawtooth" ? 0.07 : 0.15;
            env.gain.setValueAtTime(0.0001, start);
            env.gain.linearRampToValueAtTime(peak, start + 0.015);
            env.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.1, dur * 0.96));
            osc.connect(env);
            env.connect(dest);
            osc.start(start);
            osc.stop(start + Math.max(0.12, dur) + 0.06);

            if (song.bell) {
                const osc2 = ctx.createOscillator();
                const env2 = ctx.createGain();
                osc2.type = "sine";
                osc2.frequency.value = f * 2;
                env2.gain.setValueAtTime(0.0001, start);
                env2.gain.linearRampToValueAtTime(0.035, start + 0.02);
                env2.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.12, dur * 0.7));
                osc2.connect(env2);
                env2.connect(dest);
                osc2.start(start);
                osc2.stop(start + Math.max(0.16, dur) + 0.06);
            }
        } catch (e) { /* ignore scheduling errors */ }
    }

    function playBass(dest, freq, start, dur) {
        if (!freq) return;
        try {
            const osc = ctx.createOscillator();
            const env = ctx.createGain();
            osc.type = "sine";
            osc.frequency.value = Math.max(40, freq / 4);
            env.gain.setValueAtTime(0.0001, start);
            env.gain.linearRampToValueAtTime(0.11, start + 0.02);
            env.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.15, dur));
            osc.connect(env);
            env.connect(dest);
            osc.start(start);
            osc.stop(start + Math.max(0.2, dur) + 0.05);
        } catch (e) { /* ignore */ }
    }

    function stopActive() {
        if (!active) return;
        const a = active;
        active = null;
        clearInterval(a.timer);
        try {
            const now = ctx.currentTime;
            a.gain.gain.cancelScheduledValues(now);
            a.gain.gain.setTargetAtTime(0, now, 0.035);
        } catch (e) { /* ignore */ }
        setTimeout(function () {
            try { a.gain.disconnect(); } catch (e) { /* ignore */ }
        }, 300);
    }

    function startActive() {
        if (!wanted || active) return;
        const c = ensure();
        if (!c) return;
        const song = SONGS[wanted] || SONGS.menu;
        let trackGain;
        try {
            trackGain = c.createGain();
            trackGain.gain.value = 0.85;
            trackGain.connect(musicGain);
        } catch (e) {
            return;
        }
        const beat = 60 / song.tempo;
        let nextTime = c.currentTime + 0.1;
        let idx = 0;

        const tick = function () {
            if (!ctx || !active || ctx.state !== "running") return;
            if (nextTime < ctx.currentTime - 0.4) nextTime = ctx.currentTime + 0.06;
            let guard = 0;
            while (nextTime < ctx.currentTime + 0.32 && guard++ < 8) {
                const note = song.notes[idx];
                const pitch = note[0];
                const beats = note[1];
                const dur = beats * beat;
                if (pitch !== "-") {
                    playNote(song, trackGain, pitch, nextTime, dur);
                    if (song.bass && idx % 2 === 0) {
                        playBass(trackGain, P(pitch), nextTime, Math.min(dur * 2, beat * 2.5));
                    }
                }
                nextTime += dur;
                idx = (idx + 1) % song.notes.length;
            }
        };

        active = { name: wanted, gain: trackGain, timer: setInterval(tick, 70) };
        tick();
    }

    function playMusic(name) {
        if (wanted === name && (active || !state.musicEnabled)) return;
        wanted = name;
        stopActive();
        if (state.musicEnabled) startActive();
    }

    function stopMusic() {
        wanted = null;
        stopActive();
    }

    function setConfig(settings) {
        if (!settings) return;
        const wasMusicOn = state.musicEnabled;
        state = {
            musicVolume: Number.isFinite(Number(settings.musicVolume)) ? Math.min(1, Math.max(0, Number(settings.musicVolume))) : state.musicVolume,
            sfxVolume: Number.isFinite(Number(settings.sfxVolume)) ? Math.min(1, Math.max(0, Number(settings.sfxVolume))) : state.sfxVolume,
            musicEnabled: settings.musicEnabled !== false,
            sfxEnabled: settings.sfxEnabled !== false
        };
        ensure();
        applyGains();
        if (state.musicEnabled && !wasMusicOn) startActive();
        else if (!state.musicEnabled && wasMusicOn) stopActive();
    }

    /* ---------- Sound effects ---------- */
    function tone(freq, start, dur, type, vol, endFreq) {
        if (!ctx) return;
        try {
            const osc = ctx.createOscillator();
            const env = ctx.createGain();
            osc.type = type || "sine";
            osc.frequency.setValueAtTime(freq, start);
            if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), start + dur);
            env.gain.setValueAtTime(0.0001, start);
            env.gain.linearRampToValueAtTime(vol || 0.2, start + 0.012);
            env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
            osc.connect(env);
            env.connect(sfxGain);
            osc.start(start);
            osc.stop(start + dur + 0.04);
        } catch (e) { /* ignore */ }
    }

    function noise(start, dur, vol) {
        if (!ctx) return;
        const buf = getNoise();
        if (!buf) return;
        try {
            const src = ctx.createBufferSource();
            const env = ctx.createGain();
            const filter = ctx.createBiquadFilter();
            filter.type = "lowpass";
            filter.frequency.value = 900;
            src.buffer = buf;
            env.gain.setValueAtTime(vol || 0.15, start);
            env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
            src.connect(filter);
            filter.connect(env);
            env.connect(sfxGain);
            src.start(start);
            src.stop(start + dur + 0.02);
        } catch (e) { /* ignore */ }
    }

    function melody(freqs, step, dur, type, vol) {
        if (!ctx) return;
        const t = ctx.currentTime;
        freqs.forEach(function (f, i) {
            tone(f, t + i * step, dur, type || "triangle", vol || 0.2);
        });
    }

    const SFX = {
        click: function () {
            const t = ctx.currentTime;
            tone(620, t, 0.07, "triangle", 0.22, 900);
        },
        gift: function () {
            if (!ctx) return;
            const t = ctx.currentTime;
            [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
                tone(f, t + i * 0.07, 0.18, "triangle", 0.2);
            });
        },
        coin: function () {
            if (!ctx) return;
            const t = ctx.currentTime;
            tone(987.77, t, 0.07, "square", 0.1);
            tone(1318.51, t + 0.07, 0.14, "square", 0.1);
        },
        star: function () {
            if (!ctx) return;
            const t = ctx.currentTime;
            [783.99, 987.77, 1174.66, 1567.98].forEach(function (f, i) {
                tone(f, t + i * 0.07, 0.2, "triangle", 0.18);
            });
        },
        jump: function () {
            if (!ctx) return;
            tone(300, ctx.currentTime, 0.16, "sine", 0.26, 700);
        },
        stomp: function () {
            if (!ctx) return;
            const t = ctx.currentTime;
            tone(220, t, 0.12, "square", 0.18, 80);
            tone(660, t, 0.14, "triangle", 0.16, 990);
        },
        hit: function () {
            if (!ctx) return;
            const t = ctx.currentTime;
            tone(190, t, 0.28, "sawtooth", 0.26, 60);
            noise(t, 0.2, 0.16);
        },
        enemy: function () {
            if (!ctx) return;
            tone(130, ctx.currentTime, 0.22, "sawtooth", 0.18, 70);
        },
        puzzleSuccess: function () {
            if (!ctx) return;
            const t = ctx.currentTime;
            [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
                tone(f, t + i * 0.09, 0.24, "triangle", 0.22);
            });
        },
        puzzleFail: function () {
            if (!ctx) return;
            const t = ctx.currentTime;
            [392, 329.63, 261.63].forEach(function (f, i) {
                tone(f, t + i * 0.11, 0.2, "sawtooth", 0.15);
            });
        },
        wrong: function () {
            if (!ctx) return;
            tone(210, ctx.currentTime, 0.13, "square", 0.12, 150);
        },
        sort: function () {
            if (!ctx) return;
            const t = ctx.currentTime;
            tone(587.33, t, 0.09, "triangle", 0.2);
            tone(880, t + 0.07, 0.14, "triangle", 0.2);
        },
        unlock: function () {
            if (!ctx) return;
            const t = ctx.currentTime;
            [659.25, 783.99, 987.77, 1318.51].forEach(function (f, i) {
                tone(f, t + i * 0.1, 0.28, "sine", 0.2);
            });
        },
        levelClear: function () {
            if (!ctx) return;
            const t = ctx.currentTime;
            [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach(function (f, i) {
                tone(f, t + i * 0.1, 0.3, "triangle", 0.2);
            });
        },
        attack: function () {
            if (!ctx) return;
            tone(880, ctx.currentTime, 0.22, "triangle", 0.22, 240);
        },
        bossAttack: function () {
            if (!ctx) return;
            tone(300, ctx.currentTime, 0.2, "square", 0.12, 140);
        },
        bossHit: function () {
            if (!ctx) return;
            const t = ctx.currentTime;
            tone(110, t, 0.35, "sawtooth", 0.3, 40);
            noise(t, 0.25, 0.18);
        },
        bossRoar: function () {
            if (!ctx) return;
            const t = ctx.currentTime;
            tone(75, t, 0.7, "sawtooth", 0.3, 38);
            tone(150, t, 0.5, "square", 0.08, 65);
            noise(t, 0.6, 0.14);
        },
        gameover: function () {
            if (!ctx) return;
            const t = ctx.currentTime;
            [523.25, 440, 349.23, 261.63].forEach(function (f, i) {
                tone(f, t + i * 0.18, 0.36, "triangle", 0.2);
            });
        },
        victory: function () {
            if (!ctx) return;
            const t = ctx.currentTime;
            [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.51, 1567.98].forEach(function (f, i) {
                tone(f, t + i * 0.13, 0.42, "triangle", 0.22);
            });
        }
    };

    function sfx(name) {
        if (!state.sfxEnabled) return;
        const c = ensure();
        if (!c || c.state !== "running") return;
        if (!SFX[name]) return;
        try { SFX[name](); } catch (e) { /* ignore */ }
    }

    function crystal(index) {
        if (!state.sfxEnabled) return;
        const c = ensure();
        if (!c || c.state !== "running") return;
        const freqs = [523.25, 659.25, 783.99, 1046.5];
        const f = freqs[index % 4];
        const t = ctx.currentTime;
        tone(f, t, 0.34, "sine", 0.24);
        tone(f * 2, t, 0.22, "triangle", 0.06);
    }

    CQ.Audio = {
        unlock: unlock,
        setConfig: setConfig,
        playMusic: playMusic,
        stopMusic: stopMusic,
        sfx: sfx,
        crystal: crystal,
        isUnlocked: function () { return unlocked; }
    };

})();

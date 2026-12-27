/* =========================================
   CHRISTMAS QUEST - LEVEL 2
   The Frozen Ice Puzzle (three working puzzles)
   1. Symbol Match  2. Crystal Order  3. Frozen Maze
========================================= */
(function () {
    "use strict";

    const CQ = window.CQ = window.CQ || {};

    const SYMBOLS = ["🎁", "⭐", "🔔", "⛄", "🍭", "🎄"];

    const CRYSTALS = [
        { icon: "❄️", name: "Frost" },
        { icon: "💎", name: "Diamond" },
        { icon: "🔷", name: "Sapphire" },
        { icon: "🔶", name: "Amber" }
    ];

    // Verified solvable ice-slide mazes (9 x 7). Stars lie on the solution path.
    const MAZES = [
        {
            rows: [
                "#########",
                "#S..#..##",
                "#..#....#",
                "#..#....#",
                "##...#..#",
                "#....#.K#",
                "#########"
            ],
            stars: [[3, 5], [7, 3]]
        },
        {
            rows: [
                "#########",
                "#S.#...##",
                "#...#...#",
                "###.....#",
                "#.....#.#",
                "##.###.K#",
                "#########"
            ],
            stars: [[4, 4], [6, 2]]
        },
        {
            rows: [
                "#########",
                "#S..##..#",
                "##..#...#",
                "#...#..##",
                "#.......#",
                "#.....#K#",
                "#########"
            ],
            stars: [[4, 5], [6, 2]]
        }
    ];

    function randInt(n) { return Math.floor(Math.random() * n); }

    function shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = randInt(i + 1);
            const t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    // Shortest slide path helper: returns the first move (U/D/L/R) from start to goal.
    function bfsFirstMove(grid, start, goal) {
        const Hh = grid.length, Ww = grid[0].length;
        const key = function (c, r) { return c + "," + r; };
        const dirs = [["U", 0, -1], ["D", 0, 1], ["L", -1, 0], ["R", 1, 0]];
        const prev = new Map();
        prev.set(key(start.c, start.r), null);
        const queue = [[start.c, start.r]];
        const goalKey = key(goal.c, goal.r);

        while (queue.length) {
            const cur = queue.shift();
            const c = cur[0], r = cur[1];
            for (let d = 0; d < dirs.length; d++) {
                const name = dirs[d][0], dc = dirs[d][1], dr = dirs[d][2];
                let cc = c, rr = r;
                while (true) {
                    const nc = cc + dc, nr = rr + dr;
                    if (nr < 0 || nr >= Hh || nc < 0 || nc >= Ww) break;
                    if (grid[nr][nc] === "#") break;
                    cc = nc; rr = nr;
                }
                if (cc === c && rr === r) continue;
                const kk = key(cc, rr);
                if (prev.has(kk)) continue;
                prev.set(kk, [key(c, r), name]);
                if (kk === goalKey) {
                    const moves = [];
                    let curKey = kk;
                    while (prev.get(curKey)) {
                        const p = prev.get(curKey);
                        moves.push(p[1]);
                        curKey = p[0];
                    }
                    moves.reverse();
                    return moves.length ? moves[0] : null;
                }
                queue.push([cc, rr]);
            }
        }
        return null;
    }

    CQ.Level2 = {
        create: function (api) {
            const stage = api.puzzleStage;
            const levelData = CQ.LEVELS[1];
            const diff = api.getDifficulty();
            const char = api.getCharacter();
            const totalTime = Math.round(levelData.time * diff.timeMul);

            let timeLeft = totalTime;
            let elapsed = 0;
            let lastSec = Math.ceil(totalTime);
            let paused = false;
            let destroyed = false;
            let finished = false;
            let view = "hub";
            let keysFound = 0;
            let starsFound = 0;
            let puzzleStars = 0;
            let busy = false;
            let timers = [];
            let completed = false;
            let mazeRunId = 0;
            let lastTs = performance.now();

            const solved = { match: false, crystal: false, maze: false };

            const match = { deck: [], flipped: [], matched: new Set(), movesLeft: 0, hintsLeft: 2, busy: false };
            const crystal = {
                seq: [], round: 0, inputIdx: 0, mistakes: 0, mistakesMax: 3,
                hints: 2, playing: false, accepting: false, token: 0
            };
            const maze = {
                grid: [], stars: [], start: { c: 1, r: 1 }, key: { c: 7, r: 5 },
                player: { c: 1, r: 1 }, movesLeft: 0, hints: 2, done: false
            };

            api.setHUD({
                time: totalTime,
                giftsIcon: "🔑", giftsLabel: "Keys", giftsValue: 0, giftsMax: 3,
                starsValue: 0, starsMax: 3,
                progress: 0, energyShow: false
            });

            /* ---------- Shared helpers ---------- */
            function later(fn, ms) {
                const id = setTimeout(function () {
                    if (destroyed) return;
                    fn();
                }, ms);
                timers.push(id);
                return id;
            }

            function clearTimers() {
                timers.forEach(function (id) { clearTimeout(id); });
                timers = [];
            }

            function updateKeyHud() {
                api.setHUD({
                    giftsValue: keysFound,
                    progress: keysFound / 3,
                    starsValue: starsFound
                });
            }

            function failPuzzle(message) {
                if (finished || destroyed) return;
                const left = api.loseLife();
                if (left <= 0 || api.isFinished()) return;
                showHub("❄ " + message + " You lost a life. Lives left: " + left + ".");
            }

            function leavePuzzle() {
                clearTimers();
                busy = false;
                showHub();
            }

            /* ---------- HUB ---------- */
            function showHub(message) {
                if (created_destroyed()) return;
                view = "hub";
                clearTimers();
                busy = false;
                api.mobileEl.innerHTML = "";

                const allDone = keysFound >= 3;
                const keySlots = [0, 1, 2].map(function (i) {
                    return '<span class="key-slot ' + (i < keysFound ? "found" : "") + '">' + (i < keysFound ? "🔑" : "🗝️") + "</span>";
                }).join("");

                const cardData = [
                    { id: "match", icon: "🔔", name: "Symbol Match", desc: "Flip two cards and match all 6 Christmas symbols before your moves run out.", solved: solved.match, extra: "Moves and 2 hints" },
                    { id: "crystal", icon: "💎", name: "Crystal Order", desc: "Watch the frosty crystals flash, then repeat the order for 3 rounds.", solved: solved.crystal, extra: "3 mistakes and 2 replays" },
                    { id: "maze", icon: "🧊", name: "Frozen Maze", desc: "Slide across the ice, collect stars and reach the frozen key.", solved: solved.maze, extra: "Limited slides and 2 hints" }
                ];

                stage.innerHTML =
                    '<div class="ice-hub">' +
                    '<div class="ice-banner">' +
                    '<h2>🏰 The Frozen Ice Puzzle</h2>' +
                    '<p>Solve all three ice trials to collect the magical keys and open the castle door.</p>' +
                    '<div class="key-slots">' + keySlots + '</div>' +
                    '</div>' +
                    (message ? '<p class="ice-message">' + message + '</p>' : "") +
                    '<div class="puzzle-cards">' +
                    cardData.map(function (c) {
                        const disabled = c.solved || allDone || view === "unlocking";
                        return '<div class="puzzle-card ' + (c.solved ? "solved" : "") + '">' +
                            '<div class="puzzle-icon">' + c.icon + '</div>' +
                            '<h3>' + c.name + '</h3>' +
                            '<p>' + c.desc + '</p>' +
                            '<small>🎯 ' + c.extra + '</small>' +
                            (c.solved
                                ? '<span class="solved-tag">✓ Solved</span>'
                                : '<button type="button" class="play-btn small" data-puzzle="' + c.id + '"' + (disabled ? " disabled" : "") + '>PLAY PUZZLE →</button>') +
                            '</div>';
                    }).join("") +
                    '</div>' +
                    '<div class="castle-door ' + (allDone ? "open" : "") + '">' +
                    '<div class="door-icon">' + (allDone ? "🚪✨" : "🚪") + '</div>' +
                    '<p>' + (allDone
                        ? "All three keys found! The magical castle door is opening..."
                        : "The castle door needs " + (3 - keysFound) + " more key(s). Leaving a puzzle resets it.") + '</p>' +
                    '</div>' +
                    '</div>';

                stage.querySelectorAll("[data-puzzle]").forEach(function (btn) {
                    btn.addEventListener("click", function () {
                        if (paused || finished) return;
                        CQ.Audio.sfx("click");
                        const id = btn.getAttribute("data-puzzle");
                        if (id === "match") renderMatch();
                        else if (id === "crystal") renderCrystal();
                        else if (id === "maze") startMaze();
                    });
                });

                if (allDone && !completed) {
                    view = "unlocking";
                    finished = true;
                    api.setHUD({ progress: 1 });
                    CQ.Audio.sfx("unlock");
                    later(function () {
                        if (completed) return;
                        completed = true;
                        api.completeLevel({ elapsed: elapsed, timeLeft: Math.max(0, timeLeft) });
                    }, 1700);
                }
            }

            function created_destroyed() {
                return destroyed;
            }

            /* =====================================
               PUZZLE 1 - SYMBOL MATCH
            ===================================== */
            function renderMatch() {
                view = "match";
                clearTimers();
                api.mobileEl.innerHTML = "";
                match.deck = shuffle(SYMBOLS.concat(SYMBOLS));
                match.flipped = [];
                match.matched = new Set();
                match.movesLeft = diff.matchingMoves;
                match.hintsLeft = 2;
                match.busy = false;

                const cards = match.deck.map(function (sym, i) {
                    return '<div class="mem-card" data-i="' + i + '" role="button" tabindex="0" aria-label="Memory card ' + (i + 1) + '">' +
                        '<div class="mem-card-inner">' +
                        '<div class="mem-face mem-front">❄</div>' +
                        '<div class="mem-face mem-back">' + sym + '</div>' +
                        '</div></div>';
                }).join("");

                stage.innerHTML =
                    '<div class="puzzle-panel">' +
                    '<div class="puzzle-top">' +
                    '<h3>🔔 Symbol Match</h3>' +
                    '<button type="button" class="mini-btn" id="matchBack">← Back</button>' +
                    '</div>' +
                    '<p class="puzzle-help">Match all 6 Christmas symbol pairs. Moves left: <b id="matchMoves">' + match.movesLeft + '</b> · Hints: <b id="matchHints">' + match.hintsLeft + '</b></p>' +
                    '<div class="match-grid" id="matchGrid">' + cards + '</div>' +
                    '<p class="puzzle-msg" id="matchMsg">Flip two cards. Each pair of flips uses one move.</p>' +
                    '<div class="puzzle-actions">' +
                    '<button type="button" class="mini-btn" id="matchHint">💡 Hint (' + match.hintsLeft + ')</button>' +
                    '</div>' +
                    '</div>';

                const grid = stage.querySelector("#matchGrid");

                stage.querySelectorAll(".mem-card").forEach(function (card) {
                    card.addEventListener("click", function () {
                        onCard(parseInt(card.getAttribute("data-i"), 10));
                    });
                    card.addEventListener("keydown", function (e) {
                        if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onCard(parseInt(card.getAttribute("data-i"), 10));
                        }
                    });
                });

                stage.querySelector("#matchBack").addEventListener("click", function () {
                    CQ.Audio.sfx("click");
                    leavePuzzle();
                });

                stage.querySelector("#matchHint").addEventListener("click", function () {
                    if (paused || finished || view !== "match" || match.busy || match.hintsLeft <= 0) return;
                    match.hintsLeft--;
                    updateMatchUI();
                    CQ.Audio.sfx("click");
                    grid.classList.add("peek");
                    later(function () {
                        if (grid) grid.classList.remove("peek");
                    }, 1400);
                });
            }

            function updateMatchUI(msg) {
                const moves = stage.querySelector("#matchMoves");
                const hints = stage.querySelector("#matchHints");
                const hintBtn = stage.querySelector("#matchHint");
                if (moves) moves.textContent = String(Math.max(0, match.movesLeft));
                if (hints) hints.textContent = String(Math.max(0, match.hintsLeft));
                if (hintBtn) {
                    hintBtn.textContent = "💡 Hint (" + Math.max(0, match.hintsLeft) + ")";
                    hintBtn.disabled = match.hintsLeft <= 0 || match.busy;
                }
                if (msg) {
                    const m = stage.querySelector("#matchMsg");
                    if (m) m.textContent = msg;
                }
            }

            function onCard(i) {
                if (paused || finished || view !== "match" || match.busy || solved.match) return;
                if (match.flipped.indexOf(i) !== -1 || match.matched.has(i)) return;
                const grid = stage.querySelector("#matchGrid");
                if (!grid) return;
                const card = grid.querySelector('.mem-card[data-i="' + i + '"]');
                if (!card) return;
                card.classList.add("revealed");
                CQ.Audio.sfx("click");
                match.flipped.push(i);

                if (match.flipped.length === 2) {
                    const a = match.flipped[0];
                    const b = match.flipped[1];
                    match.movesLeft--;
                    match.busy = true;
                    updateMatchUI();

                    if (match.deck[a] === match.deck[b]) {
                        match.matched.add(a);
                        match.matched.add(b);
                        const cardA = grid.querySelector('.mem-card[data-i="' + a + '"]');
                        const cardB = grid.querySelector('.mem-card[data-i="' + b + '"]');
                        later(function () {
                            if (cardA) cardA.classList.add("matched");
                            if (cardB) cardB.classList.add("matched");
                            CQ.Audio.sfx("sort");
                            match.flipped = [];
                            match.busy = false;
                            updateMatchUI("Great! You found the " + match.deck[a] + " pair.");
                            if (match.matched.size === match.deck.length) {
                                solveMatch();
                            }
                        }, 430);
                    } else {
                        later(function () {
                            if (destroyed || view !== "match") return;
                            const cardA = grid.querySelector('.mem-card[data-i="' + a + '"]');
                            const cardB = grid.querySelector('.mem-card[data-i="' + b + '"]');
                            if (cardA) cardA.classList.remove("revealed");
                            if (cardB) cardB.classList.remove("revealed");
                            match.flipped = [];
                            match.busy = false;
                            if (match.movesLeft <= 0) {
                                updateMatchUI("Out of moves!");
                                failPuzzle("Out of moves! The symbols hid again.");
                            } else {
                                CQ.Audio.sfx("wrong");
                                updateMatchUI("Not a pair. Try again! Moves left: " + match.movesLeft);
                            }
                        }, 800);
                    }
                }
            }

            function solveMatch() {
                if (solved.match) return;
                solved.match = true;
                match.busy = true;
                keysFound++;
                api.award("l2_match", "puzzle", CQ.SCORING.PUZZLE);
                CQ.Audio.sfx("puzzleSuccess");
                updateKeyHud();
                updateMatchUI("All symbols matched! A magical key appears 🔑 (+" + CQ.SCORING.PUZZLE + " points)");
                later(function () {
                    if (view === "match") {
                        showHub("🔔 Symbol Match solved! +" + CQ.SCORING.PUZZLE + " points and a magical key 🔑");
                    }
                }, 900);
            }

            /* =====================================
               PUZZLE 2 - CRYSTAL ORDER
            ===================================== */
            function renderCrystal() {
                view = "crystal";
                clearTimers();
                api.mobileEl.innerHTML = "";
                crystal.round = 0;
                crystal.mistakes = 0;
                crystal.mistakesMax = diff.crystalMistakes;
                crystal.hints = 2;
                crystal.playing = false;
                crystal.accepting = false;
                crystal.inputIdx = 0;
                crystal.seq = [];
                crystal.token++;

                const pads = CRYSTALS.map(function (c, i) {
                    return '<button type="button" class="crystal-btn" data-c="' + i + '" aria-label="' + c.name + ' crystal">' +
                        '<span class="crystal-icon">' + c.icon + '</span>' +
                        '<span class="crystal-name">' + c.name + '</span>' +
                        '</button>';
                }).join("");

                stage.innerHTML =
                    '<div class="puzzle-panel">' +
                    '<div class="puzzle-top">' +
                    '<h3>💎 Crystal Order</h3>' +
                    '<button type="button" class="mini-btn" id="cryBack">← Back</button>' +
                    '</div>' +
                    '<p class="puzzle-help">Round: <b id="cryRound">1/3</b> · Mistakes left: <b id="cryMistakes">' + crystal.mistakesMax + '</b> · Replays: <b id="cryHints">2</b></p>' +
                    '<div class="crystal-grid" id="crystalGrid">' + pads + '</div>' +
                    '<p class="puzzle-msg" id="cryStatus">Watch the crystals carefully...</p>' +
                    '<div class="puzzle-actions">' +
                    '<button type="button" class="mini-btn" id="cryHint">💡 Show Order (2)</button>' +
                    '</div>' +
                    '</div>';

                stage.querySelectorAll(".crystal-btn").forEach(function (btn) {
                    btn.addEventListener("click", function () {
                        crystalClick(parseInt(btn.getAttribute("data-c"), 10));
                    });
                });
                stage.querySelector("#cryBack").addEventListener("click", function () {
                    CQ.Audio.sfx("click");
                    leavePuzzle();
                });
                stage.querySelector("#cryHint").addEventListener("click", function () {
                    if (paused || finished || view !== "crystal" || crystal.playing || crystal.hints <= 0 || !crystal.accepting) return;
                    crystal.hints--;
                    CQ.Audio.sfx("click");
                    startCrystalRound(false);
                });

                updateCrystalCounts();
                startCrystalRound(true);
            }

            function updateCrystalCounts() {
                const r = stage.querySelector("#cryRound");
                const m = stage.querySelector("#cryMistakes");
                const h = stage.querySelector("#cryHints");
                const hintBtn = stage.querySelector("#cryHint");
                if (r) r.textContent = (Math.min(2, crystal.round) + 1) + "/3";
                if (m) m.textContent = String(Math.max(0, crystal.mistakesMax - crystal.mistakes));
                if (h) h.textContent = String(Math.max(0, crystal.hints));
                if (hintBtn) {
                    hintBtn.textContent = "💡 Show Order (" + Math.max(0, crystal.hints) + ")";
                    hintBtn.disabled = crystal.hints <= 0 || crystal.playing || !crystal.accepting;
                }
            }

            function setCryStatus(text) {
                const el = stage.querySelector("#cryStatus");
                if (el) el.textContent = text;
            }

            function flashCrystal(idx, ms) {
                const btn = stage.querySelector('.crystal-btn[data-c="' + idx + '"]');
                if (btn) {
                    btn.classList.add("lit");
                    setTimeout(function () { btn.classList.remove("lit"); }, ms);
                }
                CQ.Audio.crystal(idx);
            }

            function makeSequence(len) {
                const seq = [];
                for (let i = 0; i < len; i++) {
                    let v;
                    let guard = 0;
                    do {
                        v = randInt(4);
                        guard++;
                    } while (guard < 20 && seq.length >= 2 && seq[seq.length - 1] === v && seq[seq.length - 2] === v);
                    seq.push(v);
                }
                return seq;
            }

            function startCrystalRound(newSeq) {
                if (view !== "crystal" || destroyed) return;
                crystal.token++;
                const token = crystal.token;
                crystal.playing = true;
                crystal.accepting = false;
                crystal.inputIdx = 0;

                if (newSeq) {
                    crystal.seq = makeSequence(3 + crystal.round);
                }

                updateCrystalCounts();
                setCryStatus("Watch the crystals carefully...");

                const step = 760;
                const startDelay = 650;
                crystal.seq.forEach(function (cidx, i) {
                    later(function () {
                        if (token !== crystal.token || view !== "crystal") return;
                        flashCrystal(cidx, 430);
                    }, startDelay + i * step);
                });
                later(function () {
                    if (token !== crystal.token || view !== "crystal") return;
                    crystal.playing = false;
                    crystal.accepting = true;
                    crystal.inputIdx = 0;
                    updateCrystalCounts();
                    setCryStatus("Your turn! Tap the crystals in the same order.");
                }, startDelay + crystal.seq.length * step);
            }

            function crystalClick(idx) {
                if (paused || finished || view !== "crystal" || !crystal.accepting || crystal.playing) return;
                flashCrystal(idx, 300);

                if (idx === crystal.seq[crystal.inputIdx]) {
                    crystal.inputIdx++;
                    if (crystal.inputIdx >= crystal.seq.length) {
                        crystal.accepting = false;
                        CQ.Audio.sfx("sort");
                        if (crystal.round >= 2) {
                            solveCrystal();
                        } else {
                            crystal.round++;
                            updateCrystalCounts();
                            setCryStatus("Correct! Round cleared. Get ready for a longer order...");
                            const token = crystal.token;
                            later(function () {
                                if (token !== crystal.token || view !== "crystal") return;
                                startCrystalRound(true);
                            }, 1100);
                        }
                    }
                } else {
                    crystal.mistakes++;
                    crystal.accepting = false;
                    CQ.Audio.sfx("puzzleFail");
                    updateCrystalCounts();
                    const grid = stage.querySelector("#crystalGrid");
                    if (grid) {
                        grid.classList.add("wrong");
                        setTimeout(function () { if (grid) grid.classList.remove("wrong"); }, 420);
                    }
                    const token = crystal.token;
                    if (crystal.mistakes >= crystal.mistakesMax) {
                        setCryStatus("Too many mistakes!");
                        later(function () {
                            if (token !== crystal.token || view !== "crystal") return;
                            failPuzzle("Too many mistakes! The crystals froze.");
                        }, 700);
                    } else {
                        setCryStatus("Oops! Wrong crystal. Watch the order again. Mistakes left: " + (crystal.mistakesMax - crystal.mistakes));
                        later(function () {
                            if (token !== crystal.token || view !== "crystal") return;
                            startCrystalRound(false);
                        }, 1300);
                    }
                }
            }

            function solveCrystal() {
                if (solved.crystal) return;
                solved.crystal = true;
                crystal.playing = false;
                crystal.accepting = false;
                keysFound++;
                api.award("l2_crystal", "puzzle", CQ.SCORING.PUZZLE);
                if (api.award("l2_crystal_star", "star", CQ.SCORING.STAR)) {
                    starsFound++;
                    puzzleStars++;
                }
                CQ.Audio.sfx("puzzleSuccess");
                updateKeyHud();
                updateCrystalCounts();
                setCryStatus("Crystal Order solved! +" + CQ.SCORING.PUZZLE + " points and a bonus star ⭐");
                later(function () {
                    if (view === "crystal") {
                        showHub("💎 Crystal Order solved! +" + CQ.SCORING.PUZZLE + " points, a magical key 🔑 and a bonus star ⭐");
                    }
                }, 1000);
            }

            /* =====================================
               PUZZLE 3 - FROZEN MAZE
            ===================================== */
            function startMaze() {
                view = "maze";
                clearTimers();
                mazeRunId++;

                const base = MAZES[randInt(MAZES.length)];
                const hflip = Math.random() < 0.5;
                const vflip = Math.random() < 0.5;
                const Hh = base.rows.length;
                const Ww = base.rows[0].length;

                const grid = [];
                for (let r = 0; r < Hh; r++) {
                    const rr = vflip ? Hh - 1 - r : r;
                    let row = "";
                    for (let c = 0; c < Ww; c++) {
                        const cc = hflip ? Ww - 1 - c : c;
                        row += base.rows[rr][cc];
                    }
                    grid.push(row);
                }

                maze.grid = grid;
                maze.stars = base.stars.map(function (s) {
                    return {
                        c: hflip ? Ww - 1 - s[0] : s[0],
                        r: vflip ? Hh - 1 - s[1] : s[1],
                        taken: false
                    };
                });

                for (let r = 0; r < Hh; r++) {
                    for (let c = 0; c < Ww; c++) {
                        if (grid[r][c] === "S") maze.start = { c: c, r: r };
                        if (grid[r][c] === "K") maze.key = { c: c, r: r };
                    }
                }
                maze.player = { c: maze.start.c, r: maze.start.r };
                maze.movesLeft = diff.mazeMoves;
                maze.hints = 2;
                maze.done = false;

                // Touch controls for the maze
                api.mobileEl.innerHTML =
                    '<div class="dpad">' +
                    '<button type="button" class="touch-btn dpad-up" data-d="U" aria-label="Slide up">▲</button>' +
                    '<button type="button" class="touch-btn dpad-left" data-d="L" aria-label="Slide left">◀</button>' +
                    '<button type="button" class="touch-btn dpad-down" data-d="D" aria-label="Slide down">▼</button>' +
                    '<button type="button" class="touch-btn dpad-right" data-d="R" aria-label="Slide right">▶</button>' +
                    '</div>';
                api.mobileEl.querySelectorAll("[data-d]").forEach(function (btn) {
                    btn.addEventListener("pointerdown", function (e) {
                        e.preventDefault();
                        slideMaze(btn.getAttribute("data-d"));
                    });
                });

                renderMaze("Slide on the ice until you reach the key 🔑. You stop only at a wall!");
            }

            function renderMaze(msg) {
                const Hh = maze.grid.length;
                const Ww = maze.grid[0].length;
                let starsHere = 0;
                let cells = "";

                for (let r = 0; r < Hh; r++) {
                    for (let c = 0; c < Ww; c++) {
                        const ch = maze.grid[r][c];
                        const isWall = ch === "#";
                        const isGoal = maze.key.c === c && maze.key.r === r;
                        const isPlayer = maze.player.c === c && maze.player.r === r;
                        const star = maze.stars.find(function (s) { return !s.taken && s.c === c && s.r === r; });
                        if (star) starsHere++;

                        let cls = "maze-cell " + (isWall ? "wall" : "floor");
                        if (isGoal) cls += " goal";
                        if (isPlayer) cls += " has-player";
                        let content = "";
                        if (isWall) {
                            content = "";
                        } else if (isPlayer) {
                            content = '<span class="maze-char">' + char.emoji + "</span>";
                        } else if (isGoal) {
                            content = "🔑";
                        } else if (star) {
                            content = "⭐";
                        }
                        cells += '<div class="' + cls + '">' + content + "</div>";
                    }
                }

                const starsTaken = maze.stars.filter(function (s) { return s.taken; }).length;

                stage.innerHTML =
                    '<div class="puzzle-panel ice-panel">' +
                    '<div class="puzzle-top">' +
                    '<h3>🧊 Frozen Maze</h3>' +
                    '<button type="button" class="mini-btn" id="mazeBack">← Back</button>' +
                    '</div>' +
                    '<p class="puzzle-help">Slides left: <b id="mazeMoves">' + Math.max(0, maze.movesLeft) + '</b> · Stars found: <b>' + starsTaken + '/2</b> · Hints: <b>' + maze.hints + '</b></p>' +
                    '<div class="maze-grid" style="--cols:' + Ww + '">' + cells + '</div>' +
                    '<p class="puzzle-msg" id="mazeMsg">' + (msg || "Slide on the ice until you reach the key 🔑.") + '</p>' +
                    '<div class="puzzle-actions">' +
                    '<button type="button" class="mini-btn" id="mazeHint">💡 Hint (' + maze.hints + ')</button>' +
                    '<button type="button" class="mini-btn" id="mazeReset">↻ Reset Maze</button>' +
                    '</div>' +
                    '</div>';

                const back = stage.querySelector("#mazeBack");
                const hint = stage.querySelector("#mazeHint");
                const reset = stage.querySelector("#mazeReset");
                if (back) back.addEventListener("click", function () {
                    CQ.Audio.sfx("click");
                    leavePuzzle();
                });
                if (hint) hint.addEventListener("click", mazeHint);
                if (reset) reset.addEventListener("click", function () {
                    if (paused || finished || maze.done || view !== "maze") return;
                    maze.player = { c: maze.start.c, r: maze.start.r };
                    CQ.Audio.sfx("click");
                    renderMaze("Back to the start. Watch your slides!");
                });
            }

            function slideMaze(dir) {
                if (paused || finished || view !== "maze" || maze.done) return;
                const deltas = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
                const d = deltas[dir];
                if (!d) return;

                let c = maze.player.c;
                let r = maze.player.r;
                const passed = [];
                while (true) {
                    const nc = c + d[0], nr = r + d[1];
                    if (nr < 0 || nr >= maze.grid.length || nc < 0 || nc >= maze.grid[0].length) break;
                    if (maze.grid[nr][nc] === "#") break;
                    c = nc; r = nr;
                    passed.push([c, r]);
                }
                if (passed.length === 0) {
                    CQ.Audio.sfx("wrong");
                    renderMaze("The ice wall blocks that way. Choose another direction.");
                    return;
                }

                maze.player = { c: c, r: r };
                let gotStar = false;
                passed.forEach(function (pos) {
                    maze.stars.forEach(function (st, idx) {
                        if (!st.taken && st.c === pos[0] && st.r === pos[1]) {
                            st.taken = true;
                            if (api.award("l2_maze_" + mazeRunId + "_star_" + idx, "star", CQ.SCORING.STAR)) {
                                starsFound++;
                                gotStar = true;
                                CQ.Audio.sfx("star");
                            }
                        }
                    });
                });
                if (gotStar) {
                    api.setHUD({ starsValue: starsFound });
                }

                const onKey = (c === maze.key.c && r === maze.key.r);
                CQ.Audio.sfx("jump");

                if (onKey) {
                    maze.done = true;
                    solveMaze();
                    return;
                }

                maze.movesLeft--;
                if (maze.movesLeft <= 0) {
                    maze.done = true;
                    renderMaze("Out of slides! The ice maze froze over.");
                    later(function () {
                        if (view === "maze") failPuzzle("Out of slides! The ice maze froze over.");
                    }, 750);
                    return;
                }
                renderMaze(gotStar ? "⭐ You grabbed a magical star! Slides left: " + maze.movesLeft : "Slides left: " + maze.movesLeft);
            }

            function mazeHint() {
                if (paused || finished || view !== "maze" || maze.done || maze.hints <= 0) return;
                const first = bfsFirstMove(maze.grid, maze.player, maze.key);
                if (!first) {
                    renderMaze("No path from here. Press Reset Maze to go back to the start.");
                    return;
                }
                maze.hints--;
                const names = { U: "UP", D: "DOWN", L: "LEFT", R: "RIGHT" };
                const arrows = { U: "▲", D: "▼", L: "◀", R: "▶" };
                CQ.Audio.sfx("click");
                renderMaze("💡 Hint: slide " + names[first] + " " + arrows[first]);
                const pad = api.mobileEl.querySelector('.touch-btn[data-d="' + first + '"]');
                if (pad) {
                    pad.classList.add("hint-flash");
                    setTimeout(function () { pad.classList.remove("hint-flash"); }, 900);
                }
            }

            function solveMaze() {
                if (solved.maze) return;
                solved.maze = true;
                keysFound++;
                api.award("l2_maze", "puzzle", CQ.SCORING.PUZZLE);
                CQ.Audio.sfx("puzzleSuccess");
                updateKeyHud();
                renderMaze("You reached the frozen key! A magical key is yours 🔑 (+" + CQ.SCORING.PUZZLE + " points)");
                later(function () {
                    if (view === "maze") {
                        showHub("🧊 Frozen Maze solved! +" + CQ.SCORING.PUZZLE + " points and a magical key 🔑");
                    }
                }, 900);
            }

            /* ---------- Level timer ---------- */
            const timerInt = setInterval(function () {
                if (destroyed) return;
                const now = performance.now();
                let dt = (now - lastTs) / 1000;
                lastTs = now;
                if (paused || finished) return;
                if (dt > 1) dt = 1;
                elapsed += dt;
                timeLeft -= dt;
                const sec = Math.max(0, Math.ceil(timeLeft));
                if (sec !== lastSec) {
                    lastSec = sec;
                    api.setHUD({ time: Math.max(0, timeLeft) });
                }
                if (timeLeft <= 0) {
                    finished = true;
                    clearTimers();
                    view = "unlocking";
                    api.setHUD({ time: 0 });
                    api.gameOver("time");
                }
            }, 200);

            /* ---------- Input ---------- */
            const controller = {
                pause: function () { paused = true; },
                resume: function () { paused = false; lastTs = performance.now(); },
                destroy: function () {
                    destroyed = true;
                    clearTimers();
                    clearInterval(timerInt);
                    api.mobileEl.innerHTML = "";
                    stage.innerHTML = "";
                },
                releaseInput: function () { /* no held keys in level 2 */ },
                onKeyDown: function (e) {
                    if (view !== "maze" || paused || finished || maze.done) return;
                    const k = e.key;
                    let dir = null;
                    if (k === "ArrowUp" || k === "w" || k === "W") dir = "U";
                    else if (k === "ArrowDown" || k === "s" || k === "S") dir = "D";
                    else if (k === "ArrowLeft" || k === "a" || k === "A") dir = "L";
                    else if (k === "ArrowRight" || k === "d" || k === "D") dir = "R";
                    if (dir) {
                        e.preventDefault();
                        if (!e.repeat) slideMaze(dir);
                    }
                },
                onKeyUp: function () { /* no held keys in level 2 */ }
            };

            showHub();
            return controller;
        }
    };

})();

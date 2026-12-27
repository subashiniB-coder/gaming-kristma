/* =========================================
   CHRISTMAS QUEST - GAME DATA
   Shared constants: characters, levels, scoring, achievements, story
========================================= */
(function () {
    "use strict";

    const CQ = window.CQ = window.CQ || {};

    CQ.GAME_TITLE = "CHRISTMAS QUEST - SAVE THE CHRISTMAS MAGIC";

    /* ---------- Characters ---------- */
    CQ.CHARACTERS = [
        {
            id: "santa",
            name: "Santa Claus",
            emoji: "🎅",
            color: "#ff4d5a",
            desc: "Jolly and strong. Santa spreads cheer with every jump."
        },
        {
            id: "elf",
            name: "Christmas Elf",
            emoji: "🧝",
            color: "#2fa86b",
            desc: "Quick and clever. The elf loves solving icy puzzles."
        },
        {
            id: "snowman",
            name: "Snowman",
            emoji: "⛄",
            color: "#7cc7ff",
            desc: "Cool and brave. Snowman fears no winter chill."
        },
        {
            id: "reindeer",
            name: "Reindeer",
            emoji: "🦌",
            color: "#c98b4b",
            desc: "Fast and loyal. Reindeer leads the way through the snow."
        },
        {
            id: "girl",
            name: "Christmas Girl",
            emoji: "👧",
            color: "#ff86b3",
            desc: "Kind and fearless. She carries Christmas spirit everywhere."
        },
        {
            id: "boy",
            name: "Christmas Boy",
            emoji: "👦",
            color: "#3f8cff",
            desc: "Bold and cheerful. He is ready for every challenge."
        }
    ];

    CQ.getCharacter = function (id) {
        return CQ.CHARACTERS.find(function (c) { return c.id === id; }) || CQ.CHARACTERS[0];
    };

    /* ---------- Scoring ---------- */
    CQ.SCORING = {
        GIFT: 100,
        STAR: 200,
        COIN: 50,
        PUZZLE: 300,
        ENEMY: 150,
        LEVEL: 500,
        NO_LIFE_LOST: 250,
        TIME_BONUS: 200
    };

    CQ.LEGEND_SCORE = 7000;
    CQ.MAX_ENERGY = 5;

    /* ---------- Difficulty ---------- */
    CQ.DIFFICULTY = {
        easy: {
            key: "easy", label: "Easy", timeMul: 1.25, enemySpeed: 0.85,
            bossHp: 80, orbInterval: 0.85, boltSpeed: 0.85, boltRate: 0.8,
            matchingMoves: 14, mazeMoves: 24, crystalMistakes: 4
        },
        normal: {
            key: "normal", label: "Normal", timeMul: 1, enemySpeed: 1,
            bossHp: 100, orbInterval: 1.05, boltSpeed: 1, boltRate: 1,
            matchingMoves: 12, mazeMoves: 18, crystalMistakes: 3
        },
        hard: {
            key: "hard", label: "Hard", timeMul: 0.85, enemySpeed: 1.2,
            bossHp: 120, orbInterval: 1.3, boltSpeed: 1.2, boltRate: 1.25,
            matchingMoves: 10, mazeMoves: 14, crystalMistakes: 2
        }
    };

    /* ---------- Levels ---------- */
    CQ.LEVELS = [
        {
            id: 1,
            name: "The Lost Gift Adventure",
            shortName: "Lost Gift Adventure",
            place: "Snowy Christmas Village",
            icon: "🎁",
            difficulty: "EASY",
            desc: "Collect 10 lost gifts, avoid snow monsters and icy spikes, and reach the glowing Christmas tree. Collect at least 8 gifts to unlock Level 2.",
            time: 100,
            targetTime: 65
        },
        {
            id: 2,
            name: "The Frozen Ice Puzzle",
            shortName: "Frozen Ice Puzzle",
            place: "Frozen Ice Castle",
            icon: "🧊",
            difficulty: "MEDIUM",
            desc: "Solve Symbol Match, Crystal Order and the Frozen Maze. Collect three magical keys and open the castle door.",
            time: 240,
            targetTime: 150
        },
        {
            id: 3,
            name: "Save Santa and Restore Christmas",
            shortName: "Save Santa",
            place: "Santa's Workshop & Dark Mountain",
            icon: "🌌",
            difficulty: "HARD",
            desc: "Sort gifts on the workshop conveyor, then fight the Shadow Monster. Collect magical energy, dodge attacks and recover the Christmas Star.",
            time: 280,
            targetTime: 195
        }
    ];

    /* ---------- Achievements ---------- */
    CQ.ACHIEVEMENTS = [
        { id: "first_gift", name: "First Gift", icon: "🎁", desc: "Collect your first gift." },
        { id: "gift_collector", name: "Gift Collector", icon: "🛍️", desc: "Collect 10 gifts in total." },
        { id: "star_hunter", name: "Star Hunter", icon: "⭐", desc: "Collect 10 magical stars in total." },
        { id: "puzzle_master", name: "Puzzle Master", icon: "🧩", desc: "Complete all three ice puzzles." },
        { id: "speed_runner", name: "Speed Runner", icon: "⏱️", desc: "Complete a level within the target time." },
        { id: "santas_hero", name: "Santa's Hero", icon: "🦸", desc: "Complete all three levels." },
        { id: "christmas_legend", name: "Christmas Legend", icon: "👑", desc: "Reach a total score of " + CQ.LEGEND_SCORE + " or more." },
        { id: "perfect_christmas", name: "Perfect Christmas", icon: "✨", desc: "Finish the whole adventure without losing a life." }
    ];

    CQ.getAchievement = function (id) {
        return CQ.ACHIEVEMENTS.find(function (a) { return a.id === id; }) || null;
    };

    /* ---------- Story Slides ---------- */
    CQ.STORY = {
        prologue: [
            {
                icon: "🌌",
                title: "A Dark Night",
                text: "Christmas Eve is near, but a mysterious darkness has stolen the magical Christmas Star. Without its light, Santa cannot deliver presents and the village has gone dark."
            },
            {
                icon: "🌑",
                title: "The Village Goes Dark",
                text: "Christmas trees have lost their glow. The lost gifts are scattered across the winter village, and snow monsters roam the snowy streets."
            },
            {
                icon: "🎅",
                title: "You Are the Christmas Hero",
                text: "You are chosen to save Christmas. Collect the lost gifts, solve the frozen ice puzzles, defeat the Shadow Monster and restore the Christmas Star!"
            }
        ],
        between1: [
            {
                icon: "🧊",
                title: "The Frozen Ice Castle",
                text: "The trail of lost gifts leads to a magical castle made of ice. Three frozen puzzles guard the castle door."
            },
            {
                icon: "🔑",
                title: "Find the Three Keys",
                text: "Solve the Symbol Match, the Crystal Order and the Frozen Maze to earn three magical keys. Open the door and continue your quest!"
            }
        ],
        between2: [
            {
                icon: "🏭",
                title: "Santa's Workshop",
                text: "The castle door opens into Santa's magical workshop. The Shadow Monster has trapped Santa and stopped the gift conveyor!"
            },
            {
                icon: "👹",
                title: "The Shadow Monster",
                text: "Sort the gifts to restart the workshop. Then climb the dark mountain, dodge the shadow bolts, collect magical energy and defeat the Shadow Monster!"
            }
        ],
        finale: [
            {
                icon: "⭐",
                title: "The Star Shines Again",
                text: "The Shadow Monster is gone. The magical Christmas Star returns to the sky and its golden light spreads across the whole village."
            },
            {
                icon: "🎄",
                title: "Christmas Is Saved!",
                text: "Trees glow, bells ring, Santa cheers and the whole village celebrates. Well done, Christmas Hero - you saved the Christmas magic!"
            }
        ]
    };

    CQ.getFullStory = function () {
        const s = CQ.STORY;
        return [].concat(s.prologue, s.between1, s.between2, s.finale);
    };

    /* ---------- How to Play content ---------- */
    CQ.HOW_TO_PLAY = {
        desktop: "Arrow keys or W A S D to move. Space or Up to jump. F or Enter to cast a magic star in Level 3. P or Esc to pause.",
        mobile: "Use the on-screen buttons at the bottom of the game screen. Tap SORT to pack gifts, tap ATTACK to cast a magic star.",
        tips: [
            "Level 1: Collect at least 8 of the 10 gifts, then touch the big Christmas tree. Jump on a snow monster to defeat it.",
            "Level 2: Each puzzle gives one key. You have limited moves or attempts. Hints are limited too.",
            "Level 3: Pack 6 gifts in the correct bins. In the boss fight, collect glowing energy orbs, get close to the monster and press Attack."
        ]
    };

})();

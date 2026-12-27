<<<<<<< HEAD
=======
<<<<<<< HEAD

/* =================================
   CHRISTMAS QUEST - GAME ENGINE
================================= */

const gameArea = document.getElementById("gameArea");
let currentLevel = 1;

let unlockedLevel = Number(
    localStorage.getItem("christmasUnlockedLevel")
) || 1;

let score = 0;
let timeLeft = 60;
let giftsCollected = 0;
let gameRunning = false;
let timer = null;

let player = { x: 0, y: 0 };

const boardSize = 7;

const levels = [
    {
        gifts: [[1, 1], [3, 1], [5, 2], [2, 4], [5, 5]],
        obstacles: [[2, 1], [4, 2], [3, 3], [1, 5]],
        time: 60
    },
    {
        gifts: [[1, 2], [4, 1], [5, 3], [2, 4], [5, 5], [3, 6]],
        obstacles: [[2, 1], [3, 2], [4, 3], [1, 4], [3, 5]],
        time: 55
    },
    {
        gifts: [[1, 1], [5, 1], [3, 2], [1, 5], [5, 5], [3, 6], [6, 3]],
        obstacles: [[2, 1], [4, 1], [3, 3], [2, 4], [4, 5], [1, 6]],
        time: 50
    }
];

let collected = [];
let obstaclePositions = [];


/* =================================
   START GAME
================================= */

function startGame() {
    currentLevel = 1;
    score = 0;

    unlockedLevel = Number(
        localStorage.getItem("christmasUnlockedLevel")
    ) || 1;

    clearInterval(timer);

    startBackgroundMusic();

    showLevelSelection();
}

/* =================================
   LEVEL SELECTION
================================= */

function showLevelSelection(message = "") {

    if (!gameArea) return;

    gameRunning = false;
    clearInterval(timer);

    const levelDetails = [
        {
            icon: "🎁",
            name: "Gift Rescue",
            description: "Collect 5 gifts and avoid snowmen.",
            difficulty: "EASY"
        },
        {
            icon: "🎅",
            name: "Santa's Workshop",
            description: "Collect 6 gifts and navigate harder obstacles.",
            difficulty: "MEDIUM"
        },
        {
            icon: "⭐",
            name: "Save Christmas Star",
            description: "Collect 7 gifts and restore Christmas magic.",
            difficulty: "HARD"
        }
    ];

    gameArea.innerHTML = `
        <div class="level-selection">

            <h2>🎄 Choose Your Adventure</h2>

            <p>
                ${message || "Select a level to begin your Christmas mission!"}
            </p>

            <div class="level-cards">

                ${levelDetails.map((level, index) => {

                    const number = index + 1;
                    const unlocked = number <= unlockedLevel;

                    return `
                        <div class="level-card">

                            <div class="level-icon">
                                ${level.icon}
                            </div>

                            <h3>Level ${number}</h3>

                            <h4>${level.name}</h4>

                            <p>${level.description}</p>

                            <span class="difficulty ${level.difficulty.toLowerCase()}">
                                ${level.difficulty}
                            </span>

                            <button
                                ${unlocked ? "" : "disabled"}
                                onclick="selectLevel(${number})">

                                ${unlocked
                                    ? "PLAY LEVEL " + number + " →"
                                    : "🔒 LOCKED"}

                            </button>

                        </div>
                    `;

                }).join("")}

            </div>

            <h3 class="total-score">
                ⭐ Total Score: ${score}
            </h3>

        </div>
    `;
}


function selectLevel(level) {

    if (level < 1 || level > unlockedLevel) {
        return;
    }

    currentLevel = level;

    loadLevel();
}


/* =================================
   LOAD LEVEL
================================= */

function loadLevel() {

    clearInterval(timer);

    const level = levels[currentLevel - 1];

    player = { x: 0, y: 0 };

    collected = [];
    giftsCollected = 0;

    obstaclePositions = level.obstacles;

    timeLeft = level.time;

    gameRunning = true;

    renderGame();

    startTimer();
}


/* =================================
   DRAW GAME BOARD
================================= */

function renderGame() {

    if (!gameArea) return;

    const level = levels[currentLevel - 1];

    let board = "";

    for (let y = 0; y < boardSize; y++) {

        for (let x = 0; x < boardSize; x++) {

            let content = "";
            let className = "game-cell";

            // Santa position
            if (player.x === x && player.y === y) {

                content = "🎅";
                className += " player-cell";

            }

            // Gift position
            else if (
                level.gifts.some(
                    (gift, index) =>
                        gift[0] === x &&
                        gift[1] === y &&
                        !collected.includes(index)
                )
            ) {

                content = "🎁";
                className += " gift-cell";

            }

            // Snowman position
            else if (
                obstaclePositions.some(
                    obstacle =>
                        obstacle[0] === x &&
                        obstacle[1] === y
                )
            ) {

                content = "☃️";
                className += " obstacle-cell";

            }

            board += `
                <div class="${className}">
                    ${content}
                </div>
            `;
        }
    }

    const progress = (giftsCollected / level.gifts.length) * 100;

    gameArea.innerHTML = `

        <div class="game-header">

            <div>
                <h2>🎄 Level ${currentLevel}</h2>
                <p>Collect every gift and save Christmas!</p>
            </div>

            <div class="timer-box">
                ⏱️ <span id="timer">${timeLeft}</span>s
            </div>

        </div>

        <div class="game-stats">

            <div>
                ⭐ Score:
                <b id="score">${score}</b>
            </div>

            <div>
                🎁 Gifts:
                <b>${giftsCollected}/${level.gifts.length}</b>
            </div>

        </div>

        <div class="gift-progress">

            <p>
                🎁 Gifts Collected:
                ${giftsCollected}/${level.gifts.length}
            </p>

            <div class="progress-track">

                <div class="progress-fill"
                     style="width: ${progress}%">
                </div>

            </div>

        </div>

        <div class="game-board">
            ${board}
        </div>

        <p class="game-instruction">
            Use Arrow Keys or W A S D to move Santa.
            Collect gifts and avoid snowmen!
        </p>

        <div class="mobile-controls">

            <button onclick="movePlayer(0,-1)">⬆️</button>

            <div>
                <button onclick="movePlayer(-1,0)">⬅️</button>
                <button onclick="movePlayer(0,1)">⬇️</button>
                <button onclick="movePlayer(1,0)">➡️</button>
            </div>

        </div>

        <button class="restart-btn" onclick="loadLevel()">
            ↻ Restart Level
        </button>

    `;
}


/* =================================
   PLAYER MOVEMENT
================================= */

function movePlayer(dx, dy) {

    if (!gameRunning) return;

    const newX = player.x + dx;
    const newY = player.y + dy;

    // Boundary check
    if (
        newX < 0 ||
        newY < 0 ||
        newX >= boardSize ||
        newY >= boardSize
    ) {
        return;
    }

    // Obstacle check
    const hitObstacle = obstaclePositions.some(
        obstacle =>
            obstacle[0] === newX &&
            obstacle[1] === newY
    );

   if (hitObstacle) {
    playSound(collisionSound);
    showMessage("☃️ Snowman blocking your way!");
    return;
}

    player.x = newX;
    player.y = newY;

    collectGift();

    if (gameRunning) {
        renderGame();
    }
}


/* =================================
   COLLECT GIFTS
================================= */

function collectGift() {
    
    const giftIndex = levels[currentLevel - 1].gifts.findIndex(
        gift => gift[0] === player.x && gift[1] === player.y
    );

    if (giftIndex !== -1 && !collected.includes(giftIndex)) {

        collected.push(giftIndex);

        giftsCollected++;
        score += 100;
        playSound(giftSound);

        showScorePopup();

        if (giftsCollected === levels[currentLevel - 1].gifts.length) {
            levelCompleted();
        }
    }
}


/* =================================
   SCORE POPUP
================================= */

function showScorePopup() {

    const popup = document.createElement("div");

    popup.className = "score-popup";
    popup.textContent = "+100 🎁";

    popup.style.left = "50%";
    popup.style.top = "45%";

    document.body.appendChild(popup);

    setTimeout(() => {
        popup.remove();
    }, 900);
}


/* =================================
   TIMER
================================= */

function startTimer() {

    clearInterval(timer);

    timer = setInterval(() => {

        if (!gameRunning) return;

        timeLeft--;

        const timerElement = document.getElementById("timer");

        if (timerElement) {
            timerElement.textContent = timeLeft;
        }

        if (timeLeft <= 0) {
            gameOver();
        }

    }, 1000);
}


/* =================================
   LEVEL COMPLETION
================================= */

function levelCompleted() {

    gameRunning = false;

    clearInterval(timer);

    score += timeLeft * 10;

    if (currentLevel < levels.length) {

        unlockedLevel = Math.max(
            unlockedLevel,
            currentLevel + 1
        );

        localStorage.setItem(
            "christmasUnlockedLevel",
            unlockedLevel
        );

        showLevelSelection(
            `🎉 Level ${currentLevel} Completed! Next level unlocked!`
        );

    } else {

        localStorage.setItem(
            "christmasUnlockedLevel",
            3
        );

        victoryScreen();
    }
}

/* =================================
   FINAL VICTORY
================================= */

function victoryScreen() {

    gameRunning = false;

    clearInterval(timer);
      playSound(victorySound);
    backgroundMusic.pause();
backgroundMusic.currentTime = 0;

    gameArea.innerHTML = `

        <div class="result-screen">

            <div class="result-icon">🎄</div>

            <h2>Christmas Magic Restored!</h2>

            <p>
                Congratulations! You completed all
                three Christmas missions.
            </p>

            <h3>🏆 Final Score: ${score}</h3>

            <p>You are the Christmas Hero!</p>

            <button class="play-btn" onclick="startGame()">
                PLAY AGAIN
            </button>

        </div>

    `;
}


/* =================================
   GAME OVER
================================= */

function gameOver() {

    gameRunning = false;

    clearInterval(timer);

    gameArea.innerHTML = `

        <div class="result-screen">

            <div class="result-icon">⏰</div>

            <h2>Time's Up!</h2>

            <p>Christmas still needs your help!</p>

            <h3>⭐ Score: ${score}</h3>

            <button class="play-btn" onclick="loadLevel()">
                TRY AGAIN
            </button>

        </div>

    `;
}


/* =================================
   KEYBOARD CONTROLS
================================= */

document.addEventListener("keydown", function(event) {

    const keys = {

        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],

        w: [0, -1],
        s: [0, 1],
        a: [-1, 0],
        d: [1, 0]

    };

    const movement =
        keys[event.key] ||
        keys[event.key.toLowerCase()];

    if (movement) {

        event.preventDefault();

        movePlayer(movement[0], movement[1]);

    }

});


/* =================================
   STORY NAVIGATION
================================= */

function showStory() {

    const story = document.getElementById("story");

    if (story) {

        story.scrollIntoView({
            behavior: "smooth"
        });

    }
}


/* =================================
   SOUND BUTTON
================================= */

const soundButton = document.getElementById("soundBtn");

if (soundButton) {
    soundButton.addEventListener("click", function() {

        soundEnabled = !soundEnabled;

        if (soundEnabled) {
            this.textContent = "🔊 Sound";
            startBackgroundMusic();
        } else {
            this.textContent = "🔇 Muted";
            backgroundMusic.pause();
            backgroundMusic.currentTime = 0;
        }

    });
}


/* =================================
   MESSAGE
================================= */

function showMessage(message) {

    const instruction =
        document.querySelector(".game-instruction");

    if (instruction) {

        instruction.textContent = message;

    }

}
/* =================================
   CHRISTMAS QUEST AUDIO
================================= */
const backgroundMusic = new Audio("./background.mp3");
const giftSound = new Audio("./collect.mp3");
const collisionSound = new Audio("./collision.mp3");
const victorySound = new Audio("./victory.mp3");

backgroundMusic.loop = true;
backgroundMusic.volume = 0.25;

giftSound.volume = 0.8;
collisionSound.volume = 0.7;
victorySound.volume = 0.8;

let soundEnabled = true;

function playSound(audio) {
    if (!soundEnabled) return;

    audio.currentTime = 0;
    audio.play().catch(() => {});
}

function startBackgroundMusic() {
    if (soundEnabled) {
        backgroundMusic.play().catch(() => {});
    }
}
=======
>>>>>>> da3706aa72f84e2506e86536102375b413b50706

/* =================================
   CHRISTMAS QUEST - GAME ENGINE
================================= */

const gameArea = document.getElementById("gameArea");
let currentLevel = 1;

let unlockedLevel = Number(
    localStorage.getItem("christmasUnlockedLevel")
) || 1;

let score = 0;
let timeLeft = 60;
let giftsCollected = 0;
let gameRunning = false;
let timer = null;

let player = { x: 0, y: 0 };

const boardSize = 7;

const levels = [
    {
        gifts: [[1, 1], [3, 1], [5, 2], [2, 4], [5, 5]],
        obstacles: [[2, 1], [4, 2], [3, 3], [1, 5]],
        time: 60
    },
    {
        gifts: [[1, 2], [4, 1], [5, 3], [2, 4], [5, 5], [3, 6]],
        obstacles: [[2, 1], [3, 2], [4, 3], [1, 4], [3, 5]],
        time: 55
    },
    {
        gifts: [[1, 1], [5, 1], [3, 2], [1, 5], [5, 5], [3, 6], [6, 3]],
        obstacles: [[2, 1], [4, 1], [3, 3], [2, 4], [4, 5], [1, 6]],
        time: 50
    }
];

let collected = [];
let obstaclePositions = [];


/* =================================
   START GAME
================================= */

function startGame() {
    currentLevel = 1;
    score = 0;

    unlockedLevel = Number(
        localStorage.getItem("christmasUnlockedLevel")
    ) || 1;

    clearInterval(timer);

    startBackgroundMusic();

    showLevelSelection();
}

/* =================================
   LEVEL SELECTION
================================= */

function showLevelSelection(message = "") {

    if (!gameArea) return;

    gameRunning = false;
    clearInterval(timer);

    const levelDetails = [
        {
            icon: "🎁",
            name: "Gift Rescue",
            description: "Collect 5 gifts and avoid snowmen.",
            difficulty: "EASY"
        },
        {
            icon: "🎅",
            name: "Santa's Workshop",
            description: "Collect 6 gifts and navigate harder obstacles.",
            difficulty: "MEDIUM"
        },
        {
            icon: "⭐",
            name: "Save Christmas Star",
            description: "Collect 7 gifts and restore Christmas magic.",
            difficulty: "HARD"
        }
    ];

    gameArea.innerHTML = `
        <div class="level-selection">

            <h2>🎄 Choose Your Adventure</h2>

            <p>
                ${message || "Select a level to begin your Christmas mission!"}
            </p>

            <div class="level-cards">

                ${levelDetails.map((level, index) => {

                    const number = index + 1;
                    const unlocked = number <= unlockedLevel;

                    return `
                        <div class="level-card">

                            <div class="level-icon">
                                ${level.icon}
                            </div>

                            <h3>Level ${number}</h3>

                            <h4>${level.name}</h4>

                            <p>${level.description}</p>

                            <span class="difficulty ${level.difficulty.toLowerCase()}">
                                ${level.difficulty}
                            </span>

                            <button
                                ${unlocked ? "" : "disabled"}
                                onclick="selectLevel(${number})">

                                ${unlocked
                                    ? "PLAY LEVEL " + number + " →"
                                    : "🔒 LOCKED"}

                            </button>

                        </div>
                    `;

                }).join("")}

            </div>

            <h3 class="total-score">
                ⭐ Total Score: ${score}
            </h3>

        </div>
    `;
}


function selectLevel(level) {

    if (level < 1 || level > unlockedLevel) {
        return;
    }

    currentLevel = level;

    loadLevel();
}


/* =================================
   LOAD LEVEL
================================= */

function loadLevel() {

    clearInterval(timer);

    const level = levels[currentLevel - 1];

    player = { x: 0, y: 0 };

    collected = [];
    giftsCollected = 0;

    obstaclePositions = level.obstacles;

    timeLeft = level.time;

    gameRunning = true;

    renderGame();

    startTimer();
}


/* =================================
   DRAW GAME BOARD
================================= */

function renderGame() {

    if (!gameArea) return;

    const level = levels[currentLevel - 1];

    let board = "";

    for (let y = 0; y < boardSize; y++) {

        for (let x = 0; x < boardSize; x++) {

            let content = "";
            let className = "game-cell";

            // Santa position
            if (player.x === x && player.y === y) {

                content = "🎅";
                className += " player-cell";

            }

            // Gift position
            else if (
                level.gifts.some(
                    (gift, index) =>
                        gift[0] === x &&
                        gift[1] === y &&
                        !collected.includes(index)
                )
            ) {

                content = "🎁";
                className += " gift-cell";

            }

            // Snowman position
            else if (
                obstaclePositions.some(
                    obstacle =>
                        obstacle[0] === x &&
                        obstacle[1] === y
                )
            ) {

                content = "☃️";
                className += " obstacle-cell";

            }

            board += `
                <div class="${className}">
                    ${content}
                </div>
            `;
        }
    }

    const progress = (giftsCollected / level.gifts.length) * 100;

    gameArea.innerHTML = `

        <div class="game-header">

            <div>
                <h2>🎄 Level ${currentLevel}</h2>
                <p>Collect every gift and save Christmas!</p>
            </div>

            <div class="timer-box">
                ⏱️ <span id="timer">${timeLeft}</span>s
            </div>

        </div>

        <div class="game-stats">

            <div>
                ⭐ Score:
                <b id="score">${score}</b>
            </div>

            <div>
                🎁 Gifts:
                <b>${giftsCollected}/${level.gifts.length}</b>
            </div>

        </div>

        <div class="gift-progress">

            <p>
                🎁 Gifts Collected:
                ${giftsCollected}/${level.gifts.length}
            </p>

            <div class="progress-track">

                <div class="progress-fill"
                     style="width: ${progress}%">
                </div>

            </div>

        </div>

        <div class="game-board">
            ${board}
        </div>

        <p class="game-instruction">
            Use Arrow Keys or W A S D to move Santa.
            Collect gifts and avoid snowmen!
        </p>

        <div class="mobile-controls">

            <button onclick="movePlayer(0,-1)">⬆️</button>

            <div>
                <button onclick="movePlayer(-1,0)">⬅️</button>
                <button onclick="movePlayer(0,1)">⬇️</button>
                <button onclick="movePlayer(1,0)">➡️</button>
            </div>

        </div>

        <button class="restart-btn" onclick="loadLevel()">
            ↻ Restart Level
        </button>

    `;
}


/* =================================
   PLAYER MOVEMENT
================================= */

function movePlayer(dx, dy) {

    if (!gameRunning) return;

    const newX = player.x + dx;
    const newY = player.y + dy;

    // Boundary check
    if (
        newX < 0 ||
        newY < 0 ||
        newX >= boardSize ||
        newY >= boardSize
    ) {
        return;
    }

    // Obstacle check
    const hitObstacle = obstaclePositions.some(
        obstacle =>
            obstacle[0] === newX &&
            obstacle[1] === newY
    );

   if (hitObstacle) {
    playSound(collisionSound);
    showMessage("☃️ Snowman blocking your way!");
    return;
}

    player.x = newX;
    player.y = newY;

    collectGift();

    if (gameRunning) {
        renderGame();
    }
}


/* =================================
   COLLECT GIFTS
================================= */

function collectGift() {
    
    const giftIndex = levels[currentLevel - 1].gifts.findIndex(
        gift => gift[0] === player.x && gift[1] === player.y
    );

    if (giftIndex !== -1 && !collected.includes(giftIndex)) {

        collected.push(giftIndex);

        giftsCollected++;
        score += 100;
        playSound(giftSound);

        showScorePopup();

        if (giftsCollected === levels[currentLevel - 1].gifts.length) {
            levelCompleted();
        }
    }
}


/* =================================
   SCORE POPUP
================================= */

function showScorePopup() {

    const popup = document.createElement("div");

    popup.className = "score-popup";
    popup.textContent = "+100 🎁";

    popup.style.left = "50%";
    popup.style.top = "45%";

    document.body.appendChild(popup);

    setTimeout(() => {
        popup.remove();
    }, 900);
}


/* =================================
   TIMER
================================= */

function startTimer() {

    clearInterval(timer);

    timer = setInterval(() => {

        if (!gameRunning) return;

        timeLeft--;

        const timerElement = document.getElementById("timer");

        if (timerElement) {
            timerElement.textContent = timeLeft;
        }

        if (timeLeft <= 0) {
            gameOver();
        }

    }, 1000);
}


/* =================================
   LEVEL COMPLETION
================================= */

function levelCompleted() {

    gameRunning = false;

    clearInterval(timer);

    score += timeLeft * 10;

    if (currentLevel < levels.length) {

        unlockedLevel = Math.max(
            unlockedLevel,
            currentLevel + 1
        );

        localStorage.setItem(
            "christmasUnlockedLevel",
            unlockedLevel
        );

        showLevelSelection(
            `🎉 Level ${currentLevel} Completed! Next level unlocked!`
        );

    } else {

        localStorage.setItem(
            "christmasUnlockedLevel",
            3
        );

        victoryScreen();
    }
}

/* =================================
   FINAL VICTORY
================================= */

function victoryScreen() {

    gameRunning = false;

    clearInterval(timer);
      playSound(victorySound);
    backgroundMusic.pause();
backgroundMusic.currentTime = 0;

    gameArea.innerHTML = `

        <div class="result-screen">

            <div class="result-icon">🎄</div>

            <h2>Christmas Magic Restored!</h2>

            <p>
                Congratulations! You completed all
                three Christmas missions.
            </p>

            <h3>🏆 Final Score: ${score}</h3>

            <p>You are the Christmas Hero!</p>

            <button class="play-btn" onclick="startGame()">
                PLAY AGAIN
            </button>

        </div>

    `;
}


/* =================================
   GAME OVER
================================= */

function gameOver() {

    gameRunning = false;

    clearInterval(timer);

    gameArea.innerHTML = `

        <div class="result-screen">

            <div class="result-icon">⏰</div>

            <h2>Time's Up!</h2>

            <p>Christmas still needs your help!</p>

            <h3>⭐ Score: ${score}</h3>

            <button class="play-btn" onclick="loadLevel()">
                TRY AGAIN
            </button>

        </div>

    `;
}


/* =================================
   KEYBOARD CONTROLS
================================= */

document.addEventListener("keydown", function(event) {

    const keys = {

        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],

        w: [0, -1],
        s: [0, 1],
        a: [-1, 0],
        d: [1, 0]

    };

    const movement =
        keys[event.key] ||
        keys[event.key.toLowerCase()];

    if (movement) {

        event.preventDefault();

        movePlayer(movement[0], movement[1]);

    }

});


/* =================================
   STORY NAVIGATION
================================= */

function showStory() {

    const story = document.getElementById("story");

    if (story) {

        story.scrollIntoView({
            behavior: "smooth"
        });

    }
}


/* =================================
   SOUND BUTTON
================================= */

const soundButton = document.getElementById("soundBtn");

if (soundButton) {
    soundButton.addEventListener("click", function() {

        soundEnabled = !soundEnabled;

        if (soundEnabled) {
            this.textContent = "🔊 Sound";
            startBackgroundMusic();
        } else {
            this.textContent = "🔇 Muted";
            backgroundMusic.pause();
            backgroundMusic.currentTime = 0;
        }

    });
}


/* =================================
   MESSAGE
================================= */

function showMessage(message) {

    const instruction =
        document.querySelector(".game-instruction");

    if (instruction) {

        instruction.textContent = message;

    }

}
/* =================================
   CHRISTMAS QUEST AUDIO
================================= */
const backgroundMusic = new Audio("./assets/background.mp3");
const giftSound = new Audio("./assets/collect.mp3");
const collisionSound = new Audio("./assets/collision.mp3");
const victorySound = new Audio("./assets/victory.mp3");

backgroundMusic.loop = true;
backgroundMusic.volume = 0.25;

giftSound.volume = 0.8;
collisionSound.volume = 0.7;
victorySound.volume = 0.8;

let soundEnabled = true;

function playSound(audio) {
    if (!soundEnabled) return;

    audio.currentTime = 0;
    audio.play().catch(() => {});
}

function startBackgroundMusic() {
    if (soundEnabled) {
        backgroundMusic.play().catch(() => {});
    }
}
<<<<<<< HEAD
=======
>>>>>>> 6fd8e956e7bfe6dd6f2ee7b54cae158aff203df4
>>>>>>> da3706aa72f84e2506e86536102375b413b50706

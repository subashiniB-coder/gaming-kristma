# 🎄 Christmas Quest – Save the Christmas Magic

A complete, polished browser Christmas adventure game built with HTML, CSS and JavaScript (Canvas 2D). It runs as a static site on GitHub Pages with no backend and no build step.

**Play here:** https://subashinib-coder.github.io/gaming-kristma/

## Story

A mysterious darkness has stolen the magical Christmas Star. Santa cannot deliver presents, the village has gone dark and snow monsters roam the streets. You are the Christmas Hero. Travel through three Christmas places, complete challenges, collect magical stars, rescue presents and restore the Christmas Star.

## Features

- **Start screen**: animated snowy night, Christmas village, glowing tree with lights, moon, falling snowflakes, Santa flying across the sky, glowing title and festive music.
- **Character selection**: Santa Claus, Christmas Elf, Snowman, Reindeer, Christmas Girl and Christmas Boy. Enter a Hero name for the local leaderboard.
- **Level 1 – The Lost Gift Adventure**: snowy village action platformer. Move, jump, collect 10 gifts, coins and 3 magical stars, avoid spikes, stomp snow monsters, and reach the glowing Christmas tree with at least 8 gifts. Timer, 3 lives, mobile buttons.
- **Level 2 – The Frozen Ice Puzzle**: three working puzzles:
  1. **Symbol Match** – memory card matching with limited moves and hints.
  2. **Crystal Order** – repeat the flashing crystal sequence for 3 rounds. Limited mistakes and replays.
  3. **Frozen Maze** – ice-slide maze with random mirroring, stars, hints and limited slides.
  Each solved puzzle gives a magical key. Collect 3 keys to open the castle door.
- **Level 3 – Save Santa and Restore Christmas**:
  1. **Workshop gift sorting** – pack gifts into the correct bins on a moving conveyor.
  2. **Shadow Monster boss battle** – collect energy orbs, collect stars, jump over shadow bolts and bats, and cast magic stars at the boss. The boss gets faster and stronger as its health drops.
- **HUD**: character, level, score, lives, countdown timer, gifts/keys, stars, progress bar, energy, pause, sound and music buttons.
- **Scoring**: gift +100, star +200, coin +50, puzzle +300, enemy +150, level +500, no life lost +250, beat the timer +200. Three-star rating per level. Scores cannot be counted twice.
- **Achievements (8)**: First Gift, Gift Collector, Star Hunter, Puzzle Master, Speed Runner, Santa's Hero, Christmas Legend, Perfect Christmas. Toast notifications with animation.
- **Local leaderboard**: name, character, total score, levels completed, time and rank. Stored in localStorage. Clearly marked as local only (not global).
- **Audio**: original synthesized Christmas music and sound effects using the Web Audio API. Separate music/SFX volume and mute toggles are saved. Audio starts only after the first tap or key press. Boss music changes for the final battle.
- **Settings**: music volume, sound volume, music on/off, sound on/off, fullscreen, difficulty (Easy/Normal/Hard), reset progress with confirmation, keyboard instructions.
- **Save system**: Hero name, character, unlocked level, completed levels, ratings, best scores, achievements, settings, run time and leaderboard are saved in localStorage. Corrupted saves are handled safely, and progress from the old game version is migrated.
- **Screens**: pause, level complete, game over, victory with fireworks, village lights, final score, star ratings and achievement summary.
- **Responsive**: works on desktop, laptop, tablet and mobile with on-screen touch controls and no horizontal scrolling.
- **Story mode**: animated story slides before the adventure and between levels.

## Controls

| Action | Desktop | Mobile |
|---|---|---|
| Move | Arrow keys or W A S D | ◀ ▶ buttons |
| Jump | Space, ↑ or W | JUMP button |
| Cast magic star (Level 3) | F or Enter | ATTACK button |
| Pack gift (Level 3) | Space (SORT) | SORT button |
| Slide on ice (Level 2 maze) | Arrow keys or W A S D | D-pad |
| Pause / resume | P or Esc | ⏸ button |
| Memory cards / crystals | Mouse click | Tap |

## Project Structure

```text
index.html          Main game (all screens)
game.html           Old URL, redirects to index.html
style.css           Base, start screen, sub screens, responsive menu styles
game.css            HUD, Level 2 puzzles, overlays, toasts, victory screen
js/
  data.js           Characters, levels, difficulty, scoring, achievements, story
  audio.js          Web Audio music + sound effects (no external files needed)
  save.js           Safe localStorage save system
  level1.js         Level 1 canvas platformer
  level2.js         Level 2 ice puzzles (DOM)
  level3.js         Level 3 workshop + boss battle (canvas)
  app.js            Screens, scoring, achievements, leaderboard, settings
background.mp3, collect.mp3, collision.mp3, victory.mp3   Original assets (kept)
```

## Run Locally

Just open `index.html` in a modern browser, or run a local server:

```bash
python -m http.server 8000
```

Then open http://127.0.0.1:8000/ in your browser.

## Deploy on GitHub Pages

1. Commit the files and push them to the `main` branch of the repository.
2. In GitHub, open **Settings → Pages**.
3. Set **Source** to *Deploy from a branch*, branch `main`, folder `/ (root)`.
4. Save. The game is served at `https://subashinib-coder.github.io/gaming-kristma/`.
5. All asset paths are relative, so the game works from the repository sub-path. No workflow or build step is needed.

## Developer

**SUBASHINI B**  
Information Technology Student  
Sri Krishna College of Engineering and Technology (SKCET)

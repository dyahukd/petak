# Petak

A pixel-art sudoku garden in pastel colours. *Petak* is Indonesian for both a square and a garden plot.

![Petak in play](preview.png)

## What it does

- **Four levels:** Basic, Medium, Hard and Expert.
- **A new puzzle every game.** Puzzles are generated in the browser, not picked from a list. The flowers and colours change too.
- **The number pad is a flower bed.** Each number has its own flower, which grows as you place it and blooms when all nine are in.
- **Hints that explain themselves.** The bunny says why a number belongs there before placing it.
- Notes, undo and redo, pause, best times, autosave, keyboard controls, and layouts for phone and desktop.

## How the puzzles are made

1. Fill an empty grid with a randomised backtracking search.
2. Remove numbers one or two at a time. After each removal, a solver checks that exactly one answer is left. If not, the numbers go back.
3. Solve the result the way a person would, and note the hardest technique it needed. If that doesn't match the chosen level, start again.

| Level | Starting numbers | Hardest technique needed |
| --- | --- | --- |
| Basic | about 40 to 44 | singles |
| Medium | about 31 to 35 | singles |
| Hard | up to 30 | locked numbers, pairs |
| Expert | up to 27 | triples, X-wing, XY-wing, swordfish |

Every puzzle can be solved by logic, without guessing.

## Run it

Open `index.html` in a browser. There is nothing to install or build.

Test the puzzle engine with Node:

```
node tests/sudoku.test.js
```

## Files

| File | What is in it |
| --- | --- |
| `js/sudoku.js` | Generator, solvers, grading and hints. Works without a browser. |
| `js/sprites.js` | All the pixel art, written as text |
| `js/scene.js` | The plain sky, clouds and hill |
| `js/sound.js` | Sound effects made with Web Audio |
| `js/game.js` | Game state, controls and drawing |
| `css/style.css` | Layout and styling |

Built with plain HTML, CSS and JavaScript. The fonts are Pixelify Sans and Silkscreen (for numbers), from Google Fonts.

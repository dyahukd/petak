// Run with: node tests/sudoku.test.js [puzzles per level]
const assert = require('assert');
const Sudoku = require('../js/sudoku.js');

const perLevel = Number(process.argv[2]) || 50;
const seen = new Set();

for (const [level, rule] of Object.entries(Sudoku.LEVELS)) {
  const times = [];
  const tricks = {};
  for (let n = 0; n < perLevel; n++) {
    const start = performance.now();
    const game = Sudoku.generate(level, Sudoku.randomSeed());
    times.push(performance.now() - start);

    // the answer is a legal grid
    for (const unit of Sudoku.UNITS) {
      assert.strictEqual(new Set(unit.map(i => game.solution[i])).size, 9, 'every unit holds 1 to 9');
    }
    // the clues belong to that answer, and to no other
    game.puzzle.forEach((v, i) => assert(!v || v === game.solution[i]));
    assert(Sudoku.isUnique(game.puzzle), 'exactly one answer');
    assert.deepStrictEqual(Sudoku.solve(game.puzzle), game.solution);

    // logic alone reaches the answer, at the right difficulty
    const result = Sudoku.grade(game.puzzle);
    assert(result.solved, 'no guessing needed');
    assert.strictEqual(result.tier, rule.tier);
    assert.deepStrictEqual(result.grid, game.solution);
    assert(game.clues >= rule.clues[0] - 1 && game.clues <= rule.clues[1]);

    // following the hints from start to finish solves it
    if (n < 5) {
      const g = game.puzzle.slice();
      for (let h; g.includes(0); g[h.cell] = h.digit) {
        h = Sudoku.hint(g);
        assert.strictEqual(h.digit, game.solution[h.cell], 'hints are right');
      }
    }

    // never the same puzzle twice
    const key = game.puzzle.join('');
    assert(!seen.has(key), 'no repeats');
    seen.add(key);
    game.used.forEach(t => (tricks[t] = (tricks[t] || 0) + 1));
  }
  times.sort((a, b) => a - b);
  const at = p => times[Math.min(times.length - 1, Math.floor(times.length * p))].toFixed(0);
  console.log(`${level.padEnd(7)} ${perLevel} ok | half under ${at(0.5)} ms, 95% under ${at(0.95)} ms, slowest ${at(1)} ms`, tricks);
}

const again = Sudoku.generate('hard', 12345);
assert.deepStrictEqual(again, Sudoku.generate('hard', 12345), 'one seed, one puzzle');
console.log(`${seen.size} puzzles, all different, all with one answer`);

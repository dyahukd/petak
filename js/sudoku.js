/*
 * Sudoku engine: makes, solves and grades puzzles. No DOM in here.
 *
 * A grid is an array of 81 numbers, 0 for an empty square.
 * Candidates are bitmasks: bit 0 stands for 1, bit 8 for 9.
 */
const Sudoku = (() => {
  const ALL = 0b111111111;

  // ---------- lookup tables ----------
  const ROW = [], COL = [], BOX = [];
  for (let i = 0; i < 81; i++) {
    ROW[i] = Math.floor(i / 9);
    COL[i] = i % 9;
    BOX[i] = Math.floor(ROW[i] / 3) * 3 + Math.floor(COL[i] / 3);
  }
  // UNITS: 0-8 are rows, 9-17 columns, 18-26 boxes
  const UNITS = Array.from({ length: 27 }, () => []);
  for (let i = 0; i < 81; i++) {
    UNITS[ROW[i]].push(i);
    UNITS[9 + COL[i]].push(i);
    UNITS[18 + BOX[i]].push(i);
  }
  const PEERS = Array.from({ length: 81 }, (_, i) =>
    [...new Set([...UNITS[ROW[i]], ...UNITS[9 + COL[i]], ...UNITS[18 + BOX[i]]])].filter(j => j !== i));

  const COUNT = new Uint8Array(512);
  for (let m = 1; m < 512; m++) COUNT[m] = COUNT[m >> 1] + (m & 1);
  const digitsOf = mask => {
    const out = [];
    for (let d = 1; d <= 9; d++) if (mask & (1 << (d - 1))) out.push(d);
    return out;
  };

  // ---------- randomness ----------
  // A small seeded generator (mulberry32), so one seed always gives one garden.
  function makeRng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ---------- brute-force solver ----------
  // Always branches on the square with the fewest options left.
  // Stops once `limit` solutions are found, so limit 2 answers "is it unique?".
  function search(grid, limit, rng) {
    const g = grid.slice();
    const rows = new Array(9).fill(0), cols = new Array(9).fill(0), boxes = new Array(9).fill(0);
    for (let i = 0; i < 81; i++) {
      if (!g[i]) continue;
      const bit = 1 << (g[i] - 1);
      if ((rows[ROW[i]] | cols[COL[i]] | boxes[BOX[i]]) & bit) return { count: 0, solution: null };
      rows[ROW[i]] |= bit; cols[COL[i]] |= bit; boxes[BOX[i]] |= bit;
    }
    let count = 0, solution = null;
    (function step() {
      let best = -1, bestMask = 0, bestCount = 10;
      for (let i = 0; i < 81; i++) {
        if (g[i]) continue;
        const mask = ALL & ~(rows[ROW[i]] | cols[COL[i]] | boxes[BOX[i]]);
        const n = COUNT[mask];
        if (n < bestCount) {
          best = i; bestMask = mask; bestCount = n;
          if (n <= 1) break;
        }
      }
      if (best < 0) {
        count++;
        if (!solution) solution = g.slice();
        return;
      }
      const options = rng ? shuffle(digitsOf(bestMask), rng) : digitsOf(bestMask);
      for (const d of options) {
        const bit = 1 << (d - 1);
        g[best] = d;
        rows[ROW[best]] |= bit; cols[COL[best]] |= bit; boxes[BOX[best]] |= bit;
        step();
        g[best] = 0;
        rows[ROW[best]] &= ~bit; cols[COL[best]] &= ~bit; boxes[BOX[best]] &= ~bit;
        if (count >= limit) return;
      }
    })();
    return { count, solution };
  }
  const solve = grid => search(grid, 1).solution;
  const isUnique = grid => search(grid, 2).count === 1;

  // ---------- solving the way a person does ----------
  function candidatesOf(grid) {
    return grid.map((v, i) => {
      if (v) return 0;
      let mask = ALL;
      for (const p of PEERS[i]) if (grid[p]) mask &= ~(1 << (grid[p] - 1));
      return mask;
    });
  }

  function combos(list, k, visit, start = 0, picked = []) {
    if (picked.length === k) return visit(picked);
    for (let i = start; i <= list.length - (k - picked.length); i++) {
      if (combos(list, k, visit, i + 1, [...picked, list[i]])) return true;
    }
    return false;
  }

  function drop(cand, cells, mask) {
    let changed = false;
    for (const i of cells) if (cand[i] & mask) { cand[i] &= ~mask; changed = true; }
    return changed;
  }

  function findSingle(cand) {
    // boxes first: that is where people look first
    for (const u of [18, 19, 20, 21, 22, 23, 24, 25, 26, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]) {
      for (let d = 1; d <= 9; d++) {
        const spots = UNITS[u].filter(i => cand[i] & (1 << (d - 1)));
        if (spots.length === 1) return { cell: spots[0], digit: d, kind: 'only-place', unit: u };
      }
    }
    for (let i = 0; i < 81; i++) {
      if (COUNT[cand[i]] === 1) return { cell: i, digit: digitsOf(cand[i])[0], kind: 'only-number', unit: -1 };
    }
    return null;
  }

  // A digit stuck on one line inside a box (or in one box inside a line).
  function lockedNumbers(cand) {
    for (let d = 0; d < 9; d++) {
      const bit = 1 << d;
      for (let u = 0; u < 27; u++) {
        const spots = UNITS[u].filter(i => cand[i] & bit);
        if (spots.length < 2 || spots.length > 3) continue;
        const others = u >= 18
          ? [[ROW, 0], [COL, 9]]
          : [[BOX, 18]];
        for (const [table, offset] of others) {
          const line = table[spots[0]];
          if (!spots.every(i => table[i] === line)) continue;
          if (drop(cand, UNITS[offset + line].filter(i => !spots.includes(i)), bit)) return true;
        }
      }
    }
    return false;
  }

  // k squares in a unit that share exactly k numbers.
  function nakedSet(cand, k) {
    for (const unit of UNITS) {
      const cells = unit.filter(i => COUNT[cand[i]] >= 2 && COUNT[cand[i]] <= k);
      if (combos(cells, k, set => {
        const mask = set.reduce((m, i) => m | cand[i], 0);
        return COUNT[mask] === k && drop(cand, unit.filter(i => !set.includes(i)), mask);
      })) return true;
    }
    return false;
  }

  // k numbers in a unit that only fit in the same k squares.
  function hiddenSet(cand, k) {
    for (const unit of UNITS) {
      const digits = [];
      for (let d = 0; d < 9; d++) {
        const n = unit.filter(i => cand[i] & (1 << d)).length;
        if (n >= 2 && n <= k) digits.push(d);
      }
      if (combos(digits, k, set => {
        const mask = set.reduce((m, d) => m | (1 << d), 0);
        const cells = unit.filter(i => cand[i] & mask);
        return cells.length === k && drop(cand, cells, ALL & ~mask);
      })) return true;
    }
    return false;
  }

  // X-wing (k = 2) and swordfish (k = 3).
  function fish(cand, k) {
    for (let d = 0; d < 9; d++) {
      const bit = 1 << d;
      for (const [base, cover, table] of [[0, 9, COL], [9, 0, ROW]]) {
        const lines = [];
        for (let n = 0; n < 9; n++) {
          const spots = UNITS[base + n].filter(i => cand[i] & bit);
          if (spots.length >= 2 && spots.length <= k) lines.push(spots);
        }
        if (combos(lines, k, set => {
          const own = set.flat();
          const across = [...new Set(own.map(i => table[i]))];
          if (across.length !== k) return false;
          return drop(cand, across.flatMap(n => UNITS[cover + n]).filter(i => !own.includes(i)), bit);
        })) return true;
      }
    }
    return false;
  }

  // Three two-number squares: a pivot (xy) that sees two wings (xz, yz).
  function xyWing(cand) {
    const pairs = [];
    for (let i = 0; i < 81; i++) if (COUNT[cand[i]] === 2) pairs.push(i);
    for (const pivot of pairs) {
      const wings = pairs.filter(i => PEERS[pivot].includes(i) && COUNT[cand[i] & cand[pivot]] === 1);
      if (combos(wings, 2, ([a, b]) => {
        const z = cand[a] & cand[b];
        if (COUNT[z] !== 1 || (z & cand[pivot]) || (cand[a] | cand[b] | cand[pivot]) !== (cand[pivot] | z)) return false;
        if ((cand[a] & cand[pivot]) === (cand[b] & cand[pivot])) return false;
        return drop(cand, PEERS[a].filter(i => PEERS[b].includes(i) && i !== pivot), z);
      })) return true;
    }
    return false;
  }

  // Ordered from easiest to hardest. Tier decides which level a puzzle suits.
  const TECHNIQUES = [
    { name: 'a locked number', tier: 2, run: lockedNumbers },
    { name: 'a naked pair', tier: 2, run: c => nakedSet(c, 2) },
    { name: 'a hidden pair', tier: 2, run: c => hiddenSet(c, 2) },
    { name: 'a naked triple', tier: 3, run: c => nakedSet(c, 3) },
    { name: 'a hidden triple', tier: 3, run: c => hiddenSet(c, 3) },
    { name: 'an X-wing', tier: 3, run: c => fish(c, 2) },
    { name: 'an XY-wing', tier: 3, run: xyWing },
    { name: 'a swordfish', tier: 3, run: c => fish(c, 3) },
  ];

  function narrow(cand, maxTier = 3) {
    for (const t of TECHNIQUES) if (t.tier <= maxTier && t.run(cand)) return t;
    return null;
  }

  // Solves by logic alone. Tier 1: singles only. Tier 4: logic here is not enough.
  function grade(grid, maxTier = 3) {
    const g = grid.slice(), cand = candidatesOf(g);
    let left = g.filter(v => !v).length, tier = 1;
    const used = new Set();
    while (left) {
      const s = findSingle(cand);
      if (s) {
        g[s.cell] = s.digit;
        cand[s.cell] = 0;
        drop(cand, PEERS[s.cell], 1 << (s.digit - 1));
        left--;
        continue;
      }
      const t = narrow(cand, maxTier);
      if (!t) return { solved: false, tier: maxTier + 1, used };
      tier = Math.max(tier, t.tier);
      used.add(t.name);
    }
    return { solved: true, tier, used, grid: g };
  }

  // The next number a person could work out, and the trick it takes to see it.
  function hint(grid) {
    const cand = candidatesOf(grid);
    let via = null;
    for (;;) {
      const s = findSingle(cand);
      if (s) return { ...s, via: via && via.name };
      const t = narrow(cand);
      if (!t) return null;
      if (!via || t.tier >= via.tier) via = t;
    }
  }

  // ---------- making puzzles ----------
  const LEVELS = {
    basic: { clues: [40, 44], tier: 1 },
    medium: { clues: [31, 35], tier: 1 },
    hard: { clues: [25, 30], tier: 2 },
    expert: { clues: [22, 27], tier: 3 },
  };

  // How emptied squares are paired up, so the starting pattern varies too.
  const PATTERNS = [
    i => i,                                       // scattered
    i => 80 - i,                                  // half turn
    i => ROW[i] * 9 + (8 - COL[i]),               // left-right mirror
    i => COL[i] * 9 + ROW[i],                     // diagonal mirror
  ];

  function dig(solution, target, rng) {
    const g = solution.slice();
    let clues = 81;
    const pattern = PATTERNS[Math.floor(rng() * PATTERNS.length)];
    const order = shuffle([...Array(81).keys()], rng);
    // first pass keeps the pattern, second pass takes single squares if more must go
    for (const pair of [pattern, i => i]) {
      for (const i of order) {
        if (clues <= target) return g;
        const j = pair(i);
        if (!g[i] || !g[j]) continue;
        const a = g[i], b = g[j];
        g[i] = 0; g[j] = 0;
        if (isUnique(g)) clues -= i === j ? 1 : 2;
        else { g[i] = a; g[j] = b; }
      }
    }
    return g;
  }

  function generate(level, seed) {
    const { clues: [low, high], tier } = LEVELS[level];
    const rng = makeRng(seed);
    for (let attempt = 1; ; attempt++) {
      const solution = search(new Array(81).fill(0), 1, rng).solution;
      const target = low + Math.floor(rng() * (high - low + 1));
      const puzzle = dig(solution, target, rng);
      const clues = puzzle.filter(Boolean).length;
      if (clues > high) continue;
      const result = grade(puzzle, tier);
      if (result.solved && result.tier === tier) {
        return { level, seed, puzzle, solution, clues, attempt, used: [...result.used] };
      }
    }
  }

  function randomSeed() {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      return crypto.getRandomValues(new Uint32Array(1))[0];
    }
    return Math.floor(Math.random() * 4294967296);
  }

  return { ROW, COL, BOX, UNITS, PEERS, LEVELS, makeRng, shuffle, solve, isUnique, grade, hint, generate, randomSeed };
})();

if (typeof module !== 'undefined') module.exports = Sudoku;

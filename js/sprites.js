/*
 * Every picture in the game, drawn as text. One character is one pixel,
 * and the palette next to it says which colour that character stands for.
 */
const Sprites = (() => {
  const INK = '#5a3357';
  const LEAF = '#7cc48d', LEAF_DARK = '#57a273';

  // ---------- numbers ----------
  const DIGITS = {
    1: ['..##..', '.###..', '..##..', '..##..', '..##..', '..##..', '.####.'],
    2: ['.####.', '##..##', '....##', '..###.', '.##...', '##....', '######'],
    3: ['.####.', '##..##', '....##', '..###.', '....##', '##..##', '.####.'],
    4: ['...##.', '..###.', '.####.', '##.##.', '######', '...##.', '...##.'],
    5: ['######', '##....', '#####.', '....##', '....##', '##..##', '.####.'],
    6: ['.####.', '##....', '##....', '#####.', '##..##', '##..##', '.####.'],
    7: ['######', '....##', '...##.', '..##..', '..##..', '..##..', '..##..'],
    8: ['.####.', '##..##', '##..##', '.####.', '##..##', '##..##', '.####.'],
    9: ['.####.', '##..##', '##..##', '.#####', '....##', '....##', '.####.'],
  };
  const SMALL = {
    1: ['.#.', '##.', '.#.', '.#.', '###'],
    2: ['##.', '..#', '.#.', '#..', '###'],
    3: ['##.', '..#', '.#.', '..#', '##.'],
    4: ['#.#', '#.#', '###', '..#', '..#'],
    5: ['###', '#..', '##.', '..#', '##.'],
    6: ['.##', '#..', '###', '#.#', '###'],
    7: ['###', '..#', '.#.', '.#.', '.#.'],
    8: ['###', '#.#', '###', '#.#', '###'],
    9: ['###', '#.#', '###', '..#', '##.'],
    x: ['...', '#.#', '.#.', '#.#', '...'],
  };

  // ---------- button icons ----------
  const ICONS = {
    undo: ['...#.....', '..##.....', '.######..', '..##...#.', '...#...#.', '.......#.', '......##.', '..####...', '.........'],
    redo: ['.....#...', '.....##..', '..######.', '.#...##..', '.#...#...', '.#.......', '.##......', '...####..', '.........'],
    erase: ['.....##..', '....####.', '...######', '..#.#####', '.#...###.', '#.....#..', '#....#...', '.#..#....', '..##.....'],
    notes: ['......##.', '.....####', '....#.###', '...#...#.', '..#...#..', '.#...#...', '.##.#....', '.###.....', '.........'],
    hint: ['..#####..', '.#.....#.', '.#.#.#.#.', '.#..#..#.', '..#.#.#..', '...###...', '.........', '...###...', '....#....'],
    soundOn: ['....#....', '...##..#.', '####.#..#', '####..#.#', '####..#.#', '####.#..#', '...##..#.', '....#....', '.........'],
    soundOff: ['....#....', '...##....', '####.....', '####.#.#.', '####..#..', '####.#.#.', '...##....', '....#....', '.........'],
    pause: ['.........', '.###.###.', '.###.###.', '.###.###.', '.###.###.', '.###.###.', '.###.###.', '.###.###.', '.........'],
    home: ['....#....', '...###...', '..#####..', '.#######.', '#########', '.##...##.', '.##.#.##.', '.##.#.##.', '.........'],
    check: ['.........', '.......##', '......##.', '.....##..', '##..##...', '.####....', '..##.....', '.........', '.........'],
  };

  const pathOf = rows => rows.map((row, y) =>
    [...row.matchAll(/#+/g)].map(m => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`).join('')).join('');
  const svg = (rows, cls = '') =>
    `<svg class="${cls}" viewBox="0 0 ${rows[0].length} ${rows.length}" aria-hidden="true"><path d="${pathOf(rows)}"/></svg>`;

  // ---------- flowers ----------
  // a light petal, b petal, c shaded petal, y centre, Y centre shade, g leaf
  const FLOWERS = [
    { name: 'daisies', head: ['..a.a.a..', '.aaabaaa.', '..ayyya..', '.aayyYaa.', '..byYYb..', '.aaabaaa.', '..b.a.b..'],
      looks: [{ a: '#ffffff', b: '#e6def5', y: '#ffd76b', Y: '#f2b44b' }, { a: '#ffd3e2', b: '#f5a9c4', y: '#ffe08a', Y: '#f2b44b' }] },
    { name: 'tulips', head: ['b..b..b', 'bb.b.bc', 'babbbbc', 'babbbcc', 'babbbcc', '.bbbcc.', '..bcc..'],
      looks: [{ a: '#ffd0da', b: '#ff9db3', c: '#e97592' }, { a: '#fff0b8', b: '#ffd76b', c: '#efb24a' }, { a: '#ecdcff', b: '#c9a8f0', c: '#a583d6' }] },
    { name: 'sunflowers', head: ['...b.b...', '.bbbbbbb.', '.bbyyybb.', 'bbyyYyybb', '.byYyYyc.', 'bbyyYyycc', '.bbyyycc.', '.bbbbccc.', '...b.c...'],
      looks: [{ b: '#ffd965', c: '#f2b13f', y: '#a86a55', Y: '#7e4a47' }] },
    { name: 'roses', head: ['..bbb..', '.bbccb.', 'bbcaacb', 'bcabbcc', 'bbcbccc', '.bbccc.', '..ccc..'],
      looks: [{ a: '#ffe1e6', b: '#ff9fae', c: '#e9708b' }, { a: '#ffffff', b: '#ffe3d6', c: '#f7b9a4' }] },
    { name: 'lavender', head: ['..b..', '.bab.', 'bbcbb', '.bab.', 'bbcbb', '.bab.', 'bbcbb', '.bcb.', '..c..'],
      looks: [{ a: '#e2d3ff', b: '#bda2ec', c: '#9478cf' }] },
    { name: 'poppies', head: ['.bbb.bbb.', 'baabbbbbc', 'babbbbbbc', 'bbbYYYbcc', '.bbYYYcc.', '..bbccc..'],
      looks: [{ a: '#ffc9b8', b: '#ff9076', c: '#e76a5b', Y: '#ffe08a' }] },
    { name: 'bellflowers', head: ['b.b.b.b', 'bbbbbbc', '.babbc.', '.babbc.', '.babbc.', '..bbc..', '..bcc..'],
      looks: [{ a: '#d3e9ff', b: '#98c6f4', c: '#6fa2dd' }] },
    { name: 'hydrangeas', head: ['..babab..', '.abbcbab.', 'babbabcba', 'bcbabbabc', 'abbabcbbb', '.babbabc.', '..cbabc..'],
      looks: [{ a: '#e3efff', b: '#a9c8f5', c: '#83a4e2' }, { a: '#ffe3f1', b: '#f6b0d2', c: '#dd8ab6' }] },
    { name: 'pansies', head: ['.cc.cc.', 'ccccccc', 'bbcccbb', 'bbbybbb', 'abbYbba', '.abbba.', '..aba..'],
      looks: [{ a: '#fff3c4', b: '#ffdf86', c: '#a583d6', y: '#ffffff', Y: '#e58a4c' }, { a: '#ffe1ee', b: '#ffb7d2', c: '#d9668f', y: '#fff3c4', Y: '#f2b44b' }] },
    { name: 'cosmos', head: ['..bb.bb..', '.babbbab.', '.bbbbbbb.', 'bbbyyybbb', 'babyyYbab', '.bbYYYbb.', '..babab..', '..bb.bb..'],
      looks: [{ a: '#ffd9ec', b: '#f49ac4', y: '#ffe08a', Y: '#f2b44b' }, { a: '#fff', b: '#ffcfb3', y: '#ffd76b', Y: '#ea9a5e' }] },
    { name: 'strawberries', head: ['..ggg..', '.bgggb.', 'bbbgbbc', 'babbbac', 'bbbabbc', '.babbc.', '..bbc..', '...c...'],
      looks: [{ a: '#fff0b8', b: '#ff8c9d', c: '#e2647f', g: LEAF_DARK }] },
    { name: 'heart blooms', head: ['.bb.bb.', 'babbbbc', 'babbbbc', '.bbbbc.', '..bbc..', '...c...'],
      looks: [{ a: '#ffe3ea', b: '#ff9dbb', c: '#e4729a' }, { a: '#e2fbf2', b: '#9fe0cb', c: '#6cbfa8' }] },
    { name: 'star lilies', head: ['....b....', '...bab...', 'bb.bab.bb', '.babybab.', '..byYyb..', '..babab..', '.bbb.bbb.', '.b.....b.'],
      looks: [{ a: '#fff', b: '#ffc2a1', y: '#ffe08a', Y: '#e58a4c' }, { a: '#fff', b: '#c5b2f2', y: '#ffe08a', Y: '#f2b44b' }] },
  ];

  // ---------- canvas helpers ----------
  function put(ctx, rows, pal, x, y) {
    rows.forEach((row, dy) => [...row].forEach((ch, dx) => {
      if (!pal[ch]) return;
      ctx.fillStyle = pal[ch];
      ctx.fillRect(x + dx, y + dy, 1, 1);
    }));
  }
  function dot(ctx, colour, x, y, w = 1, h = 1) {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, h);
  }
  // Traces a dark line around whatever has been drawn so far.
  function outline(ctx, colour = INK) {
    const { width: w, height: h } = ctx.canvas;
    const data = ctx.getImageData(0, 0, w, h).data;
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 0;
    ctx.fillStyle = colour;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) ctx.fillRect(x, y, 1, 1);
    }
  }
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  const PLANT_W = 11, PLANT_H = 19;
  // stage 0 to 9: how many of this number are on the board.
  // (x, y) is the foot of the stem.
  function growPlant(ctx, plant, stage, x, y) {
    const { head } = FLOWERS[plant.kind];
    const pal = { ...FLOWERS[plant.kind].looks[plant.look] };
    if (stage <= 0) return;
    const tall = Math.min(stage, 8);
    dot(ctx, LEAF_DARK, x, y - tall, 1, tall);
    if (stage < 4) {
      dot(ctx, LEAF, x - 1, y - tall - 1);
      dot(ctx, LEAF, x + 1, y - tall - 1);
      if (stage > 1) { dot(ctx, LEAF, x - 2, y - tall - 1); dot(ctx, LEAF, x + 2, y - tall - 1); }
      return;
    }
    dot(ctx, LEAF, x - 2, y - 3, 2); dot(ctx, LEAF, x - 3, y - 4, 2);
    dot(ctx, LEAF, x + 1, y - 2, 2); dot(ctx, LEAF, x + 2, y - 3, 2);
    if (stage < 7) {
      dot(ctx, LEAF, x - 1, y - tall - 2, 3, 2);
      dot(ctx, stage > 5 ? pal.b : LEAF, x, y - tall - 3);
    } else if (stage < 9) {
      dot(ctx, LEAF_DARK, x - 1, y - tall, 3);
      dot(ctx, pal.b, x - 1, y - tall - 3, 3, 3);
      dot(ctx, pal.a || pal.b, x - 1, y - tall - 3, 1, 2);
      if (stage === 8) dot(ctx, pal.c || pal.b, x, y - tall - 4);
    } else {
      const w = head[0].length;
      put(ctx, head, pal, x - (w - 1) / 2, y - tall - head.length + 2);
    }
  }
  function plantOn(c, plant, stage) {
    c.width = PLANT_W; c.height = PLANT_H;
    const ctx = c.getContext('2d');
    growPlant(ctx, plant, stage, 5, PLANT_H);
    outline(ctx);
    return c;
  }
  // Nine different flowers in random order and colours.
  function pickPlants(rng, howMany = 9) {
    return Sudoku.shuffle([...FLOWERS.keys()], rng).slice(0, howMany)
      .map(kind => ({ kind, look: Math.floor(rng() * FLOWERS[kind].looks.length) }));
  }

  // ---------- the bunny ----------
  const BUNNY_PAL = { o: INK, e: INK, w: '#fffdfb', s: '#f3e1ea', p: '#ffc2d0', n: '#f08ba5', r: '#f2879c' };
  const BUNNY = [
    '...ooo....ooo...',
    '..owwwo..owwwo..',
    '..owpwo..owpwo..',
    '..owpwo..owpwo..',
    '..owpwo..owpwo..',
    '..owpwoooowpwo..',
    '.owwwwwwwwwwwwo.',
    'owwwwwwwwwwwwwwo',
    'owwwewwwwwwewwwo',
    'owwwewwwwwwewwwo',
    'owppwwwnnwwwppwo',
    'owwwwwwoowwwwwwo',
    '.oswwwwwwwwwwso.',
    '.owwossssssowwo.',
    '.oooooooooooooo.',
  ];
  const FACES = {
    calm: {},
    blink: { 8: 'owwwwwwwwwwwwwwo', 9: 'owwooowwwwooowwo' },
    happy: { 9: 'owwewewwwwewewwo', 11: 'owwwwwoooowwwwwo', 12: '.oswwworrowwwso.', 13: '.owwossoossowwo.' },
    oops: { 11: 'owwwwwwoowwwwwwo', 12: '.oswwwowwowwwso.' },
    asleep: { 8: 'owwwwwwwwwwwwwwo', 9: 'owwooowwwwooowwo' },
  };
  function bunnyOn(c, mood = 'calm') {
    c.width = 16; c.height = BUNNY.length;
    put(c.getContext('2d'), BUNNY.map((row, i) => FACES[mood][i] || row), BUNNY_PAL, 0, 0);
    return c;
  }

  // ---------- the title ----------
  const LETTERS = {
    P: ['#######.', '########', '###..###', '###..###', '###..###', '########', '#######.', '###.....', '###.....', '###.....', '###.....'],
    E: ['########', '########', '###.....', '###.....', '#######.', '#######.', '###.....', '###.....', '###.....', '########', '########'],
    T: ['#########', '#########', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...'],
    A: ['.######.', '########', '###..###', '###..###', '###..###', '########', '########', '###..###', '###..###', '###..###', '###..###'],
    K: ['###..###', '###..###', '###.###.', '######..', '#####...', '#####...', '######..', '###.###.', '###..###', '###..###', '###..###'],
  };
  function logoOn(c, word = 'PETAK') {
    const gap = 2;
    const width = [...word].reduce((w, ch) => w + LETTERS[ch][0].length + gap, -gap);
    c.width = width + 2; c.height = 11 + 3;
    const ctx = c.getContext('2d');
    // a second copy one pixel lower gives the letters their thickness
    for (const [dy, colours] of [[1, null], [0, ['#fffdf5', '#ffd3de', '#ffb3c6']]]) {
      let x = 1;
      for (const ch of word) {
        LETTERS[ch].forEach((row, y) => [...row].forEach((p, dx) => {
          if (p !== '#') return;
          const colour = colours
            ? y < 5 ? colours[0] : y === 5 ? ((x + dx) % 2 ? colours[0] : colours[1]) : y < 9 ? colours[1] : y === 9 ? ((x + dx) % 2 ? colours[1] : colours[2]) : colours[2]
            : '#e2708f';
          dot(ctx, colour, x + dx, 1 + y + dy);
        }));
        x += LETTERS[ch][0].length + gap;
      }
    }
    outline(ctx);
    return c;
  }

  return {
    INK, FLOWERS, PLANT_W, PLANT_H,
    digit: d => svg(DIGITS[d], 'digit'),
    small: d => svg(SMALL[d]),
    icon: name => svg(ICONS[name], 'icon'),
    canvas, dot, put, growPlant, plantOn, pickPlants, bunnyOn, logoOn,
  };
})();

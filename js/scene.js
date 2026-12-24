/*
 * The view behind the board: a plain sky, two pale clouds and one hill.
 * Painted on a tiny canvas (one canvas pixel per art pixel), then scaled up.
 */
const Scene = (() => {
  const SKIES = [
    { name: 'morning', sky: '#dcf0f9', cloud: '#eef8fc', hill: '#cfe9d3' },
    { name: 'blossom', sky: '#ffe6eb', cloud: '#fff3f5', hill: '#f9cfda' },
    { name: 'dusk', sky: '#ece5fa', cloud: '#f6f2fd', hill: '#d6cbf0' },
    { name: 'mint', sky: '#def4ea', cloud: '#eefaf4', hill: '#bfe5d2' },
  ];

  function paint(c, { sky, seed, px }) {
    const w = Math.ceil(innerWidth / px), h = Math.ceil(innerHeight / px);
    c.width = w; c.height = h;
    const ctx = c.getContext('2d'), t = SKIES[sky];
    const shift = Sudoku.makeRng(seed)() * 6;
    Sprites.dot(ctx, t.sky, 0, 0, w, h);
    for (let x = 0; x < w; x++) {
      const y = Math.round(h * 0.8 + Math.sin(x / (w / 5) + shift) * h * 0.025);
      Sprites.dot(ctx, t.hill, x, y, 1, h - y);
    }
  }

  function cloudOn(c, sky, size) {
    const w = 24 + size * 8;
    c.width = w; c.height = 9;
    const ctx = c.getContext('2d'), colour = SKIES[sky].cloud;
    Sprites.dot(ctx, colour, 0, 6, w, 3);
    Sprites.dot(ctx, colour, 3, 3, w - 9, 3);
    Sprites.dot(ctx, colour, 8, 0, w - 19, 3);
  }

  return { SKIES, paint, cloudOn };
})();

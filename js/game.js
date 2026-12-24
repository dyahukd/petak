/* The game itself: what is on the board, what the player does, what the screen shows. */
{
  const $ = id => document.getElementById(id);
  const body = document.body;
  const { ROW, COL, BOX, UNITS, PEERS } = Sudoku;

  const LEVELS = {
    basic: { name: 'Basic', about: 'Lots of clues', stage: 2 },
    medium: { name: 'Medium', about: 'Fewer clues', stage: 5 },
    hard: { name: 'Hard', about: 'Needs pairs', stage: 8 },
    expert: { name: 'Expert', about: 'Needs X-wings', stage: 9 },
  };

  // ---------- storage (the game still runs where it is blocked) ----------
  const store = {
    get(key, fallback) {
      try { return JSON.parse(localStorage.getItem('petak.' + key)) ?? fallback; } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem('petak.' + key, JSON.stringify(value)); } catch { /* private mode */ }
    },
  };
  const prefs = { sound: true, showWrong: true, ...store.get('prefs', {}) };
  const best = store.get('best', {});

  // ---------- state ----------
  let game = null;        // the puzzle being played, saved after every move
  let past = [], future = [];
  let selected = 40;
  let notesOn = false;
  let paused = false;
  let tip = null;         // a hint shown but not placed yet
  let lastTick = 0;
  let px = 3;

  function newGame(level) {
    const seed = Sudoku.randomSeed();
    const { puzzle, solution } = Sudoku.generate(level, seed);
    const rng = Sudoku.makeRng(seed ^ 0xf10e3);
    game = {
      level, seed, puzzle, solution,
      values: puzzle.slice(),
      notes: new Array(81).fill(0),
      plants: Sprites.pickPlants(rng),
      sky: Math.floor(rng() * Scene.SKIES.length),
      ms: 0, mistakes: 0, hints: 0, done: false,
    };
    past = []; future = [];
    openGame();
    say(`${LEVELS[level].name} it is. Pick a square, then a flower.`);
  }

  function openGame() {
    body.dataset.view = 'play';
    paused = false; tip = null;
    setNotes(false);
    selected = game.values.indexOf(0);
    if (selected < 0) selected = 40;
    $('levelName').textContent = LEVELS[game.level].name;
    $('pauseCover').hidden = true;
    lastTick = performance.now();
    layout();
    drawPlants();
    draw();
    save();
    cells[selected].focus({ preventScroll: true });
  }

  function save() {
    store.set('save', game && !game.done ? game : null);
    try { sessionStorage.setItem('petak.view', body.dataset.view); } catch { /* fine */ }
  }

  // ---------- rules ----------
  const isGiven = i => game.puzzle[i] !== 0;
  const clashes = i => game.values[i] && PEERS[i].some(p => game.values[p] === game.values[i]);
  const isWrong = i => game.values[i] && !isGiven(i) &&
    (prefs.showWrong ? game.values[i] !== game.solution[i] : clashes(i));
  const countOf = d => game.values.filter(v => v === d).length;
  const unitIsFull = u => UNITS[u].every(i => game.values[i]) && new Set(UNITS[u].map(i => game.values[i])).size === 9;

  // ---------- moves ----------
  const snapshot = () => ({ values: game.values.slice(), notes: game.notes.slice(), selected });

  function change(edit) {
    const before = snapshot();
    edit();
    tip = null;
    past.push(before);
    if (past.length > 300) past.shift();
    future = [];
    save();
  }

  function step(from, to) {
    if (!from.length || locked()) return;
    to.push(snapshot());
    const s = from.pop();
    game.values = s.values; game.notes = s.notes; selected = s.selected;
    tip = null;
    Sound.erase();
    draw(); save();
  }

  const locked = () => !game || game.done || paused || body.dataset.view !== 'play';

  function enter(d) {
    if (locked()) return;
    const i = selected;
    // on a printed number, a flower just shows where its number already is
    if (isGiven(i) || (game.values[i] === d && !notesOn)) {
      const at = game.values.findIndex((v, j) => v === d && j > i);
      const next = at >= 0 ? at : game.values.indexOf(d);
      if (isGiven(i) && next >= 0) select(next);
      return;
    }
    if (notesOn) {
      if (game.values[i]) return say('Erase the number first, then add notes.');
      change(() => { game.notes[i] ^= 1 << (d - 1); });
      Sound.note();
      return draw();
    }
    place(i, d);
  }

  function place(i, d) {
    const wasFull = UNITS.map((_, u) => unitIsFull(u));
    change(() => {
      game.values[i] = d;
      game.notes[i] = 0;
      for (const p of PEERS[i]) game.notes[p] &= ~(1 << (d - 1));
    });
    const wrong = isWrong(i);
    if (wrong) game.mistakes++;
    draw();
    flash(cells[i], wrong ? 'new' : 'put');

    if (wrong) {
      Sound.wrong();
      feel('oops');
      const twin = PEERS[i].find(p => game.values[p] === d);
      say(twin === undefined ? `Hmm, ${d} doesn't go there.` : `There's already ${d === 8 ? 'an' : 'a'} ${d} in that ${sharedUnit(i, twin)}.`);
      return save();
    }
    if (game.values.every((v, j) => v === game.solution[j])) return win();

    const finished = UNITS.map((_, u) => u).filter(u => !wasFull[u] && unitIsFull(u) && UNITS[u].includes(i));
    finished.forEach(u => UNITS[u].forEach(j => {
      cells[j].style.setProperty('--wait', `${(Math.abs(ROW[j] - ROW[i]) + Math.abs(COL[j] - COL[i])) * 40}ms`);
      flash(cells[j], 'wave');
    }));

    if (countOf(d) === 9) {
      Sound.bloom();
      feel('happy');
      flash(keys[d - 1], 'bloom');
      say(`That's every ${d}. The ${Sprites.FLOWERS[game.plants[d - 1].kind].name} are out!`);
    } else {
      flash(keys[d - 1], 'grow');
      if (finished.length) {
        Sound.unit();
        feel('happy');
        say(finished.length > 1 ? 'Two at once, lovely!' : `One ${unitName(finished[0])} done.`);
      } else {
        Sound.place(d);
        if (!game.values.includes(0)) say("The board is full, but a few numbers don't fit yet.");
      }
    }
    save();
  }

  function erase() {
    if (locked() || isGiven(selected) || (!game.values[selected] && !game.notes[selected])) return;
    change(() => { game.values[selected] = 0; game.notes[selected] = 0; });
    Sound.erase();
    draw();
  }

  function setNotes(value) {
    notesOn = value;
    $('notes').setAttribute('aria-pressed', value);
    $('play').toggleAttribute('data-notes', value);
  }

  // ---------- hints: first the reason, then the number ----------
  const unitName = u => (u < 9 ? 'row' : u < 18 ? 'column' : 'box');
  const sharedUnit = (a, b) => (ROW[a] === ROW[b] ? 'row' : COL[a] === COL[b] ? 'column' : 'box');

  function hint() {
    if (locked()) return;
    if (tip) {
      const { cell, digit } = tip;
      game.hints++;
      selected = cell;
      place(cell, digit);
      return;
    }
    const slip = game.values.findIndex((v, i) => v && v !== game.solution[i]);
    Sound.hint();
    if (slip >= 0) {
      selected = slip;
      draw();
      return say(`Let's fix this ${game.values[slip]} first. It doesn't belong here.`);
    }
    tip = Sudoku.hint(game.values);
    if (!tip) return;
    selected = tip.cell;
    draw();
    const { digit, kind, unit, via } = tip;
    const reason = via
      ? `${via[0].toUpperCase()}${via.slice(1)} makes this ${digit === 8 ? 'an' : 'a'} ${digit}.`
      : kind === 'only-place'
        ? `Only spot for ${digit} in this ${unitName(unit)}.`
        : `Only ${digit} fits here.`;
    say(`${reason} Hint again to place it.`);
  }

  // ---------- the board ----------
  $('board').innerHTML = Array.from({ length: 9 }, (_, r) =>
    `<div role="row">${Array.from({ length: 9 }, (_, c) => {
      const i = r * 9 + c;
      const cls = ['cell', BOX[i] % 2 && 'odd', c === 8 ? 'endx' : c % 3 === 2 && 'x', r === 8 ? 'endy' : r % 3 === 2 && 'y'];
      return `<button role="gridcell" class="${cls.filter(Boolean).join(' ')}" data-i="${i}" tabindex="-1"></button>`;
    }).join('')}</div>`).join('');
  const cells = [...document.querySelectorAll('.cell')];

  $('bed').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d =>
    `<button class="key" data-d="${d}"><canvas></canvas><span class="tag">${Sprites.digit(d)}</span><span class="left"></span></button>`).join('');
  const keys = [...document.querySelectorAll('.key')];

  function flash(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
  }

  const shown = [];
  function draw() {
    const { values, notes } = game;
    const focus = values[selected];
    cells.forEach((el, i) => {
      const v = values[i], bad = isWrong(i);
      // redraw the picture only when it changed
      const look = v ? `v${v}` : `n${notes[i]}:${focus}`;
      if (shown[i] !== look) {
        shown[i] = look;
        el.innerHTML = v ? Sprites.digit(v)
          : notes[i] ? `<span class="pencil">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d =>
            `<i class="${d === focus ? 'on' : ''}">${notes[i] & (1 << (d - 1)) ? Sprites.small(d) : ''}</i>`).join('')}</span>` : '';
      }
      const set = (cls, on) => el.classList.toggle(cls, !!on);
      set('given', isGiven(i));
      set('sel', i === selected);
      set('near', i !== selected && PEERS[selected].includes(i));
      set('same', i !== selected && focus && v === focus);
      set('tip', tip && tip.cell === i);
      set('bad', bad);
      el.tabIndex = i === selected ? 0 : -1;
      el.setAttribute('aria-selected', i === selected);
      el.setAttribute('aria-label', `Row ${ROW[i] + 1}, column ${COL[i] + 1}, ${v || 'empty'}${isGiven(i) ? ', printed' : ''}${bad ? ', does not fit' : ''}`);
    });
    keys.forEach((el, k) => {
      const d = k + 1, n = Math.min(9, countOf(d)), left = 9 - n;
      if (+el.dataset.n !== n) {
        el.dataset.n = n;
        Sprites.plantOn(el.firstChild, game.plants[k], n);
      }
      el.lastChild.innerHTML = left ? Sprites.small('x') + Sprites.small(left) : Sprites.icon('check');
      el.classList.toggle('full', !left);
      el.classList.toggle('on', focus === d);
      el.setAttribute('aria-label', `${d}, ${left} left`);
    });
    $('undo').disabled = !past.length;
    $('redo').disabled = !future.length;
    $('erase').disabled = isGiven(selected) || !(values[selected] || notes[selected]);
    drawClock();
  }
  function drawPlants() {
    keys.forEach(el => { el.dataset.n = -1; });
  }

  function select(i) {
    selected = i;
    if (tip && tip.cell !== i) tip = null;
    draw();
    cells[i].focus({ preventScroll: true });
  }

  // ---------- the bunny ----------
  let moodTimer = 0;
  function feel(mood) {
    clearTimeout(moodTimer);
    Sprites.bunnyOn($('bunny'), mood);
    if (mood === 'happy') flash($('bunny'), 'hop');
    if (mood !== 'asleep') moodTimer = setTimeout(() => feel('calm'), 1600);
    if (mood === 'calm') {
      moodTimer = setTimeout(() => {
        Sprites.bunnyOn($('bunny'), 'blink');
        Sprites.bunnyOn($('homeBunny'), 'blink');
        moodTimer = setTimeout(() => { Sprites.bunnyOn($('homeBunny')); feel('calm'); }, 160);
      }, 2500 + Math.random() * 3000);
    }
  }
  const say = text => { $('bubble').textContent = text; };

  // ---------- clock ----------
  const time = ms => {
    const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), pad = n => String(n).padStart(2, '0');
    return h ? `${h}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` : `${Math.floor(s / 60)}:${pad(s % 60)}`;
  };
  function drawClock() {
    const text = time(game.ms);
    if ($('clock').textContent !== text) $('clock').textContent = text;
  }
  setInterval(() => {
    const now = performance.now();
    if (!locked() && !document.hidden) {
      game.ms += Math.min(now - lastTick, 1000);
      drawClock();
    }
    lastTick = now;
  }, 250);

  function setPaused(value) {
    if (!game || game.done) return;
    paused = value;
    $('pauseCover').hidden = !value;
    $('board').inert = value;
    if (value) {
      feel('asleep');
      say('Zzz... the clock is stopped.');
      $('carryOn').focus();
      save();
    } else {
      feel('calm');
      say('Welcome back.');
      cells[selected].focus({ preventScroll: true });
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !locked()) setPaused(true);
  });
  addEventListener('pagehide', () => game && save());

  // ---------- winning ----------
  function win() {
    game.done = true;
    const { level, ms, mistakes, hints } = game;
    // a best time only counts when the bunny didn't help
    const record = !hints && (!best[level] || ms < best[level]);
    if (record) { best[level] = Math.round(ms); store.set('best', best); }
    save();
    feel('happy');
    Sound.win();
    cells.forEach((el, j) => {
      el.style.setProperty('--wait', `${(ROW[j] + COL[j]) * 45}ms`);
      flash(el, 'wave');
    });
    say('Everything is in bloom!');
    $('score').innerHTML = [
      [time(ms), record ? 'new best time' : best[level] ? `best is ${time(best[level])}` : 'your time'],
      [mistakes, mistakes === 1 ? 'mistake' : 'mistakes'],
      [hints, hints === 1 ? 'hint' : 'hints'],
    ].map(([value, label]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
    $('winPlants').replaceChildren(...game.plants.map(p => Sprites.plantOn(Sprites.canvas(1, 1), p, 9)));
    $('again').textContent = `New ${LEVELS[level].name} puzzle`;
    Sprites.bunnyOn($('winBunny'), 'happy');
    setTimeout(() => {
      if (!game.done || body.dataset.view !== 'play') return;
      $('win').showModal();
      const colours = ['#ffb3c6', '#ffe08a', '#c9b2f2', '#a9d8f5', '#b6e6c4', '#ffc9a9'];
      $('petals').innerHTML = Array.from({ length: 44 }, (_, i) =>
        `<i style="left:${Math.random() * 100}%;background:${colours[i % 6]};--t:${3 + Math.random() * 3}s;--wait:${Math.random() * 2}s;--x:${Math.random() * 120 - 60}px"></i>`).join('');
      setTimeout(() => $('petals').replaceChildren(), 8500);
    }, 1100);
  }

  // ---------- home ----------
  function goHome() {
    if (game && !game.done) { paused = false; $('board').inert = false; save(); }
    body.dataset.view = 'home';
    save();
    drawHome();
    layout();
  }
  function drawHome() {
    const saved = store.get('save', null) || (game && !game.done ? game : null);
    $('resume').hidden = !saved;
    if (saved) $('resume').innerHTML = `<span>Continue ${LEVELS[saved.level].name}</span><span>${time(saved.ms)}</span>`;
    for (const el of $('levels').children) {
      const b = best[el.dataset.level];
      el.lastChild.textContent = b ? `Best ${time(b)}` : '';
    }
  }
  const homePlants = Sprites.pickPlants(Math.random, 4);
  const homeSky = Math.floor(Math.random() * Scene.SKIES.length), homeSeed = Sudoku.randomSeed();
  $('levels').innerHTML = Object.entries(LEVELS).map(([id, l]) =>
    `<button class="btn level" data-level="${id}"><div class="plot"><canvas></canvas></div><strong>${l.name}</strong><span>${l.about}</span><span class="best"></span></button>`).join('');
  [...$('levels').children].forEach((el, i) => Sprites.plantOn(el.querySelector('canvas'), homePlants[i], LEVELS[el.dataset.level].stage));

  // ---------- fitting the screen ----------
  let painted = '';
  function layout() {
    const w = innerWidth, h = innerHeight, wide = w >= 900;
    const fit = p => {
      const beside = wide ? 380 : 24;
      const above = wide ? 48 + 60 + 52 + 26 * p : 130 + 64 + 118 + 26 * p;
      const most = Math.floor((w - beside - 2 * p) / 9);
      const tall = Math.floor((h - above) / 9);
      return Math.max(Math.min(most, wide ? 40 : 38), Math.min(most, tall, 64));
    };
    px = fit(4) >= 45 ? 4 : 3;
    const c = fit(px);
    document.documentElement.style.setProperty('--px', `${px}px`);
    document.documentElement.style.setProperty('--c', `${c}px`);
    const playing = body.dataset.view === 'play' && game;
    const look = playing ? { sky: game.sky, seed: game.seed, px } : { sky: homeSky, seed: homeSeed, px };
    const key = JSON.stringify([look, w, h]);
    if (key === painted) return;
    painted = key;
    Scene.paint($('scene'), look);
    document.querySelectorAll('.cloud').forEach((el, i) => {
      Scene.cloudOn(el, look.sky, [2, 0][i]);
      el.style.width = `${el.width * px}px`;
    });
  }
  let resizing = 0;
  addEventListener('resize', () => { clearTimeout(resizing); resizing = setTimeout(layout, 80); });

  // ---------- controls ----------
  for (const [id, name] of [['goHome', 'home'], ['pause', 'pause']]) $(id).innerHTML = Sprites.icon(name);
  for (const id of ['undo', 'redo', 'erase', 'notes', 'hint']) $(id).insertAdjacentHTML('afterbegin', Sprites.icon(id));
  function drawSound() {
    Sound.on = prefs.sound;
    $('sound').innerHTML = Sprites.icon(prefs.sound ? 'soundOn' : 'soundOff');
    $('sound').setAttribute('aria-label', prefs.sound ? 'Turn sound off' : 'Turn sound on');
  }
  const toggleNotes = () => {
    if (locked()) return;
    setNotes(!notesOn);
    say(notesOn ? 'Notes on. Numbers go in small.' : 'Notes off.');
  };

  $('levels').addEventListener('click', e => {
    const el = e.target.closest('.level');
    if (el) newGame(el.dataset.level);
  });
  $('resume').addEventListener('click', () => {
    const saved = store.get('save', null);
    if (saved && (!game || saved.seed !== game.seed)) { game = saved; past = []; future = []; }
    openGame();
    say('Right where you left it.');
  });
  $('board').addEventListener('pointerdown', e => {
    const el = e.target.closest('.cell');
    if (el && !locked()) { e.preventDefault(); select(+el.dataset.i); }
  });
  $('board').addEventListener('focusin', e => {
    const el = e.target.closest('.cell');
    if (el && !locked() && +el.dataset.i !== selected) select(+el.dataset.i);
  });
  $('bed').addEventListener('click', e => {
    const el = e.target.closest('.key');
    if (el) enter(+el.dataset.d);
  });
  $('undo').addEventListener('click', () => step(past, future));
  $('redo').addEventListener('click', () => step(future, past));
  $('erase').addEventListener('click', erase);
  $('notes').addEventListener('click', toggleNotes);
  $('hint').addEventListener('click', hint);
  $('goHome').addEventListener('click', goHome);
  $('pause').addEventListener('click', () => setPaused(!paused));
  $('carryOn').addEventListener('click', () => setPaused(false));
  $('sound').addEventListener('click', () => {
    prefs.sound = !prefs.sound;
    store.set('prefs', prefs);
    drawSound();
    Sound.unit();
  });
  $('showWrong').checked = prefs.showWrong;
  $('showWrong').addEventListener('change', e => {
    prefs.showWrong = e.target.checked;
    store.set('prefs', prefs);
    if (game) draw();
    say(prefs.showWrong ? "I'll point out numbers that don't fit." : "I'll only point out repeats.");
  });
  $('again').addEventListener('click', () => { $('win').close(); newGame(game.level); });
  $('winHome').addEventListener('click', () => { $('win').close(); goHome(); });
  $('win').addEventListener('cancel', e => { e.preventDefault(); $('win').close(); goHome(); });

  addEventListener('keydown', e => {
    if (body.dataset.view !== 'play' || $('win').open || e.altKey) return;
    const key = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (key === 'p' && !mod) return setPaused(!paused);
    if (locked()) return;
    const move = { arrowup: -9, arrowdown: 9, arrowleft: -1, arrowright: 1 }[key];
    if (key === 'z') e.shiftKey ? step(future, past) : step(past, future);
    else if (key === 'y') step(future, past);
    else if (mod) return;
    else if (/^[1-9]$/.test(key)) enter(+key);
    else if (move) {
      const r = ROW[selected], c = COL[selected];
      select(Math.abs(move) === 9 ? ((r + move / 9 + 9) % 9) * 9 + c : r * 9 + ((c + move + 9) % 9));
    } else if (['backspace', 'delete', '0'].includes(key)) erase();
    else if (key === 'n') toggleNotes();
    else if (key === 'h') hint();
    else return;
    e.preventDefault();
  });

  // ---------- start ----------
  Sprites.logoOn($('logo'));
  Sprites.bunnyOn($('homeBunny'));
  drawSound();
  feel('calm');
  drawHome();
  layout();
  let wasPlaying = false;
  try { wasPlaying = sessionStorage.getItem('petak.view') === 'play'; } catch { /* fine */ }
  const unfinished = store.get('save', null);
  if (wasPlaying && unfinished) {
    game = unfinished;
    openGame();
    say('Right where you left it.');
  }
}

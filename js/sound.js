/* Small square-wave blips, made on the fly. No audio files. */
const Sound = (() => {
  let ctx = null, on = true;
  const NOTES = { C4: 261.6, E4: 329.6, G4: 392, A4: 440, C5: 523.3, D5: 587.3, E5: 659.3, G5: 784, A5: 880, C6: 1046.5, E6: 1318.5 };

  function play(notes, { step = 0.07, type = 'square', volume = 0.035 } = {}) {
    if (!on) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      notes.forEach((name, i) => {
        if (!name) return;
        const at = ctx.currentTime + i * step;
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = typeof name === 'number' ? name : NOTES[name];
        gain.gain.setValueAtTime(volume, at);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + step * 1.8);
        osc.connect(gain).connect(ctx.destination);
        osc.start(at);
        osc.stop(at + step * 2);
      });
    } catch { /* no audio here: the game plays on without it */ }
  }

  return {
    set on(value) { on = value; },
    place: digit => play([240 + digit * 40], { step: 0.06 }),
    note: () => play(['A5'], { step: 0.03, volume: 0.02 }),
    erase: () => play(['E4', 'C4'], { step: 0.04 }),
    wrong: () => play([170, 140], { step: 0.09 }),
    unit: () => play(['C5', 'E5', 'G5']),
    bloom: () => play(['G4', 'C5', 'E5', 'G5', 'C6'], { step: 0.06 }),
    hint: () => play(['E5', 'A5'], { type: 'triangle', volume: 0.07 }),
    win: () => play(['C5', 'E5', 'G5', null, 'E5', 'G5', 'C6', null, 'A5', 'C6', 'E6', 'E6'], { step: 0.11 }),
  };
})();

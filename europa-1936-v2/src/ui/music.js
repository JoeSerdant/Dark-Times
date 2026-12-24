// Hudba (1.0): vlastní generativní hudba přes Web Audio – žádné nahrávky. Pomalé smyčcové plochy v d moll s basou, v menu a v míru
// občas melodie lesního rohu, za války tvrdší akordy, kratší takty a tympány. Nálada se volí před každým akordem (`getMood`),
// takže se hudba po vyhlášení války nebo míru plynule změní. Zapnutí a hlasitost se pamatují v `localStorage`.
import { audioContext } from './sound.js';
import { testMode } from './pace.js';

const KEY = 'e1936.music';
const VOL_KEY = 'e1936.musicVol';
let on = true;
let volume = 0.5;
try { on = typeof localStorage === 'undefined' || localStorage.getItem(KEY) !== '0'; } catch { on = true; }
try { const v = typeof localStorage === 'undefined' ? null : localStorage.getItem(VOL_KEY); if (v !== null && Number.isFinite(+v)) volume = Math.max(0, Math.min(1, +v)); } catch { /* výchozí */ }

/** MIDI číslo tónu → frekvence (Hz). */
export const midiFreq = (m) => 440 * 2 ** ((m - 69) / 12);

/** Akordy: tóny plochy (MIDI) a basa. */
export const CHORDS = {
  Dm: { pad: [50, 53, 57], bass: 38 },
  Bb: { pad: [50, 53, 58], bass: 34 },
  F: { pad: [48, 53, 57], bass: 41 },
  C: { pad: [48, 52, 55], bass: 36 },
  Gm: { pad: [50, 55, 58], bass: 43 },
  A: { pad: [49, 52, 57], bass: 45 },
  Eb: { pad: [51, 55, 58], bass: 39 },
};

/** Nálady: postupy akordů, délka akordu (s), pravděpodobnost melodie, tympány, clona filtru plochy (Hz). */
export const MOODS = {
  menu: { prog: [['Dm', 'Bb', 'F', 'C'], ['Dm', 'Gm', 'Bb', 'A']], len: 9, melody: 0.7, drums: false, cutoff: 900 },
  peace: { prog: [['Dm', 'Bb', 'F', 'C'], ['F', 'C', 'Dm', 'Bb'], ['Bb', 'F', 'C', 'Dm']], len: 8, melody: 0.5, drums: false, cutoff: 1000 },
  war: { prog: [['Dm', 'Gm', 'A', 'Dm'], ['Dm', 'Eb', 'Dm', 'A'], ['Gm', 'Dm', 'A', 'Dm']], len: 6, melody: 0.2, drums: true, cutoff: 1400 },
};

/** Nálada podle obrazovky a hry: menu a výběr země = 'menu', hráč ve válce = 'war', jinak 'peace'. */
export function moodOf(screen, game, atWar) {
  if (screen !== 'game' || !game || !game.player) return 'menu';
  return atWar ? 'war' : 'peace';
}

/** Tóny melodie nad akordem (MIDI): tóny akordu o oktávu výš a sousední tóny stupnice d moll. */
export function melodyNotes(chord, rnd) {
  const tones = CHORDS[chord].pad.map((m) => m + 12);
  const n = 2 + Math.floor(rnd() * 3);
  const out = [];
  for (let i = 0; i < n; i++) {
    let m = tones[Math.floor(rnd() * tones.length)];
    if (rnd() < 0.3) m += rnd() < 0.5 ? 2 : -2;   // průchodný tón
    out.push(m);
  }
  return out;
}

export const musicOn = () => on;
export const musicVolume = () => volume;

let ctx = null, master = null, padBus = null, padFilter = null, verb = null, noise = null;
let timer = 0, nextAt = 0, step = 0, prog = null, mood = 'menu', getMood = () => 'menu';

/** Hlasitost hlavní větve podle volby hráče (hudba je potichu pod efekty). */
const masterGain = () => (on ? volume * 0.32 : 0);

function build(a) {
  master = a.createGain();
  master.gain.value = 0;
  const comp = a.createDynamicsCompressor();
  comp.threshold.value = -18; comp.ratio.value = 3;
  master.connect(comp); comp.connect(a.destination);
  // dozvuk: stereo šum s exponenciálním útlumem (2,8 s)
  verb = a.createConvolver();
  const len = Math.floor(a.sampleRate * 2.8), ir = a.createBuffer(2, len, a.sampleRate);
  let s = 1936;
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; d[i] = ((s / 4294967296) * 2 - 1) * (1 - i / len) ** 2.4; }
  }
  verb.buffer = ir;
  const wet = a.createGain(); wet.gain.value = 0.55;
  verb.connect(wet); wet.connect(master);
  padFilter = a.createBiquadFilter();
  padFilter.type = 'lowpass'; padFilter.frequency.value = 900; padFilter.Q.value = 0.6;
  padBus = a.createGain(); padBus.gain.value = 1;
  padFilter.connect(padBus); padBus.connect(master); padBus.connect(verb);
  noise = a.createBuffer(1, a.sampleRate, a.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; nd[i] = (s / 4294967296) * 2 - 1; }
}

/** Obálka hlasitosti: náběh `att`, výdrž do `t + len`, doznění `rel`. */
function env(g, t, peak, att, len, rel) {
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + att);
  g.gain.setValueAtTime(peak, t + Math.max(att, len - 0.05));
  g.gain.linearRampToValueAtTime(0, t + len + rel);
}

function pad(a, t, chord, len) {
  for (const m of CHORDS[chord].pad) {
    for (const det of [-8, 7]) {
      const o = a.createOscillator(), g = a.createGain();
      o.type = 'sawtooth'; o.frequency.value = midiFreq(m); o.detune.value = det;
      env(g, t, 0.05, 2.2, len, 2.6);
      o.connect(g); g.connect(padFilter);
      o.start(t); o.stop(t + len + 2.8);
    }
  }
  const b = a.createOscillator(), bg = a.createGain();
  b.type = 'triangle'; b.frequency.value = midiFreq(CHORDS[chord].bass);
  env(bg, t, 0.16, 1.4, len, 2);
  b.connect(bg); bg.connect(master);
  b.start(t); b.stop(t + len + 2.2);
}

function horn(a, t, m, dur) {
  const o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
  const lfo = a.createOscillator(), lg = a.createGain();
  o.type = 'triangle'; o.frequency.value = midiFreq(m);
  lfo.frequency.value = 5.2; lg.gain.value = 6; lfo.connect(lg); lg.connect(o.detune);
  f.type = 'lowpass'; f.frequency.value = 1800;
  env(g, t, 0.09, 0.35, dur, 0.9);
  o.connect(f); f.connect(g); g.connect(master); g.connect(verb);
  o.start(t); lfo.start(t); o.stop(t + dur + 1); lfo.stop(t + dur + 1);
}

function timpani(a, t, strong) {
  const o = a.createOscillator(), g = a.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(strong ? 68 : 58, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.5);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(strong ? 0.5 : 0.32, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
  o.connect(g); g.connect(master); g.connect(verb);
  o.start(t); o.stop(t + 1.2);
  const n = a.createBufferSource(), nf = a.createBiquadFilter(), ng = a.createGain();
  n.buffer = noise; nf.type = 'lowpass'; nf.frequency.value = 220;
  ng.gain.setValueAtTime(strong ? 0.25 : 0.15, t);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
  n.connect(nf); nf.connect(ng); ng.connect(master);
  n.start(t); n.stop(t + 0.4);
}

/** Naplánuje jeden akord (plocha, basa, případně melodie a tympány) od času `t`; vrací jeho délku. */
function scheduleChord(a, t) {
  const want = getMood();
  if (want !== mood || !prog || step >= prog.length) {
    if (want !== mood) mood = want;
    const list = MOODS[mood].prog;
    prog = list[Math.floor(Math.random() * list.length)];
    step = 0;
  }
  const M = MOODS[mood], chord = prog[step++];
  padFilter.frequency.setTargetAtTime(M.cutoff, t, 2);
  pad(a, t, chord, M.len);
  if (Math.random() < M.melody) {
    const notes = melodyNotes(chord, Math.random);
    const span = M.len / (notes.length + 1);
    notes.forEach((m, i) => horn(a, t + span * (i + 0.6), m, span * 1.1));
  }
  if (M.drums) {
    const beats = Math.round(M.len / 1.5);
    for (let i = 0; i < beats; i++) if (i % 2 === 0 || Math.random() < 0.35) timpani(a, t + i * (M.len / beats), i === 0);
  }
  return M.len;
}

function tick() {
  const a = ctx;
  if (!a || !on || a.state !== 'running') return;
  const now = a.currentTime;
  if (nextAt < now - 1) nextAt = now + 0.2;   // po uspání karty se nedohání zpožděné akordy
  while (nextAt < now + 1.5) nextAt += scheduleChord(a, nextAt);
}

/** Spustí hudbu po první akci uživatele (prohlížeče jinak zvuk nepustí). `mood` = funkce vracející 'menu' | 'peace' | 'war'. */
export function initMusic(moodFn, win = typeof window === 'undefined' ? null : window) {
  if (!win || !win.addEventListener || testMode()) return () => {};   // O2: testovací mód je bez zvuku (šetří procesor automatických kontrol)
  getMood = moodFn || getMood;
  const start = () => {
    if (!ctx) {
      const a = audioContext();
      if (!a) return;
      try { build(a); } catch { return; }
      ctx = a;
      master.gain.setTargetAtTime(masterGain(), a.currentTime, 1.5);
      nextAt = a.currentTime + 0.3;
    }
    if (ctx.state === 'suspended') ctx.resume();
    if (!timer) timer = win.setInterval(() => { try { tick(); } catch { /* hudba nesmí shodit hru */ } }, 400);
  };
  const first = () => { win.removeEventListener('pointerdown', first); win.removeEventListener('keydown', first); start(); };
  win.addEventListener('pointerdown', first);
  win.addEventListener('keydown', first);
  return () => { win.removeEventListener('pointerdown', first); win.removeEventListener('keydown', first); if (timer) win.clearInterval(timer); timer = 0; };
}

/** Zapne nebo vypne hudbu (plynulé zesílení / ztišení). */
export function setMusic(v) {
  on = !!v;
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* jen se neuloží */ }
  if (ctx && master) {
    master.gain.setTargetAtTime(masterGain(), ctx.currentTime, on ? 1.2 : 0.4);
    if (on) nextAt = Math.max(nextAt, ctx.currentTime + 0.3);
  }
}

/** Hlasitost hudby 0–1. */
export function setMusicVolume(v) {
  volume = Math.max(0, Math.min(1, Number(v) || 0));
  try { localStorage.setItem(VOL_KEY, String(volume)); } catch { /* jen se neuloží */ }
  if (ctx && master) master.gain.setTargetAtTime(masterGain(), ctx.currentTime, 0.2);
}

// Oscillator sound effects — no audio files, muted with M or the speaker key.
let ctx = null, muted = false;
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  } catch { /* audio is polish, never a crash */ }
}

export const sfx = {
  draw: () => tone(520, 0.09, 'triangle', 0.06, 780),
  summon: () => { tone(330, 0.16, 'triangle', 0.14, 660); tone(990, 0.12, 'sine', 0.07, null, 0.07); },
  strike: () => tone(180, 0.14, 'sawtooth', 0.12, 60),
  counter: () => { tone(880, 0.1, 'square', 0.07); tone(1320, 0.16, 'square', 0.07, null, 0.08); },
  combo: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.11, null, i * 0.07)),
  hurt: () => tone(140, 0.25, 'sawtooth', 0.14, 70),
  heal: () => tone(660, 0.25, 'sine', 0.09, 990),
  win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.4, 'triangle', 0.13, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, null, i * 0.16)),
  click: () => tone(700, 0.05, 'triangle', 0.05),
  denied: () => tone(160, 0.12, 'square', 0.07, 120),
};

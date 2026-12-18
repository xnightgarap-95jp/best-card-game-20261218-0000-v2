// Moonfall Menagerie — main loop, input and animation choreography.
// Rules live in engine.js, illustration in art.js, the table in render.js.
import { makeCard, SUITS } from './cards.js';
import { newGame, playCard, canPlay, attackPhase, executeIntent, startPlayerTurn } from './engine.js';
import { W, H, BOARD_W, BOARD_H, HAND_W, HAND_H, END_TURN, START_BTN, AGAIN_BTN, layoutCards, drawScene, drawCard } from './render.js';
import { stageShot } from './shots.js';
import { sfx, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

let screen = 'title';
let g = newGame(seed);
let selectedUid = null, hoverUid = null, banner = null, message = null;
let particles = [], floaters = [], ghosts = [], shake = 0;
const titleCards = [makeCard('ember', 8), makeCard('tide', 9), makeCard('thorn', 9), makeCard('star', 9)];
let frozen = false, frozenT = 2.4;

if (shot) {
  const staged = stageShot(shot, seed);
  g = staged.g; screen = staged.screen;
  particles = staged.particles; floaters = staged.floaters; banner = staged.banner;
  selectedUid = staged.selectedUid;
  var shotGlow = staged.glowUids;
  layoutCards(g, selectedUid, null);
  for (const side of [g.you, g.foe]) for (const card of [...side.board, ...side.hand]) {
    card.x = card.tx; card.y = card.ty; card.rot = card.trot || 0; card.scale = card.tscale || 1;
  }
  frozen = true;
}

function resize() {
  const dpr = frozen ? 1 : Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr; canvas.height = H * dpr;
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = `${W * scale}px`; canvas.style.height = `${H * scale}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize); resize();

function burst(x, y, color, n = 26, power = 190) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * power;
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: 2 + Math.random() * 4, color, ttl: 0.7 + Math.random() * 0.7 });
  }
}
function floater(x, y, text, color = '#ffffff', size = 32) {
  floaters.push({ x, y, text, color, size, ttl: 1.4 });
}
function cardCentre(card, board = true) {
  return { x: card.x + (board ? BOARD_W : HAND_W) / 2, y: card.y + (board ? BOARD_H : HAND_H) / 2 };
}

function showEvents(events) {
  for (const e of events) {
    if (e.type === 'summon') {
      const p = cardCentre(e.card); burst(p.x, p.y, SUITS[e.card.suit].glow, 30); sfx.summon();
    } else if (e.type === 'combo') {
      banner = { text: '✦ ' + e.combo.label + ' ✦', ttl: 2.2 }; sfx.combo();
      for (const card of e.combo.cards) { const p = cardCentre(card); burst(p.x, p.y, '#ffe98a', 22); floater(p.x, p.y - 90, '✦', '#ffe98a', 36); }
    } else if (e.type === 'heal') { floater(e.side === g.you ? 130 : 130, e.side === g.you ? 630 : 0, `+${e.amount} ♥`, '#7ee05a', 30); sfx.heal(); }
    else if (e.type === 'heroHit' && e.card) {
      floater(130, e.side === g.you ? 626 : 2, `-${e.amount}`, '#ff5a4d', 34); sfx.hurt(); shake = Math.max(shake, 7);
    } else if (e.type === 'draw') { e.card.flip = -1; sfx.draw(); }
    else if (e.type === 'surge') { banner = { text: 'FOE SURGE · all beasts +1 ATK', ttl: 2 }; sfx.counter(); }
  }
}

function startDuel() {
  g = newGame((Math.random() * 1e9) | 0);
  screen = 'play'; selectedUid = null; banner = null; particles = []; floaters = []; ghosts = [];
  layoutCards(g, null, null);
  [...g.you.hand, ...g.foe.hand].forEach((card, i) => { card.x = 1060; card.y = 560; card.flip = -1; card.born = performance.now() / 1000 + i * 0.09; });
  for (const card of g.you.hand) { /* targets already set by layout */ }
  message = 'Summon beasts, then End Turn — read the intent first!';
  setTimeout(() => { if (message?.startsWith('Summon')) message = null; }, 4200);
  sfx.combo();
}

function tryPlay(card) {
  if (screen !== 'play' || g.phase !== 'player') return;
  if (!canPlay(g, card)) {
    sfx.denied();
    message = card.cost > g.you.energy ? `Needs ${card.cost} energy — you have ${g.you.energy}` : 'Board is full (4 beasts)';
    setTimeout(() => { message = null; }, 1800);
    return;
  }
  const from = { x: card.x, y: card.y };
  const events = playCard(g, g.you, card);
  card.x = from.x; card.y = from.y; card.flip = 1;
  selectedUid = null;
  layoutCards(g, null, null);
  showEvents(events);
  if (g.phase === 'over') finishDuel();
}

// Animate an already-resolved attack phase: restore pre-strike numbers, then
// replay each strike (lunge, flash, damage number) applying damage in order.
function animateAttacks(events, done) {
  const strikes = events.filter(e => e.type === 'strike' || e.type === 'heroHit' || e.type === 'death');
  if (!strikes.length) { setTimeout(done, 350); return; }
  // rewind hp/life so numbers tick down as each blow lands
  for (const e of strikes) {
    if (e.type === 'strike') e.defender.hp += e.amount;
    if (e.type === 'heroHit') e.side.life += e.amount;
  }
  let i = 0;
  const step = () => {
    if (i >= strikes.length) { setTimeout(done, 420); return; }
    const e = strikes[i++];
    if (e.type === 'strike') {
      e.attacker.lunge = 46; e.defender.flash = 0.8; e.defender.hp -= e.amount;
      const p = cardCentre(e.defender);
      floater(p.x, p.y - 80, `-${e.amount}${e.counter ? ' COUNTER!' : ''}`, e.counter ? '#ffe98a' : '#ff5a4d', e.counter ? 36 : 32);
      burst(p.x, p.y, SUITS[e.attacker.suit].glow, e.counter ? 34 : 18);
      e.counter ? sfx.counter() : sfx.strike();
      if (e.defender.hp <= 0) ghosts.push({ card: e.defender, ttl: 0.9 });
    } else if (e.type === 'heroHit') {
      if (e.card) e.card.lunge = 52;
      e.side.life -= e.amount; shake = 10; sfx.hurt();
      floater(150, e.side === g.you ? 620 : 4, `-${e.amount} ♥`, '#ff5a4d', 40);
      burst(120, e.side === g.you ? 688 : 56, '#ff5a4d', 30);
    }
    setTimeout(step, e.type === 'death' ? 60 : 540);
  };
  step();
}

function endTurn() {
  if (screen !== 'play' || g.phase !== 'player') return;
  g.phase = 'combat'; selectedUid = null; sfx.click();
  layoutCards(g, null, null);
  animateAttacks(attackPhase(g, g.you), () => {
    if (g.phase === 'over') return finishDuel();
    g.phase = 'foe';
    const intentEvents = executeIntent(g);
    for (const e of intentEvents) if (e.type === 'summon') { e.card.x = 920; e.card.y = -120; e.card.flip = 1; }
    layoutCards(g, null, null);
    showEvents(intentEvents);
    setTimeout(() => {
      if (g.phase === 'over') return finishDuel();
      animateAttacks(attackPhase(g, g.foe), () => {
        if (g.phase === 'over') return finishDuel();
        const before = new Set(g.you.hand.map(c => c.uid));
        startPlayerTurn(g);
        for (const card of g.you.hand) if (!before.has(card.uid)) { card.flip = -1; card.x = 1060; card.y = 560; sfx.draw(); }
        layoutCards(g, null, null);
      });
    }, 750);
  });
}

function finishDuel() {
  screen = g.winner === 'you' ? 'win' : 'loss';
  if (screen === 'win') {
    sfx.win();
    for (let i = 0; i < 5; i++) setTimeout(() => burst(300 + i * 170, 240 + (i % 2) * 130, ['#ffd94d', '#c99aff', '#2fd4e8', '#7ee05a', '#ff9a3c'][i], 46, 260), i * 180);
  } else sfx.lose();
}

// ---- input ----
function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H };
}
const inBox = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
function handAt(p) {
  const hand = [...g.you.hand].sort((a, b) => (a.uid === selectedUid) - (b.uid === selectedUid));
  for (let i = hand.length - 1; i >= 0; i--) {
    const card = hand[i];
    if (p.x >= card.x && p.x <= card.x + HAND_W * card.scale && p.y >= card.y && p.y <= card.y + HAND_H * card.scale) return card;
  }
  return null;
}
canvas.addEventListener('pointermove', (ev) => {
  if (frozen) return;
  const card = screen === 'play' ? handAt(toGame(ev)) : null;
  hoverUid = card ? card.uid : null;
  canvas.style.cursor = card || screen !== 'play' ? 'pointer' : 'default';
});
canvas.addEventListener('pointerdown', (ev) => {
  if (frozen) return;
  const p = toGame(ev);
  if (screen === 'title') { if (inBox(p, START_BTN)) startDuel(); return; }
  if (screen === 'win' || screen === 'loss') { if (inBox(p, AGAIN_BTN)) startDuel(); return; }
  if (inBox(p, END_TURN)) return endTurn();
  const card = handAt(p);
  if (card) {
    if (card.uid === selectedUid) tryPlay(card);
    else { selectedUid = card.uid; sfx.click(); layoutCards(g, selectedUid, hoverUid); }
  } else { selectedUid = null; layoutCards(g, null, hoverUid); }
});
addEventListener('keydown', (ev) => {
  if (frozen) return;
  const k = ev.key.toLowerCase();
  if (k === 'm') { toggleMute(); return; }
  if (screen === 'title' && (k === 'enter' || k === ' ')) return startDuel();
  if ((screen === 'win' || screen === 'loss') && (k === 'enter' || k === 'r')) return startDuel();
  if (screen !== 'play') return;
  if (/^[1-7]$/.test(k)) {
    const card = g.you.hand[Number(k) - 1];
    if (card) { selectedUid = card.uid; layoutCards(g, selectedUid, null); sfx.click(); }
  } else if (k === 'arrowright' || k === 'arrowleft') {
    const hand = g.you.hand; if (!hand.length) return;
    let i = hand.findIndex(c => c.uid === selectedUid);
    i = (i + (k === 'arrowright' ? 1 : -1) + hand.length) % hand.length;
    selectedUid = hand[i].uid; layoutCards(g, selectedUid, null);
  } else if (k === 'enter') {
    const card = g.you.hand.find(c => c.uid === selectedUid);
    if (card) tryPlay(card);
  } else if (k === 'e' || k === ' ') { ev.preventDefault(); endTurn(); }
});

// ---- loop ----
let last = performance.now() / 1000;
function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = frozen ? 0 : Math.min(0.05, now - last);
  last = now;
  const t = frozen ? frozenT : now;
  if (!frozen) {
    layoutCards(g, selectedUid, hoverUid);
    for (const side of [g.you, g.foe]) for (const card of [...side.board, ...side.hand]) {
      const ease = 1 - Math.pow(0.0001, dt); // snappy slide with weight
      if (!card.born || now >= card.born) {
        card.x += (card.tx - card.x) * ease;
        card.y += (card.ty - card.y) * ease;
      }
      card.rot = (card.rot || 0) + ((card.trot || 0) - (card.rot || 0)) * ease;
      card.scale = (card.scale || 1) + ((card.tscale || 1) - (card.scale || 1)) * ease;
      if (card.flip < 1 && (!card.born || now >= card.born)) card.flip = Math.min(1, card.flip + dt * 3.2);
      card.flash = Math.max(0, (card.flash || 0) - dt * 1.8);
      card.lunge = Math.max(0, (card.lunge || 0) - dt * 150);
    }
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.ttl -= dt; }
    particles = particles.filter(p => p.ttl > 0);
    for (const f of floaters) { f.y -= 42 * dt; f.ttl -= dt; }
    floaters = floaters.filter(f => f.ttl > 0);
    for (const gh of ghosts) gh.ttl -= dt;
    ghosts = ghosts.filter(gh => gh.ttl > 0);
    if (banner) { banner.ttl -= dt; if (banner.ttl <= 0) banner = null; }
    shake = Math.max(0, shake - dt * 26);
  }
  drawScene(ctx, {
    g, screen, t, selectedUid, banner, message, particles, floaters,
    shake, muted: isMuted(), titleCards, glowUids: frozen ? shotGlow : null,
  });
  for (const gh of ghosts) {
    ctx.save(); ctx.globalAlpha = Math.max(0, gh.ttl);
    drawCard(ctx, { ...gh.card, rot: 0.4 * (1 - gh.ttl) }, gh.card.x, gh.card.y + (1 - gh.ttl) * 60, BOARD_W, BOARD_H, t, { dim: true });
    ctx.restore();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
document.getElementById('status').textContent = 'Moonfall Menagerie: a beast-card duel. Start the duel, summon beasts, counter the Keeper intent.';

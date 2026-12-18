// Table renderer: night-market felt, lantern glow, big illustrated cards,
// intent banner, combo ribbon, damage numbers and particle flourishes.
// Everything is canvas 2D; layout targets are computed here and the main loop
// eases each card toward its target so cards slide, flip and snap.
import { SUITS, TRAIT_TEXT } from './cards.js';
import { drawCardArt, drawSuitGlyph, roundRect } from './art.js';

export const W = 1280, H = 800;
export const BOARD_W = 150, BOARD_H = 206, HAND_W = 140, HAND_H = 192;
export const END_TURN = { x: 1046, y: 636, w: 200, h: 64 };
export const START_BTN = { x: 490, y: 612, w: 300, h: 72 };

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
function text(c, str, x, y, size, color, align = 'center', weight = 800) {
  c.font = `${weight} ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle';
  c.fillStyle = color; c.fillText(str, x, y);
}
function shadowText(c, str, x, y, size, color, align = 'center') {
  c.font = `900 ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle';
  c.fillStyle = 'rgba(0,0,0,.75)'; c.fillText(str, x + 3, y + 3);
  c.fillStyle = color; c.fillText(str, x, y);
}

export function layoutCards(g, selectedUid, hoverUid) {
  const place = (cards, cy, cw, spacing, baseRot = 0) => {
    const total = cw + spacing * Math.max(0, cards.length - 1);
    cards.forEach((card, i) => {
      card.tx = W / 2 - total / 2 + i * spacing;
      card.ty = cy;
      card.trot = baseRot + (cards.length > 1 ? (i - (cards.length - 1) / 2) * 0.035 : 0);
      card.tscale = 1;
    });
  };
  place(g.foe.board, 92, BOARD_W, BOARD_W + 16);
  place(g.you.board, 330, BOARD_W, BOARD_W + 16);
  place(g.you.hand, 592, HAND_W, Math.min(HAND_W - 8, 640 / Math.max(1, g.you.hand.length)));
  for (const card of g.you.hand) {
    if (card.uid === selectedUid) { card.ty -= 44; card.tscale = 1.14; card.trot = 0; }
    else if (card.uid === hoverUid) { card.ty -= 20; card.tscale = 1.06; }
  }
  // foe hand backs tucked under the turn counter, clear of the intent banner
  g.foe.hand.forEach((card, i) => { card.tx = 1032 + i * 46; card.ty = 82; card.trot = (i - 2) * 0.05; card.tscale = 1; });
}

function drawTable(c, t, plain = false) {
  const g = c.createRadialGradient(W / 2, H * .42, 120, W / 2, H * .5, 900);
  g.addColorStop(0, '#2c1a4d'); g.addColorStop(.55, '#1c1236'); g.addColorStop(1, '#0a0618');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (!plain) {
    // woven felt rings + moon inlay at centre
    c.strokeStyle = 'rgba(255,217,138,.14)'; c.lineWidth = 2;
    for (const r of [150, 230, 320]) { c.beginPath(); c.ellipse(W / 2, 318, r * 1.7, r * .62, 0, 0, 7); c.stroke(); }
    c.fillStyle = 'rgba(255,233,168,.16)'; c.beginPath(); c.arc(W / 2, 318, 44, 0, 7); c.fill();
    c.fillStyle = '#1c1236'; c.beginPath(); c.arc(W / 2 + 20, 306, 38, 0, 7); c.fill();
  }
  // hanging lanterns
  const lanternXs = plain ? [90, 275, 460, 645, 830, 1015, 1200] : [275, 460, 645, 830, 1015];
  lanternXs.forEach((x, i) => {
    const y = 26 + Math.sin(t * 1.3 + i * 1.7) * 5;
    const cols = ['#ff9a3c', '#2fd4e8', '#7ee05a', '#c99aff'];
    const col = cols[i % 4];
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y); c.stroke();
    const lg = c.createRadialGradient(x, y + 16, 2, x, y + 16, 54);
    lg.addColorStop(0, col + 'cc'); lg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = lg; c.beginPath(); c.arc(x, y + 16, 54, 0, 7); c.fill();
    c.fillStyle = col; c.beginPath(); c.ellipse(x, y + 16, 15, 19, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(x - 4, y + 10, 5, 8, -.3, 0, 7); c.fill();
  });
  // board slot guides
  if (!plain) for (const cy of [92, 330]) for (let i = 0; i < 4; i++) {
    const total = BOARD_W + (BOARD_W + 16) * 3;
    const x = W / 2 - total / 2 + i * (BOARD_W + 16);
    c.strokeStyle = 'rgba(255,233,168,.22)'; c.lineWidth = 2; c.setLineDash([8, 7]);
    roundRect(c, x, cy, BOARD_W, BOARD_H, 14); c.stroke(); c.setLineDash([]);
  }
}

export function drawCard(c, card, x, y, w, h, t, opts = {}) {
  const s = SUITS[card.suit];
  c.save();
  c.translate(x + w / 2, y + h / 2);
  c.rotate(card.rot || 0);
  const sc = (card.scale || 1) * Math.max(0.02, Math.abs(card.flip ?? 1));
  c.scale(sc, card.scale || 1);
  c.translate(-w / 2, -h / 2);
  // glow for selected / combo / counter-ready
  if (opts.glow) {
    c.shadowColor = opts.glow; c.shadowBlur = 34;
  } else { c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 16; }
  c.shadowOffsetY = 8;
  const frame = c.createLinearGradient(0, 0, 0, h);
  frame.addColorStop(0, s.main); frame.addColorStop(.5, s.deep); frame.addColorStop(1, '#120a24');
  c.fillStyle = frame; roundRect(c, 0, 0, w, h, 14); c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.strokeStyle = opts.glow ? '#fff3cf' : 'rgba(255,243,207,.85)'; c.lineWidth = opts.glow ? 3.5 : 2;
  roundRect(c, 1.5, 1.5, w - 3, h - 3, 13); c.stroke();
  if ((card.flip ?? 1) < 0) { drawCardBack(c, w, h, s); c.restore(); return; }
  // art window, then name banner, then trait pill — stacked, never overlapping
  const artH = h * .42, nameY = 34 + artH;
  drawCardArt(c, card, 7, 30, w - 14, artH, t);
  c.strokeStyle = 'rgba(255,243,207,.5)'; c.lineWidth = 1.5; roundRect(c, 7, 30, w - 14, artH, 8); c.stroke();
  c.fillStyle = 'rgba(10,6,24,.92)'; roundRect(c, 6, nameY, w - 12, 25, 7); c.fill();
  let nameSize = 17;
  c.font = `900 ${nameSize}px ${FONT}`;
  while (c.measureText(card.name).width > w - 20 && nameSize > 11) { nameSize--; c.font = `900 ${nameSize}px ${FONT}`; }
  text(c, card.name, w / 2, nameY + 13, nameSize, '#fff3cf');
  // trait pill
  c.fillStyle = s.deep; roundRect(c, 30, h - 52, w - 60, 22, 11); c.fill();
  c.strokeStyle = s.main; c.lineWidth = 1.2; roundRect(c, 30, h - 52, w - 60, 22, 11); c.stroke();
  text(c, TRAIT_TEXT[card.trait], w / 2, h - 40, 11, '#ffffff');
  // cost gem (top-left), rank + suit glyph (top-right)
  gem(c, 20, 20, 17, '#ffd94d', '#7a5200', String(card.cost));
  c.fillStyle = 'rgba(10,6,24,.85)'; c.beginPath(); c.arc(w - 22, 20, 17, 0, 7); c.fill();
  c.strokeStyle = s.glow; c.lineWidth = 2; c.stroke();
  drawSuitGlyph(c, card.suit, w - 30, 20, 9, s.main);
  text(c, String(card.rank), w - 13, 21, 17, '#ffffff');
  // ATK sword badge + HP heart badge, huge for thumbnails
  badge(c, 24, h - 20, 19, '#ff5a4d', '⚔', card.atk);
  badge(c, w - 24, h - 20, 19, card.hp < card.maxHp ? '#ff2e63' : '#e83e6b', '♥', card.hp);
  if (card.flash > 0) { c.fillStyle = `rgba(255,60,40,${Math.min(.65, card.flash)})`; roundRect(c, 0, 0, w, h, 14); c.fill(); }
  if (opts.dim) { c.fillStyle = 'rgba(5,3,14,.55)'; roundRect(c, 0, 0, w, h, 14); c.fill(); }
  c.restore();
}
function gem(c, x, y, r, fill, edge, label) {
  c.fillStyle = fill; c.beginPath();
  c.moveTo(x, y - r); c.lineTo(x + r * .8, y - r * .2); c.lineTo(x, y + r); c.lineTo(x - r * .8, y - r * .2); c.closePath(); c.fill();
  c.strokeStyle = edge; c.lineWidth = 2; c.stroke();
  text(c, label, x, y + 1, r * 1.05, '#3a2600');
}
function badge(c, x, y, r, color, icon, value) {
  c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.strokeStyle = '#fff3cf'; c.lineWidth = 2.5; c.stroke();
  text(c, icon, x - r * .42, y + 1, 13, '#ffffff');
  text(c, String(value), x + r * .34, y + 1, 20, '#ffffff');
}
export function drawCardBack(c, w, h, s = SUITS.star) {
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#3a2070'); g.addColorStop(1, '#120a24');
  c.fillStyle = g; roundRect(c, 4, 4, w - 8, h - 8, 11); c.fill();
  c.strokeStyle = 'rgba(255,233,168,.7)'; c.lineWidth = 2; roundRect(c, 9, 9, w - 18, h - 18, 9); c.stroke();
  c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(w / 2, h * .42, w * .2, 0, 7); c.fill();
  c.fillStyle = '#241247'; c.beginPath(); c.arc(w / 2 + w * .09, h * .38, w * .17, 0, 7); c.fill();
  for (let i = 0; i < 14; i++) {
    const px = 14 + ((i * 53) % (w - 28)), py = 14 + ((i * 71) % (h - 28));
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(px, py, 1.7, 0, 7); c.fill();
  }
  drawSuitGlyph(c, 'star', w / 2, h * .74, 13, s.glow);
}

function heroPanel(c, x, y, label, life, energy, maxEnergy, isFoe) {
  c.fillStyle = 'rgba(12,7,28,.88)'; roundRect(c, x, y, 218, 96, 16); c.fill();
  c.strokeStyle = isFoe ? '#ff7a3c' : '#2fd4e8'; c.lineWidth = 2.5; roundRect(c, x, y, 218, 96, 16); c.stroke();
  // portrait: hooded keeper silhouette with glowing eyes
  c.save(); c.translate(x + 42, y + 48);
  c.fillStyle = isFoe ? '#5c1f3d' : '#144a5c'; c.beginPath(); c.arc(0, 4, 30, 0, 7); c.fill();
  c.fillStyle = '#0d0819'; c.beginPath(); c.ellipse(0, 8, 19, 22, 0, 0, 7); c.fill();
  c.fillStyle = isFoe ? '#ffb03a' : '#8ff2ff';
  c.beginPath(); c.arc(-7, 4, 3.2, 0, 7); c.arc(7, 4, 3.2, 0, 7); c.fill();
  drawSuitGlyph(c, isFoe ? 'ember' : 'tide', 0, -26, 9, isFoe ? '#ff9a3c' : '#2fd4e8');
  c.restore();
  text(c, label, x + 82, y + 22, 16, '#cfc4ff', 'left');
  text(c, '♥', x + 88, y + 54, 30, '#ff2e63', 'left');
  shadowText(c, String(life), x + 118, y + 55, 38, '#ffffff', 'left');
  if (!isFoe) {
    for (let i = 0; i < maxEnergy; i++) {
      gem(c, x + 92 + i * 17, y + 82, 8, i < energy ? '#ffd94d' : '#4a4066', '#7a5200', '');
    }
    text(c, `${energy}/${maxEnergy}`, x + 196, y + 82, 15, '#ffd94d', 'right');
  } else text(c, 'the Moonfall Keeper', x + 82, y + 82, 13, '#9a8fc7', 'left');
}

function intentBanner(c, g, t) {
  if (!g.intent) return;
  const pulse = 1 + Math.sin(t * 4) * .012;
  c.save(); c.translate(W / 2, 46); c.scale(pulse, pulse);
  c.fillStyle = 'rgba(90,16,40,.92)'; roundRect(c, -300, -30, 600, 60, 16); c.fill();
  c.strokeStyle = '#ff5a7a'; c.lineWidth = 2.5; roundRect(c, -300, -30, 600, 60, 16); c.stroke();
  text(c, '⚠ ' + g.intent.label, 0, -11, 21, '#ffe3ea');
  text(c, g.intent.hint, 0, 15, 15, '#ffb3c2');
  c.restore();
}

export function drawScene(c, view) {
  const { g, screen, t } = view;
  c.save();
  if (view.shake > 0) c.translate((Math.random() - .5) * view.shake, (Math.random() - .5) * view.shake);
  drawTable(c, t, screen === 'title');
  if (screen === 'title') { drawTitle(c, view); c.restore(); return; }
  // foe hand backs
  for (const card of g.foe.hand) drawCard(c, { ...card, flip: -1 }, card.x, card.y, 44, 62, t);
  for (const card of g.foe.board) drawCard(c, card, card.x, card.y + (card.lunge || 0), BOARD_W, BOARD_H, t, { glow: view.glowUids?.has(card.uid) ? '#ff5a7a' : null });
  for (const card of g.you.board) drawCard(c, card, card.x, card.y - (card.lunge || 0), BOARD_W, BOARD_H, t, { glow: view.glowUids?.has(card.uid) ? '#ffe98a' : null });
  heroPanel(c, 16, 8, 'FOE', g.foe.life, 0, 0, true);
  heroPanel(c, 16, 640, 'YOU', g.you.life, g.you.energy, g.you.maxEnergy, false);
  intentBanner(c, g, t);
  // turn + deck counts
  text(c, `TURN ${g.turn}`, 1168, 34, 20, '#ffe9a8');
  text(c, `deck ${g.you.deck.length} · foe deck ${g.foe.deck.length}`, 1168, 60, 14, '#9a8fc7');
  // combo ribbon
  if (view.banner) {
    const a = Math.min(1, view.banner.ttl);
    c.save(); c.globalAlpha = a; c.translate(W / 2, 316);
    c.fillStyle = '#ffd94d'; roundRect(c, -270, -24, 540, 48, 24); c.fill();
    c.strokeStyle = '#fff3cf'; c.lineWidth = 3; roundRect(c, -270, -24, 540, 48, 24); c.stroke();
    shadowText(c, view.banner.text, 0, 1, 27, '#4a2a00');
    c.restore();
  } else if (g.log.length) text(c, g.log[g.log.length - 1], W / 2, 316, 17, '#cfc4ff');
  // player hand (selected drawn last, on top)
  const hand = [...g.you.hand].sort((a, b) => (a.uid === view.selectedUid) - (b.uid === view.selectedUid));
  for (const card of hand) {
    const playable = screen === 'play' && card.cost <= g.you.energy && g.you.board.length < 4;
    drawCard(c, card, card.x, card.y, HAND_W, HAND_H, t, {
      glow: card.uid === view.selectedUid ? '#ffe98a' : playable ? SUITS[card.suit].glow : null,
      dim: screen === 'play' && !playable && card.uid !== view.selectedUid,
    });
  }
  // end turn button
  const b = END_TURN, active = screen === 'play' && g.phase === 'player';
  const bg = c.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  bg.addColorStop(0, active ? '#ffb03a' : '#5a5078'); bg.addColorStop(1, active ? '#e85d1e' : '#3a3355');
  c.fillStyle = bg; roundRect(c, b.x, b.y, b.w, b.h, 16); c.fill();
  c.strokeStyle = '#fff3cf'; c.lineWidth = 2.5; roundRect(c, b.x, b.y, b.w, b.h, 16); c.stroke();
  shadowText(c, active ? 'END TURN ▸' : g.phase === 'over' ? 'DUEL OVER' : 'BATTLING…', b.x + b.w / 2, b.y + 24, 24, '#ffffff');
  text(c, 'your beasts strike', b.x + b.w / 2, b.y + 48, 14, 'rgba(255,255,255,.9)');
  text(c, view.muted ? 'M: sound off' : 'M: sound on · 1-7 select · Enter play', 1146, 724, 13.5, '#9a8fc7');
  text(c, 'Ember>Thorn>Tide>Ember · Star wild', 1146, 748, 13.5, '#9a8fc7');
  if (view.message) shadowText(c, view.message, W / 2, 566, 22, '#ffe98a');
  drawEffects(c, view);
  if (screen === 'win' || screen === 'loss') drawEnd(c, view);
  c.restore();
}

function drawEffects(c, view) {
  for (const p of view.particles) {
    c.globalAlpha = Math.max(0, Math.min(1, p.ttl));
    c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  for (const f of view.floaters) {
    c.globalAlpha = Math.max(0, Math.min(1, f.ttl));
    shadowText(c, f.text, f.x, f.y, f.size, f.color);
  }
  c.globalAlpha = 1;
}

function drawTitle(c, view) {
  const t = view.t;
  // giant moon + fanned hero cards from the real pool
  const mg = c.createRadialGradient(W / 2, 210, 10, W / 2, 210, 340);
  mg.addColorStop(0, 'rgba(255,240,190,.9)'); mg.addColorStop(.4, 'rgba(201,154,255,.35)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = mg; c.beginPath(); c.arc(W / 2, 210, 340, 0, 7); c.fill();
  c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(W / 2, 196, 108, 0, 7); c.fill();
  c.fillStyle = '#241247'; c.beginPath(); c.arc(W / 2 + 44, 172, 92, 0, 7); c.fill();
  view.titleCards.forEach((card, i) => {
    const x = W / 2 - 330 + i * 172, y = 300 + Math.abs(i - 1.5) * 16 + Math.sin(t * 1.6 + i) * 6;
    drawCard(c, { ...card, rot: (i - 1.5) * .07, scale: 1, flip: 1 }, x, y, 158, 218, t, { glow: SUITS[card.suit].glow });
  });
  shadowText(c, 'MOONFALL', W / 2, 108, 92, '#fff3cf');
  shadowText(c, 'MENAGERIE', W / 2, 188, 92, '#c99aff');
  c.fillStyle = 'rgba(12,7,28,.82)'; roundRect(c, 190, 242, 900, 40, 20); c.fill();
  text(c, 'A beast-card duel under the market lanterns — read the Keeper’s intent, counter it, combine your beasts.', W / 2, 262, 19, '#e8e0ff');
  // rules strip: the three combos + counter wheel, each with its glyph
  const rules = [
    ['ember', 'PAIR BOND', 'two same rank: +2/+2'],
    ['tide', 'SUIT TRIO', 'three same suit: heal 3'],
    ['thorn', 'RUN OF THREE', 'ranks in a row: draw + energy'],
    ['star', 'COUNTER', 'Ember>Thorn>Tide>Ember, +2 dmg'],
  ];
  rules.forEach((r, i) => {
    const x = 64 + i * 292;
    c.fillStyle = 'rgba(12,7,28,.9)'; roundRect(c, x, 536, 276, 58, 12); c.fill();
    c.strokeStyle = SUITS[r[0]].main; c.lineWidth = 2; roundRect(c, x, 536, 276, 58, 12); c.stroke();
    drawSuitGlyph(c, r[0], x + 28, 565, 15, SUITS[r[0]].main);
    text(c, r[1], x + 52, 554, 16, '#fff3cf', 'left');
    text(c, r[2], x + 52, 578, 12.5, '#cfc4ff', 'left');
  });
  const b = START_BTN;
  const bg = c.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  bg.addColorStop(0, '#ffb03a'); bg.addColorStop(1, '#e85d1e');
  c.fillStyle = bg; roundRect(c, b.x, b.y, b.w, b.h, 18); c.fill();
  c.strokeStyle = '#fff3cf'; c.lineWidth = 3; roundRect(c, b.x, b.y, b.w, b.h, 18); c.stroke();
  shadowText(c, '▶  START DUEL', b.x + b.w / 2, b.y + b.h / 2, 34, '#ffffff');
  text(c, 'Click / tap a card, then click again (or Enter) to summon · End Turn: your beasts strike · M mute', W / 2, 724, 16, '#9a8fc7');
  text(c, 'Bring the Keeper (28 life) to 0 before your 24 runs out. Guard beasts must be struck first; Swift strikes twice.', W / 2, 750, 16, '#9a8fc7');
  drawEffects(c, view);
}

function drawEnd(c, view) {
  const win = view.screen === 'win', g = view.g;
  c.fillStyle = win ? 'rgba(20,10,50,.62)' : 'rgba(30,4,16,.68)'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(12,7,28,.94)'; roundRect(c, 340, 196, 600, 380, 26); c.fill();
  c.strokeStyle = win ? '#ffd94d' : '#ff5a7a'; c.lineWidth = 4; roundRect(c, 340, 196, 600, 380, 26); c.stroke();
  drawSuitGlyph(c, win ? 'star' : 'ember', W / 2, 272, 40, win ? '#ffe98a' : '#ff7a3c');
  shadowText(c, win ? '★ VICTORY ★' : 'THE LANTERNS DIM', W / 2, 348, win ? 62 : 47, win ? '#ffe98a' : '#ff8fa8');
  text(c, win ? 'The Moonfall Keeper bows — the menagerie is yours tonight.' : 'The Keeper keeps the market… this time. Shuffle and strike back.', W / 2, 398, 19, '#e8e0ff');
  text(c, `You ${Math.max(0, g.you.life)} ♥   ·   Foe ${Math.max(0, g.foe.life)} ♥   ·   Turns ${g.turn}   ·   Score ${g.score}`, W / 2, 448, 24, '#ffffff');
  const b = { x: 490, y: 486, w: 300, h: 64 };
  const bg = c.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  bg.addColorStop(0, '#ffb03a'); bg.addColorStop(1, '#e85d1e');
  c.fillStyle = bg; roundRect(c, b.x, b.y, b.w, b.h, 16); c.fill();
  c.strokeStyle = '#fff3cf'; c.lineWidth = 3; roundRect(c, b.x, b.y, b.w, b.h, 16); c.stroke();
  shadowText(c, '↻  DUEL AGAIN', b.x + b.w / 2, b.y + b.h / 2, 30, '#ffffff');
}
export const AGAIN_BTN = { x: 490, y: 486, w: 300, h: 64 };

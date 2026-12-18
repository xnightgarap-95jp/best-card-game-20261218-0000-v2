// Procedural card illustration: every beast is drawn in canvas from its suit,
// rank and silhouette family — gradient sky, suit weather, layered body,
// horns/wings/fins, glowing eyes and a ground shadow. No image files.
import { SUITS } from './cards.js';

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
export { rr as roundRect };

export function drawSuitGlyph(c, suit, x, y, s, color) {
  c.save(); c.translate(x, y); c.fillStyle = color; c.beginPath();
  if (suit === 'ember') { // flame
    c.moveTo(0, -s); c.bezierCurveTo(s * .7, -s * .2, s * .55, s * .5, 0, s);
    c.bezierCurveTo(-s * .55, s * .5, -s * .7, -s * .2, 0, -s);
  } else if (suit === 'tide') { // droplet over wave
    c.moveTo(0, -s); c.bezierCurveTo(s * .75, s * .1, s * .6, s * .75, 0, s * .75);
    c.bezierCurveTo(-s * .6, s * .75, -s * .75, s * .1, 0, -s);
  } else if (suit === 'thorn') { // leaf diamond
    c.moveTo(0, -s); c.bezierCurveTo(s * .8, -s * .3, s * .7, s * .6, 0, s);
    c.bezierCurveTo(-s * .7, s * .6, -s * .8, -s * .3, 0, -s);
  } else { // four-point star
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? s * .32 : s, a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath();
  }
  c.fill();
  if (suit === 'thorn') { c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = s * .14; c.beginPath(); c.moveTo(0, -s * .8); c.lineTo(0, s * .85); c.stroke(); }
  if (suit === 'ember') { c.fillStyle = '#ffe98a'; c.beginPath(); c.ellipse(0, s * .35, s * .3, s * .45, 0, 0, 7); c.fill(); }
  c.restore();
}

// Deterministic pseudo-random from card identity so art never flickers.
function hash(n) { let x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }

function skyWeather(c, card, x, y, w, h, t) {
  const s = SUITS[card.suit];
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, s.sky[0]); g.addColorStop(.55, s.sky[1]); g.addColorStop(1, s.sky[2]);
  c.fillStyle = g; c.fillRect(x, y, w, h);
  // moon / sun disc behind the beast, position varies by rank
  const mx = x + w * (.24 + hash(card.rank * 3 + card.suit.length) * .5), my = y + h * .26;
  const mg = c.createRadialGradient(mx, my, 2, mx, my, w * .42);
  mg.addColorStop(0, 'rgba(255,244,200,.95)'); mg.addColorStop(.35, s.glow + 'aa'); mg.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = mg; c.beginPath(); c.arc(mx, my, w * .42, 0, 7); c.fill();
  c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(mx, my, w * .13, 0, 7); c.fill();
  // distant ridge silhouettes
  c.fillStyle = 'rgba(0,0,0,.38)'; c.beginPath(); c.moveTo(x, y + h * .78);
  for (let i = 0; i <= 6; i++) c.lineTo(x + (w / 6) * i, y + h * (.62 + hash(card.rank + i * 7) * .18));
  c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.fill();
  // suit weather particles
  for (let i = 0; i < 26; i++) {
    const px = x + hash(i * 13 + card.rank) * w;
    const py = y + ((hash(i * 29) * h + t * (card.suit === 'tide' ? -14 : 20) * (0.4 + hash(i))) % h + h) % h;
    c.globalAlpha = .35 + hash(i * 7) * .6; c.fillStyle = s.glow;
    if (card.suit === 'star') { c.beginPath(); c.arc(px, py, 1.6, 0, 7); c.fill(); }
    else if (card.suit === 'tide') { c.beginPath(); c.arc(px, py, 2.2, 0, 7); c.fill(); }
    else if (card.suit === 'thorn') { c.save(); c.translate(px, py); c.rotate(hash(i) * 3); c.fillRect(-3, -1.2, 6, 2.4); c.restore(); }
    else { c.beginPath(); c.ellipse(px, py, 1.8, 3.2, 0, 0, 7); c.fill(); }
  }
  c.globalAlpha = 1;
}

function beastBody(c, card, cx, cy, w, t) {
  const s = SUITS[card.suit];
  const bob = Math.sin(t * 2 + card.rank) * w * .012;
  cy += bob;
  const dark = 'rgba(10,6,18,.92)', mid = s.deep, lite = s.main;
  c.save(); c.translate(cx, cy);
  // ground shadow
  c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(0, w * .34, w * .34, w * .07, 0, 0, 7); c.fill();
  const wing = (dir) => { // layered wing / fin / leaf fan behind body
    for (let i = 0; i < 3; i++) {
      c.fillStyle = i % 2 ? mid : lite; c.globalAlpha = .85 - i * .15;
      c.beginPath(); c.moveTo(dir * w * .08, -w * .05);
      c.quadraticCurveTo(dir * w * (.42 + i * .05), -w * (.34 - i * .07), dir * w * (.46 + i * .04), w * (.02 + i * .09));
      c.quadraticCurveTo(dir * w * .22, w * .1, dir * w * .08, w * .12); c.fill();
    }
    c.globalAlpha = 1;
  };
  if (card.form === 'bird' || card.form === 'moth') { wing(-1); wing(1); }
  if (card.form === 'serpent') { // coiled S body
    c.strokeStyle = dark; c.lineWidth = w * .17; c.lineCap = 'round'; c.beginPath();
    c.moveTo(-w * .3, w * .3); c.bezierCurveTo(w * .35, w * .34, -w * .38, w * .02, w * .05, -w * .08);
    c.bezierCurveTo(w * .3, -w * .14, w * .26, -w * .3, w * .14, -w * .38); c.stroke();
    c.strokeStyle = lite; c.lineWidth = w * .05; c.beginPath();
    c.moveTo(-w * .3, w * .26); c.bezierCurveTo(w * .3, w * .3, -w * .34, -w * .02, w * .04, -w * .12); c.stroke();
  } else if (card.form === 'moth') {
    const mg2 = c.createLinearGradient(0, -w * .3, 0, w * .35);
    mg2.addColorStop(0, lite); mg2.addColorStop(1, dark);
    c.fillStyle = mg2; c.beginPath(); c.ellipse(0, w * .05, w * .13, w * .3, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,243,207,.55)'; c.lineWidth = w * .018; c.stroke();
    c.fillStyle = s.glow; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(0, w * (-.08 + i * .13), w * .09, w * .035, 0, 0, 7); c.fill(); }
    c.strokeStyle = lite; c.lineWidth = w * .03; // antennae
    for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * w * .04, -w * .24); c.quadraticCurveTo(d * w * .22, -w * .44, d * w * .3, -w * .34); c.stroke(); c.fillStyle = s.glow; c.beginPath(); c.arc(d * w * .3, -w * .34, w * .035, 0, 7); c.fill(); }
  } else { // quadruped / bird torso
    if (card.form === 'quad') { // tail plume + legs
      c.strokeStyle = lite; c.lineWidth = w * .07; c.lineCap = 'round'; c.beginPath();
      c.moveTo(-w * .26, w * .12); c.quadraticCurveTo(-w * .46, -w * .05, -w * .4, -w * .3 + Math.sin(t * 3) * w * .03); c.stroke();
      c.fillStyle = dark;
      for (const lx of [-.2, -.08, .14, .25]) { c.beginPath(); c.ellipse(w * lx, w * .3, w * .045, w * .13, 0, 0, 7); c.fill(); }
    }
    const bg = c.createLinearGradient(0, -w * .3, 0, w * .35);
    bg.addColorStop(0, lite); bg.addColorStop(.55, mid); bg.addColorStop(1, dark);
    c.fillStyle = bg; c.beginPath(); c.ellipse(0, w * .08, w * (card.form === 'bird' ? .21 : .31), w * .27, card.form === 'bird' ? 0 : -.08, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,243,207,.55)'; c.lineWidth = w * .018; c.stroke();
    // glowing chest + suit glyph marking
    const cg = c.createRadialGradient(0, w * .1, 1, 0, w * .1, w * .2);
    cg.addColorStop(0, s.glow + 'dd'); cg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = cg; c.beginPath(); c.ellipse(0, w * .1, w * .17, w * .2, 0, 0, 7); c.fill();
    drawSuitGlyph(c, card.suit, 0, w * .12, w * .09, '#fff3cf');
  }
  // head
  const hx = card.form === 'serpent' ? w * .14 : w * .15;
  const hy = card.form === 'quad' ? -w * .17 : card.form === 'serpent' ? -w * .38 : -w * .27;
  // horns / ears / crest by suit
  c.fillStyle = lite;
  for (const d of [-1, 1]) {
    c.beginPath();
    if (card.suit === 'thorn' || card.suit === 'star') { c.moveTo(hx + d * w * .06, hy - w * .08); c.quadraticCurveTo(hx + d * w * .2, hy - w * .3, hx + d * w * .26, hy - w * .34); c.quadraticCurveTo(hx + d * w * .14, hy - w * .14, hx + d * w * .12, hy - w * .04); }
    else { c.moveTo(hx + d * w * .05, hy - w * .09); c.lineTo(hx + d * w * .17, hy - w * .27); c.lineTo(hx + d * w * .16, hy - w * .02); }
    c.fill();
  }
  const hg = c.createRadialGradient(hx - w * .04, hy - w * .05, 2, hx, hy, w * .2);
  hg.addColorStop(0, lite); hg.addColorStop(1, dark);
  c.fillStyle = hg; c.beginPath(); c.ellipse(hx, hy, w * .17, w * .15, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,243,207,.5)'; c.lineWidth = w * .015; c.stroke();
  // snout / beak
  c.fillStyle = s.glow; c.beginPath();
  if (card.form === 'bird') { c.moveTo(hx + w * .1, hy - w * .02); c.lineTo(hx + w * .3, hy + w * .04); c.lineTo(hx + w * .09, hy + w * .09); }
  else { c.ellipse(hx + w * .13, hy + w * .05, w * .08, w * .05, 0, 0, 7); }
  c.fill();
  // glowing eyes
  for (const d of [0.02, 0.1]) {
    const eg = c.createRadialGradient(hx + w * d, hy - w * .03, 0, hx + w * d, hy - w * .03, w * .05);
    eg.addColorStop(0, '#fff'); eg.addColorStop(.4, s.glow); eg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = eg; c.beginPath(); c.arc(hx + w * d, hy - w * .03, w * .05, 0, 7); c.fill();
  }
  c.restore();
}

// Full illustration clipped into the card's art window.
export function drawCardArt(c, card, x, y, w, h, t) {
  c.save(); rr(c, x, y, w, h, 8); c.clip();
  skyWeather(c, card, x, y, w, h, t);
  beastBody(c, card, x + w / 2, y + h * .56, w, t);
  const vg = c.createLinearGradient(x, y + h * .7, x, y + h);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)');
  c.fillStyle = vg; c.fillRect(x, y, w, h);
  c.restore();
}

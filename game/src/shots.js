// Deterministic screenshot scenes (?shot=cover|title|win|loss). Each stages a
// real game state through the same engine objects the live game uses — real
// cards, real intent, real combo banner and damage numbers — then freezes
// time so the frame is identical on every capture.
import { makeCard } from './cards.js';
import { newGame } from './engine.js';

function put(side, list) {
  side.board = list.map(([suit, rank, buff]) => {
    const card = makeCard(suit, rank);
    if (buff) { card.atk += buff; card.hp += buff; card.maxHp += buff; }
    card.placed = true; card.flip = 1;
    return card;
  });
}
function hand(side, list) {
  side.hand = list.map(([suit, rank]) => { const c = makeCard(suit, rank); c.flip = 1; return c; });
}
function sparks(cx, cy, color, n, spread = 190) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, r = 40 + ((i * 67) % spread);
    out.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * .55, vx: 0, vy: 0, r: 2 + (i % 4), color, ttl: 1 });
  }
  return out;
}

export function stageShot(name, seed = 7) {
  const g = newGame(seed);
  const view = { particles: [], floaters: [], banner: null, glowUids: new Set(), selectedUid: null, message: null };
  if (name === 'title') return { g, screen: 'title', ...view };
  // Mid-duel table shared by cover/win/loss so all three read as one game.
  put(g.foe, [['thorn', 7], ['ember', 8], ['star', 6]]);
  put(g.you, [['ember', 7, 2], ['tide', 7, 2], ['thorn', 8]]);
  hand(g.you, [['star', 9], ['thorn', 5], ['tide', 4], ['ember', 3], ['star', 2]]);
  hand(g.foe, [['tide', 8], ['ember', 4], ['thorn', 3], ['star', 5], ['tide', 2]]);
  g.turn = 6;
  g.you.life = 18; g.foe.life = 13;
  g.you.energy = 3; g.you.maxEnergy = 6;
  g.intent = { kind: 'summon', label: 'Intent: summon Abyss Eel (7/9)', hint: 'Counter: play Thorn for +2' };
  if (name === 'cover') {
    view.banner = { text: '✦ PAIR BOND +2/+2 ✦', ttl: 2 };
    for (const card of g.you.board.slice(0, 2)) view.glowUids.add(card.uid);
    view.selectedUid = g.you.hand[0].uid;
    view.floaters = [
      { x: 474, y: 556, text: '+2/+2', color: '#ffe98a', size: 30, ttl: 2 },
      { x: 640, y: 556, text: '+2/+2', color: '#ffe98a', size: 30, ttl: 2 },
      { x: 762, y: 168, text: '-6 COUNTER!', color: '#ff5a4d', size: 36, ttl: 2 },
      { x: 284, y: 58, text: '-1 Spark', color: '#ffb03a', size: 22, ttl: 2 },
    ];
    g.foe.board[1].flash = 0.45;
    view.particles = [...sparks(555, 430, '#ffe98a', 42), ...sparks(640, 190, '#ff7a3c', 26, 130)];
    return { g, screen: 'play', ...view };
  }
  if (name === 'win') {
    g.foe.life = 0; g.you.life = 14; g.winner = 'you'; g.phase = 'over'; g.score = 670;
    view.particles = [...sparks(640, 330, '#ffd94d', 70, 330), ...sparks(640, 200, '#c99aff', 40, 260)];
    return { g, screen: 'win', ...view };
  }
  g.you.life = 0; g.foe.life = 9; g.winner = 'foe'; g.phase = 'over'; g.score = 30;
  view.particles = sparks(640, 330, '#ff5a7a', 30, 260);
  return { g, screen: 'loss', ...view };
}

// Rules engine: turns, energy, three combo families, counter-suit combat,
// traits, and the opponent whose next move is always telegraphed as an intent
// the player can read and counter (Guard up, save a counter-suit beast, race).
import { buildDeck, COUNTERS, mulberry32 } from './cards.js';

export const BOARD_MAX = 4;
export const HAND_MAX = 7;

export function newGame(seed = 1) {
  const rng = mulberry32(seed * 7919 + 13);
  const g = {
    rng, turn: 1, phase: 'player', // player | combat | foe | over
    you: { life: 24, energy: 3, maxEnergy: 3, deck: buildDeck(rng), hand: [], board: [] },
    foe: { life: 28, energy: 3, maxEnergy: 3, deck: buildDeck(rng), hand: [], board: [] },
    intent: null, log: [], combosSeen: new Set(), winner: null, score: 0,
  };
  for (let i = 0; i < 5; i++) { draw(g, g.you); draw(g, g.foe); }
  // The Keeper opens with one beast already on the table — counter it early
  // or it chips your life every turn.
  const opener = g.foe.deck.pop();
  opener.placed = true; opener.flip = 1;
  g.foe.board.push(opener);
  planIntent(g);
  return g;
}

export function draw(g, side) {
  if (!side.deck.length || side.hand.length >= HAND_MAX) return null;
  const card = side.deck.pop();
  card.placed = false; card.flip = 0;
  side.hand.push(card);
  return card;
}

function say(g, text) { g.log.push(text); if (g.log.length > 4) g.log.shift(); }

// --- combos: three distinct ways cards combine, checked on every summon ---
export function detectCombos(g, side, justPlayed) {
  const board = side.board, found = [];
  const sameRank = board.filter(c => c.rank === justPlayed.rank);
  if (sameRank.length >= 2 && !g.combosSeen.has('pair' + justPlayed.rank + side.life)) {
    for (const c of sameRank) { c.atk += 2; c.hp += 2; c.maxHp += 2; }
    found.push({ kind: 'pair', label: 'PAIR BOND +2/+2', cards: sameRank });
  }
  const sameSuit = board.filter(c => c.suit === justPlayed.suit);
  if (sameSuit.length >= 3) {
    side.life = Math.min(30, side.life + 3);
    for (const c of sameSuit) c.hp = Math.min(c.maxHp, c.hp + 2);
    found.push({ kind: 'trio', label: 'SUIT TRIO · heal 3', cards: sameSuit });
  }
  const ranks = [...new Set(board.map(c => c.rank))].sort((a, b) => a - b);
  for (let i = 0; i + 2 < ranks.length; i++) {
    if (ranks[i + 1] === ranks[i] + 1 && ranks[i + 2] === ranks[i] + 2 && ranks.includes(justPlayed.rank)) {
      side.energy += 1;
      const drawn = draw(g, side);
      found.push({ kind: 'run', label: 'RUN OF THREE · +1 energy, draw', cards: board.filter(c => ranks.slice(i, i + 3).includes(c.rank)), drawn });
      break;
    }
  }
  return found;
}

export function canPlay(g, card) {
  return g.phase === 'player' && card.cost <= g.you.energy && g.you.board.length < BOARD_MAX;
}

// Play a hand card to the board. Returns events for animation/sound.
export function playCard(g, side, card) {
  const events = [];
  side.hand = side.hand.filter(c => c !== card);
  side.energy -= card.cost;
  card.placed = true; card.summonedTurn = g.turn;
  side.board.push(card);
  events.push({ type: 'summon', card, side });
  if (card.trait === 'Spark') {
    const target = side === g.you ? g.foe : g.you;
    target.life -= 1; events.push({ type: 'heroHit', side: target, amount: 1, card });
  }
  if (card.trait === 'Bloom') { side.life = Math.min(30, side.life + 2); events.push({ type: 'heal', side, amount: 2, card }); }
  const combos = detectCombos(g, side, card);
  for (const combo of combos) {
    events.push({ type: 'combo', combo, side });
    if (card.trait === 'Echo' && combo.kind !== 'run') { const d = draw(g, side); if (d) events.push({ type: 'draw', card: d, side }); }
    say(g, combo.label);
  }
  checkEnd(g);
  return events;
}

// One strike: counter-suit deals +2. Guard beasts must be struck first.
export function strikeTarget(attacker, defendingBoard) {
  const guards = defendingBoard.filter(c => c.trait === 'Guard');
  const pool = guards.length ? guards : defendingBoard;
  if (!pool.length) return null;
  // Prefer a target this attacker counters, else the weakest.
  return pool.find(c => COUNTERS[attacker.suit] === c.suit) ||
    [...pool].sort((a, b) => a.hp - b.hp)[0];
}
export function strikeDamage(attacker, defender) {
  return attacker.atk + (defender && COUNTERS[attacker.suit] === defender.suit ? 2 : 0);
}

// Resolve a whole side's attack phase into an ordered event list the table
// animates one strike at a time (lunge, flash, damage number, death).
export function attackPhase(g, side) {
  const foe = side === g.you ? g.foe : g.you;
  const events = [];
  for (const attacker of [...side.board]) {
    if (attacker.hp <= 0 || foe.life <= 0) continue;
    const swings = attacker.trait === 'Swift' ? 2 : 1;
    for (let s = 0; s < swings; s++) {
      const defender = strikeTarget(attacker, foe.board.filter(c => c.hp > 0));
      const dmg = strikeDamage(attacker, defender);
      if (defender) {
        defender.hp -= dmg;
        events.push({ type: 'strike', attacker, defender, amount: dmg, counter: COUNTERS[attacker.suit] === defender.suit });
        if (defender.hp <= 0) events.push({ type: 'death', card: defender, side: foe });
      } else {
        foe.life -= dmg;
        events.push({ type: 'heroHit', side: foe, amount: dmg, card: attacker });
      }
      if (foe.life <= 0) break;
    }
  }
  foe.board = foe.board.filter(c => c.hp > 0);
  side.board = side.board.filter(c => c.hp > 0);
  checkEnd(g);
  return events;
}

// --- opponent: intent is planned a turn ahead and shown to the player ---
export function planIntent(g) {
  const foe = g.foe;
  const affordable = foe.hand.filter(c => c.cost <= foe.maxEnergy + 1).sort((a, b) => b.rank - a.rank);
  if (foe.board.length >= BOARD_MAX || !affordable.length) {
    g.intent = foe.board.length
      ? { kind: 'surge', label: 'Intent: SURGE — all beasts +1 ATK', hint: 'Counter: Guard or race face' }
      : { kind: 'strike', label: 'Intent: MOONFALL — 3 damage to you', hint: 'Counter: heal (Bloom / Trio)' };
  } else {
    const card = affordable[0];
    g.intent = { kind: 'summon', card, label: `Intent: summon ${card.name} (${card.atk}/${card.hp})`, hint: `Counter: play ${counterOf(card.suit)} for +2` };
  }
  return g.intent;
}
function counterOf(suit) {
  const k = Object.keys(COUNTERS).find(s => COUNTERS[s] === suit);
  return k ? k[0].toUpperCase() + k.slice(1) : 'any suit (Star is wild)';
}

export function executeIntent(g) {
  const foe = g.foe, events = [];
  foe.maxEnergy = Math.min(8, foe.maxEnergy + (g.turn > 1 ? 1 : 0));
  foe.energy = foe.maxEnergy;
  draw(g, foe);
  const intent = g.intent;
  if (intent.kind === 'summon' && foe.hand.includes(intent.card) && foe.board.length < BOARD_MAX && intent.card.cost <= foe.energy) {
    events.push(...playCard(g, foe, intent.card));
  } else if (intent.kind === 'surge') {
    for (const c of foe.board) c.atk += 1;
    events.push({ type: 'surge', side: foe });
  } else if (intent.kind === 'strike') {
    g.you.life -= 3;
    events.push({ type: 'heroHit', side: g.you, amount: 3, card: null });
  }
  // Spend leftover energy on a second small beast when possible.
  const extra = foe.hand.filter(c => c.cost <= foe.energy && foe.board.length < BOARD_MAX).sort((a, b) => a.cost - b.cost)[0];
  if (extra) events.push(...playCard(g, foe, extra));
  checkEnd(g);
  return events;
}

export function startPlayerTurn(g) {
  g.turn += 1;
  g.you.maxEnergy = Math.min(8, g.you.maxEnergy + 1);
  g.you.energy = g.you.maxEnergy;
  draw(g, g.you);
  g.phase = 'player';
  planIntent(g);
}

export function checkEnd(g) {
  if (g.foe.life <= 0 && g.you.life > 0) { g.winner = 'you'; g.phase = 'over'; }
  else if (g.you.life <= 0) { g.winner = 'foe'; g.phase = 'over'; }
  if (g.phase === 'over') g.score = Math.max(0, g.you.life) * 10 + g.turn * 5 + (g.winner === 'you' ? 500 : 0);
  return g.winner;
}

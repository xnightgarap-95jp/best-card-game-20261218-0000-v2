// Card pool for Moonfall Menagerie: four suits told apart by colour AND shape.
// Ember (flame triangle) beats Thorn (leaf diamond), Thorn beats Tide (wave
// droplet), Tide beats Ember. Star (four-point star) is wild: it counters
// nothing and is countered by nothing, but its beasts carry Swift.

export const SUITS = {
  ember: { label: 'Ember', shape: 'flame', main: '#ff7a3c', deep: '#8f2d12', glow: '#ffb03a', sky: ['#3a1408', '#7a2a10', '#c85a1e'] },
  tide:  { label: 'Tide',  shape: 'droplet', main: '#2fd4e8', deep: '#0b4a63', glow: '#8ff2ff', sky: ['#041e33', '#0a4a6e', '#1288a8'] },
  thorn: { label: 'Thorn', shape: 'leaf', main: '#7ee05a', deep: '#1d5c22', glow: '#c8ff8a', sky: ['#0a2a12', '#1d5c2e', '#3f9e4d'] },
  star:  { label: 'Star',  shape: 'star', main: '#c99aff', deep: '#4a2a7a', glow: '#ffe98a', sky: ['#170b33', '#3a2070', '#6a3fb8'] },
};
export const SUIT_KEYS = Object.keys(SUITS);
export const COUNTERS = { ember: 'thorn', thorn: 'tide', tide: 'ember', star: null };

// One named beast per suit and rank 2..9. `form` picks the silhouette family
// the illustrator draws; `trait` is a real rule, not flavour.
const NAMES = {
  ember: ['Cinder Kit', 'Ash Moth', 'Coal Hound', 'Flare Vixen', 'Magma Ram', 'Pyre Owl', 'Ember Drake', 'Solar Roc'],
  tide: ['Pond Newt', 'Foam Crab', 'Reed Otter', 'Brine Serpent', 'Pearl Ray', 'Storm Gull', 'Abyss Eel', 'Moon Leviathan'],
  thorn: ['Moss Mouse', 'Briar Hare', 'Fern Stag', 'Venom Adder', 'Thorn Boar', 'Canopy Lynx', 'Root Bear', 'Elder Treant'],
  star: ['Dust Sprite', 'Comet Moth', 'Orbit Cat', 'Nova Fox', 'Eclipse Owl', 'Quasar Serpent', 'Astral Stag', 'Void Phoenix'],
};
const FORMS = ['quad', 'moth', 'quad', 'bird', 'quad', 'bird', 'serpent', 'bird'];
const TRAIT_BY_SUIT = { ember: 'Spark', tide: 'Echo', thorn: 'Guard', star: 'Swift' };
export const TRAIT_TEXT = {
  Spark: 'Spark · 1 to foe',
  Echo: 'Echo · draw combo',
  Guard: 'Guard · struck 1st',
  Swift: 'Swift · strikes x2',
  Bloom: 'Bloom · heal 2',
};

let nextUid = 1;
export function makeCard(suit, rank) {
  const cost = Math.max(1, Math.ceil(rank / 2) - (rank >= 8 ? 1 : 0));
  const atk = rank - 1 + (suit === 'ember' ? 1 : 0);
  const hp = rank + 1 + (suit === 'thorn' ? 2 : suit === 'tide' ? 1 : 0);
  const trait = rank === 5 ? 'Bloom' : TRAIT_BY_SUIT[suit];
  return {
    uid: nextUid++, suit, rank, cost, atk, hp, maxHp: hp, trait,
    name: NAMES[suit][rank - 2], form: FORMS[rank - 2],
    // animation/render state, mutated by the table renderer
    x: 0, y: 0, tx: 0, ty: 0, rot: 0, scale: 1, flip: 1, flash: 0, lunge: 0, born: 0, placed: false,
  };
}

// A 32-card deck: every suit/rank once. Seeded shuffle keeps shots honest.
export function buildDeck(rng) {
  const deck = [];
  for (const suit of SUIT_KEYS) for (let rank = 2; rank <= 9; rank++) deck.push(makeCard(suit, rank));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

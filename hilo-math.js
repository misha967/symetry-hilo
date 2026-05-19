/**
 * SYMETRY HI-LO — Math Engine
 * Target RTP: 96% on each individual bet
 *
 * Odds are calculated dynamically based on current card:
 * - P(higher) = cards strictly higher / remaining cards
 * - P(lower)  = cards strictly lower  / remaining cards
 * - P(equal)  = cards equal in rank   / remaining cards
 *
 * Payout = (1 / P(outcome)) * RTP_FACTOR
 * RTP_FACTOR = 0.96 → each bet returns 96% in expectation
 */

const RTP = 0.96;

// Card ranks: 2..14 (14 = Ace high)
const RANKS = [2,3,4,5,6,7,8,9,10,11,12,13,14];
const RANK_NAMES = {
  2:'2', 3:'3', 4:'4', 5:'5', 6:'6', 7:'7', 8:'8',
  9:'9', 10:'10', 11:'J', 12:'Q', 13:'K', 14:'A'
};
const SUITS = ['♠','♥','♦','♣'];
const SUIT_COLORS = { '♠':'black', '♥':'red', '♦':'red', '♣':'black' };

// ─── DECK ────────────────────────────────────────────────────
function createDeck() {
  const deck = [];
  for (const rank of RANKS) {
    for (const suit of SUITS) {
      deck.push({ rank, suit, name: RANK_NAMES[rank], color: SUIT_COLORS[suit] });
    }
  }
  return shuffle(deck);
}

function shuffle(deck) {
  const d = [...deck];
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

// ─── ODDS CALCULATION ────────────────────────────────────────
/**
 * Given current card rank and remaining deck,
 * compute probabilities and payouts for HI / LO / EQUAL
 *
 * @param {number} currentRank - rank of the current face-up card
 * @param {array}  remaining   - remaining cards in deck
 * @returns {{ hi, lo, equal }} each with { prob, payout, display }
 */
function computeOdds(currentRank, remaining) {
  const total = remaining.length;
  if (total === 0) return null;

  const hiCards  = remaining.filter(c => c.rank > currentRank).length;
  const loCards  = remaining.filter(c => c.rank < currentRank).length;
  const eqCards  = remaining.filter(c => c.rank === currentRank).length;

  function toPayout(count) {
    if (count === 0) return null; // impossible bet
    const prob = count / total;
    const fair = 1 / prob;
    return parseFloat((fair * RTP).toFixed(2));
  }

  function toDisplay(count) {
    if (count === 0) return '—';
    const prob = count / total;
    return (prob * 100).toFixed(0) + '%';
  }

  return {
    hi:    { prob: hiCards/total,  count: hiCards,  payout: toPayout(hiCards),  display: toDisplay(hiCards)  },
    lo:    { prob: loCards/total,  count: loCards,  payout: toPayout(loCards),  display: toDisplay(loCards)  },
    equal: { prob: eqCards/total,  count: eqCards,  payout: toPayout(eqCards),  display: toDisplay(eqCards)  },
  };
}

/**
 * Evaluate a bet outcome
 * @param {string} choice     - 'hi' | 'lo' | 'equal'
 * @param {number} currentRank
 * @param {object} nextCard
 * @param {object} odds       - from computeOdds
 * @param {number} stake
 * @returns {{ won, payout, net, nextRank }}
 */
function evaluateBet(choice, currentRank, nextCard, odds, stake) {
  let won = false;
  if (choice === 'hi')    won = nextCard.rank > currentRank;
  if (choice === 'lo')    won = nextCard.rank < currentRank;
  if (choice === 'equal') won = nextCard.rank === currentRank;

  const multiplier = won ? (odds[choice].payout || 0) : 0;
  const payout     = won ? parseFloat((stake * multiplier).toFixed(2)) : 0;
  const net        = parseFloat((payout - stake).toFixed(2));

  return { won, multiplier, payout, net };
}

// ─── STREAK MULTIPLIER ───────────────────────────────────────
// When riding a streak, cumulative multiplier compounds
function compoundMultiplier(multipliers) {
  return parseFloat(multipliers.reduce((acc, m) => acc * m, 1).toFixed(2));
}

// ─── EXPORTS ─────────────────────────────────────────────────
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createDeck, shuffle, computeOdds, evaluateBet, compoundMultiplier, RANK_NAMES, SUITS, SUIT_COLORS, RTP };
} else {
  window.HiLoMath = { createDeck, shuffle, computeOdds, evaluateBet, compoundMultiplier, RANK_NAMES, SUITS, SUIT_COLORS, RTP };
}

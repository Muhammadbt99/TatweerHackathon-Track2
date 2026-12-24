// "Run the cafe": six made-up trains on why.html. Three times you guess how many meals to cook, three times some
// groups have tapped "I'm coming" first. Both halves get the same spread of quiet, normal and busy trains, so
// neither is easier by luck, and the score is only what the player did. Nothing here is a real count.
const PAIRS = [[2, 3], [8, 9], [17, 16]];
export const MOST = 20; // meals you can cook

const shuffled = (list, random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// six rounds: { came, told }. told: how many said so before (about two in three), or null when you must guess.
export function newGame(random = Math.random) {
  const swap = PAIRS.map(p => (random() < 0.5 ? p : [p[1], p[0]]));
  const half = (side, told) => shuffled(swap.map(p => p[side]), random).map(came => ({ came, told: told ? Math.ceil(came * 2 / 3) : null }));
  return [...half(0, false), ...half(1, true)];
}
export const outcome = (cooked, came) => ({ binned: Math.max(0, cooked - came), missed: Math.max(0, came - cooked) });
// what the player did: { guess: { binned, missed }, told: { binned, missed } }
export function tally(rounds, cooked) {
  const sum = { guess: { binned: 0, missed: 0 }, told: { binned: 0, missed: 0 } };
  rounds.forEach((r, i) => { const o = outcome(cooked[i], r.came), s = sum[r.told === null ? 'guess' : 'told']; s.binned += o.binned; s.missed += o.missed; });
  return sum;
}

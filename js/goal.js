// "We're going to this cafe": a place's own link (./?go=almaha-cafe), for its Instagram, WhatsApp or map page.
// Whoever opens it gets a day planned around that place. The link says which place and nothing else.
import { comfyPlan, inTheDark, tryPlace } from './planner.js';

export const goalLink = (id, base) => new URL(`./?go=${encodeURIComponent(id)}`, base).href;

// Another place of the same kind steps aside: a cafe's own link never sends people to a different cafe.
// The order with `id` in it, giving up as few of the other places as needed: { order, dropped }.
// Of two equal choices, the festival stays, and no fort or dune is pushed into the dark if it can be helped.
// null: these trains leave no time for it, even alone.
export function withGoal(trip, order, id, data) {
  if (order.includes(id)) return { order, dropped: [] };
  const byId = new Map(data.places.map(p => [p.id, p]));
  const dark = list => inTheDark(comfyPlan(trip, list, data), byId, trip.date).filter(x => x !== id);
  const already = new Set(order.length ? dark(order) : []);
  const festival = keep => keep.some(x => byId.get(x)?.kind === 'festival');
  const others = order.filter(x => byId.get(x)?.kind !== byId.get(id)?.kind);
  const sets = Array.from({ length: 2 ** others.length }, (_, mask) => others.filter((_, i) => mask & (1 << i)))
    .sort((a, b) => b.length - a.length || festival(b) - festival(a));
  for (const keep of sets) {
    const tried = tryPlace(trip, keep, id, data);
    if (tried.fits && dark(tried.order).every(x => already.has(x))) return { order: tried.order, dropped: order.filter(x => !keep.includes(x)) };
  }
  return null;
}

// The rules of the Liwa passport (passport.html), apart from the page so they can be tested.
// Stamps are { pageId: 'YYYY-MM-DD' }: the day each page was stamped. They stay on this phone.

// Only stamps for pages we still have: a page taken out of data/passport.json must not count.
export const stampsFor = (pages, saved) =>
  Object.fromEntries(pages.filter(p => saved?.[p.id]).map(p => [p.id, saved[p.id]]));

export const isRight = (page, choice) => choice === page.answer;

// A page is stamped once: answering it again later keeps the first day.
export const addStamp = (stamps, id, date) => (stamps[id] ? stamps : { ...stamps, [id]: date });

export const isFull = (pages, stamps) => pages.length > 0 && pages.every(p => stamps[p.id]);

// The next page without a stamp after this one, going round to the start. null when all are stamped.
export function nextPage(pages, stamps, id = null) {
  const at = pages.findIndex(p => p.id === id);
  const order = [...pages.slice(at + 1), ...pages.slice(0, at + 1)];
  return order.find(p => !stamps[p.id])?.id ?? null;
}

// The day the last stamp was added.
export const lastDay = stamps => Object.values(stamps).sort().at(-1) ?? null;

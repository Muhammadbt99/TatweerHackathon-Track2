// Each place's own page on Google Maps, by Google's number for it, so "Map" opens the place and not a bare pin: today's
// hours, photos and the way there. Each one was opened and its name and position compared on 25 Dec 2026.
// Not here: a place Google does not have, and Sables Cafe, whose own hours differ from Google's.
const PAGES = {
  'al-artaa': '7405516026363850581',
  'al-dhafra-walk': '10952601340162373626',
  'al-izdihar': '8283079041339166142',
  'almaha-cafe': '6707315115947147679',
  'asmaa': '8755188468535271250',
  'concept': '8940642122504013464',
  'latte-cafe': '5473659781896789697',
  'liwa-dates-mz': '2673108553559092494',
  'liwa-dates-store': '12839864101454221933',
  'liwa-hotel': '11333993810404934246',
  'mezairaa-fort': '7089195719559345752',
  'node/14475724201': '12541082352398125764',
  'node/14489662101': '17687749771728308044',
  'node/4304894213': '637268322030034086',
  'node/4304966592': '3323820049550973294',
  'node/4305002091': '5898698065897673779',
  'node/4838745021': '11782538732737736093',
  'saddle': '17489609914535603357',
};
// Google has today's hours for these and we have none.
const HOURS = new Set(['node/14475724201', 'node/4304894213', 'node/4304966592']);

export const pageLink = number => `https://www.google.com/maps?cid=${number}`;
export const googlePage = id => (Object.hasOwn(PAGES, id) ? pageLink(PAGES[id]) : null);
export const hoursOnGoogle = id => HOURS.has(id);

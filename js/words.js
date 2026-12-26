// Every word in the app, in both languages, in one place.
// A fluent Arabic speaker checked the app. New or changed Arabic needs the same check.
// {curly} parts are filled in by the app.
import { DAY, addDays, clockText } from './time.js';

export const WORDS = {
  en: {
    appName: 'Qadimoon',
    myTrain: 'My trip', myDay: 'My day', now: 'Now',
    otherLanguage: 'العربية',

    // My train
    hero: 'A few hours in {station}?',
    youHave: 'You have',
    hm: '{h} h {m} min', hOnly: '{h} h', mOnly: '{m} min',
    station: 'My station', coming: 'coming soon',
    day: 'Day', today: 'Today, {date}',
    people: 'people', person: 'person', inTheirApp: 'Book in their app', fewer: 'One fewer', more: 'One more', comma: ', ',
    arrives: 'My train arrives', leaves: 'My train home leaves',
    nextDay: 'next day',
    noTimes: 'We have no timetable for this day. Check your ticket.', moreTrains: 'More trains stop here. Type the times on your ticket.',
    planIt: 'Plan my day',
    badTime: 'Type it like 13:50',
    needBoth: 'Pick both times first', typeBoth: 'Type the times on your ticket',
    ways: { title: 'How are you coming?', train: 'Train', car: 'Car', bus: 'Bus', taxi: 'Taxi', tour: 'Tour' },
    startFrom: 'Start from', towns: { 'town-liwa': 'Liwa town', 'town-madinat-zayed': 'Madinat Zayed town' },

    // My day
    leaveBy: 'For the {time} train, leave by',
    spare: '{time} to spare', noSpare: 'No time to spare',
    taxis: 'Taxis about Dh {cost}', taxisMany: '{cars} taxis, about Dh {cost}', estimate: 'our estimate', taxiThere: 'Taxi there: about Dh {cost}',
    trainArrives: 'You arrive', drive: 'About {n} min drive', byTaxi: 'About {n} min by taxi',
    until: 'until {time}', opensAt: 'You get there {time}, before it opens', checkOpen: 'Check it’s open', ownerAgreed: 'Owner agreed',
    backAt: 'Back at the station', before: '{n} min before your train', sooner: '10 min sooner', later10: '10 min later',
    trainHome: 'Your train home',
    edit: 'Change {place}', earlier: 'Move earlier', later: 'Move later', swap: 'Swap', remove: 'Remove',
    stillTime: 'You still have {time}', add: 'Add a place', addTitle: 'Add a place', swapTitle: 'Instead of {place}',
    tooShort: 'Would be {n} min too long', tooShortBy: 'Would add {extra}; you have {spare}',
    closedThen: 'Closed then', farAway: 'We don’t know the drive', full: 'That’s plenty for one day',
    tell: 'Tell them', call: 'Call them',
    tellIntro: 'This is the message. You press send.', tellCall: 'Call and say this. They will see your number.', tellOpen: 'Will you be open then?', openWhatsApp: 'Open WhatsApp', openInstagram: 'Copy and open Instagram', tellInstagram: 'Paste it in a message to them. You press send.', callInstead: 'Call {phone}',
    tripCard: 'Your trip', tripOpen: 'Open my day', tripNow: 'Back to my day', tripEnd: 'End my trip', eventsTitle: 'Events you could do',
    food: { facts: { 'no-steps': 'No steps', 'family-seating': 'Family seating', toilet: 'Toilet', 'prayer-room': 'Prayer room', 'takes-cards': 'Takes cards', 'big-groups': 'Groups of 10 or more', 'lang-ar': 'We speak Arabic', 'lang-en': 'We speak English', 'lang-hi': 'We speak Hindi', 'lang-ur': 'We speak Urdu' }, openWhen: 'When you arrive', openNow: 'Now', openTrip: 'Your trip: {date}, {time}', openShut: 'Closed then: {n}', pageTitle: 'Food in Liwa', title: 'Where to eat', near: 'Near', local: 'Local businesses', more: 'Places to eat', menu: 'Menu', hideMenu: 'Hide menu', prices: 'Prices', hidePrices: 'Hide prices', directions: 'Directions', call: 'Call', whatsapp: 'WhatsApp', share: 'Share', km: '{n} km from {station} station', here: 'At {station} station', price: 'Dh {n}', noMenu: 'No menu yet.', none: 'No local businesses near this station yet.', offline: 'Menus need a connection. The places below work offline.', hello: 'Hello! I found {name} on Qadimoon.', shareText: '{name} on Qadimoon: menu and directions', kind: { restaurant: 'Restaurant', cafe: 'Cafe', stall: 'Stall', shop: 'Shop', farm: 'Farm', hotel: 'Hotel or camp', tour: 'Tours or car hire', other: 'Local business' }, add: 'Run a place? Add it free', order: 'Order on WhatsApp', basket: '{n} items · {total}', basketOne: '1 item · {total}', more1: 'One more {item}', less1: 'One less {item}', payAtPickup: 'Pay when you pick it up.', orderHello: 'Hello {name}! An order from Qadimoon:', orderLine: '{n} × {item}', orderLinePrice: '{n} × {item}: {price}', orderTotal: 'Total: {total}', orderTrain: 'I am coming on the {time} train, {date}.', orderRoad: 'I am coming on {date}, any time after {time}.', orderRoadHome: 'Please have it ready for me to take home. I set off home at {time}.', when: 'When do you want it?', whenArrive: 'When I arrive', whenHome: 'To take home', orderHome: 'Please have it ready for me to take home. My train leaves at {train}, so I must be at the station by {back}.', orderPay: 'I will pay when I pick it up.', soldOut: 'Sold out today', status: { open: 'Open now', busy: 'Busy now', closed: 'Closed today' }, checkFirst: 'Call or message them before you go.', report: 'Report this listing', reportSure: 'Report this listing as wrong or not real?', reported: 'Thank you. We will check it.', copied: 'Link copied. Paste it in any chat.' },
    weather: { title: 'Weather and what to bring', day: 'Up to {max}° in the day.', dayNight: 'Up to {max}° in the day, {min}° at night.', hot: 'Very hot: two litres of water each, a hat and sun cream. Dunes are best early or late.', warm: 'Warm: water, a hat and sun cream.', cool: 'Cold at night: bring a warm layer.', windy: 'Windy: sunglasses and a scarf for blowing sand.', rain: 'Rain likely: the roads to the dunes can be slow.', mild: 'Mild: water and a hat are enough.' },
    tripPage: { pageTitle: 'A day in Liwa', kicker: 'A shared day', titleNone: 'A day in Liwa', none: 'This link is not a day we can show. Ask for it again.', offline: 'This needs a connection the first time.', note: 'Drive times are estimates.', own: 'Plan your own day' },
    history: { title: 'Your past trips', places: '{n} places', place: '1 place', none: 'No places', again: 'Plan this again', share: 'Share', clear: 'Clear past trips', clearSure: 'Clear your past trips from this phone?', note: 'Kept only on this phone.' },
    ownTrains: { title: 'Visitors by train today', more: 'The next two weeks', none: 'No more trains reach {station} today.', arrives: '{time} train arrives', post: 'Post for this train', text: '{name}: open for the {time} train at {station} station. Menu and directions: {link}', textClosed: '{name} on Qadimoon: menu and directions: {link}' },
    ask: { pageTitle: 'Ask about Liwa', kicker: 'Your guide', title: 'Ask about Liwa', lede: 'Trains, places, food and getting around. Answers come only from what this app knows.', label: 'Your question', placeholder: 'For example: when is the last train back?', send: 'Ask', thinking: 'Finding the answer…', try1: 'When is the last train back to Abu Dhabi today?', try2: 'Where can I eat near Liwa station?', try3: 'How do I get to Tal Moreeb from the station?', you: 'You', guide: 'Qadimoon', cannot: 'Sorry, I can’t answer that one. Try asking another way.', busy: 'Many people are asking right now. Try again in a minute.', off: 'Asking needs a connection.', none: 'Asking is not available right now. Everything else in the app works.', tooLong: 'Please keep your question under 300 letters.', note: 'Your question goes to Claude, an AI service made by Anthropic, together with our data. We keep nothing. Please don’t type names or phone numbers. AI can be wrong: trust the time on your ticket.', back: 'Plan your day' },
    own: { wantScreen: 'I’d like the free screen that shows who is coming. We’ll get in touch.', facts: 'Good to know', factsWhy: 'Tap what is true. Visitors see only what you tap.', forScreen: 'The screen is for places on our list, so add yours first.', pageTitle: 'Your business', kicker: 'For businesses', addTitle: 'Add your business', addLede: 'Free. We are students, Team TechNebula. We check each business before visitors see it. You can change or delete it from this phone.', editTitle: 'Change your listing', name: 'Business name', kind: 'What is it?', about: 'One line about it', where: 'Where exactly?', here: 'I am at my business now', hereWhy: 'Tap to use this spot. Visitors get directions to it.', openMaps: 'Open Google Maps', finding: 'Finding your place…', badLink: 'We couldn’t find a place in that link. In Google Maps, open your business and tap Share.', noNet: 'No connection. Try the link again.', placeSet: 'Place set', paste: 'Or paste its Google Maps link', pasteHow: 'In Google Maps, open your business, tap Share and copy the link.', set: 'Set: {lat}, {lon}', fromStation: '{n} km from {station} station', check: 'Check on the map', phone: 'Phone (optional)', whatsapp: 'WhatsApp number', samePhone: 'Same number on WhatsApp', cover: 'Main photo', coverAdd: 'Add a photo', more: 'Menu and prices (optional)', menuTitle: 'Menu or prices', item: 'Item', price: 'Price (Dh)', priceShort: 'Dh', itemAdd: 'Add an item', itemPhoto: 'Photo', remove: 'Remove', save: 'Save', saving: 'Saving…', saved: 'Saved.', todaySaved: 'Visitors see it now.', todayTitle: 'Today', qrGroup: 'Your QR code', qrCard: 'Print a card', qrSticker: 'Print stickers', qrPicture: 'Picture for your status', nameAr: 'Name in Arabic (optional)', nameArShort: 'عربي', coverChange: 'Change photo', wrong: { reach: 'Add a phone number, so we can reach you about the screen.', name: 'Please write the business name.', about: 'The line about it is too long.', kind: 'Pick what it is.', where: 'Set where it is: use where you are, or paste its Google Maps link.', far: 'That place is outside Al Dhafra.', price: 'A price must be a number, up to 10000.', menu: 'At most 20 items on the menu.', phone: 'That phone number is not a UAE number.', whatsapp: 'That WhatsApp number is not a UAE number.', photo: 'That photo could not be used. Try another.', offline: 'Not saved: no connection. Try again.', key: 'This phone cannot change that listing.', busy: 'Too many listings today. Try again tomorrow.', refused: 'Not saved. Try again.' }, noLocation: 'Could not get where you are. Paste its Google Maps link instead.', status: { waiting: 'Waiting for our check, usually within a day', shown: 'Visitors can see it' }, counts: 'Visitors to your listing', today: 'Today', days14: 'Last 14 days', what: { view: 'Saw it', scan: 'Scanned your QR code', menu: 'Opened the menu', directions: 'Asked for directions', share: 'Shared your listing', order: 'Ordered on WhatsApp' }, edit: 'Edit', open: 'View as visitors', shareIt: 'Share', qr: 'Print a QR code', qrTitle: 'Scan for our menu', qrNote: 'Menu, directions and contact on Qadimoon', keepLink: 'Copy your edit link', keepNote: 'Keep it private: anyone with it can change your listing. Open it on a new phone to edit there.', copied: 'Copied', delete: 'Delete listing', deleteSure: 'Delete your listing and its photos?', cancel: 'Cancel', back: 'Visitors by train' },
    historyLabel: 'History:',
    cost: { title: 'Cost of the day, {people}:', total: 'from Dh {cost} at adult prices', train: 'Train there and back: Dh {cost} (from Dh {fare} each way, Comfort)',
      taxi: 'Taxis: about Dh {cost}', entry: 'Festival tickets: about Dh {cost}',
      note: 'Children and over-60s can pay less. Food is not counted. Train fares go up on busy trains and discounts are not counted: your ticket shows the real price.' },
    toll: { note: 'Toll (Darb): Dh {cost} each way if you cross an Abu Dhabi bridge at peak hours (Mon–Sat, 7–9 am and 5–7 pm). Free on Sundays and public holidays. Register at darb.ae.', cost: 'Toll: up to Dh {cost} return' },
    help: { emergency: 'Emergency in the UAE', police: 'Police', ambulance: 'Ambulance', fire: 'Fire and civil defence',
      rail: 'Etihad Rail help line, 24 hours:', missTitle: 'If you miss the {time} train',
      next: 'Next train home: {time}', noNext: 'No later train home is published. Call Etihad Rail.',
      stay: 'Stay the night at {place}.', callStay: 'Call to ask for a room',
      stuckTitle: 'Stuck or broken down?', stuckSpin: 'In sand, take your foot off the pedal. Spinning the wheels digs you deeper.', stuckHurt: 'Someone hurt or lost? Call 999.', stuckFree: 'If not, UAE Rescue volunteers help for free. They’ll need your location.', stuckApp: 'UAE Rescue app (iPhone)', taxi: 'A taxi:', ticket: 'Ask Etihad Rail about your ticket:',
      phrasesTitle: 'Phrases to show a seller', phrasesWhy: 'In Arabic, large, so the seller can read it' },
    essentials: { link: 'Pharmacy, mosque, fuel', linkWhy: 'The nearest ones, and how far', title: 'Nearby',
      none: 'Nothing like this on the map near here yet.', health: 'Check the hours first. Ambulance:', note: 'Only what the map shows. There may be more.',
      kind: { toilets: 'Toilets', mosque: 'Mosques', atm: 'Cash machines and banks', pharmacy: 'Pharmacies', health: 'Clinics and hospitals', fuel: 'Fuel' },
      one: { toilets: 'Toilets', mosque: 'Mosque', atm: 'Cash machine', pharmacy: 'Pharmacy', health: 'Clinic', fuel: 'Fuel station' } },
    eat: { tell: 'Tell them', hours: 'Usually open {from}–{to}', button: 'Where to eat', title: 'Where to eat', kmShort: '{n} km', km: '{n} km from the station', here: 'At the station', menus: 'Menus and local businesses', kmYou: '{n} km away', hereYou: 'Where you start', map: 'Map', call: 'Call', none: 'No places to eat on the map near this station yet.', kind: { restaurant: 'Restaurant', cafe: 'Cafe', fast_food: 'Fast food' } },
    door: { title: 'A poster for your door', lede: 'Help visitors relax and still catch their train. Print this page and put it up: it shows when to leave your place for each train home.', name: 'Name of your place (optional)', welcome: 'Train guests welcome', addWelcome: 'Put “Train guests welcome” at the top', station: 'Nearest station', drive: 'Drive from your place to the station', minutes: '{n} minutes', print: 'Print the poster', none: 'We don’t have the train times for this station right now.', link: 'Print a door poster', posterTitle: 'Trains home from {station}', leave: 'Leave here by', train: 'Train leaves', night: 'after midnight', code: 'Scan to plan your day, by car, bus or train. Free, no account.', early: 'Gets you to the station {min} minutes before the train, with a {drive}-minute drive. Book your ride early.', valid: 'For {from} to {to}.', oneDay: 'For {from} only.', ticket: 'Times can change: check your ticket. Etihad Rail: {phone}.' },
    trainCal: { title: 'Print and reminders', lede: 'Your phone’s calendar reminds you {min} minutes before each train gets in.', button: 'Add this week’s trains', made: 'Done. Open the file to add the trains. Adding it again updates them.', event: '{time} train gets in', about: 'From Qadimoon. Train times can change: check again each week.', place: '{station} train station' },
    numbers: { title: 'Live numbers', lede: 'The real counts from the app, zeros included. Nothing here is from the demo.', link: 'See the app’s live numbers', read: 'Read at {time}, {date}', agreed: 'Businesses that agreed in writing to be listed', listed: 'Businesses that listed themselves and we checked', cafes: 'Cafes with a live board', taps: '“I’m coming” taps', came: 'Taps where the cafe said “They came”', wait: 'Shown once {n} cafes have joined, so no cafe’s own numbers are given away.', wishes: 'Things visitors couldn’t find (last {days} days)', helped: 'People who said the plan helped, of {all} who answered', note: 'No names, phone numbers or locations are kept. Anyone can tap, so these are counts of taps, not proof of visits.' },
    // ---- the proof on the numbers page (js/numbers-page.js). tests/replay.test.js checks the numbers in `rule`. ----
    proof: {
      lede: 'What we can show, and where you can check it.', counts: 'Live counts',
      title: 'Will it get you back for your train?',
      rule: 'We plan a day for every pair of trains. “On time” is at the station 20 minutes early or more. Drive times are map estimates with 25% added.',
      slower: 'If every drive takes longer', asPlanned: 'As planned', longer: '{n}% longer',
      run: 'Run it now', again: 'Run it again', working: 'Working it out on this device…', failed: 'The timetable didn’t load. Check the connection and try again.',
      result: 'On time for {onTime} of {pairs} pairs of trains',
      people: { title: 'People', who: 'Seven people have tested the app, three of them on video calls with us.', changed: 'What testers asked for, and what we changed',
        list: 'One asked how to list their own place. The business page now opens with “Add your business, free”.',
        crowded: 'One said it was too crowded and repeated itself. Home, the cafe’s board and the food page are now shorter.',
        booking: 'Two asked if the app books trains or rides. Home now says it doesn’t.', read: 'Read our notes from the calls' },
      wrote: { title: 'What people told us', quote: '“One of the biggest challenges is finding up-to-date information about essentials near Liwa, such as fresh meat for camping, fuel stations, opening hours and facilities for larger groups.”', by: 'Savage Club UAE, who camp in Liwa. By email, 25 December.', did: 'So we put shops, butchers and fuel on one list.', see: 'See the list' },
      businesses: { title: 'Businesses', cafeRead: 'Read what the cafe wrote', farm: 'La Familia Farm, Liwa', agreed: 'Agreed in writing to be listed.', farmIs: 'Agreed in writing to be listed. The app shows it as “Coming soon”.', farmSee: 'See it in the app', farmRead: 'Read what the farm wrote',
        honey: 'Al Dhafra Honey, Al Sila’', honeyIs: 'A shop listed in our app. It sells and delivers from its own website.', honeySee: 'See the shop in the app' },
      morning: { title: 'What would one morning train change?', now: 'Trains listed from {date}', whatIf: 'What if a {time} train ran too?', trains: 'in Liwa. In at {arrive}, home at {home}.', gained: 'It also makes time for: {places}.', note: 'From Etihad Rail’s times. The second is a what-if.' },
      fresh: { title: 'New since 19 December', reviews: 'A tester asked for cafe reviews. Guests a cafe has welcomed can now say how it was in two taps.', game: 'Run the cafe: six trains, and you guess how much food to make. Then play again with “I’m coming”.', taxi: 'Taxi prices, minutes with and without traffic, and every phone number on one page.', honey: 'Al Dhafra Honey is in the app, with its photos, prices and website.', audience: 'A whole audience can board one train: tap “Fill the train” on the live example, and people scan the code.', ready: 'A cafe answers a whole train with one tap, “Tell them we’re ready”, and every phone on that train sees it.', owner: 'When an owner says yes, one command gives them a working screen like this one.', link: 'Each place has its own link to post. Open it, pick your trains, and that place is in your day.', shut: 'You get there and it’s shut: one tap finds another place and still gets you to your train.', lastTrain: 'A host sees the last train home while choosing the time, so no guest is stranded.', morning: 'What one morning train would change in Liwa after the festival.', host: 'Anyone can host a clean-up, an iftar or a school trip, and see who’s coming on which train.', left: 'A shop can offer the food it has left before closing.', local: 'People who live in Liwa see if they can go to Abu Dhabi and back by train that day.', passport: 'The Liwa passport: read about a place, answer a question, collect its stamp.', open: 'What’s new since 19 December' },
    },
    passport: {
      home: 'Liwa passport for children', link: 'Liwa passport', linkWhy: 'For families and classes: a fact, a question and a stamp for each place.', title: 'Liwa passport', lede: 'Read about a place, answer one question and get its stamp. Can you get them all?', count: 'Stamps: {n} of {all}', places: 'The pages of your passport',
      stamped: 'stamped', notYet: 'no stamp yet', source: 'Where this comes from:', checked: '(checked {date})',
      again: 'Not that one. Look again: the answer is in the words about this place.', notThis: 'Look again', right: 'That’s right! Here is your stamp.', stampedOn: 'Stamped on {date}', next: 'Next page', seeFull: 'See your full passport',
      fullTitle: 'Your Liwa passport is full', fullText: 'You read about every place, answered every question and got every stamp.', printFull: 'Print or save it',
      classTitle: 'For a class', classText: 'All the questions on one sheet of paper, for a group with no phones. The answers are not marked.', printClass: 'Print the class sheet',
      sheetTitle: 'Liwa passport: questions for a class', sheetHow: 'Read about each place, then tick one answer.', sheetFoot: 'From Qadimoon, a free app for train visitors to Liwa.',
      private: 'Your stamps stay on this phone. We don’t ask for your name.', game: 'This is a game made by Qadimoon, not a real passport. The places in it don’t run it.', restart: 'Start again', restartSure: 'Start again? All your stamps will be removed from this phone.' },
    sides: { title: 'Try every side', lede: 'Six people it helps. The visitors, cafes and guests here are made up.', visitor: 'I’m a visitor', visitorTry: 'See a day by car, planned from arrival to home.', cafe: 'I run a cafe', cafeTry: 'Tap I’m coming on the phone, and watch the cafe’s board count them in.', owner: 'I own a shop or farm', ownerTry: 'See two weeks of trains, and the hours likely to be busy.', host: 'I’m hosting people', hostTry: 'Hotel guests, a school trip, an iftar: see who’s coming, and who needs a lift.', taxi: 'I need a taxi', taxiTry: 'See what it should cost, how long it takes, and who to call.', learn: 'I’m a parent or teacher', learnTry: 'Read about a place, answer a question and collect its stamp. Or print it for a class.', demo: 'Or watch the 2-minute demo', link: 'See it as a cafe, host or owner' },
    wish: { title: 'Not here? Tell Liwa', lede: 'What did you look for? Local owners see it.', private: 'We send only the station and your tap.', thanks: 'Thank you. Owners can see it now.', notSent: 'Not sent: no connection. Try again.', what: { coffee: 'Coffee or karak', meal: 'A proper meal', sweets: 'Sweets or luqaimat', dates: 'Dates to take home', drinks: 'Cold water or snacks', gifts: 'Gifts or crafts', toilet: 'A toilet', shade: 'Shade to sit in', charging: 'Phone charging', taxi: 'A taxi', meat: 'Fresh meat' }, boardTitle: 'What visitors couldn’t find (last {days} days)', boardWhy: 'Visitors tap what they looked for near a station and didn’t find. Each row is something you could sell, and when they wanted it.', none: 'When visitors tap, what they looked for shows here.', offline: 'This needs a connection.', mostly: 'mostly {hours}', times: '{n} times', timesOne: 'once', timesTwo: '2 times', timesFew: '{n} times', example: 'Example numbers: made up' },
    online: { title: 'Local businesses', plan: 'Plan a day here', order: 'Order on their website' },
    infoOnly: { title: 'Coming soon', agreed: 'Agreed to be listed' },
    sample: { tag: 'Example: made up', why: 'Made-up businesses, so you can see how a listing works.', whyFew: 'Made-up businesses, so you can see how a listing works.', title: 'Made-up examples', order: 'This is an example, so nothing is sent. A real listing opens WhatsApp with this message:' },
    review: { title: 'Reviews', ask: 'How was {place}?', good: 'Good', bad: 'Not great', askGood: 'What was good?', askBetter: 'What could be better?', send: 'Send review', thanks: 'Thank you. Your review is in.', closed: 'Reviews for this visit are closed.', notSent: 'Not sent. Try again.',
      private: 'No name, no typing. Only guests the place marked as here can review it.', line: '{liked} of {n} guests liked it.', best: 'Best: {list}.', better: 'Could be better: {list}.', and: ', ', example: '(example)', none: 'they show here once {n} guests have sent one.',
      what: { food: 'Food and drink', welcome: 'Welcome', speed: 'Speed', price: 'Price', finding: 'Finding it', children: 'For children' } },
    feedback: { title: 'Did this plan help?', yes: 'Yes', no: 'Not really', words: 'What would have made it better? (optional)', private: 'No names or phone numbers, please. We keep only the date, the area and your answer.', send: 'Send', thanks: 'Thank you! We got your answer.', notSent: 'Not sent: no connection. Try again.' },
    tripLine: 'Arrive {arrive} · home {depart}', tripPlaces: '{n} places', tripPlace: '1 place',
    endConfirm: 'End this trip? Your plan is removed from this browser.',
    book: 'Get a ride', share: 'Share', start: 'Start my day', close: 'Close',
    copied: 'Copied. Paste it anywhere.',
    tooLong: 'Not enough time.', dropIt: 'Take out {place}',
    closedInPlan: '{place} is closed then.', unknownInPlan: 'We don’t know the drive to {place}.',
    nothing: 'Not enough time to go far.', nothingMore: 'Stay near the station.', changeTrain: 'Change my times',
    openSite: 'Website', goodToKnow: 'Good to know', perDay: 'Dh {low}–{high} a day',

    // "I'm coming": telling a cafe's Visitor Board
    imComing: 'I’m coming',
    onlyThis: 'This is all we send:', hereAround: 'Here around',
    card: { people: 'Group', trainIn: 'Train in', trainBack: 'Train home' },
    nothingElse: 'Plus a secret code, so only this phone can change or cancel it. No name, no phone number.',
    send: 'Send', sending: 'Sending…', onBoard: 'On their board', cafeReady: 'They’re ready for you', notBooking: 'This is not a booking.',
    pair: '{a}, {b}', cancel: 'Cancel', cancelVisit: 'Cancel my visit', cancelled: 'Cancelled. They won’t expect you.',
    stillSays: 'Their board still says {people}, {time}.', sendChange: 'Send the change',
    stillExpects: '{place} still expects you.',
    tellNewTime: 'Tell {place}: {time}', tellNotComing: 'Tell {place} you’re not coming',
    notSent: 'Not sent.', notCancelled: 'Not cancelled.', noReach: 'We couldn’t reach their board.',
    noBoard: 'No board is open on this computer.', openExample: 'Open the example board',
    alreadyCame: 'They marked you as here, so this can’t change now.',
    visitCame: 'They marked you as here.', hereNow: 'Here now',

    // The Visitor Board, on the cafe's screen
    board: {
      title: 'Arrivals', time: 'Expected', people: 'People', train: 'Train', when: 'Arriving', home: 'home {time}',
      in: '{time}', look: 'Example: a made-up cafe. Visitors tap “I’m coming” in our free app. You see how many, and when.', lookYes: 'Want this for your cafe, shop, hotel or camp? Reply to our message with your opening hours. It’s free, and you can stop any time. From the students at Team TechNebula.', mins: '{n} mins', now: 'Any minute', ago: '{time} ago', came: 'Here',
      theyCame: 'They came', undo: 'Undo',
      car: 'By road', lineCar: '{people}, expected {time}, by road', waitCar: 'They come by road. You can mark them from {time}.',
      waitTrain: 'The train gets in at {time}. You can mark them after that.',
      expected: 'people expected today', expectedOne: 'person expected today', cameCount: '{n} came',
      empty: 'No visitors yet today', emptyMore: 'When someone taps “I’m coming”, they appear here.',
      later: 'Coming days', live: 'Live', connecting: 'Connecting…',
      lost: 'Connection lost. This may be out of date.', lostSince: 'Last update {time}.',
      badKey: 'This board link doesn’t work. Ask the team for a new one.',
      sound: 'Sound', counts: 'Download counts', notSaved: 'That didn’t save. Try again.',
      clearOld: 'Clear old', cleared: 'Old rows hidden.', dontCount: 'Don’t count', notCounted: 'Taken off your board.',
      emptyNow: 'No one is coming right now.',
      line: '{people}, expected {time}, {train} train',
      sayNew: 'New: {line}', sayChanged: 'Changed: {line}', sayGone: 'Cancelled: {line}',
      example: 'Example: a made-up cafe',
    },
    stage: { phone: 'A visitor’s phone', cafe: 'The cafe’s screen', again: 'Start again', title: 'Qadimoon · قادمون: a live example' },
    seeIt: { link: 'Watch it work', linkWhy: 'See one tap reach an example cafe’s screen.', day: 'Try “I’m coming” at an example cafe' },
    // the stage's guide: one line at a time, and what the cafe sees once the visit lands
    guide: {
      step: 'Step {n} of 5', plan: 'On the phone, tap “{button}”.', coming: 'At {place}, tap “{button}”.', send: 'Tap “{button}”. The cafe gets only what you see there.',
      none: '{place} isn’t in this day. Tap “{button}”.',
      done: 'The cafe now expects {people} off the {time} train.', told: 'Everyone on the {time} train sees on their phone that the cafe is ready.', gone: 'Cancelled. The cafe doesn’t expect them any more.', look: 'See the cafe’s screen',
      skip: 'Skip to {time}', in: 'The {time} train is in. When they walk in, tap “{button}” on the board.',
      came: 'The cafe welcomed them, and their phone says so too. No names, no accounts.', back: 'See the visitor’s phone',
    },
    // the day, for a driver to read (js/help.js)
    battery: { title: 'Low battery? Save this', why: 'What gets you home, on one screen.', how: 'Photograph it with another phone, or write it down.',
      leave: 'Leave for {station} station', back: 'Be at {station} station', train: 'The train home leaves', next: 'Next train home from {station}',
      stay: 'Stay the night: {place}', taxi: 'Taxi', rail: 'Etihad Rail help' },
    steps: 'Steps, ramps and toilets: we don’t know. Ask before you go.', stepsAsk: 'Call and ask',
    driver: { title: 'Show your driver', why: 'Your day in Arabic, in big letters.', go: 'Please take us to:', back: 'Back at {station} station by {time}', backNow: 'Back to {station} station now, please', train: 'Our train leaves at {time}.' },
    // "Is it working?" on the cafe's board (js/score.js)
    score: {
      title: 'Is it working?', lede: 'From this board’s finished days. A cancelled visit counts as one that didn’t come.',
      came: 'Tapped “I’m coming”, and came', onTime: 'Came within 20 minutes of their time', of: '{n} of {all}', goal: 'goal: {n}% or more',
      good: 'Both goals met: keep going.', goodExample: 'In this example both goals are met, so the cafe would keep going.', missed: 'A goal was missed: change something, or stop.',
    },

    // Now
    phase: {
      before: 'Nearly there', early: 'All set', plenty: 'Enjoy it', ready: 'Get ready', leave: 'Leave now',
      miss: 'You may miss it', returning: 'On your way', stay: 'Stay close', gone: 'Your train has left',
    },
    leavePlace: 'Leave {place} at {time}', leaveStation: 'Leave the station at {time}', trainAt: 'Train home {time}', gates: 'Gates close {time}.',
    days: 'days', hours: 'hours', minutes: 'minutes', seconds: 'seconds',
    leaveForTrain: 'Leave for the train', arriveHere: 'Train arrives',
    weLeft: 'We’ve left', notYet: 'Not yet', runLate: 'Running late +15', callRide: 'Call your ride',
    nextTrain: 'Next train', noNextTrain: 'Ask for the next train', callRail: 'Call the railway',
    endDay: 'End my day',
    moved: 'Moved 15 minutes.', cannotMove: '{time} can’t move. The train won’t wait.', tookOut: 'Took out {place}.',

    example: 'Example, not a real trip', play: 'Play the day', pause: 'Pause', clock: 'Pretend time',
    loadError: 'Something didn’t load.', retry: 'Try again',

    // Facts

    // Messages we write for you
    message: 'Hello! We are coming to {place} on {date}. {people}, arriving around {time}. Is that OK?',
    messageBig: 'Hello! We are coming to {place} on {date}. {people}, arriving around {time}. Do you have room for all of us?',
    counts: { trains: { one: '1 train', two: '2 trains', few: '{n} trains', many: '{n} trains', exact: '{n} trains' }, visitors: { one: '1 visitor', two: '2 visitors', few: '{n} visitors', many: '{n} visitors', exact: '{n} visitors' }, people: { one: '1 person', two: '2 people', few: '{n} people', many: '{n} people', exact: '{n} people' } },
    noPeople: '0 people',
    shareTitle: 'Our day in {station}', shareArrive: '{time} train arrives', sharePlace: '{time} {place}',
    shareLeave: '{time} LEAVE for the train', shareTrain: '{time} train home', shareSee: 'See our day: {link}',

    // --- Calendar alarms, the printed plan, and "saved for no signal" ---
    alarms: 'Calendar alarms', alarmsTitle: 'Alarms in your calendar',
    alarmsWhy: 'Your calendar can remind you, even when this app is closed.',
    alarmEvent: 'Leave for the {time} train', alarmReady: 'Get ready: leave at {time}', alarmLeave: 'Leave now for the {time} train',
    addAlarms: 'Add to my calendar', addGoogle: 'Add to Google Calendar', alarmsNoteGoogle: 'Opens Google Calendar with your trip filled in. Press Save there.', alarmsMade: 'Open the file to add it to your calendar.',
    alarmsNote: 'Made on this phone. Nothing is sent. If your plan changes, add it again.',
    alarmsNoteIphone: 'Our server holds the file for 5 minutes so your phone can open it. If your plan changes, add it again.',
    printPlan: 'Print my plan', paperTicket: 'Always use the times on your ticket.',
    notAllSaved: 'Not all saved for no signal yet. Open the app again when you have signal.',
    // --- Added: which train to buy, why each stop, the festival and the last train, a day with less driving ---
    hmShort: '{h} h {m}',
    festNoFit: 'No time for the festival.', festNeeds: 'It takes about {need}, with the drive.',
    untilDark: 'You can stay until {time}, before it gets dark.', untilClose: 'You can stay until {time}, when it closes.',
    leaveDark: 'Leave {place} by {time}, before it gets dark.', leaveCloses: 'Leave {place} by {time}, when it closes.',
    dayOn: 'Your day has started. These are the times now.', dayReady: 'Your plan is ready. It starts on {date}, with the {time} train.', backToNow: 'Back to Now',
    undoLate: 'Undo: not late', undone: 'Back to the earlier times.',
    cancelLater: 'No connection. We’ll cancel it when you’re online.',
    waiting: 'Waiting for signal', waitingWhy: 'It sends by itself when you’re back online with Qadimoon open.', dontSend: 'Don’t send', sentLate: 'Sent. {place} can see you’re coming.',
    goneIn: 'This train has already arrived today.', hereAsk: 'Already in {station}?', hereGo: 'Plan from now', goneOut: 'This train has already left today.',
    copyIt: 'Copy',
    notListed: 'This business isn’t open to visitors yet. Here is other food near the station.',
    whenApproved: 'Your page and its QR code open for visitors as soon as it’s approved.',
    noTimetableShort: 'no timetable yet',
    calendar: { title: 'Which day?', key: 'The small number is how many trains reach {station} that day. “–” means no timetable yet.', train: '1 train in', trains: '{n} trains in' },
    install: { link: 'Get the app', title: 'Put Qadimoon on your phone', iphone: 'Open this page in Safari.|Tap the Share button. If you can’t see it, tap the three dots first.|Tap “Add to Home Screen”, then “Add”.|Plan your day in the new app: a plan made in Safari stays in Safari.', android: 'Open this page in Chrome.|Tap the three dots at the top.|Tap “Install and create shortcut”, “Add to Home screen” or “Install app”, whichever you see, then “Install”.', computer: 'On your phone, open track2.technebula.org.|Open this menu again and tap “Get the app”.' },
    noTimetableDay: 'We have no train timetable for this day. These are your own times: check them against your ticket.',
    overnight: 'Your train home is the next morning. This plan does not cover the night: arrange somewhere to stay.',
    fromLast: 'Worked out from {place}. Sleeping somewhere else? Leave from there in time to be at the station by {time}.',
    festTakeHome: 'The {time} home gives you time.', festTakePair: 'The {arrive} and {depart} trains give you time.',
    festNoTrain: 'No train this day leaves time for it.',
    festUseHome: 'Take the {time} train', festUsePair: 'Take those trains',
    fridayPrayer: 'Friday prayer is at 12:45. Shops and taxis may pause, so call first.', ramadan: 'Ramadan is expected on this day. Opening hours change, so call first.', longOutdoors: 'A long stop outdoors: bring water.',
    askLunch: 'Lunchtime: ask if they serve meals', askDinner: 'Dinner time: ask if they serve meals',
    whyLunch: 'Lunch here', whyDinner: 'Dinner here', whyLocal: 'Local business', whyDaylight: 'Best in daylight',
    whyOpen: 'Open until {time}',
    lastTrainNote: 'Open until {close}, but the last train home is {time}.',
    busierLunch: 'Lunch at {place} means {time} more driving.', busierDinner: 'Dinner at {place} means {time} more driving.',
    busierPlaces: 'A day with {places} means {time} more driving.', busierOrder: 'This way you wait less, but drive {time} more.',
    leanerDay: 'You could drive {time} less.',
    taxiMore: 'Taxis about Dh {cost} more.', taxiLess: 'Taxis about Dh {cost} less.',
    useBusier: 'Change my day', useLeaner: 'Drive less',
    // ---- the cafe's screen and audience mode ----
    owner: {
      ready: 'Tell them we’re ready', readySaid: 'They know we’re ready', readyOff: 'Taken back.',
      title: 'Who is coming today', expected: 'Expected', arrived: 'Arrived', onTime: 'On time',
      groupOne: '1 group', groupMany: '{n} groups', onTimeOf: '{n} of {of} groups', onTimeNone: 'No one yet',
      onTimeRule: 'Within 20 min of their time', trainsTitle: 'Trains reaching {station} today',
      train: '{time} train', reachFrom: 'Could reach you from about {time}', reachUnknown: 'We don’t know the drive from the station.',
      noTaps: 'No one yet', about: 'Here about {time}', more: 'More about today', most: 'Most around {time}', next: 'Next', in: 'Got in', notTimetable: 'Not in our timetable',
      notPeople: 'A train arriving is not people coming. Only “I’m coming” taps are people.',
      noTimetable: 'We have no train timetable for today.', demoTaps: '{n} from an audience: a demo, never counted.',
      car: 'By road, {time}', row: '{train}: {people}, most around {time}', rowEmpty: '{train}: no taps yet',
      waiting: 'Still to come: {people}.', waitingNone: 'no one', notBooking: 'A tap is not a booking. Some may not come, so don’t prepare everything yet.', pastCame: 'On past days, {n}% of taps came.', countAgain: 'Count them again',
      sendToday: 'Send today’s visitors', sendTomorrow: 'Send tomorrow’s visitors', sendWhy: 'As a message, for someone who isn’t watching this screen.',
      msgTrains: 'Trains get in: {times}', msgPeople: 'Coming to you: {people}', msgNobody: 'Nobody has tapped “I’m coming” yet.', msgReady: 'Ready for them? Reply “ready”.',
    },
    taxi: { title: 'Taxis and phone numbers', show: 'Show the driver', please: 'Please take me to', scan: 'Scan for the map', short: 'Taxi prices', more: 'Price for any trip', lede: 'What a taxi should cost, how long it takes, and who to call.', from: 'From', to: 'To', at: 'Leaving at', people: 'People', station: '{name} Station',
      price: 'Dh {low} to {high}', both: 'There and back: Dh {low} to {high}', cars2: '2 taxis', carsFew: '{n} taxis', cars: '{n} taxis', time: '{clear} minutes, or {slow} in slow traffic', minutes: '{clear} minutes', traffic: 'See the traffic now', call: 'Call a taxi: {phone}', none: 'These two are next to each other. No taxi needed.',
      how: 'Our estimate, from Abu Dhabi’s taxi fares. The higher price adds booking and slow traffic.', tip: 'Going to the festival? Arrange your ride back before you go in. Taxis there can be hard to find.',
      numbers: 'Phone numbers', emergency: 'Emergency', around: 'Getting around', places: 'Places in Liwa and Madinat Zayed', book: 'Book a taxi', abroad: 'Book a taxi from outside the UAE', support: 'Abu Dhabi Mobility help', bus: 'Buses', rail: 'Etihad Rail',
      fares: 'How the fare works', fare: { start: 'Start: Dh {day}, or Dh {night} from {from} to {to}', km: 'Each km: Dh {n}', wait: 'Each minute waiting: Dh {n}', least: 'Lowest fare: Dh {n}', booking: 'Booking by phone: Dh {day}, or Dh {night} at night' }, source: 'Abu Dhabi Mobility’s published fares, read on 25 December 2026.',
      toll: 'Road toll (Darb)', tollLede: 'Driving from Abu Dhabi island? You cross a toll gate on the bridge.', tollFee: 'Dh {n} per crossing, peak hours only', tollPeak: 'Peak hours: Mon–Sat, 7–9 am and 5–7 pm', tollFree: 'Free on Sundays and public holidays', tollFine: 'Register your car at darb.ae before you go. Unregistered vehicles are fined.', tollSource: 'Abu Dhabi Mobility (admobility.gov.ae), read December 2026.' },
    frontDesk: { title: 'Today at the front desk', lede: 'What’s open, fuel, taxis and trains home, on one page for your guests.', drive: 'Drive from your hotel to Liwa Station', print: 'Print today’s sheet', link: 'Print a front-desk sheet', home: 'Trains home from Liwa', arrive: 'Trains arriving in Liwa', leave: 'Leave here by', train: 'Train leaves', night: 'after midnight', noTrains: 'We don’t have train times for today.', open: 'Open today', hours: 'Hours are from public listings. Call or check before you go.', fuel: 'Fuel', fuelAt: '{name}, {km} km from Liwa Station', taxi: 'Abu Dhabi taxi', taxiNote: 'A car to Liwa isn’t guaranteed. Arrange your ride back before you set off.', code: 'Scan to plan your day, by car, bus or train. Free, no account.', early: 'Gets you to the station {min} minutes before the train, with a {drive}-minute drive.', ticket: 'Times can change: check your ticket. Etihad Rail: {phone}.' },
    why: { home: 'Run a cafe: the game', title: 'Run the cafe', lede: 'You own a small cafe in Liwa. People are on the way. How much do you cook?', example: 'A game: the numbers are made up', guess: 'Hour {n} of 6. You have to guess.', told: 'Hour {n} of 6. Now they can tell you.', nobody: 'Nobody told you how many are coming.', some: '“I’m coming”: {n} people so far. Others may still walk in.', cook: 'Meals to cook', ready: 'They’re here', came: '{n} people came. You cooked {m}.', binned: '{n} in the bin', missed: '{n} went hungry', exact: 'Exactly right', next: 'Next hour', score: 'See my score', yours: 'Your score', colBinned: 'In the bin', colMissed: 'Went hungry', rowGuess: 'Guessing', rowTold: 'With “I’m coming”', point: 'It doesn’t make you perfect: some people never tap. It gives you a number to start from.', again: 'Play again', whoTitle: 'Three people, all guessing', cafe: 'The cafe', cafeAsk: 'How many do I get ready for?', cafeWhy: 'People come by car, bus, taxi, tour and train. Nobody tells the cafe.', cafeSee: 'See a cafe’s screen', visitor: 'The visitor', visitorAsk: 'What fits before I go home?', visitorWhy: 'Places in Liwa are far apart, and some open late.', visitorSee: 'Plan a day', host: 'The host', hostAsk: 'How many are coming?', hostWhy: 'An iftar, a clean-up or a school visit needs a number before people arrive.', hostSee: 'Host something', fitTitle: 'Why here', full: '6 of the 8 trains to Liwa on 18 and 19 December were fully booked days before.', fit: 'So a crowd was on its way. But how many wanted lunch?', fullFrom: 'Curly Tales, 16 December 2026' },
    local: { home: 'I live in Liwa', title: 'Trains, if you live here', lede: 'See when to leave home to meet someone off the train.', drive: 'Your drive to Liwa Station', cityTitle: 'To Abu Dhabi and back', same: 'You can go and come back the same day, with {time} between trains.', night: 'You can’t come back the same day by train. You’d stay the night or come home by road.', gone: 'It’s too late for today’s trains. Pick another day.', goneDay: 'The daytime trains have gone.', late: 'There’s a night train to Abu Dhabi just after midnight, at {leaves}. It gets in at {arrives}. Leave home by {leave}.', none: 'No trains are listed for this day yet.', leaveHome: 'Leave home', trainOut: 'The train leaves Liwa', inCity: 'You’re in Abu Dhabi', beBack: 'Be back at the station', lastHome: 'The last train home leaves', inLiwa: 'You’re in Liwa', nextHome: 'The next train home is on {date}. It leaves at {leaves} and gets to Liwa at {arrives}.', noHome: 'No train home is listed yet.', where: 'The Abu Dhabi station is in Mohamed bin Zayed City. Add time to get from there to your appointment.', meetTitle: 'Meeting someone?', meetLeave: '{train} train: leave home at {time}', meetNone: 'No more trains to Liwa are listed for this day.', meetNote: 'These are timetable times. Ask them if the train is late.', check: 'Always check your ticket. Etihad Rail:', visit: 'Appointment in Abu Dhabi, if you have one', visitBefore: 'The train gets in {time} before your appointment. Allow for the taxi from Mohamed bin Zayed City.', visitAfter: 'After it starts, you have {time} until you must be back at the station.', visitEarly: 'The first train you can catch gets in at {time}. That’s too late for your appointment.', visitLate: 'You must be back at the station at {time}, before your appointment starts. The train doesn’t work for this one.' },
    shut: { ask: '{place} is shut? Find another place', go: 'Go to {place} instead', leave: 'Leave for the train at {time}', on: 'Go on to your next place', train: 'Nothing else fits before your train. Head back to the station.', undo: 'Undo: it’s open' },
    inCity: 'In Abu Dhabi at {time}',
    goal: { going: 'You’re going to {place}', why: 'Pick your times, and we’ll plan the day around it.', otherTrains: 'These times are too short for it. Try others.', noTime: 'No time for {place}. Try a longer day.', drop: 'Don’t plan for {place}', shut: 'It’s closed that day. Try another day.', tookOut: 'To fit {place}, we took out {others}.' },
    ownLink: { tip: 'On Instagram, put the link in your bio. Links in captions can’t be tapped.', title: 'Your own link', lede: 'Put it on Instagram, WhatsApp or Google Maps. Whoever opens it picks their times, and you’re in their day.', label: 'Which place is yours?', choose: 'Choose your place', post: 'Coming to {station}? Plan your day with a stop at {place}.', copy: 'Copy the post', copyLink: 'Copy only the link', see: 'See what visitors see' },
    biz: {
      how: 'The busy hours are an estimate, not a count.',
      listLink: 'Add your business, free', listWhy: 'Your prices, photos and WhatsApp. No account.',
      screen: 'See who is coming, on your phone', screenWhy: 'How many people, and what time. Free.', screenSee: 'See an example screen', screenWant: 'I want this for my cafe', busiest: 'By train, likely busiest around {time}',
      pageTitle: 'People are coming to me', title: 'Who is coming to you?', paperTitle: 'Trains into Liwa',
      who: { place: 'Cafe, shop, farm or hotel', host: 'I’m hosting something' },
      noWeather: 'No weather forecast right now.',
      seats: '{trains}, {seats} seats', unknown: 'Nobody publishes how many people get off at Liwa.', level: { none: 'nobody', quiet: 'quiet', some: 'some people', busy: 'busy' },
      noTrains: 'No trains to Liwa this day.', noTimes: 'We have no train timetable for these two weeks yet.', noTimesDay: 'We have no train timetable for this day yet.',
      byHour: 'Likely busy hours',
      trainsIn: 'Trains in: {times}',
      nowTag: 'Now', share: 'Share this day', print: 'Print the two weeks', shareHome: 'Last train home: {time}', paperDay: 'Day', paperSeats: 'Seats on the trains', paperIn: 'Trains in', paperHome: 'Last train home', paperNote: 'From the Etihad Rail timetable. Newest at track2.technebula.org',
    },
    busy: {
      busier: 'Likely busier than usual today', usual: 'Likely a usual day', quieter: 'Likely quieter than usual today',
      weekend: 'Weekend', workday: 'Workday', school: 'School break',
      festival: 'Liwa Festival is on', rain: 'Rain today', hot: 'Hot: up to {max}°C', mild: 'Mild weather: up to {max}°C',
    },
    audience: {
      show: 'Scan to try', title: 'Scan, then tap “I’m coming”', titleDemo: 'Tap “I’m coming” for yourself', code: 'QR code for this link: {link}',
      intro: 'For a live demo. People scan this and tap “I’m coming” for the next train. Their taps show on the board, marked as a demo, and never count in our results.',
      until: 'Works until {time}.', hide: 'Stop audience taps', hidden: 'Audience taps stopped.',
      localOnly: 'This address only works on this computer. Phones need the board on a server they can reach.',
      live: 'Scan it with your phone, choose how many of you, and tap. Then watch the cafe’s screen.',
      demoOnly: 'At a real event people scan a code like this one. This example runs inside your browser, so open it here.',
      openHere: 'Open it in a new tab', tryPhone: 'Try it on the phone', failed: 'Couldn’t start audience taps. Check the connection.',
      tag: 'Demo',
    },
    // anybody who expects people: a school, a farm, a clean-up (js/together-page.js)
    together: {
      link: 'Host anything', linkWhy: 'A school trip, a farm morning, an iftar: see who’s coming.',
      title: 'Host anything', lede: 'An iftar, a school trip, hotel guests? See who’s coming, and who to pick up from the station.',
      make: 'Host something', list: 'What’s on', none: 'Nothing public yet. Yours could be the first.', festival: 'At the Liwa Festival today', yours: 'You’re hosting', going: 'You’re going to',
      seeExample: 'See an example', example: 'Example: made up', exampleWhy: 'A made-up gathering with made-up guests. Nothing you do here is sent.',
      sample: { title: 'Dune clean-up', place: 'The car park below the dunes', note: 'One hour of tidying, then coffee together.', bags: 'Rubbish bags', gloves: 'Pairs of gloves' },
      kinds: { learn: 'School or workshop', help: 'Volunteering', food: 'Shared meal', farm: 'Farm visit', faith: 'Iftar or mosque', sport: 'Sport', culture: 'Culture and crafts', family: 'Wedding or family', stay: 'Hotel or camp guests', other: 'Something else' },
      needs: { lift: 'A lift from the station', steps: 'A way with no steps', pram: 'Room for a pram', arabic: 'Help in Arabic', english: 'Help in English', veg: 'Vegetarian food' },
      statuses: { on: 'It’s on', full: 'Full', moved: 'Changed', off: 'Cancelled' },
      form: { title: 'What is it?', titleHint: 'Farm morning for grade 5', kind: 'What kind?', place: 'Where do people go?', date: 'Which day?', begin: 'When does it start?', station: 'Nearest station', noStation: 'No train, by road only', seats: 'How many people fit? (optional)', note: 'Anything to know? (optional)', wants: 'What could guests bring? One on each line (optional)', wantsHint: '20 chairs\n5 pots of coffee',
        open: 'Show it to everyone in What’s on', openWhy: 'We look at it first. Leave this off and only people with your link can see it.', send: 'Make my arrivals screen', private: 'Please don’t write anyone’s name or phone number. We keep no account, and delete it all a week after the day.' },
      wrong: { title: 'Give it a name of up to 60 letters.', place: 'Say where, in up to 80 letters.', note: 'Keep the note under 160 letters.', link: 'Please leave web addresses out.', kind: 'Choose a kind.', date: 'Choose a day in the next 4 months.', begin: 'Choose a start time.', seats: 'Use a whole number up to 5,000.', wants: 'Up to 8 things, one on each line, each up to 40 letters.' },
      problem: { offline: 'No connection. Nothing was sent. Try again.', refused: 'That didn’t go through. Check what you typed.', key: 'This is not the host’s link.', gone: 'This gathering is no longer here.', full: 'There’s no room for that many now, or it’s not taking answers.', busy: 'Too many at once. Try again in a minute.' },
      coming: '{people} coming', of: 'Room for {n}', starts: 'Starts {time}', where: 'Where', free: 'It says nothing about who you are.',
      ask: { title: 'Are you coming?', people: 'How many of you?', fewer: 'One fewer', more: 'One more', how: 'How are you coming?', train: 'On the {time} train', road: 'By road', needs: 'Do you need anything? (optional)', else: 'Something else', needsWhy: 'The host sees only totals, and how many need a lift from each train. Asking isn’t a promise.', bring: 'Can you bring something? (optional)', left: '{n} still needed', done: 'Enough already', send: 'We’re coming', change: 'Save the change', cancel: 'We can’t come', note: 'No name and no phone number. This is not a ticket.' },
      sent: 'The host knows you’re coming', sentAs: '{people}, {how}', changeIt: 'Change my answer', cancelled: 'The host knows you’re not coming.', calendar: 'Add to my calendar', plan: 'Plan the rest of the day', share: 'Share',
      home: { last: 'Last train home: {time}', be: 'Guests should be at {station} station by {time}.', never: 'It starts too late for the last train home. Guests who come by train couldn’t get back that night.', unknown: 'No trains are listed for this day yet.' },
      host: { title: 'Your arrivals screen', people: 'coming so far', here: '{n} here', none: 'No answers yet. Share the link and they appear here by themselves.', trainRow: 'Off the {time} train', roadRow: 'By road', group: 'Group of {n}', came: 'Tap when they’re here', undo: 'Here. Tap to undo', pick: 'Who needs a lift', car1: '1 car', cars: '{n} cars', needs: 'What they need', groups: '{n} groups', group1: '1 group', bring: 'What they’ll bring', brought: '{n} of {of}', news: 'Tell everyone who’s coming', say: 'A short line (optional)', tell: 'Send to everyone', told: 'Everyone sees it now.',
        invite: 'Invite people', scan: 'Scan to say you’re coming', copy: 'Copy the guests’ link', print: 'Print the poster', guest: 'See it as a guest', keep: 'Keep this page’s address', keepWhy: 'It is your only key to this screen. Don’t share it with guests.', keepCopy: 'Copy my host link', listed: 'Approved. Everyone can see it in What’s on.', waiting: 'Waiting for our approval. If we approve it, everyone will see it in What’s on. Your link already works.', remove: 'Delete this gathering', removeSure: 'Delete it and every answer? This cannot be undone.', lost: 'No connection. These are the last answers we got.' },
    },
    // a whole audience on one train (js/hall.js)
    hall: {
      open: 'Fill the train', title: 'Get on the {time} train', scan: 'Scan to get on', on: 'on the train', first: 'Empty so far. Who’s first?', go: 'Send the train',
      knows: 'Now the cafe knows', off: 'coming off the {time}', around: 'Here around {time}. That’s how many cups to put out.',
      answered: 'The coffee is ready', look: 'One tap from the cafe. Look at your phone.', board: 'See the cafe’s screen',
      fresh: 'New code', lost: 'No connection right now. This screen keeps trying.', note: 'An example cafe. These taps are never counted in our results.',
    },
    car: {
      home: 'Only going to one place? Tell them', title: 'Tell a place you’re coming', lede: 'They can be ready for you.',
      cafe: 'Which place?', day: 'Day', at: 'Arriving', people: 'People', closed: '{place} is closed then. Pick another time.',
      note: 'No name, no phone number. This is not a booking.', none: 'No place has turned its screen on yet.', eat: 'Where to eat', example: 'Try it with an example cafe', plan: 'Plan my day', another: 'Tell another place', more: 'More than 12 of you? Call first.',
    },
    join: {
      onTrain: 'You’re on the train', soFar: 'On board now: {people}. Watch the big screen.', left: 'The train has left. The cafe knows you’re coming.', ready: 'The cafe answered everyone on your train.',
      title: 'I’m coming', ask: 'Coming on the next train?', train: 'The {time} train reaches {station}', here: 'You’d be here around',
      howMany: 'How many of you?', send: 'I’m coming',
      note: 'A demo tap: it shows on their board, and never counts in our results. No name, no phone number.',
      noTrain: 'No more trains reach {station} today.', closed: 'This QR code has stopped working. Ask for a new one.',
      busy: 'Lots of people at once. Wait a moment and try again.',
      gone: 'This code has expired. Scan the QR code again.',
      nobody: 'No board is open in this browser. Open the example board first, on this computer.',
      badLink: 'This link is not complete. Scan the QR code again.',
    },

    // ---- rebrand and home ----
    home: 'Home', back: 'Back', brandMeans: 'means “they are coming”',
    tagline: 'Know before you go. Know before they come.',
    doorsTitle: 'Who are you?',
    doorVisit: 'I’m coming to Liwa', doorVisitWhy: 'By car, train, bus, taxi or tour.',
    homeNote: 'Free. It doesn’t sell tickets or book rides.',
    liveHere: { title: 'I live here', train: 'Train times', today: 'On today' }, doorOwner: 'People are coming to me', doorOwnerWhy: 'A cafe, shop, farm or event.',
    foodLink: 'Where to eat',
    askLink: 'Ask about Liwa',
    localOwned: 'Locally owned', localCount: 'Your day supports {n} local businesses',
    comingWhy: 'They see how many of you, and when. No names.',
    // ---- the same words for people who come by road: a car, taxi or tour leaves when they like; a bus doesn't wait ----
    road: {
      car: {
        arrives: 'I reach {town} at', leaves: 'I head home at', hero: 'A day in {town}?', trainArrives: 'You reach {town}', arriveHere: 'You reach {town}',
        leaveBy: 'Head home at', leaveByOn: 'On {date}, head home at', leaveForTrain: 'Head home', trainHome: 'Head home', trainAt: 'Head home {time}',
        backAt: '', before: '', goneOut: 'That time has passed today.', nothingMore: 'Try a longer day.', festNoTrain: 'Try a longer day.',
        dayReady: 'Your plan is ready. It starts on {date}.', leaveStation: 'Set off at {time}', overnight: 'You head home the next morning. This plan does not cover the night: arrange somewhere to stay.',
        fromLast: '', miss: 'Time to go', gone: 'Time to head home', shutLeave: 'Head home at {time}', shutTrain: 'Nothing else fits today.', cannotMove: 'You head home at {time}. To stay longer, change your times.',
        shareArrive: '{time} reach {town}', shareLeave: '{time} head home', shareTrain: '', alarmEvent: 'Head home from {town}', alarmLeave: 'Time to head home',
        driverBack: '', driverBackNow: '', driverTrain: 'We head home at {time}.',
      },
      bus: {
        arrives: 'My bus gets in at', leaves: 'My bus leaves at', hero: 'A day in {town}?', trainArrives: 'Your bus gets in', arriveHere: 'Your bus gets in',
        leaveBy: 'For the {time} bus, leave by', leaveByOn: 'For the {time} bus on {date}, leave by', leaveForTrain: 'Leave for the bus', trainHome: 'Your bus home', trainAt: 'Bus home {time}',
        backAt: 'Back at the bus stop', before: '{n} min before your bus', goneOut: 'This bus has already left today.', nothingMore: 'Try a longer day.', festNoTrain: 'Try a longer day.',
        dayReady: 'Your plan is ready. It starts on {date}.', leaveStation: 'Set off at {time}', overnight: 'Your bus home is the next morning. This plan does not cover the night: arrange somewhere to stay.',
        fromLast: 'Worked out from {place}. Sleeping somewhere else? Leave from there in time to be at the bus stop by {time}.', miss: 'You may miss it', gone: 'Your bus has left', shutLeave: 'Leave for the bus at {time}', shutTrain: 'Nothing else fits before your bus. Head back to the stop.', cannotMove: '{time} can’t move. The bus won’t wait.',
        shareArrive: '{time} bus gets in', shareLeave: '{time} LEAVE for the bus', shareTrain: '{time} bus home', alarmEvent: 'Leave for the {time} bus', alarmLeave: 'Leave now for the {time} bus',
        driverBack: 'Back at the bus stop by {time}', driverBackNow: 'Back to the bus stop now, please', driverTrain: 'Our bus leaves at {time}.',
      },
    },
    gaps: { working: 'Working it out…', failed: 'We could not load our data. Open this page once with signal.' },
    // ---- visual fixes ----
    todayWord: 'Today',
    // ---- owner status: open, busy or closed today ----
    ownerSays: {
      title: 'Tell visitors about today', open: 'Open', busy: 'Busy', closed: 'Closed today',
      noteLabel: 'One short line for visitors (optional)', notePlaceholder: 'Fresh rutab today', save: 'Save the line',
      left: '{n} characters left', none: 'Visitors see nothing from you today.', now: 'Visitors see: {status}, since {time}.',
      saved: 'Saved. Visitors planning today see: {status}.', pickFirst: 'Choose Open, Busy or Closed today first.',
      failed: 'Not saved. Check the connection and try again.',
      intro: 'Only visitors planning today see it. It clears at 4 in the morning. No names, no numbers.',
      isClosed: '{place} says it is closed today', isBusy: '{place} says it is busy right now', isOpen: '{place} says it is open',
      saidAt: 'Said at {time}', remove: 'Take it out of my day', removed: '{place} is out of your day.',
      old: 'What owners said, as of {time} ago. No signal now.',
    },
    // ---- demo ----
    // ---- on a wide screen: the places beside My day ----
    desk: {
      addTitle: 'Places you could add',
    },
    // ---- final QA fixes ----
    noteTooLong: 'That would make it longer than {n} characters, so it was not added.',
    leaveByOn: 'For the {time} train on {date}, leave by',
    notJoined: 'Details from public sources.',
    nowLater: 'Now starts when your day starts. Plan your day, then press Start my day.',
    dayLater: 'Pick your times first.',
    // ---- food left today (js/left.js) ----
    left: {
      title: 'Food left today', lede: 'Local businesses still have this, and want it eaten before they close.', free: 'Free', each: '{price} each', until: 'until {time}',
      portions: { one: '1 portion', two: '2 portions', few: '{n} portions', many: '{n} portions' },
      hello: 'Hello {name}! I saw on Qadimoon that you have {what} left today. Is there still some?',
      ownLede: 'Tell visitors what you still have before you close. It comes down by itself at the time you set.',
      what: 'What is left?', n: 'Portions', price: 'Price for one (Dh)', untilLabel: 'Until', send: 'Show it to visitors',
      more: 'One more portion', less: 'One less portion', allGone: 'All gone, take it down', gone: 'Taken down.',
     
      wrong: { what: 'Write what food is left.', n: 'Portions must be a number from 1 to 99.', price: 'Write a price up to 10000, or tick Free.', until: 'Choose a time later today.' },
    },
  },

  ar: {
    appName: 'قادمون',
    myTrain: 'رحلتي', myDay: 'يومي', now: 'الآن',
    otherLanguage: 'English',

    hero: 'عندك ساعات في {station}؟',
    youHave: 'لديك',
    hm: '{h} س {m} د', hOnly: '{h} س', mOnly: '{m} د',
    station: 'محطتي', coming: 'قريبًا',
    day: 'اليوم', today: 'اليوم، {date}',
    people: 'أشخاص', person: 'شخص', inTheirApp: 'احجز من تطبيقهم', fewer: 'أقل بواحد', more: 'أكثر بواحد', comma: '، ',
    arrives: 'يصل قطاري', leaves: 'يغادر قطار العودة',
    nextDay: 'اليوم التالي',
    noTimes: 'ليس لدينا جدول لهذا اليوم. راجع تذكرتك.', moreTrains: 'تتوقف هنا قطارات أخرى. اكتب الوقت من تذكرتك.',
    planIt: 'خطّط يومي',
    badTime: 'اكتبه هكذا 13:50',
    needBoth: 'اختر الوقتين أولًا', typeBoth: 'اكتب الأوقات من تذكرتك',
    ways: { title: 'كيف ستأتي؟', train: 'قطار', car: 'سيارة', bus: 'حافلة', taxi: 'تاكسي', tour: 'جولة' },
    startFrom: 'تبدأ من', towns: { 'town-liwa': 'مدينة ليوا', 'town-madinat-zayed': 'وسط مدينة زايد' },

    leaveBy: 'لتلحق بقطار {time}، غادر قبل',
    spare: 'وقت إضافي {time}', noSpare: 'لا وقت إضافي',
    taxis: 'التاكسي نحو {cost} درهم', taxisMany: 'عدد السيارات: {cars}، نحو {cost} درهم', estimate: 'تقديرنا', taxiThere: 'التاكسي إلى هناك: نحو {cost} درهم',
    trainArrives: 'تصل', drive: 'نحو {n} دقيقة بالسيارة', byTaxi: 'نحو {n} دقيقة بالتاكسي',
    until: 'حتى {time}', opensAt: 'تصل {time} قبل أن يفتح', checkOpen: 'تأكد أنه مفتوح', ownerAgreed: 'وافق المالك',
    backAt: 'العودة إلى المحطة', before: 'قبل قطارك بـ {n} دقيقة', sooner: 'تقديم 10 دقائق', later10: 'تأخير 10 دقائق',
    trainHome: 'قطار العودة',
    edit: 'تغيير {place}', earlier: 'قدّمه', later: 'أخّره', swap: 'بدّل', remove: 'احذف',
    stillTime: 'ما زال لديك {time}', add: 'أضف مكانًا', addTitle: 'أضف مكانًا', swapTitle: 'بدلًا من {place}',
    tooShort: 'سيتجاوز وقتك بـ {n} دقيقة', tooShortBy: 'سيضيف {extra}، ولديك {spare}',
    closedThen: 'مغلق حينها', farAway: 'لا نعرف مدة الطريق', full: 'هذا يكفي ليوم واحد',
    tell: 'أخبرهم', call: 'اتصل بهم',
    tellIntro: 'هذه هي الرسالة، وأنت من يرسلها.', tellCall: 'اتصل بهم وقل هذا. سيظهر لهم رقمك.', tellOpen: 'هل ستكونون مفتوحين وقتها؟', openWhatsApp: 'افتح واتساب', openInstagram: 'انسخ وافتح إنستغرام', tellInstagram: 'الصقها في رسالة إليهم، وأنت من يرسلها.', callInstead: 'اتصل {phone}',
    tripCard: 'رحلتك', tripOpen: 'افتح يومي', tripNow: 'عُد إلى يومي', tripEnd: 'أنهِ رحلتي', eventsTitle: 'فعاليات يمكنك حضورها',
    food: { facts: { 'no-steps': 'بلا درجات', 'family-seating': 'جلسات عائلية', toilet: 'دورة مياه', 'prayer-room': 'مصلى', 'takes-cards': 'الدفع بالبطاقة', 'big-groups': 'مجموعات من 10 أو أكثر', 'lang-ar': 'نتحدث العربية', 'lang-en': 'نتحدث الإنجليزية', 'lang-hi': 'نتحدث الهندية', 'lang-ur': 'نتحدث الأردية' }, openWhen: 'وقت وصولك', openNow: 'الآن', openTrip: 'رحلتك: {date}، {time}', openShut: 'المغلق وقتها: {n}', pageTitle: 'الطعام في ليوا', title: 'أين تأكل', near: 'قرب', local: 'أعمال محلية', more: 'أماكن للأكل', menu: 'القائمة', hideMenu: 'إخفاء القائمة', prices: 'الأسعار', hidePrices: 'إخفاء الأسعار', directions: 'الاتجاهات', call: 'اتصال', whatsapp: 'واتساب', share: 'مشاركة', km: '{n} كم من محطة {station}', here: 'في محطة {station}', price: '{n} درهم', noMenu: 'لا توجد قائمة بعد.', none: 'لا توجد أعمال محلية قرب هذه المحطة بعد.', offline: 'القوائم تحتاج إلى اتصال. الأماكن أدناه تعمل دون اتصال.', hello: 'مرحبًا! وجدت {name} على قادمون.', shareText: '{name} على قادمون: القائمة والاتجاهات', kind: { restaurant: 'مطعم', cafe: 'مقهى', stall: 'بسطة', shop: 'متجر', farm: 'مزرعة', hotel: 'فندق أو مخيم', tour: 'رحلات أو تأجير سيارات', other: 'عمل محلي' }, add: 'لديك مكان؟ أضفه مجانًا', order: 'اطلب عبر واتساب', basket: 'الأصناف: {n} · {total}', basketOne: 'صنف واحد · {total}', more1: 'واحد آخر من {item}', less1: 'واحد أقل من {item}', payAtPickup: 'ادفع عند الاستلام.', orderHello: 'مرحبًا {name}! طلب من قادمون:', orderLine: '{n} × {item}', orderLinePrice: '{n} × {item}: {price}', orderTotal: 'المجموع: {total}', orderTrain: 'سأصل بقطار {time}، {date}.', orderRoad: 'سآتي يوم {date}، في أي وقت بعد الساعة {time}.', orderRoadHome: 'أرجو تجهيزه لآخذه معي إلى البيت. سأنطلق عائدًا الساعة {time}.', when: 'متى تريده جاهزًا؟', whenArrive: 'عند وصولي', whenHome: 'لآخذه معي', orderHome: 'أرجو تجهيزه لآخذه معي إلى البيت. قطاري يغادر الساعة {train}، ويجب أن أكون في المحطة قبل {back}.', orderPay: 'سأدفع عند الاستلام.', soldOut: 'نفد اليوم', status: { open: 'مفتوح الآن', busy: 'مزدحم الآن', closed: 'مغلق اليوم' }, checkFirst: 'اتصل بهم أو راسلهم قبل أن تذهب.', report: 'أبلغ عن هذا الإعلان', reportSure: 'هل تبلغ أن هذا الإعلان خاطئ أو غير حقيقي؟', reported: 'شكرًا. سنراجعه.', copied: 'تم نسخ الرابط. الصقه في أي محادثة.' },
    weather: { title: 'الطقس وماذا تحضر', day: 'حتى {max}° نهارًا.', dayNight: 'حتى {max}° نهارًا، و{min}° ليلًا.', hot: 'حار جدًا: لتران من الماء لكل شخص وقبعة وواقٍ من الشمس. الكثبان أجمل في الصباح الباكر أو قرب المساء.', warm: 'دافئ: ماء وقبعة وواقٍ من الشمس.', cool: 'بارد ليلًا: أحضر ملابس دافئة.', windy: 'رياح: نظارات شمسية ووشاح من الرمال المتطايرة.', rain: 'أمطار محتملة: الطرق إلى الكثبان قد تكون بطيئة.', mild: 'معتدل: يكفي الماء والقبعة.' },
    tripPage: { pageTitle: 'يوم في ليوا', kicker: 'يوم مُشارَك', titleNone: 'يوم في ليوا', none: 'لا يمكننا عرض هذا الرابط. اطلبه مرة أخرى.', offline: 'تحتاج هذه الصفحة إلى اتصال في المرة الأولى.', note: 'مدد الطريق تقديرية.', own: 'خطّط ليومك' },
    history: { title: 'رحلاتك السابقة', places: 'الأماكن: {n}', place: 'مكان واحد', none: 'بلا أماكن', again: 'خطّطها مجددًا', share: 'مشاركة', clear: 'امسح الرحلات السابقة', clearSure: 'هل تمسح رحلاتك السابقة من هذا الهاتف؟', note: 'محفوظة على هذا الهاتف فقط.' },
    ownTrains: { title: 'زوار القطار اليوم', more: 'الأسبوعان القادمان', none: 'لا مزيد من القطارات إلى {station} اليوم.', arrives: 'يصل قطار {time}', post: 'انشر لهذا القطار', text: '{name}: مفتوح لقطار {time} في محطة {station}. القائمة والاتجاهات: {link}', textClosed: '{name} على قادمون: القائمة والاتجاهات: {link}' },
    ask: { pageTitle: 'اسأل عن ليوا', kicker: 'دليلك', title: 'اسأل عن ليوا', lede: 'القطارات والأماكن والطعام والتنقل. الإجابات من معلومات هذا التطبيق فقط.', label: 'سؤالك', placeholder: 'مثلًا: متى آخر قطار للعودة؟', send: 'اسأل', thinking: 'نبحث عن الإجابة…', try1: 'متى آخر قطار للعودة إلى أبوظبي اليوم؟', try2: 'أين آكل قرب محطة ليوا؟', try3: 'كيف أصل إلى تل مرعب من المحطة؟', you: 'أنت', guide: 'قادمون', cannot: 'عذرًا، لا أستطيع الإجابة عن هذا. جرّب صياغة أخرى.', busy: 'كثيرون يسألون الآن. حاول بعد دقيقة.', off: 'السؤال يحتاج إلى اتصال.', none: 'السؤال غير متاح الآن. بقية التطبيق تعمل.', tooLong: 'اجعل سؤالك أقل من 300 حرف.', note: 'يُرسل سؤالك مع بياناتنا إلى Claude، خدمة ذكاء اصطناعي من Anthropic. لا نحتفظ بشيء. لا تكتب أسماء أو أرقام هواتف. قد يخطئ الذكاء الاصطناعي: اعتمد على الوقت المكتوب في تذكرتك.', back: 'خطّط ليومك' },
    own: { wantScreen: 'أريد الشاشة المجانية التي تُظهر من سيأتي. سنتواصل معك.', facts: 'معلومات تهم الزائر', factsWhy: 'اضغط على ما ينطبق على مكانك. لا يرى الزوار إلا ما تختاره.', forScreen: 'الشاشة للأماكن المدرجة في قائمتنا، فأضف مكانك أولًا.', pageTitle: 'نشاطك التجاري', kicker: 'للأعمال', addTitle: 'أضف نشاطك التجاري', addLede: 'مجانًا. نحن طلاب من فريق TechNebula. نراجع كل نشاط قبل أن يراه الزوار. يمكنك تعديله أو حذفه من هذا الهاتف.', editTitle: 'غيّر بياناتك', name: 'اسم النشاط', kind: 'ما نوعه؟', about: 'سطر واحد عنه', where: 'أين بالضبط؟', here: 'أنا في مكان النشاط الآن', hereWhy: 'اضغط لاستخدام هذا المكان. يحصل الزوار على الاتجاهات إليه.', openMaps: 'افتح خرائط جوجل', finding: 'نبحث عن مكانك…', badLink: 'لم نجد مكانًا في هذا الرابط. افتح نشاطك في خرائط جوجل واضغط «مشاركة».', noNet: 'لا يوجد اتصال. جرّب الرابط مرة أخرى.', placeSet: 'تم تحديد المكان', paste: 'أو الصق رابطه من خرائط جوجل', pasteHow: 'افتح نشاطك في خرائط جوجل، ثم اضغط «مشاركة» وانسخ الرابط.', set: 'المكان: {lat}، {lon}', fromStation: '{n} كم من محطة {station}', check: 'تحقّق على الخريطة', phone: 'الهاتف (اختياري)', whatsapp: 'رقم واتساب', samePhone: 'نفس الرقم على واتساب', cover: 'الصورة الرئيسية', coverAdd: 'أضف صورة', more: 'القائمة والأسعار (اختياري)', menuTitle: 'القائمة أو الأسعار', item: 'الصنف', price: 'السعر (درهم)', priceShort: 'درهم', itemAdd: 'أضف صنفًا', itemPhoto: 'صورة', remove: 'إزالة', save: 'حفظ', saving: 'جارٍ الحفظ…', saved: 'تم الحفظ.', todaySaved: 'يراه الزوار الآن.', todayTitle: 'اليوم', qrGroup: 'رمز QR الخاص بك', qrCard: 'اطبع بطاقة', qrSticker: 'اطبع ملصقات', qrPicture: 'صورة لحالتك', nameAr: 'الاسم بالعربية (اختياري)', nameArShort: 'بالعربية', coverChange: 'غيّر الصورة', wrong: { reach: 'أضف رقم هاتف لنتواصل معك بشأن الشاشة.', name: 'اكتب اسم النشاط من فضلك.', about: 'السطر طويل جدًا.', kind: 'اختر نوعه.', where: 'حدّد المكان: استخدم مكانك أو الصق رابطه من خرائط جوجل.', far: 'هذا المكان خارج منطقة الظفرة.', price: 'السعر رقم حتى 10000.', menu: '20 صنفًا على الأكثر.', phone: 'رقم الهاتف ليس رقمًا إماراتيًا.', whatsapp: 'رقم واتساب ليس رقمًا إماراتيًا.', photo: 'تعذّر استخدام الصورة. جرّب صورة أخرى.', offline: 'لم يُحفظ: لا يوجد اتصال. حاول مرة أخرى.', key: 'لا يمكن لهذا الهاتف تغيير هذا الإعلان.', busy: 'إعلانات كثيرة اليوم. حاول غدًا.', refused: 'لم يُحفظ. حاول مرة أخرى.' }, noLocation: 'تعذّر تحديد مكانك. الصق رابطه من خرائط جوجل بدلًا من ذلك.', status: { waiting: 'بانتظار مراجعتنا، عادةً خلال يوم', shown: 'يراه الزوار' }, counts: 'زوار إعلانك', today: 'اليوم', days14: 'آخر 14 يومًا', what: { view: 'شاهدوه', scan: 'مسحوا رمز QR', menu: 'فتحوا القائمة', directions: 'طلبوا الاتجاهات', share: 'شاركوا إعلانك', order: 'طلبوا عبر واتساب' }, edit: 'تعديل', open: 'شاهده كزائر', shareIt: 'مشاركة', qr: 'اطبع رمز QR', qrTitle: 'امسح لترى قائمتنا', qrNote: 'القائمة والاتجاهات والتواصل على قادمون', keepLink: 'انسخ رابط التعديل', keepNote: 'احفظه سرًا: من يملكه يستطيع تغيير إعلانك. افتحه على هاتف جديد للتعديل منه.', copied: 'تم النسخ', delete: 'احذف الإعلان', deleteSure: 'هل تحذف إعلانك وصوره؟', cancel: 'إلغاء', back: 'زوار القطار' },
    historyLabel: 'تاريخها:',
    cost: { title: 'تكلفة اليوم، {people}:', total: 'من {cost} درهم بأسعار الكبار', train: 'القطار ذهابًا وعودة: {cost} درهم (من {fare} درهم للاتجاه، درجة Comfort)',
      taxi: 'التاكسي: نحو {cost} درهم', entry: 'تذاكر المهرجان: نحو {cost} درهم',
      note: 'الأطفال ومن تجاوزوا الستين قد يدفعون أقل. الطعام غير محسوب. أسعار القطار ترتفع في القطارات المزدحمة والخصومات غير محسوبة: تذكرتك تُظهر السعر الحقيقي.' },
    toll: { note: 'رسوم الطريق (درب): {cost} درهم لكل اتجاه عند عبور جسر في أبوظبي في أوقات الذروة (الإثنين–السبت، ٧–٩ صباحًا و٥–٧ مساءً). مجاني أيام الأحد والعطل الرسمية. سجّل في darb.ae.', cost: 'رسوم الطريق: حتى {cost} درهم ذهابًا وعودة' },
    help: { emergency: 'الطوارئ في الإمارات', police: 'الشرطة', ambulance: 'الإسعاف', fire: 'الدفاع المدني',
      rail: 'خدمة عملاء قطارات الاتحاد على مدار الساعة:', missTitle: 'إذا فاتك قطار {time}',
      next: 'قطار العودة التالي: {time}', noNext: 'لا يوجد قطار عودة لاحق منشور. اتصل بقطارات الاتحاد.',
      stay: 'المبيت في {place}.', callStay: 'اتصل لتسأل عن غرفة',
      stuckTitle: 'علقت أو تعطلت سيارتك؟', stuckSpin: 'في الرمال، ارفع قدمك عن دواسة الوقود. دوران العجلات يغرزك أكثر.', stuckHurt: 'هل أصيب أحد أو تاه؟ اتصل بالرقم 999.', stuckFree: 'إن لم يكن كذلك، يساعدك متطوعو إنقاذ الإمارات مجانًا. سيحتاجون إلى موقعك.', stuckApp: 'تطبيق إنقاذ الإمارات (آيفون)', taxi: 'سيارة أجرة:', ticket: 'اسأل قطارات الاتحاد عن تذكرتك:',
      phrasesTitle: 'عبارات تعرضها على البائع', phrasesWhy: 'بالإنجليزية وبخط كبير ليقرأها البائع' },
    essentials: { link: 'صيدلية ومسجد ووقود', linkWhy: 'الأقرب إليك، وكم يبعد', title: 'بالقرب منك',
      none: 'لا شيء من هذا على الخريطة هنا بعد.', health: 'تأكد من المواعيد أولًا. الإسعاف:', note: 'فقط ما تُظهره الخريطة. قد يوجد المزيد.',
      kind: { toilets: 'دورات المياه', mosque: 'المساجد', atm: 'الصرّافات والبنوك', pharmacy: 'الصيدليات', health: 'العيادات والمستشفيات', fuel: 'الوقود' },
      one: { toilets: 'دورة مياه', mosque: 'مسجد', atm: 'صرّاف آلي', pharmacy: 'صيدلية', health: 'عيادة', fuel: 'محطة وقود' } },
    eat: { tell: 'أخبرهم', hours: 'يفتح عادةً من {from} إلى {to}', button: 'أين تأكل', title: 'أين تأكل', kmShort: '{n} كم', km: 'على بُعد {n} كم من المحطة', here: 'في المحطة', menus: 'القوائم والأعمال المحلية', kmYou: 'على بُعد {n} كم', hereYou: 'حيث تبدأ', map: 'الخريطة', call: 'اتصل', none: 'لا توجد أماكن للأكل على الخريطة قرب هذه المحطة بعد.', kind: { restaurant: 'مطعم', cafe: 'مقهى', fast_food: 'وجبات سريعة' } },
    door: { title: 'ملصق لباب محلك', lede: 'ساعد زوارك على الاسترخاء واللحاق بقطارهم. اطبع هذه الصفحة وعلّقها: تبيّن متى يغادرون محلك للحاق بكل قطار عودة.', name: 'اسم محلك (اختياري)', welcome: 'أهلًا بضيوف القطار', addWelcome: 'أضف «أهلًا بضيوف القطار» في الأعلى', station: 'أقرب محطة', drive: 'مدة القيادة من محلك إلى المحطة', minutes: '{n} دقيقة', print: 'اطبع الملصق', none: 'لا تتوفر لدينا الآن مواعيد القطارات لهذه المحطة.', link: 'اطبع ملصقًا لباب محلك', posterTitle: 'قطارات العودة من {station}', leave: 'غادر من هنا قبل', train: 'موعد القطار', night: 'بعد منتصف الليل', code: 'امسح الرمز لترتّب يومك، بالسيارة أو الحافلة أو القطار. مجانًا وبدون حساب.', early: 'تصل إلى المحطة قبل القطار بمدة {min} دقيقة، إذا كانت مدة القيادة بالدقائق {drive}. احجز سيارتك مبكرًا.', valid: 'من {from} إلى {to}.', oneDay: 'ليوم {from} فقط.', ticket: 'قد تتغير المواعيد: راجع تذكرتك. قطارات الاتحاد: {phone}.' },
    trainCal: { title: 'الطباعة والتذكير', lede: 'يذكّرك تقويم هاتفك قبل وصول كل قطار بمدة {min} دقيقة.', button: 'أضف قطارات هذا الأسبوع', made: 'تم. افتح الملف لإضافة القطارات. إضافته مرة أخرى تحدّثها.', event: 'يصل قطار {time}', about: 'من قادمون. قد تتغير مواعيد القطارات، فراجعها كل أسبوع.', place: 'محطة قطار {station}' },
    numbers: { title: 'الأرقام المباشرة', lede: 'الأعداد الحقيقية من التطبيق، حتى الأصفار. لا شيء هنا من العرض التجريبي.', link: 'شاهد أرقام التطبيق المباشرة', read: 'قُرئت الساعة {time}، {date}', agreed: 'أعمال وافقت كتابيًا على إدراجها', listed: 'أعمال أدرجت نفسها وراجعناها', cafes: 'مقاهٍ لديها لوحة تعمل', taps: 'ضغطات «أنا قادم»', came: 'ضغطات قال المقهى إن أصحابها وصلوا', wait: 'تظهر عندما ينضم {n} مقاهٍ، حتى لا تنكشف أرقام مقهى واحد.', wishes: 'أشياء لم يجدها الزوار (آخر {days} يومًا)', helped: 'أشخاص قالوا إن الخطة ساعدتهم، من أصل {all} أجابوا', note: 'لا نحتفظ بأسماء أو أرقام هواتف أو مواقع. يمكن لأي شخص أن يضغط، فهذه أعداد ضغطات وليست إثباتًا للزيارات.' },
    // ---- ما يمكننا إثباته، في صفحة الأرقام ----
    proof: {
      lede: 'ما يمكننا إثباته، وأين تتحقق منه.', counts: 'الأعداد المباشرة',
      title: 'هل تعود في الوقت لقطارك؟',
      rule: 'نخطط يومًا لكل قطار وصول مع كل قطار عودة. «في الوقت» تعني الوصول إلى المحطة قبل القطار بما لا يقل عن 20 دقيقة. أوقات القيادة تقديرات من الخريطة أضفنا إليها 25%.',
      slower: 'إذا استغرقت كل مشاوير السيارة وقتًا أطول', asPlanned: 'كما في الخطة', longer: 'أطول بنسبة {n}%',
      run: 'جرّب الآن', again: 'جرّب مرة أخرى', working: 'يجري الحساب على هذا الجهاز…', failed: 'لم يُحمّل جدول القطارات. تحقق من الاتصال وحاول مرة أخرى.',
      result: 'في الوقت: {onTime} من أصل {pairs} (قطار وصول مع قطار عودة)',
      people: { title: 'الناس', who: 'جرّب التطبيق سبعة أشخاص، ثلاثة منهم في مكالمات فيديو معنا.', changed: 'ما طلبه المختبرون وما غيّرناه',
        list: 'سأل أحدهم كيف يضيف مكانه. صفحة الأعمال تبدأ الآن بزر «أضف نشاطك التجاري مجانًا».',
        crowded: 'قال أحدهم إن التطبيق مزدحم ويكرر المعلومات. أصبحت الصفحة الرئيسية ولوحة المقهى وصفحة الطعام أقصر.',
        booking: 'سأل اثنان هل يحجز التطبيق القطارات أو السيارات. تقول الصفحة الرئيسية الآن إنه لا يحجز.', read: 'اقرأ ملاحظاتنا من المكالمات (بالإنجليزية)' },
      wrote: { title: 'ماذا قالوا لنا', quote: '«من أكبر التحديات العثور على معلومات حديثة عن الأساسيات قرب ليوا، مثل اللحم الطازج للتخييم ومحطات الوقود ومواعيد العمل والمرافق للمجموعات الكبيرة.»', by: 'نادي Savage Club UAE، ويخيّم أعضاؤه في ليوا. برسالة إلكترونية يوم 25 ديسمبر، والترجمة لنا.', did: 'لذلك جمعنا المتاجر والملاحم والوقود في قائمة واحدة.', see: 'شاهد القائمة' },
      businesses: { title: 'الأعمال', cafeRead: 'اقرأ ما كتبه المقهى (بالإنجليزية)', farm: 'مزرعة لا فاميليا، ليوا', agreed: 'وافق كتابيًا على إدراجه.', farmIs: 'وافقت كتابيًا على إدراجها. يعرضها التطبيق بعلامة «قريبًا».', farmSee: 'شاهدها في التطبيق', farmRead: 'اقرأ ما كتبته المزرعة (بالإنجليزية)',
        honey: 'عسل الظفرة، السلع', honeyIs: 'متجر مدرج في تطبيقنا. يبيع ويوصّل من موقعه.', honeySee: 'شاهد المتجر في التطبيق' },
      morning: { title: 'ماذا يغيّر قطار صباحي واحد؟', now: 'القطارات المعلنة ابتداءً من {date}', whatIf: 'ماذا لو أضيف قطار الساعة {time}؟', trains: 'في ليوا. الوصول {arrive}، والعودة {home}.', gained: 'ويتسع الوقت أيضًا لزيارة: {places}.', note: 'من مواعيد قطارات الاتحاد. الحالة الثانية افتراضية.' },
      fresh: { title: 'الجديد منذ 19 ديسمبر', reviews: 'طلب أحد المختبرين تقييمات للمقاهي. الآن يقول الضيف الذي رحّب به المقهى رأيه بضغطتين.', game: 'أدِر المقهى: ستة قطارات، وأنت تخمّن كم تُعدّ من الطعام. ثم العب مع «أنا قادم».', taxi: 'أسعار التاكسي، والمدة مع الازدحام ومن دونه، وكل أرقام الهاتف في صفحة واحدة.', honey: 'عسل الظفرة في التطبيق، بصوره وأسعاره وموقعه.', audience: 'يمكن لجمهور كامل أن يركب قطارًا واحدًا: اضغط «املؤوا القطار» في المثال المباشر، ثم يمسح الحضور الرمز.', ready: 'يردّ المقهى على قطار كامل بضغطة واحدة، «أخبرهم أننا جاهزون»، ويراها كل هاتف في ذلك القطار.', owner: 'عندما يوافق صاحب المكان، نجهّز له بأمر واحد شاشة تعمل مثل هذه.', link: 'لكل مكان رابط خاص ينشره. افتحه واختر قطاريك، فيكون المكان ضمن يومك.', shut: 'وصلت والمكان مغلق: بضغطة واحدة تجد مكانًا آخر، وتلحق بقطارك.', lastTrain: 'يرى المضيف آخر قطار للعودة وهو يختار الوقت، فلا ينقطع أي ضيف.', morning: 'ماذا يغيّر قطار صباحي واحد في ليوا بعد المهرجان.', host: 'يمكن لأي شخص أن يستضيف حملة تنظيف أو إفطارًا أو رحلة مدرسية، ويعرف من القادم وفي أي قطار.', left: 'يمكن للمحل أن يعرض ما بقي لديه من طعام قبل الإغلاق.', local: 'يرى سكان ليوا هل يمكنهم الذهاب إلى أبوظبي والعودة بالقطار في اليوم نفسه.', passport: 'جواز ليوا: اقرأ عن مكان، وأجب عن سؤال، واجمع ختمه.', open: 'الجديد منذ 19 ديسمبر' },
    },
    passport: {
      home: 'جواز ليوا للأطفال', link: 'جواز ليوا', linkWhy: 'للعائلات والصفوف: معلومة وسؤال وختم لكل مكان.', title: 'جواز ليوا', lede: 'اقرأ عن مكان، وأجب عن سؤال واحد، واحصل على ختمه. هل يمكنك جمع كل الأختام؟', count: 'الأختام: {n} من {all}', places: 'صفحات جوازك',
      stamped: 'مختومة', notYet: 'بلا ختم بعد', source: 'مصدر هذه المعلومة:', checked: '(راجعناه في {date})',
      again: 'ليست هذه. انظر مرة أخرى: الإجابة في النص أعلاه.', notThis: 'انظر مرة أخرى', right: 'إجابة صحيحة! هذا ختمك.', stampedOn: 'خُتمت في {date}', next: 'الصفحة التالية', seeFull: 'شاهد جوازك المكتمل',
      fullTitle: 'اكتمل جواز ليوا', fullText: 'قرأت عن كل الأماكن، وأجبت عن كل الأسئلة، وجمعت كل الأختام.', printFull: 'اطبعه أو احفظه',
      classTitle: 'للصف المدرسي', classText: 'كل الأسئلة على ورقة واحدة، لمجموعة بلا هواتف. الإجابات الصحيحة غير مبيّنة فيها.', printClass: 'اطبع ورقة الصف',
      sheetTitle: 'جواز ليوا: أسئلة للصف', sheetHow: 'اقرأ عن كل مكان، ثم ضع علامة على إجابة واحدة.', sheetFoot: 'من «قادمون»، تطبيق مجاني لزوار ليوا بالقطار.',
      private: 'تبقى أختامك على هذا الهاتف. لا نسأل عن اسمك.', game: 'هذه لعبة من «قادمون» وليست جوازًا حقيقيًا. الأماكن المذكورة لا تديرها.', restart: 'ابدأ من جديد', restartSure: 'هل تبدأ من جديد؟ ستُحذف كل أختامك من هذا الهاتف.' },
    sides: { title: 'جرّب كل الأدوار', lede: 'يفيد ستة أنواع من الناس. الزوار والمقاهي والضيوف هنا خياليون.', visitor: 'أنا زائر', visitorTry: 'شاهد يومًا بالسيارة، مرتّبًا من الوصول إلى العودة.', cafe: 'لدي مقهى', cafeTry: 'اضغط «أنا قادم» على الهاتف، وشاهد لوحة المقهى تعدّ القادمين.', owner: 'لدي محل أو مزرعة', ownerTry: 'شاهد قطارات أسبوعين، وساعات الازدحام المتوقعة.', host: 'أستضيف ضيوفًا', hostTry: 'ضيوف فندق أو رحلة مدرسية أو إفطار: اعرف من القادم، ومن يحتاج إلى توصيلة.', taxi: 'أحتاج إلى تاكسي', taxiTry: 'اعرف الأجرة المتوقعة، ومدة الطريق، وبمن تتصل.', learn: 'أنا ولي أمر أو معلم', learnTry: 'اقرأ عن مكان، وأجب عن سؤال، واجمع ختمه. أو اطبعه للصف.', demo: 'أو شاهد العرض في دقيقتين', link: 'شاهده كمقهى أو مضيف أو صاحب عمل' },
    wish: { title: 'لم تجده؟ أخبر أهل ليوا', lede: 'عمَّ كنت تبحث؟ يراه أصحاب الأعمال.', private: 'نرسل فقط المحطة وما ضغطت عليه.', thanks: 'شكرًا. يراه أصحاب الأعمال الآن.', notSent: 'لم يُرسل: لا يوجد اتصال. حاول مرة أخرى.', what: { coffee: 'قهوة أو كرك', meal: 'وجبة كاملة', sweets: 'حلويات أو لقيمات', dates: 'تمر لآخذه معي', drinks: 'ماء بارد أو وجبات خفيفة', gifts: 'هدايا أو حِرَف', toilet: 'دورة مياه', shade: 'ظل للجلوس', charging: 'شحن الهاتف', taxi: 'سيارة أجرة', meat: 'لحم طازج' }, boardTitle: 'ما لم يجده الزوار (آخر {days} يومًا)', boardWhy: 'يضغط الزوار على ما بحثوا عنه قرب المحطة ولم يجدوه. كل سطر شيء يمكنك بيعه، ومتى أرادوه.', none: 'عندما يضغط الزوار، يظهر هنا ما بحثوا عنه.', offline: 'يحتاج هذا إلى اتصال.', mostly: 'غالبًا {hours}', times: '{n} مرة', timesOne: 'مرة واحدة', timesTwo: 'مرتان', timesFew: '{n} مرات', example: 'أرقام للمثال: خيالية' },
    online: { title: 'أعمال محلية', plan: 'خطّط يومًا هنا', order: 'اطلب من موقعهم' },
    infoOnly: { title: 'قريبًا', agreed: 'وافقت على الإدراج' },
    sample: { tag: 'مثال: خيالي', why: 'أعمال خيالية لترى كيف يعمل الإعلان.', whyFew: 'أعمال خيالية لترى كيف يعمل الإعلان.', title: 'أمثلة خيالية', order: 'هذا مثال، فلا يُرسل شيء. الإعلان الحقيقي يفتح واتساب بهذه الرسالة:' },
    review: { title: 'التقييمات', ask: 'ما رأيك في {place}؟', good: 'جيد', bad: 'ليس جيدًا', askGood: 'ما الذي أعجبك؟', askBetter: 'ما الذي يمكن أن يكون أفضل؟', send: 'أرسل التقييم', thanks: 'شكرًا. وصل تقييمك.', closed: 'انتهى وقت تقييم هذه الزيارة.', notSent: 'لم يُرسل. حاول مرة أخرى.',
      private: 'بلا اسم وبلا كتابة. التقييم متاح فقط للضيوف الذين أكّد المكان وصولهم.', line: 'عدد من أعجبهم المكان: {liked} من {n}.', best: 'الأفضل: {list}.', better: 'يمكن أن يتحسن: {list}.', and: '، ', example: '(مثال)', none: 'تظهر هنا بعد أن يرسل {n} من الضيوف تقييماتهم.',
      what: { food: 'الطعام والشراب', welcome: 'الترحيب', speed: 'السرعة', price: 'السعر', finding: 'سهولة العثور على المكان', children: 'ملاءمة المكان للأطفال' } },
    feedback: { title: 'هل ساعدتك هذه الخطة؟', yes: 'نعم', no: 'ليس كثيرًا', words: 'ماذا كان سيجعلها أفضل؟ (اختياري)', private: 'لا تكتب اسمًا أو رقم هاتف. نحفظ فقط التاريخ والمنطقة وإجابتك.', send: 'أرسل', thanks: 'شكرًا! وصلتنا إجابتك.', notSent: 'لم تُرسل: لا يوجد اتصال. حاول مرة أخرى.' },
    tripLine: 'الوصول {arrive} · العودة {depart}', tripPlaces: 'الأماكن: {n}', tripPlace: 'مكان واحد',
    endConfirm: 'إنهاء هذه الرحلة؟ ستُحذف خطتك من هذا المتصفح.',
    book: 'اطلب توصيلة', share: 'مشاركة', start: 'ابدأ يومي', close: 'إغلاق',
    copied: 'تم النسخ. الصقه أينما تريد.',
    tooLong: 'الوقت لا يكفي.', dropIt: 'احذف {place}',
    closedInPlan: '{place}: مغلق حينها.', unknownInPlan: 'لا نعرف مدة الطريق إلى {place}.',
    nothing: 'الوقت لا يكفي للذهاب بعيدًا.', nothingMore: 'ابقَ قرب المحطة.', changeTrain: 'غيّر الأوقات',
    openSite: 'الموقع', goodToKnow: 'معلومات مفيدة', perDay: '{low}–{high} درهمًا في اليوم',

    imComing: 'أنا قادم',
    onlyThis: 'هذا كل ما نرسله:', hereAround: 'الوصول نحو',
    card: { people: 'العدد', trainIn: 'قطار الوصول', trainBack: 'قطار العودة' },
    nothingElse: 'ومعه رمز سري، كي لا يغيّره أو يلغيه إلا هذا الهاتف. لا اسم ولا رقم هاتف.',
    send: 'أرسل', sending: 'جارٍ الإرسال…', onBoard: 'ظهر على لوحتهم', cafeReady: 'هم جاهزون لاستقبالك', notBooking: 'هذا ليس حجزًا.',
    pair: '{a}، {b}', cancel: 'إلغاء', cancelVisit: 'ألغِ زيارتي', cancelled: 'أُلغيت. لن ينتظروك.',
    stillSays: 'ما زال على لوحتهم: {people}، {time}.', sendChange: 'أرسل التغيير',
    stillExpects: 'ما زالوا ينتظرونك في {place}.',
    tellNewTime: 'أخبر {place}: {time}', tellNotComing: 'أخبر {place} أنك لن تأتي',
    notSent: 'لم يُرسل.', notCancelled: 'لم يُلغَ.', noReach: 'لم نتمكن من الوصول إلى لوحتهم.',
    noBoard: 'لا توجد لوحة مفتوحة على هذا الجهاز.', openExample: 'افتح لوحة المثال',
    alreadyCame: 'سجّلوا أنك وصلت، فلا يمكن تغييره الآن.',
    visitCame: 'سجّلوا أنك وصلت.', hereNow: 'وصلت',

    board: {
      title: 'الوصول', time: 'الوقت المتوقع', people: 'العدد', train: 'القطار', when: 'يصلون', home: 'العودة {time}',
      in: '{time}', look: 'مثال: مقهى خيالي. يضغط الزوار «أنا قادم» في تطبيقنا المجاني، فتعرف عددهم ووقت وصولهم.', lookYes: 'تريد هذا لمقهاك أو متجرك أو فندقك أو مخيمك؟ رُدّ على رسالتنا بأوقات العمل. مجاني، ويمكنك التوقف في أي وقت. من طلاب فريق TechNebula.', mins: '{n} دقيقة', now: 'في أي لحظة', ago: 'قبل {time}', came: 'وصلوا',
      theyCame: 'وصلوا', undo: 'تراجع',
      car: 'بالطريق البري', lineCar: '{people}، الوصول المتوقع {time}، بالطريق البري', waitCar: 'يأتون بالطريق البري. يمكنك تسجيل وصولهم من {time}.',
      waitTrain: 'القطار يصل {time}. يمكنك تسجيل وصولهم بعد ذلك.',
      expected: 'زوار متوقعون اليوم', expectedOne: 'زائر متوقع اليوم', cameCount: 'وصل {n}',
      empty: 'لا زوار اليوم حتى الآن', emptyMore: 'عندما يضغط أحدهم «أنا قادم»، يظهر هنا.',
      later: 'الأيام القادمة', live: 'متصل', connecting: 'جارٍ الاتصال…',
      lost: 'انقطع الاتصال. قد تكون هذه المعلومات قديمة.', lostSince: 'آخر تحديث {time}.',
      badKey: 'رابط اللوحة لا يعمل. اطلب رابطًا جديدًا من الفريق.',
      sound: 'الصوت', counts: 'تنزيل الأعداد', notSaved: 'لم يُحفظ. حاول مجددًا.',
      clearOld: 'امسح القديم', cleared: 'أُخفيت الصفوف القديمة.', dontCount: 'لا تحسبهم', notCounted: 'أُزيلت المجموعة من لوحتك.',
      emptyNow: 'لا أحد قادم الآن.',
      line: '{people}، الوصول المتوقع {time}، قطار {train}',
      sayNew: 'جديد: {line}', sayChanged: 'تغيّر: {line}', sayGone: 'أُلغي: {line}',
      example: 'مثال: مقهى خيالي',
    },
    stage: { phone: 'هاتف الزائر', cafe: 'شاشة المقهى', again: 'ابدأ من جديد', title: 'قادمون · Qadimoon: مثال مباشر' },
    seeIt: { link: 'شاهده يعمل', linkWhy: 'شاهد ضغطة واحدة تصل إلى شاشة مقهى خيالي.', day: 'جرّب «أنا قادم» مع مقهى خيالي' },
    // دليل المسرح: سطر واحد في كل مرة، ثم ما يراه المقهى
    guide: {
      step: 'الخطوة {n} من 5', plan: 'على الهاتف، اضغط «{button}».', coming: 'عند {place}، اضغط «{button}».', send: 'اضغط «{button}». لا يصل إلى المقهى إلا ما تراه هناك.',
      none: '{place} ليس في هذا اليوم. اضغط «{button}».',
      done: 'القادمون إلى المقهى الآن من قطار {time}: {people}.', told: 'كل من في قطار {time} يرى على هاتفه أن المقهى جاهز.', gone: 'أُلغيت الزيارة. لم يعد المقهى ينتظرهم.', look: 'شاهد شاشة المقهى',
      skip: 'انتقل إلى {time}', in: 'وصل قطار {time}. عندما يدخلون، اضغط «{button}» على اللوحة.',
      came: 'رحّب بهم المقهى، ويظهر ذلك على هاتفهم أيضًا. بلا أسماء ولا حسابات.', back: 'شاهد هاتف الزائر',
    },
    // اليوم ليقرأه السائق
    battery: { title: 'البطارية ضعيفة؟ احفظ هذا', why: 'ما تحتاجه للعودة، في شاشة واحدة.', how: 'صوّره بهاتف آخر، أو اكتبه على ورقة.',
      leave: 'المغادرة إلى محطة {station}', back: 'كن في محطة {station}', train: 'يغادر قطار العودة', next: 'قطار العودة التالي من {station}',
      stay: 'المبيت: {place}', taxi: 'سيارة أجرة', rail: 'خدمة عملاء قطارات الاتحاد' },
    steps: 'الدرج ومنحدرات الكراسي المتحركة ودورات المياه: لا معلومات لدينا. اسأل قبل أن تذهب.', stepsAsk: 'اتصل واسأل',
    driver: { title: 'اعرضه على السائق', why: 'يومك بالإنجليزية وبخط كبير.', go: 'من فضلك خذنا إلى:', back: 'العودة إلى محطة {station} قبل {time}', backNow: 'العودة إلى محطة {station} الآن من فضلك', train: 'قطارنا يغادر الساعة {time}.' },
    // «هل ينجح؟» على لوحة المقهى
    score: {
      title: 'هل ينجح هذا؟', lede: 'من الأيام المنتهية على هذه اللوحة. الزيارة الملغاة تُحسب زيارة لم تتم.',
      came: 'ضغطوا «أنا قادم» ووصلوا', onTime: 'وصلوا في حدود 20 دقيقة من موعدهم', of: '{n} من {all}', goal: 'الهدف: {n}% أو أكثر',
      good: 'تحقق الهدفان: استمر.', goodExample: 'في هذا المثال تحقق الهدفان، فيستمر المقهى.', missed: 'لم يتحقق أحد الهدفين: غيّر شيئًا أو توقف.',
    },

    phase: {
      before: 'اقتربت', early: 'كل شيء جاهز', plenty: 'استمتع', ready: 'استعد', leave: 'غادر الآن',
      miss: 'قد يفوتك القطار', returning: 'في الطريق', stay: 'ابقَ قريبًا', gone: 'غادر قطارك',
    },
    leavePlace: 'غادر {place} عند {time}', leaveStation: 'غادر المحطة عند {time}', trainAt: 'قطار العودة {time}', gates: 'تُغلق البوابات {time}.',
    days: 'يوم', hours: 'ساعة', minutes: 'دقيقة', seconds: 'ثانية',
    leaveForTrain: 'غادر إلى القطار', arriveHere: 'يصل القطار',
    weLeft: 'غادرنا', notYet: 'ليس بعد', runLate: 'تأخرت +15', callRide: 'اتصل بسيارة الأجرة',
    nextTrain: 'القطار التالي', noNextTrain: 'اسأل عن القطار التالي', callRail: 'اتصل بقطارات الاتحاد',
    endDay: 'أنهِ يومي',
    moved: 'أخّرنا الخطة 15 دقيقة.', cannotMove: '{time} لا يتغير. القطار لا ينتظر.', tookOut: 'حذفنا {place}.',

    example: 'مثال وليس رحلة حقيقية', play: 'شغّل اليوم', pause: 'إيقاف', clock: 'وقت تجريبي',
    loadError: 'لم يكتمل التحميل.', retry: 'حاول مجددًا',


    message: 'السلام عليكم، سنأتي إلى {place} يوم {date}. عددنا: {people}، ونصل نحو الساعة {time}. هل يناسبكم ذلك؟',
    messageBig: 'السلام عليكم، سنأتي إلى {place} يوم {date}. عددنا: {people}، ونصل نحو الساعة {time}. هل لديكم مكان يتسع لنا جميعًا؟',
    counts: { trains: { one: 'قطار واحد', two: 'قطاران', few: '{n} قطارات', many: '{n} قطارًا', exact: '{n} قطار' }, visitors: { one: 'زائر واحد', two: 'زائرين', few: '{n} زوار', many: '{n} زائرًا', exact: '{n} زائر' }, people: { one: 'شخص واحد', two: 'شخصان', few: '{n} أشخاص', many: '{n} شخصًا', exact: '{n} شخص' } },
    noPeople: '0 شخص',
    shareTitle: 'يومنا في {station}', shareArrive: '{time} يصل القطار', sharePlace: '{time} {place}',
    shareLeave: '{time} المغادرة إلى القطار', shareTrain: '{time} قطار العودة', shareSee: 'شاهد يومنا: {link}',

    // --- منبّهات التقويم، والخطة المطبوعة، و«محفوظ للعمل دون إشارة» ---
    alarms: 'منبّهات التقويم', alarmsTitle: 'منبّهات في تقويمك',
    alarmsWhy: 'يستطيع تقويمك أن يذكّرك، حتى لو كان هذا التطبيق مغلقًا.',
    alarmEvent: 'غادر إلى قطار {time}', alarmReady: 'استعد: المغادرة عند {time}', alarmLeave: 'غادر الآن إلى قطار {time}',
    addAlarms: 'أضفها إلى تقويمي', addGoogle: 'أضفها إلى تقويم Google', alarmsNoteGoogle: 'يفتح تقويم Google ورحلتك مكتوبة فيه. اضغط حفظ هناك.', alarmsMade: 'افتح الملف لتضيفه إلى تقويمك.',
    alarmsNote: 'يُصنع الملف على هذا الهاتف، ولا يُرسل شيء. إذا تغيّرت خطتك، أضفها مرة أخرى.',
    alarmsNoteIphone: 'يحتفظ خادمنا بالملف 5 دقائق ليفتحه هاتفك. إذا تغيّرت خطتك، أضفها مرة أخرى.',
    printPlan: 'اطبع خطتي', paperTicket: 'اعتمد دائمًا على المواعيد المكتوبة في تذكرتك.',
    notAllSaved: 'لم يُحفظ كل شيء بعد للعمل دون إشارة. افتح التطبيق مرة أخرى عند توفر الإشارة.',
    // --- أُضيف: أي قطار تحجز، لماذا كل محطة، المهرجان وآخر قطار، يوم بقيادة أقل ---
    hmShort: '{h} س {m}',
    festNoFit: 'لا وقت للمهرجان.', festNeeds: 'يحتاج مع الطريق إلى نحو {need}.',
    untilDark: 'يمكنك البقاء حتى {time}، قبل حلول الظلام.', untilClose: 'يمكنك البقاء حتى {time}، موعد الإغلاق.',
    leaveDark: 'غادر {place} قبل {time}، قبل حلول الظلام.', leaveCloses: 'غادر {place} قبل {time}، موعد الإغلاق.',
    dayOn: 'بدأ يومك. هذه هي المواعيد الآن.', dayReady: 'خطتك جاهزة. تبدأ يوم {date} مع قطار {time}.', backToNow: 'عُد إلى الآن',
    undoLate: 'تراجع: لم نتأخر', undone: 'عدنا إلى المواعيد السابقة.',
    cancelLater: 'لا يوجد اتصال. سنلغيها عندما تتصل بالإنترنت.',
    waiting: 'بانتظار الشبكة', waitingWhy: 'يُرسل وحده عندما يعود الاتصال و«قادمون» مفتوح.', dontSend: 'لا ترسل', sentLate: 'أُرسل. يرى {place} الآن أنك قادم.',
    goneIn: 'وصل هذا القطار اليوم بالفعل.', hereAsk: 'هل أنت في {station} الآن؟', hereGo: 'ابدأ الخطة من الآن', goneOut: 'غادر هذا القطار اليوم بالفعل.',
    copyIt: 'نسخ',
    notListed: 'لم تُفتح صفحة هذا العمل للزوار بعد. إليك أماكن أخرى للطعام قرب المحطة.',
    whenApproved: 'تُفتح صفحتك ورمز QR للزوار فور الموافقة عليها.',
    noTimetableShort: 'لا جدول بعد',
    calendar: { title: 'في أي يوم؟', key: 'الرقم الصغير هو عدد القطارات التي تصل إلى {station} في ذلك اليوم. وعلامة «–» تعني أن الجدول لم يصدر بعد.', train: 'قطار واحد يصل', trains: 'عدد القطارات التي تصل: {n}' },
    install: { link: 'احصل على التطبيق', title: 'ضع قادمون على هاتفك', iphone: 'افتح هذه الصفحة في Safari.|اضغط زر المشاركة. إن لم تره، فاضغط النقاط الثلاث أولًا.|اضغط «إضافة إلى الشاشة الرئيسية» ثم «إضافة».|خطّط ليومك في التطبيق الجديد: الخطة التي أعددتها في Safari تبقى في Safari.', android: 'افتح هذه الصفحة في Chrome.|اضغط النقاط الثلاث في الأعلى.|اضغط «التثبيت وإنشاء اختصار» أو «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق»، أيها ظهر لك، ثم «تثبيت».', computer: 'افتح track2.technebula.org على هاتفك.|افتح هذه القائمة مرة أخرى واضغط «احصل على التطبيق».' },
    noTimetableDay: 'ليس لدينا جدول قطارات لهذا اليوم. هذه أوقاتك أنت: تحقق منها في تذكرتك.',
    overnight: 'قطار عودتك في صباح اليوم التالي. هذه الخطة لا تشمل الليل: رتّب مكانًا تبيت فيه.',
    fromLast: 'محسوب من {place}. هل ستبيت في مكان آخر؟ انطلق منه لتكون في المحطة قبل الساعة {time}.',
    festTakeHome: 'مع قطار العودة {time} يتسع الوقت له.', festTakePair: 'مع قطاري {arrive} و{depart} يتسع الوقت له.',
    festNoTrain: 'لا يترك أي قطار في هذا اليوم وقتًا له.',
    festUseHome: 'اختر قطار {time}', festUsePair: 'اختر هذين القطارين',
    fridayPrayer: 'صلاة الجمعة الساعة 12:45. قد تتوقف المحلات وسيارات الأجرة، فاتصل أولًا.', ramadan: 'يُتوقع أن يكون هذا اليوم في رمضان. تتغير ساعات العمل، فاتصل أولًا.', longOutdoors: 'ستبقى طويلًا في الخارج: خذ معك ماءً.',
    askLunch: 'وقت الغداء: اسأل إن كانوا يقدّمون وجبات', askDinner: 'وقت العشاء: اسأل إن كانوا يقدّمون وجبات',
    whyLunch: 'غداء هنا', whyDinner: 'عشاء هنا', whyLocal: 'مشروع محلي', whyDaylight: 'الأفضل في ضوء النهار',
    whyOpen: 'مفتوح حتى {time}',
    lastTrainNote: 'مفتوح حتى {close}، لكن آخر قطار عودة {time}.',
    busierLunch: 'الغداء في {place} يعني {time} إضافية بالسيارة.', busierDinner: 'العشاء في {place} يعني {time} إضافية بالسيارة.',
    busierPlaces: 'يوم يشمل {places} يعني {time} إضافية بالسيارة.', busierOrder: 'انتظار أقل يعني {time} إضافية بالسيارة.',
    leanerDay: 'يمكنك توفير {time} من القيادة.',
    taxiMore: 'تكلفة التاكسي أعلى بنحو {cost} درهم.', taxiLess: 'تكلفة التاكسي أقل بنحو {cost} درهم.',
    useBusier: 'غيّر يومي', useLeaner: 'قيادة أقل',
    // ---- the cafe's screen and audience mode ----
    owner: {
      ready: 'أخبرهم أننا جاهزون', readySaid: 'يعرفون أننا جاهزون', readyOff: 'تم التراجع.',
      title: 'من القادم اليوم', expected: 'متوقعون', arrived: 'وصلوا', onTime: 'في الموعد',
      groupOne: 'مجموعة واحدة', groupMany: 'المجموعات: {n}', onTimeOf: 'المجموعات: {n} من {of}', onTimeNone: 'لا أحد بعد',
      onTimeRule: 'خلال 20 دقيقة من موعدهم', trainsTitle: 'القطارات التي تصل إلى {station} اليوم',
      train: 'قطار {time}', reachFrom: 'قد يصلون إليك من نحو {time}', reachUnknown: 'لا نعرف مدة الطريق من المحطة.',
      noTaps: 'لا أحد بعد', about: 'يصلون نحو {time}', more: 'المزيد عن اليوم', most: 'أغلبهم نحو {time}', next: 'التالي', in: 'وصل', notTimetable: 'ليس في جدولنا',
      notPeople: 'وصول القطار لا يعني قدوم الناس. فقط ضغطات «أنا قادم» تعني أشخاصًا.',
      noTimetable: 'لا يوجد لدينا جدول قطارات لليوم.', demoTaps: '{n} من الجمهور: تجربة لا تُحتسب أبدًا.',
      car: 'بالطريق البري، {time}', row: '{train}: {people}، أغلبهم نحو {time}', rowEmpty: '{train}: لا ضغطات بعد',
      waiting: 'لم يصلوا بعد: {people}.', waitingNone: 'لا أحد', notBooking: 'الضغطة ليست حجزًا. قد لا يأتي بعضهم، فلا تحضّر كل شيء بعد.', pastCame: 'في الأيام الماضية، {n}% من الضغطات صارت زيارات.', countAgain: 'احسبها من جديد',
      sendToday: 'أرسل قائمة زوار اليوم', sendTomorrow: 'أرسل قائمة زوار الغد', sendWhy: 'رسالة لمن لا يتابع هذه الشاشة.',
      msgTrains: 'مواعيد وصول القطارات: {times}', msgPeople: 'القادمون إليكم: {people}', msgNobody: 'لم يضغط أحد «أنا قادم» بعد.', msgReady: 'هل أنتم جاهزون لهم؟ ردّوا بكلمة «جاهزون».',
    },
    taxi: { title: 'التاكسي وأرقام الهاتف', show: 'اعرض الوجهة للسائق', please: 'خذني من فضلك إلى', scan: 'امسح الرمز لفتح الخريطة', short: 'أسعار التاكسي', more: 'السعر لأي رحلة', lede: 'كم يكلّف التاكسي، وكم يستغرق الطريق، وبمن تتصل.', from: 'من', to: 'إلى', at: 'وقت الانطلاق', people: 'الأشخاص', station: 'محطة {name}',
      price: 'من {low} إلى {high} درهمًا', both: 'ذهابًا وإيابًا: من {low} إلى {high} درهمًا', cars2: 'سيارتا أجرة', carsFew: '{n} سيارات أجرة', cars: '{n} سيارة أجرة', time: 'المدة بالدقائق: {clear}، أو {slow} مع الازدحام', minutes: 'المدة بالدقائق: {clear}', traffic: 'شاهد حركة المرور الآن', call: 'اتصل بتاكسي: {phone}', none: 'المكانان متجاوران، فلا تحتاج إلى تاكسي.',
      how: 'تقديرنا، من تعرفة التاكسي في أبوظبي. السعر الأعلى يشمل الحجز والازدحام.', tip: 'ذاهب إلى المهرجان؟ رتّب عودتك قبل أن تدخل، فقد يصعب إيجاد تاكسي هناك.',
      numbers: 'أرقام الهاتف', emergency: 'الطوارئ', around: 'التنقل', places: 'أماكن في ليوا ومدينة زايد', book: 'احجز تاكسي', abroad: 'احجز تاكسي من خارج الإمارات', support: 'مساعدة أبوظبي للتنقل', bus: 'الحافلات', rail: 'قطارات الاتحاد',
      fares: 'كيف تُحسب الأجرة', fare: { start: 'البداية: {day} دراهم، أو {night} من {from} إلى {to}', km: 'كل كيلومتر: {n} درهم', wait: 'كل دقيقة انتظار: {n} درهم', least: 'أقل أجرة: {n} درهمًا', booking: 'الحجز بالهاتف: {day} دراهم، أو {night} ليلًا' }, source: 'التعرفة المنشورة من أبوظبي للتنقل، قرأناها في 25 ديسمبر 2026.',
      toll: 'رسوم الطريق (درب)', tollLede: 'قادم بالسيارة من جزيرة أبوظبي؟ تمرّ ببوابة رسوم على الجسر.', tollFee: '{n} دراهم لكل عبور، في أوقات الذروة فقط', tollPeak: 'أوقات الذروة: الإثنين–السبت، ٧–٩ صباحًا و٥–٧ مساءً', tollFree: 'مجاني أيام الأحد والعطل الرسمية', tollFine: 'سجّل سيارتك في darb.ae قبل الذهاب. السيارات غير المسجلة تُغرَّم.', tollSource: 'أبوظبي للتنقل (admobility.gov.ae)، ديسمبر 2026.' },
    frontDesk: { title: 'اليوم في مكتب الاستقبال', lede: 'المفتوح اليوم والوقود وسيارات الأجرة وقطارات العودة، في صفحة واحدة لضيوفك.', drive: 'مدة القيادة من فندقك إلى محطة ليوا', print: 'اطبع ورقة اليوم', link: 'اطبع ورقة مكتب الاستقبال', home: 'قطارات العودة من ليوا', arrive: 'القطارات القادمة إلى ليوا', leave: 'غادر من هنا قبل', train: 'موعد القطار', night: 'بعد منتصف الليل', noTrains: 'لا تتوفر لدينا مواعيد قطارات اليوم.', open: 'مفتوح اليوم', hours: 'المواعيد من أدلة عامة. اتصل أو تأكد قبل الذهاب.', fuel: 'الوقود', fuelAt: '{name}، على بُعد {km} كم من محطة ليوا', taxi: 'تاكسي أبوظبي', taxiNote: 'لا نضمن توفّر سيارة إلى ليوا. رتّب عودتك قبل أن تنطلق.', code: 'امسح الرمز لترتّب يومك، بالسيارة أو الحافلة أو القطار. مجانًا وبدون حساب.', early: 'تصل إلى المحطة قبل القطار بمدة {min} دقيقة، إذا كانت مدة القيادة بالدقائق {drive}.', ticket: 'قد تتغير المواعيد: راجع تذكرتك. قطارات الاتحاد: {phone}.' },
    why: { home: 'لعبة: أدر مقهى', title: 'أدر المقهى', lede: 'لديك مقهى صغير في ليوا، والناس في الطريق إليك. كم وجبة تحضّر؟', example: 'لعبة: الأرقام خيالية', guess: 'الساعة {n} من 6. عليك أن تخمّن.', told: 'الساعة {n} من 6. الآن يمكنهم إخبارك.', nobody: 'لم يخبرك أحد كم شخصًا سيأتي.', some: '«أنا قادم»: عدد الأشخاص حتى الآن {n}. وقد يأتي غيرهم.', cook: 'عدد الوجبات', ready: 'وصلوا الآن', came: 'عدد من جاؤوا: {n}. الوجبات التي حضّرتها: {m}.', binned: 'وجبات في القمامة: {n}', missed: 'بقوا بلا طعام: {n}', exact: 'العدد صحيح تمامًا', next: 'الساعة التالية', score: 'اعرض نتيجتي', yours: 'نتيجتك', colBinned: 'في القمامة', colMissed: 'بلا طعام', rowGuess: 'بالتخمين', rowTold: 'مع «أنا قادم»', point: 'لن يصبح العدد دقيقًا تمامًا، فبعض الناس لا يضغطون. لكنه يعطيك رقمًا تبدأ منه.', again: 'العب مرة أخرى', whoTitle: 'ثلاثة، وكلهم يخمّنون', cafe: 'المقهى', cafeAsk: 'لكم شخصًا أستعد؟', cafeWhy: 'يأتي الناس بالسيارة والحافلة وسيارة الأجرة والجولات والقطار، ولا أحد يخبر المقهى.', cafeSee: 'شاهد شاشة المقهى', visitor: 'الزائر', visitorAsk: 'ماذا يكفيني الوقت لزيارته قبل العودة؟', visitorWhy: 'الأماكن في ليوا متباعدة، وبعضها يفتح متأخرًا.', visitorSee: 'خطّط يومًا', host: 'المضيف', hostAsk: 'كم شخصًا سيأتي؟', hostWhy: 'الإفطار أو حملة التنظيف أو الزيارة المدرسية تحتاج إلى عدد قبل وصول الناس.', hostSee: 'استضف مناسبة', fitTitle: 'لماذا هنا', full: '6 من أصل 8 قطارات إلى ليوا يومي 18 و19 ديسمبر حُجزت بالكامل قبلها بأيام.', fit: 'كان الناس في الطريق إذن. لكن كم منهم سيطلب الغداء؟', fullFrom: 'موقع كيرلي تيلز، 16 ديسمبر 2026' },
    local: { home: 'أسكن في ليوا', title: 'القطارات لسكان ليوا', lede: 'اعرف متى تخرج من البيت لاستقبال أحد من القطار.', drive: 'مدة الطريق من بيتك إلى محطة ليوا', cityTitle: 'إلى أبوظبي والعودة', same: 'يمكنك الذهاب والعودة في اليوم نفسه، وبين القطارين {time}.', night: 'لا يمكنك العودة بالقطار في اليوم نفسه. ستبيت هناك أو تعود بالسيارة.', gone: 'فات وقت قطارات اليوم. اختر يومًا آخر.', goneDay: 'غادرت قطارات النهار.', late: 'يوجد قطار ليلي إلى أبوظبي بعد منتصف الليل، الساعة {leaves}، ويصل الساعة {arrives}. غادر بيتك قبل الساعة {leave}.', none: 'لا توجد قطارات معلنة لهذا اليوم بعد.', leaveHome: 'اخرج من البيت', trainOut: 'يغادر القطار ليوا', inCity: 'تصل إلى أبوظبي', beBack: 'عُد إلى المحطة', lastHome: 'يغادر آخر قطار إلى ليوا', inLiwa: 'تصل إلى ليوا', nextHome: 'قطار العودة التالي يوم {date}. يغادر الساعة {leaves} ويصل إلى ليوا الساعة {arrives}.', noHome: 'لا يوجد قطار عودة معلن بعد.', where: 'محطة أبوظبي في مدينة محمد بن زايد. أضف وقت الطريق منها إلى موعدك.', meetTitle: 'تستقبل أحدًا؟', meetLeave: 'قطار {train}: اخرج من البيت الساعة {time}', meetNone: 'لا توجد قطارات أخرى معلنة إلى ليوا لهذا اليوم.', meetNote: 'هذه أوقات الجدول. اسأل من تستقبله هل تأخر القطار.', check: 'راجع تذكرتك دائمًا. قطارات الاتحاد:', visit: 'موعدك في أبوظبي، إن كان لديك موعد', visitBefore: 'يصل القطار قبل موعدك بـ {time}. احسب وقت سيارة الأجرة من مدينة محمد بن زايد.', visitAfter: 'من بداية موعدك، يبقى لديك {time} قبل أن تعود إلى المحطة.', visitEarly: 'أول قطار يمكنك اللحاق به يصل الساعة {time}، وهذا بعد موعدك.', visitLate: 'يجب أن تعود إلى المحطة الساعة {time}، أي قبل بداية موعدك. لا يناسبك القطار هذه المرة.' },
    shut: { ask: '{place}: المكان مغلق؟ ابحث عن مكان آخر', go: 'اذهب إلى {place} بدلًا من ذلك', leave: 'اخرج إلى القطار الساعة {time}', on: 'تابع إلى مكانك التالي', train: 'لا يكفي الوقت لمكان آخر قبل قطارك. عُد إلى المحطة.', undo: 'تراجع: المكان مفتوح' },
    inCity: 'في أبوظبي الساعة {time}',
    goal: { going: 'أنت ذاهب إلى {place}', why: 'اختر الوقتين، وسنرتب يومك حول هذه الزيارة.', otherTrains: 'لا يكفي الوقت لهذه الزيارة. جرّب أوقاتًا أخرى.', noTime: 'لا يكفي الوقت لزيارة {place}. جرّب يومًا أطول.', drop: 'لا ترتب اليوم حول {place}', shut: 'المكان مغلق ذلك اليوم. جرّب يومًا آخر.', tookOut: 'لإضافة {place} حذفنا {others}.' },
    ownLink: { tip: 'في إنستغرام ضع الرابط في نبذة حسابك، فالروابط في وصف المنشور لا تُفتح بالضغط.', title: 'رابط خاص بمكانك', lede: 'ضعه في إنستغرام أو واتساب أو خرائط جوجل. من يفتحه يختار وقته، فيكون مكانك ضمن يومه.', label: 'أيّ هذه الأماكن مكانك؟', choose: 'اختر مكانك', post: 'قادم إلى {station}؟ رتّب يومك مع زيارة إلى {place}.', copy: 'نسخ المنشور', copyLink: 'نسخ الرابط فقط', see: 'شاهد ما يراه الزوار' },
    biz: {
      how: 'ساعات الازدحام تقدير وليست عددًا فعليًا.',
      listLink: 'أضف نشاطك التجاري مجانًا', listWhy: 'أسعارك وصورك وواتساب. بلا حساب.',
      screen: 'اعرف من القادم إليك، من هاتفك', screenWhy: 'كم شخصًا، ومتى يصلون. مجانًا.', screenSee: 'شاهد شاشة تجريبية', screenWant: 'أريد هذا لمقهاي', busiest: 'بالقطار: الأكثر ازدحامًا على الأرجح نحو {time}',
      pageTitle: 'عندي ضيوف قادمون', title: 'من القادم إليك؟', paperTitle: 'القطارات إلى ليوا',
      who: { place: 'مقهى أو متجر أو مزرعة أو فندق', host: 'أستضيف مناسبة' },
      noWeather: 'لا توقعات للطقس الآن.',
      seats: '{trains}، {seats} مقعد', unknown: 'لا أحد ينشر عدد من ينزلون في ليوا.', level: { none: 'لا أحد', quiet: 'هادئ', some: 'متوسط', busy: 'مزدحم' },
      noTrains: 'لا قطارات إلى ليوا في هذا اليوم.', noTimes: 'ليس لدينا جدول قطارات لهذين الأسبوعين بعد.', noTimesDay: 'ليس لدينا جدول قطارات لهذا اليوم بعد.',
      byHour: 'ساعات الازدحام المتوقعة',
      trainsIn: 'قطارات الوصول: {times}',
      nowTag: 'الآن', share: 'شارك هذا اليوم', print: 'اطبع الأسبوعين', shareHome: 'آخر قطار للعودة: {time}', paperDay: 'اليوم', paperSeats: 'مقاعد القطارات', paperIn: 'قطارات الوصول', paperHome: 'آخر قطار للعودة', paperNote: 'من جدول قطارات الاتحاد. الأحدث على track2.technebula.org',
    },
    busy: {
      busier: 'غالبًا أكثر ازدحامًا من المعتاد اليوم', usual: 'غالبًا يوم عادي', quieter: 'غالبًا أهدأ من المعتاد اليوم',
      weekend: 'عطلة نهاية الأسبوع', workday: 'يوم عمل', school: 'عطلة مدرسية',
      festival: 'مهرجان ليوا قائم', rain: 'مطر اليوم', hot: 'حار: حتى {max}°م', mild: 'طقس معتدل: حتى {max}°م',
    },
    audience: {
      show: 'امسح للتجربة', title: 'امسح الرمز ثم اضغط «أنا قادم»', titleDemo: 'اضغط «أنا قادم» بنفسك', code: 'رمز QR لهذا الرابط: {link}',
      intro: 'لعرض مباشر. يمسح الحضور الرمز ويضغطون «أنا قادم» للقطار التالي. تظهر ضغطاتهم على اللوحة بعلامة تجربة، ولا تُحتسب أبدًا في نتائجنا.',
      until: 'يعمل حتى {time}.', hide: 'أوقف ضغطات الجمهور', hidden: 'أُوقفت ضغطات الجمهور.',
      localOnly: 'هذا العنوان يعمل على هذا الجهاز فقط. تحتاج الهواتف إلى لوحة على خادم يمكنها الوصول إليه.',
      live: 'امسح الرمز بهاتفك، واختر عددكم، ثم اضغط. وشاهد شاشة المقهى.',
      demoOnly: 'في فعالية حقيقية يمسح الحضور رمزًا كهذا. هذا المثال يعمل داخل متصفحك، فافتحه هنا.',
      openHere: 'افتحه في علامة تبويب جديدة', tryPhone: 'جرّبه على الهاتف', failed: 'تعذّر بدء ضغطات الجمهور. تحقق من الاتصال.',
      tag: 'تجربة',
    },
    // كل من ينتظر ضيوفًا: مدرسة أو مزرعة أو حملة تنظيف
    together: {
      link: 'استضف مناسبتك', linkWhy: 'رحلة مدرسية أو صباح في المزرعة أو إفطار رمضاني: اعرف من القادم.',
      title: 'استضف مناسبتك', lede: 'إفطار أو رحلة مدرسية أو ضيوف فندق؟ اعرف من القادم، ومن يحتاج إلى توصيلة من المحطة.',
      make: 'استضف مناسبة', list: 'المناسبات القادمة', none: 'لا شيء معلنًا بعد. قد تكون مناسبتك الأولى.', festival: 'اليوم في مهرجان ليوا', yours: 'أنت تستضيف', going: 'أنت ذاهب إلى',
      seeExample: 'شاهد مثالًا', example: 'مثال: خيالي', exampleWhy: 'مناسبة خيالية وضيوف خياليون. لا يُرسل شيء مما تفعله هنا.',
      sample: { title: 'تنظيف الكثبان', place: 'الموقف أسفل الكثبان', note: 'ساعة من التنظيف، ثم قهوة معًا.', bags: 'أكياس قمامة', gloves: 'أزواج قفازات' },
      kinds: { learn: 'مدرسة أو ورشة', help: 'تطوّع', food: 'وجبة مشتركة', farm: 'زيارة مزرعة', faith: 'إفطار رمضاني أو فعالية في المسجد', sport: 'رياضة', culture: 'ثقافة وحرف', family: 'عرس أو عائلة', stay: 'ضيوف فندق أو مخيم', other: 'شيء آخر' },
      needs: { lift: 'توصيلة من المحطة', steps: 'طريق بلا درجات', pram: 'مكان لعربة أطفال', arabic: 'مساعدة بالعربية', english: 'مساعدة بالإنجليزية', veg: 'طعام نباتي' },
      statuses: { on: 'في موعدها', full: 'اكتمل العدد', moved: 'تغيّرت', off: 'أُلغيت' },
      form: { title: 'ما المناسبة؟', titleHint: 'صباح في المزرعة للصف الخامس', kind: 'ما نوعها؟', place: 'إلى أين يأتي الناس؟', date: 'في أي يوم؟', begin: 'متى تبدأ؟', station: 'أقرب محطة', noStation: 'بلا قطار، بالسيارة فقط', seats: 'كم شخصًا يتسع المكان؟ (اختياري)', note: 'هل من شيء يجب معرفته؟ (اختياري)', wants: 'ماذا يمكن أن يحضر الضيوف؟ شيء في كل سطر (اختياري)', wantsHint: '20 كرسيًا\n5 دلال قهوة',
        open: 'أظهرها للجميع في «المناسبات القادمة»', openWhy: 'نراجعها أولًا. إن لم تختر هذا فلن يراها إلا من لديه رابطك.', send: 'أنشئ شاشة الوصول', private: 'لا تكتب اسم أحد أو رقم هاتفه. لا حساب لدينا، ونحذف كل شيء بعد أسبوع من موعد المناسبة.' },
      wrong: { title: 'اكتب اسمًا لا يزيد على 60 حرفًا.', place: 'اكتب المكان بما لا يزيد على 80 حرفًا.', note: 'اجعل الملاحظة أقل من 160 حرفًا.', link: 'لا تكتب عناوين مواقع.', kind: 'اختر النوع.', date: 'اختر يومًا خلال الأشهر الأربعة القادمة.', begin: 'اختر وقت البداية.', seats: 'اكتب عددًا صحيحًا لا يزيد على 5000.', wants: '8 أشياء على الأكثر، شيء في كل سطر، ولا يزيد كل منها على 40 حرفًا.' },
      problem: { offline: 'لا يوجد اتصال. لم يُرسل شيء. حاول مرة أخرى.', refused: 'لم يتم ذلك. راجع ما كتبته.', key: 'هذا ليس رابط المضيف.', gone: 'لم تعد هذه المناسبة هنا.', full: 'لا يوجد مكان لهذا العدد الآن، أو توقف استقبال الردود.', busy: 'طلبات كثيرة في وقت واحد. حاول بعد دقيقة.' },
      coming: 'القادمون: {people}', of: 'يتسع المكان لعدد {n}', starts: 'تبدأ {time}', where: 'المكان', free: 'لا يذكر شيئًا عن هويتك.',
      ask: { title: 'هل أنتم قادمون؟', people: 'كم عددكم؟', fewer: 'أقل بواحد', more: 'أكثر بواحد', how: 'كيف ستأتون؟', train: 'بقطار {time}', road: 'بالسيارة', needs: 'هل تحتاجون إلى شيء؟ (اختياري)', else: 'شيء آخر', needsWhy: 'يرى المضيف المجموع فقط، وعدد من يحتاج إلى توصيلة من كل قطار. الطلب ليس وعدًا بتوفره.', bring: 'هل يمكنكم إحضار شيء؟ (اختياري)', left: 'المتبقي {n}', done: 'اكتمل', send: 'نحن قادمون', change: 'احفظ التغيير', cancel: 'لن نستطيع الحضور', note: 'بلا اسم ولا رقم هاتف. هذه ليست تذكرة.' },
      sent: 'المضيف يعرف أنكم قادمون', sentAs: '{people}، {how}', changeIt: 'غيّر إجابتي', cancelled: 'المضيف يعرف أنكم لن تأتوا.', calendar: 'أضف إلى تقويمي', plan: 'خطّط لبقية اليوم', share: 'شارك',
      home: { last: 'آخر قطار للعودة: {time}', be: 'على الضيوف أن يكونوا في محطة {station} الساعة {time}.', never: 'تبدأ المناسبة بعد فوات آخر قطار للعودة. لن يتمكن من يأتي بالقطار من العودة في تلك الليلة.', unknown: 'لا توجد قطارات معلنة لهذا اليوم بعد.' },
      host: { title: 'شاشة الوصول الخاصة بك', people: 'عدد القادمين', here: 'وصل {n}', none: 'لا ردود بعد. شارك الرابط وستظهر الردود هنا وحدها.', trainRow: 'من قطار {time}', roadRow: 'بالسيارة', group: 'مجموعة من {n}', came: 'اضغط عند وصولهم', undo: 'وصلوا. اضغط للتراجع', pick: 'من يحتاج إلى توصيلة', car1: 'سيارة واحدة', cars: 'السيارات: {n}', needs: 'ماذا يحتاجون', groups: 'المجموعات: {n}', group1: 'مجموعة واحدة', bring: 'ماذا سيحضرون', brought: '{n} من {of}', news: 'أخبر كل القادمين', say: 'سطر قصير (اختياري)', tell: 'أرسل إلى الجميع', told: 'يراه الجميع الآن.',
        invite: 'ادعُ الناس', scan: 'امسح الرمز لتقول إنك قادم', copy: 'انسخ رابط الضيوف', print: 'اطبع الملصق', guest: 'شاهدها كضيف', keep: 'احتفظ بعنوان هذه الصفحة', keepWhy: 'هو مفتاحك الوحيد لهذه الشاشة. لا تشاركه مع الضيوف.', keepCopy: 'انسخ رابط المضيف', listed: 'تمت الموافقة. يراها الجميع في «المناسبات القادمة».', waiting: 'بانتظار موافقتنا. إن وافقنا عليها، فسيراها الجميع في «المناسبات القادمة». رابطك يعمل من الآن.', remove: 'احذف هذه المناسبة', removeSure: 'هل تحذفها مع كل الردود؟ لا يمكن التراجع عن ذلك.', lost: 'لا يوجد اتصال. هذه آخر الردود التي وصلتنا.' },
    },
    // جمهور كامل في قطار واحد
    hall: {
      open: 'املؤوا القطار', title: 'اركبوا قطار {time}', scan: 'امسح الرمز للركوب', on: 'في القطار', first: 'القطار فارغ. من الأول؟', go: 'أطلق القطار',
      knows: 'الآن يعرف المقهى', off: 'من قطار {time}', around: 'يصلون نحو {time}. هذا عدد الفناجين المطلوبة.',
      answered: 'القهوة جاهزة', look: 'ضغطة واحدة من المقهى. انظر إلى هاتفك.', board: 'شاهد شاشة المقهى',
      fresh: 'رمز جديد', lost: 'لا يوجد اتصال الآن. تواصل هذه الشاشة المحاولة.', note: 'مقهى خيالي. لا تُحتسب هذه الضغطات أبدًا في نتائجنا.',
    },
    car: {
      home: 'ذاهب إلى مكان واحد فقط؟ أخبرهم', title: 'أخبر المكان أنك قادم', lede: 'ليستعد لاستقبالك.',
      cafe: 'أي مكان؟', day: 'اليوم', at: 'الوصول', people: 'العدد', closed: '{place}: المكان مغلق في هذا الوقت. اختر وقتًا آخر.',
      note: 'بلا اسم وبلا رقم هاتف. هذا ليس حجزًا.', none: 'لم يشغّل أي مكان شاشته بعد.', eat: 'أين تأكل', example: 'جرّبه مع مقهى خيالي', plan: 'خطّط يومي', another: 'أخبر مكانًا آخر', more: 'أكثر من 12 شخصًا؟ اتصلوا أولًا.',
    },
    join: {
      onTrain: 'أنت في القطار', soFar: 'في القطار الآن: {people}. شاهد الشاشة الكبيرة.', left: 'انطلق القطار. المقهى يعرف أنك قادم.', ready: 'ردّ المقهى على كل من في قطارك.',
      title: 'أنا قادم', ask: 'قادم بالقطار التالي؟', train: 'قطار {time} يصل إلى {station}', here: 'ستصل نحو',
      howMany: 'كم عددكم؟', send: 'أنا قادم',
      note: 'ضغطة تجريبية: تظهر على لوحتهم ولا تُحتسب أبدًا في نتائجنا. بلا اسم وبلا رقم هاتف.',
      noTrain: 'لا قطارات أخرى تصل إلى {station} اليوم.', closed: 'توقف رمز QR هذا عن العمل. اطلب رمزًا جديدًا.',
      busy: 'عدد كبير في الوقت نفسه. انتظر قليلًا ثم حاول مجددًا.',
      gone: 'انتهت صلاحية هذا الرمز. امسح رمز QR مرة أخرى.',
      nobody: 'لا توجد لوحة مفتوحة في هذا المتصفح. افتح لوحة المثال أولًا على هذا الجهاز.',
      badLink: 'هذا الرابط غير مكتمل. امسح رمز QR مرة أخرى.',
    },

    // ---- إعادة التسمية والصفحة الرئيسية ----
    home: 'الرئيسية', back: 'رجوع', brandMeans: 'تعني «إنهم في الطريق»',
    tagline: 'اعرف قبل أن تذهب. اعرف قبل أن يصلوا.',
    doorsTitle: 'من أنت؟',
    doorVisit: 'أنا قادم إلى ليوا', doorVisitWhy: 'سيارة أو قطار أو حافلة أو تاكسي أو جولة.',
    homeNote: 'مجاني. لا يبيع التذاكر ولا يحجز سيارات الأجرة.',
    liveHere: { title: 'أنا من سكان ليوا', train: 'مواعيد القطارات', today: 'اليوم' }, doorOwner: 'عندي ضيوف قادمون', doorOwnerWhy: 'مقهى أو متجر أو مزرعة أو مناسبة.',
    foodLink: 'أين تأكل',
    askLink: 'اسأل عن ليوا',
    localOwned: 'مشروع محلي', localCount: 'يومك يدعم {n} مشاريع محلية',
    comingWhy: 'يرون عددكم ووقت وصولكم. بلا أسماء.',
    road: {
      car: {
        arrives: 'أصل إلى {town}', leaves: 'أعود إلى البيت', hero: 'يوم في {town}؟', trainArrives: 'تصل إلى {town}', arriveHere: 'تصل إلى {town}',
        leaveBy: 'انطلق إلى البيت الساعة', leaveByOn: 'يوم {date}، انطلق إلى البيت الساعة', leaveForTrain: 'انطلق إلى البيت', trainHome: 'انطلق إلى البيت', trainAt: 'العودة إلى البيت {time}',
        backAt: '', before: '', goneOut: 'فات هذا الوقت اليوم.', nothingMore: 'جرّب يومًا أطول.', festNoTrain: 'جرّب يومًا أطول.',
        dayReady: 'خطتك جاهزة. تبدأ يوم {date}.', leaveStation: 'انطلق الساعة {time}', overnight: 'ستعود صباح اليوم التالي. هذه الخطة لا تشمل الليل: رتّب مكانًا للمبيت.',
        fromLast: '', miss: 'حان وقت الانطلاق', gone: 'حان وقت العودة', shutLeave: 'انطلق إلى البيت الساعة {time}', shutTrain: 'لا يوجد مكان آخر يناسب وقتك اليوم.', cannotMove: 'ستعود الساعة {time}. للبقاء أكثر، غيّر الأوقات.',
        shareArrive: '{time} الوصول إلى {town}', shareLeave: '{time} العودة إلى البيت', shareTrain: '', alarmEvent: 'العودة من {town} إلى البيت', alarmLeave: 'حان وقت العودة إلى البيت',
        driverBack: '', driverBackNow: '', driverTrain: 'نعود إلى البيت الساعة {time}.',
      },
      bus: {
        arrives: 'تصل حافلتي', leaves: 'تغادر حافلة العودة', hero: 'يوم في {town}؟', trainArrives: 'تصل حافلتك', arriveHere: 'تصل حافلتك',
        leaveBy: 'لتلحق بحافلة {time}، غادر قبل', leaveByOn: 'لتلحق بحافلة {time} يوم {date}، غادر قبل', leaveForTrain: 'غادر إلى الحافلة', trainHome: 'حافلة العودة', trainAt: 'حافلة العودة {time}',
        backAt: 'العودة إلى موقف الحافلة', before: 'قبل حافلتك بـ {n} دقيقة', goneOut: 'غادرت هذه الحافلة اليوم.', nothingMore: 'جرّب يومًا أطول.', festNoTrain: 'جرّب يومًا أطول.',
        dayReady: 'خطتك جاهزة. تبدأ يوم {date}.', leaveStation: 'انطلق الساعة {time}', overnight: 'حافلة العودة صباح اليوم التالي. هذه الخطة لا تشمل الليل: رتّب مكانًا للمبيت.',
        fromLast: 'محسوبة من {place}. ستبيت في مكان آخر؟ غادر منه لتكون عند موقف الحافلة الساعة {time}.', miss: 'قد تفوتك', gone: 'غادرت حافلتك', shutLeave: 'غادر إلى الحافلة الساعة {time}', shutTrain: 'لا يوجد مكان آخر يناسب وقتك قبل الحافلة. عُد إلى الموقف.', cannotMove: '{time} لا يتغير. الحافلة لا تنتظر.',
        shareArrive: '{time} وصول الحافلة', shareLeave: '{time} المغادرة إلى الحافلة', shareTrain: '{time} حافلة العودة', alarmEvent: 'غادر إلى حافلة {time}', alarmLeave: 'غادر الآن لتلحق بحافلة {time}',
        driverBack: 'العودة إلى موقف الحافلة قبل {time}', driverBackNow: 'إلى موقف الحافلة الآن، لو سمحت', driverTrain: 'تغادر حافلتنا الساعة {time}.',
      },
    },
    gaps: { working: 'جارٍ الحساب…', failed: 'تعذّر تحميل بياناتنا. افتح هذه الصفحة مرة واحدة مع وجود اتصال.' },
    // ---- إصلاحات الشكل ----
    todayWord: 'اليوم',
    // ---- حالة المكان: مفتوح أو مزدحم أو مغلق اليوم ----
    ownerSays: {
      title: 'أخبر الزوار عن اليوم', open: 'مفتوح', busy: 'مزدحم', closed: 'مغلق اليوم',
      noteLabel: 'سطر قصير للزوار (اختياري)', notePlaceholder: 'رطب طازج اليوم', save: 'احفظ السطر',
      left: 'الأحرف المتبقية: {n}', none: 'لا يرى الزوار منك شيئًا اليوم.', now: 'يرى الزوار: {status}، منذ {time}.',
      saved: 'تم الحفظ. يرى من يخطط لزيارة اليوم: {status}.', pickFirst: 'اختر أولًا: مفتوح أو مزدحم أو مغلق اليوم.',
      failed: 'لم يُحفظ. تحقق من الاتصال وحاول مرة أخرى.',
      intro: 'لا يراه إلا من يخطط لزيارة اليوم. يُمسح في الرابعة صباحًا. بلا أسماء ولا أرقام.',
      isClosed: '{place}: المكان مغلق اليوم، بحسب أصحابه', isBusy: '{place}: المكان مزدحم الآن، بحسب أصحابه', isOpen: '{place}: المكان مفتوح، بحسب أصحابه',
      saidAt: 'قالها الساعة {time}', remove: 'احذفه من يومي', removed: 'حذفنا {place} من يومك.',
      old: 'ما قاله أصحاب الأماكن قبل {time}. لا توجد إشارة الآن.',
    },
    // ---- demo ----
    // ---- على الشاشة العريضة: الأماكن بجانب «يومي» ----
    desk: {
      addTitle: 'أماكن يمكنك إضافتها',
    },
    // ---- إصلاحات الجولة الأخيرة ----
    noteTooLong: 'سيصبح السطر أطول من {n} حرفًا، لذلك لم يُضف.',
    leaveByOn: 'لتلحق بقطار {time} يوم {date}، غادر قبل',
    notJoined: 'المعلومات من مصادر عامة.',
    nowLater: 'تبدأ شاشة «الآن» عندما يبدأ يومك. خطط ليومك، ثم اضغط «ابدأ يومي».',
    dayLater: 'اختر الوقتين أولًا.',
    // ---- طعام باقٍ اليوم (js/left.js) ----
    left: {
      title: 'طعام باقٍ اليوم', lede: 'ما زال هذا متوفرًا لدى مطاعم ومحلات محلية قبل أن تغلق.', free: 'مجانًا', each: '{price} للحصة', until: 'حتى {time}',
      portions: { one: 'حصة واحدة', two: 'حصتان', few: '{n} حصص', many: '{n} حصة' },
      hello: 'مرحبًا {name}! رأيت في قادمون أن لديكم اليوم {what}. هل بقي منه شيء؟',
      ownLede: 'أخبر الزوار بما بقي لديك قبل أن تغلق. يختفي وحده في الوقت الذي تحدده.',
      what: 'ما الذي بقي؟', n: 'عدد الحصص', price: 'سعر الحصة (درهم)', untilLabel: 'حتى الساعة', send: 'اعرضه للزوار',
      more: 'زد حصة', less: 'أنقص حصة', allGone: 'نفدت الكمية، احذفه', gone: 'أُزيل.',
     
      wrong: { what: 'اكتب ما الطعام الذي بقي.', n: 'عدد الحصص رقم من 1 إلى 99.', price: 'اكتب سعرًا حتى 10000، أو اختر «مجانًا».', until: 'اختر وقتًا لاحقًا اليوم.' },
    },
  },
};

let lang = 'en';
export const language = () => lang;
export function setLanguage(code) { lang = Object.hasOwn(WORDS, code) ? code : 'en'; }

const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

// t('spare', { time: '10 min' }) → "10 min to spare", in the chosen language.
// `code` picks a language on purpose, for messages to a business.
export function t(key, vars = {}, code = lang) {
  const text = key.split('.').reduce((o, k) => o?.[k], WORDS[code]);
  const out = fill(text ?? key, vars);
  // Arabic: one minute, two minutes, then 3 to 10 are دقائق, not دقيقة
  const n = Number(vars.n);
  if (code === 'ar' && (n === 1 || n === 2)) return out.replace(`${n} دقيقة`, n === 1 ? 'دقيقة واحدة' : 'دقيقتين');
  return code === 'ar' && n % 100 >= 3 && n % 100 <= 10 ? out.replace(/دقيقة/g, 'دقائق') : out;
}

// One way of writing every UAE number: 600 535353, 800 22739, 02 894 8000 (not +97128948000).
export function phoneShown(number) {
  const d = String(number).replace(/\D/g, '').replace(/^971/, '0');
  if (d === '600535353') return '600 53 53 53'; // as Abu Dhabi Mobility writes it
  if (/^(600|800)/.test(d)) return `${d.slice(0, 3)} ${d.slice(3)}`;
  if (/^0[2-9]\d{7}$/.test(d)) return `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}`;
  if (/^05\d{8}$/.test(d)) return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
  return String(number);
}

// "4 visitors". Arabic changes the word with the number: 1 زائر واحد، 2 زائران، 3 to 10 زوار، 11 to 99 زائرًا، and after
// a whole hundred زائر (100, 101, 1,100). `shown`: the number as it is written, such as "1,100".
export function counted(what, n, shown = n, code = lang) {
  const rest = Math.abs(n) % 100;
  const form = n === 1 ? 'one' : n === 2 ? 'two' : rest >= 3 && rest <= 10 ? 'few' : rest >= 11 ? 'many' : 'exact';
  return t(`counts.${what}.${form}`, { n: shown }, code);
}

export const peopleText = (n, code = lang) => (n === 0 ? t('noPeople', {}, code) : counted('people', n, n, code));

// Our data files hold names as { en, ar } or plain text.
export const pick = (value, code = lang) =>
  (value && typeof value === 'object' ? value[code] ?? value.en : value) ?? '';

// 205 → "3 h 25 min"
export function lengthText(minutes) {
  const whole = Math.max(0, Math.floor(minutes)), h = Math.floor(whole / 60), m = whole % 60;
  return h && m ? t('hm', { h, m }) : h ? t('hOnly', { h }) : t('mOnly', { m });
}

export function dateText(date, code = lang, weekday = true) {
  const [y, m, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat(code === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB',
    { weekday: weekday ? 'short' : undefined, day: 'numeric', month: 'short', timeZone: 'UTC' }).format(Date.UTC(y, m - 1, d));
}

// A train home after midnight belongs to the next day: say so wherever its time shows.
// Minutes count from midnight at the start of the trip's date, so 1495 is 00:55 the next day.
export const nextDayText = minutes => (minutes >= DAY ? t('nextDay') : '');
// "00:55 (next day)", for plain text such as a shared plan.
export const clockDay = minutes => (minutes >= DAY ? `${clockText(minutes)} (${nextDayText(minutes)})` : clockText(minutes));

// The words for how this trip comes: "Your train home", "Your bus home", or "Head home" for whoever drives.
export const tripWords = (trip, key, vars = {}, code = lang) => t(trip.by ? `road.${trip.by === 'bus' ? 'bus' : 'car'}.${ROAD_KEY[key] ?? key}` : key, { town: TOWN_NAMES[trip.station]?.[code] ?? TOWN_NAMES.liwa[code], ...vars }, code);
const TOWN_NAMES = { liwa: { en: 'Liwa', ar: 'ليوا' }, 'madinat-zayed': { en: 'Madinat Zayed', ar: 'مدينة زايد' } };
const ROAD_KEY = { 'shut.leave': 'shutLeave', 'shut.train': 'shutTrain', 'phase.miss': 'miss', 'phase.gone': 'gone', 'driver.back': 'driverBack', 'driver.backNow': 'driverBackNow', 'driver.train': 'driverTrain' };

// "For the 00:55 train on Sun 20 Dec, leave by": the date too, when the train home is after midnight.
export function leaveByText(trip, timeText) {
  if (trip.depart < DAY) return tripWords(trip, 'leaveBy', { time: timeText });
  return tripWords(trip, 'leaveByOn', { time: timeText, date: dateText(addDays(trip.date, Math.floor(trip.depart / DAY))) });
}

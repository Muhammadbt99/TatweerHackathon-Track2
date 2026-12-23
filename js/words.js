// Every word in the app, in both languages, in one place.
// A fluent Arabic speaker checked the app. New or changed Arabic needs the same check.
// {curly} parts are filled in by the app.
import { DAY, addDays, clockText } from './time.js';

export const WORDS = {
  en: {
    appName: 'Qadimoon',
    myTrain: 'My train', myDay: 'My day', now: 'Now',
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
    needBoth: 'Pick both trains first',

    // My day
    leaveBy: 'For the {time} train, leave by',
    spare: '{time} to spare', noSpare: 'No time to spare',
    taxis: 'Taxis about Dh {cost}', taxisMany: '{cars} taxis, about Dh {cost}', estimate: 'our estimate', taxiThere: 'Taxi there: about Dh {cost}',
    trainArrives: 'You arrive', drive: 'About {n} min drive',
    until: 'until {time}', opensAt: 'You get there {time}, before it opens', checkOpen: 'Check it’s open', ownerAgreed: 'Owner agreed',
    backAt: 'Back at the station', before: '{n} min before your train', sooner: '10 min sooner', later10: '10 min later',
    trainHome: 'Your train home',
    edit: 'Change {place}', earlier: 'Move earlier', later: 'Move later', swap: 'Swap', remove: 'Remove',
    stillTime: 'You still have {time}', add: 'Add a place', addTitle: 'Add a place', swapTitle: 'Instead of {place}',
    tooShort: 'Would be {n} min too long', tooShortBy: 'Would add {extra}; you have {spare}',
    closedThen: 'Closed then', farAway: 'We don’t know the drive', full: 'That’s plenty for one day',
    tell: 'Tell them you’re coming', call: 'Call them',
    tellIntro: 'This is the message. You press send.', openWhatsApp: 'Open WhatsApp', callInstead: 'Call {phone}',
    tripCard: 'Your trip', tripOpen: 'Open my day', tripNow: 'Back to my day', tripEnd: 'End my trip', doorTrainsToday: 'Trains today', eventsTitle: 'Events you could do',
    food: { pageTitle: 'Food in Liwa', kicker: 'Eat and shop local', title: 'Food near the station', lede: 'Local kitchens, cafes and stalls with their menus, and how to get there.', near: 'Near', local: 'Local businesses', more: 'Places to eat', menu: 'Menu', hideMenu: 'Hide menu', directions: 'Directions', call: 'Call', whatsapp: 'WhatsApp', share: 'Share', km: '{n} km from {station} station', here: 'At {station} station', price: 'Dh {n}', noMenu: 'No menu yet.', none: 'No local businesses near this station yet.', offline: 'Menus need a connection. The places below work offline.', hello: 'Hello! I found {name} on Qadimoon.', shareText: '{name} on Qadimoon: menu and directions', kind: { restaurant: 'Restaurant', cafe: 'Cafe', stall: 'Stall', shop: 'Shop', farm: 'Farm', other: 'Local business' }, add: 'Run a place? Add it free', order: 'Order on WhatsApp', basket: '{n} items · {total}', basketOne: '1 item · {total}', more1: 'One more {item}', less1: 'One less {item}', payAtPickup: 'Pay when you pick it up.', orderHello: 'Hello {name}! An order from Qadimoon:', orderLine: '{n} × {item}', orderLinePrice: '{n} × {item}: {price}', orderTotal: 'Total: {total}', orderTrain: 'I am coming on the {time} train, {date}.', when: 'When do you want it?', whenArrive: 'When I arrive', whenHome: 'To take home', orderHome: 'Please have it ready for me to take home. My train leaves at {train}, so I must be at the station by {back}.', orderPay: 'I will pay when I pick it up.', soldOut: 'Sold out today', status: { open: 'Open now', busy: 'Busy now', closed: 'Closed today' }, checkFirst: 'Call or message them before you go.', report: 'Report this listing', reportSure: 'Report this listing as wrong or not real?', reported: 'Thank you. We will check it.', copied: 'Link copied. Paste it in any chat.' },
    weather: { title: 'Weather and what to bring', day: 'Up to {max}° in the day.', dayNight: 'Up to {max}° in the day, {min}° at night.', hot: 'Very hot: two litres of water each, a hat and sun cream. Dunes are best early or late.', warm: 'Warm: water, a hat and sun cream.', cool: 'Cool on the way home: bring a warm layer for the evening train.', windy: 'Windy: sunglasses and a scarf for blowing sand.', rain: 'Rain likely: the roads to the dunes can be slow.', mild: 'Mild: water and a hat are enough.' },
    tripPage: { pageTitle: 'A day in Liwa', kicker: 'A shared day', arrive: 'Train arrives', leave: 'Leave for the train', home: 'Train home', titleNone: 'A day in Liwa', none: 'This link is not a day we can show. Ask for it again.', offline: 'This needs a connection the first time.', note: 'Times are worked out from our data. Trust the times on the ticket.', own: 'Plan your own day' },
    history: { title: 'Your past trips', places: '{n} places', place: '1 place', none: 'No places', again: 'Plan this again', share: 'Share', clear: 'Clear past trips', clearSure: 'Clear your past trips from this phone?', note: 'Kept only on this phone.' },
    eventsThatDay: 'Festival that day: {names}',
    ownTrains: { title: 'Visitors by train today', about: 'About {visitors} at {station} station', range: 'Likely between {low} and {high}', aboutTrain: 'about {n} on it', more: 'The next two weeks', none: 'No more trains reach {station} today.', arrives: '{time} train arrives', post: 'Post for this train', text: '{name}: open for the {time} train at {station} station. Menu and directions: {link}', textClosed: '{name} on Qadimoon: menu and directions: {link}' },
    ask: { pageTitle: 'Ask about Liwa', kicker: 'Your guide', title: 'Ask about Liwa', lede: 'Trains, places, food and getting around. Answers come only from what this app knows.', label: 'Your question', placeholder: 'For example: when is the last train back?', send: 'Ask', thinking: 'Finding the answer…', try1: 'When is the last train back to Abu Dhabi today?', try2: 'Where can I eat near Liwa station?', try3: 'How do I get to Tal Moreeb from the station?', you: 'You', guide: 'Qadimoon', cannot: 'Sorry, I can’t answer that one. Try asking another way.', busy: 'Many people are asking right now. Try again in a minute.', off: 'Asking needs a connection.', none: 'Asking is not available right now. Everything else in the app works.', tooLong: 'Please keep your question under 300 letters.', note: 'Your question goes to Claude, an AI service made by Anthropic, together with our data. We keep nothing. Please don’t type names or phone numbers. AI can be wrong: trust the time on your ticket.', back: 'Plan your day' },
    own: { pageTitle: 'Your business', kicker: 'For businesses', addTitle: 'Add your business', addLede: 'Free. Visitors by train see your menu and how to reach you. No account: this phone keeps your edit link.', editTitle: 'Change your listing', name: 'Business name', kind: 'What is it?', about: 'One line about it (optional)', where: 'Where exactly?', here: 'I am at my business now', hereWhy: 'Tap to use this spot. Visitors get directions to it.', notThere: 'Not there now?', placeSet: 'Place set', paste: 'Or type its map numbers', pasteHow: 'In your maps app, press and hold your place, then copy the numbers it shows.', set: 'Set: {lat}, {lon}', fromStation: '{n} km from {station} station', check: 'Check on the map', phone: 'Phone (optional)', whatsapp: 'WhatsApp number', samePhone: 'Same number on WhatsApp', cover: 'Main photo', coverAdd: 'Add a photo', menuTitle: 'Menu', item: 'Item', price: 'Price (Dh)', priceShort: 'Dh', itemAdd: 'Add an item', itemPhoto: 'Photo', remove: 'Remove', save: 'Save', saving: 'Saving…', saved: 'Saved.', todaySaved: 'Visitors see it now.', todayTitle: 'Today', countsLater: 'Counts start once visitors can see it.', qrGroup: 'Your QR code', qrCard: 'Print a card', qrSticker: 'Print stickers', qrPicture: 'Picture for your status', nameAr: 'Name in Arabic (optional)', nameArShort: 'عربي', coverChange: 'Change photo', wrong: { name: 'Please write the business name.', about: 'The line about it is too long.', kind: 'Pick what it is.', where: 'Set where it is: use where you are, or type its map numbers.', far: 'That place is outside Al Dhafra.', price: 'A price must be a number, up to 10000.', menu: 'At most 20 items on the menu.', phone: 'That phone number is not a UAE number.', whatsapp: 'That WhatsApp number is not a UAE number.', photo: 'That photo could not be used. Try another.', offline: 'Not saved: no connection. Try again.', key: 'This phone cannot change that listing.', busy: 'Too many listings today. Try again tomorrow.', refused: 'Not saved. Try again.' }, noLocation: 'Could not get where you are. Type its map numbers instead.', status: { waiting: 'Waiting for our check, usually within a day', shown: 'Visitors can see it' }, counts: 'Visitors to your listing', today: 'Today', days14: 'Last 14 days', what: { view: 'Saw it', scan: 'Scanned your QR code', menu: 'Opened the menu', directions: 'Asked for directions', share: 'Shared your listing', order: 'Ordered on WhatsApp' }, edit: 'Edit', open: 'View as visitors', shareIt: 'Share', qr: 'Print a QR code', qrTitle: 'Scan for our menu', qrNote: 'Menu, directions and contact on Qadimoon', keepLink: 'Copy your edit link', keepNote: 'Keep it private: anyone with it can change your listing. Open it on a new phone to edit there.', copied: 'Copied', delete: 'Delete listing', deleteSure: 'Delete your listing and its photos?', cancel: 'Cancel', back: 'Visitors by train' },
    historyLabel: 'History:',
    cost: { title: 'Cost of the day, {people}:', total: 'from Dh {cost}', train: 'Train there and back: Dh {cost} (from Dh {fare} each way, Comfort)',
      taxi: 'Taxis: about Dh {cost}', entry: 'Festival tickets: about Dh {cost}',
      note: 'Food is not counted. Train fares go up on busy trains and discounts are not counted: your ticket shows the real price.' },
    help: { emergency: 'Emergency in the UAE', police: 'Police', ambulance: 'Ambulance', fire: 'Fire and civil defence',
      rail: 'Etihad Rail help line, 24 hours:', missTitle: 'If you miss the {time} train',
      next: 'Next train home: {time}', noNext: 'No later train home is published. Call Etihad Rail.',
      stay: 'Stay the night at {place}.', callStay: 'Call to ask for a room', taxi: 'A taxi:', ticket: 'Ask Etihad Rail about your ticket:',
      phrasesTitle: 'Phrases to show a seller', phrasesWhy: 'In Arabic, large, so the seller can read it' },
    essentials: { link: 'Near the station', linkWhy: 'Pharmacies, clinics, mosques and fuel, and how far', title: 'Near the station',
      none: 'Nothing like this on the map near this station yet.', note: 'Only what the map shows: there may be more, and the station has its own.',
      kind: { toilets: 'Toilets', mosque: 'Mosques', atm: 'Cash machines and banks', pharmacy: 'Pharmacies', health: 'Clinics and hospitals', fuel: 'Fuel' },
      one: { toilets: 'Toilets', mosque: 'Mosque', atm: 'Cash machine', pharmacy: 'Pharmacy', health: 'Clinic', fuel: 'Fuel station' } },
    eat: { button: 'Where to eat', title: 'Where to eat', km: '{n} km from the station', here: 'At the station', map: 'Map', call: 'Call', none: 'No places to eat on the map near this station yet.', kind: { restaurant: 'Restaurant', cafe: 'Cafe', fast_food: 'Fast food' } },
    door: { title: 'A poster for your door', lede: 'Help visitors relax and still catch their train. Print this page and put it up: it shows when to leave your place for each train home.', name: 'Name of your place (optional)', station: 'Nearest station', drive: 'Drive from your place to the station', minutes: '{n} minutes', print: 'Print the poster', none: 'We don’t have the train times for this station right now.', link: 'Print a poster for your door', posterTitle: 'Trains home from {station}', leave: 'Leave here by', train: 'Train leaves', night: 'after midnight', code: 'Scan to plan your day around the train. Free, no account.', early: 'Gets you to the station {min} minutes before the train, with a {drive}-minute drive. Book your ride early.', valid: 'For {from} to {to}.', oneDay: 'For {from} only.', ticket: 'Times can change: check your ticket. Etihad Rail: {phone}.' },
    trainCal: { title: 'Train reminders', lede: 'Put this week’s trains in your phone’s calendar. It reminds you {min} minutes before each one gets in, even with the app closed.', button: 'Add this week’s trains', made: 'Done. Open the file to add the trains. Adding it again updates them.', event: '{time} train gets in (about {n} visitors at most)', about: 'From Qadimoon. Visitor numbers are high estimates. Train times can change: check again each week.', place: '{station} train station' },
    numbers: { title: 'Live numbers', lede: 'The real counts from the app, zeros included. Nothing here is from the demo.', link: 'See the app’s live numbers', read: 'Read at {time}, {date}', agreed: 'Businesses that agreed in writing to be listed', listed: 'Businesses that listed themselves and we checked', cafes: 'Cafes with a live board', taps: '“I’m coming” taps', came: 'Taps where the cafe said “They came”', wait: 'Shown once {n} cafes have joined, so no cafe’s own numbers are given away.', rides: 'People asking for a ride off a coming train', wishes: 'Things visitors couldn’t find (last {days} days)', helped: 'People who said the plan helped, of {all} who answered', note: 'No names, phone numbers or locations are kept. Anyone can tap, so these are counts of taps, not proof of visits.' },
    // ---- the proof on the numbers page (js/numbers-page.js). tests/replay.test.js checks the numbers in `rule`. ----
    proof: {
      lede: 'What we can show, and where you can check it.', counts: 'Live counts',
      title: 'Will it get you back for your train?',
      rule: 'We plan a day of stops for every train in and train home in our timetable. “On time” means at the station at least 20 minutes before the train. Drive times are map estimates with 25% added.',
      slower: 'If every drive takes longer', asPlanned: 'As planned', longer: '{n}% longer',
      run: 'Run it now', again: 'Run it again', working: 'Working it out on this device…', failed: 'The timetable didn’t load. Check the connection and try again.',
      result: 'On time for {onTime} of {pairs} pairs of trains',
      people: { title: 'People', who: 'Three people outside our team tried the app on video calls. One used their own phone. With the other two, we shared our screen.', changed: 'What we changed after the calls',
        list: 'One asked how to list their own place. The business page now opens with “Add your business, free”.',
        windows: 'One didn’t know what “train windows” meant. Businesses now see visitors and trains instead.',
        booking: 'Two asked if the app books trains or rides. Home now says it doesn’t.', read: 'Read our notes from the calls' },
      businesses: { title: 'Businesses', farm: 'La Familia Farm, Liwa', farmIs: 'Agreed in writing to be listed. The app shows it as “Coming soon”.', farmSee: 'See it in the app', farmRead: 'Read what the farm wrote',
        honey: 'Al Dhafra Honey, Al Sila’', honeyIs: 'A shop listed in our app. It sells and delivers from its own website.', honeySee: 'See the shop in the app' },
      fresh: { title: 'New since 19 December', honey: 'Al Dhafra Honey is in the app, with its photos, prices and website.', audience: 'A whole audience can board one train: tap “Fill the train” on the live example, and people scan the code.', ready: 'A cafe answers a whole train with one tap, “Tell them we’re ready”, and every phone on that train sees it.', owner: 'When an owner says yes, one command gives them a working screen like this one.' },
    },
    passport: {
      home: 'With children? Try the Liwa passport', link: 'Liwa passport', linkWhy: 'For families and classes: a fact, a question and a stamp for each place.', title: 'Liwa passport', lede: 'Read about a place, answer one question and get its stamp. Can you get them all?', count: 'Stamps: {n} of {all}', places: 'The pages of your passport',
      stamped: 'stamped', notYet: 'no stamp yet', source: 'Where this comes from:', checked: '(checked {date})',
      again: 'Not that one. Look again: the answer is in the words about this place.', notThis: 'Look again', right: 'That’s right! Here is your stamp.', stampedOn: 'Stamped on {date}', next: 'Next page', seeFull: 'See your full passport',
      fullTitle: 'Your Liwa passport is full', fullText: 'You read about every place, answered every question and got every stamp.', printFull: 'Print or save it',
      classTitle: 'For a class', classText: 'All the questions on one sheet of paper, for a group with no phones. The answers are not marked.', printClass: 'Print the class sheet',
      sheetTitle: 'Liwa passport: questions for a class', sheetHow: 'Read about each place, then tick one answer.', sheetFoot: 'From Qadimoon, a free app for train visitors to Liwa.',
      private: 'Your stamps stay on this phone. We don’t ask for your name.', game: 'This is a game made by Qadimoon, not a real passport. The places in it don’t run it.', restart: 'Start again', restartSure: 'Start again? All your stamps will be removed from this phone.' },
    sides: { title: 'Try every side', lede: 'One train, six kinds of people it helps. The visitors, cafes and guests here are made up.', visitor: 'I’m a visitor', visitorTry: 'See a day planned around the train home. Open Get a ride and ask for one.', cafe: 'I run a cafe', cafeTry: 'Tap I’m coming on the phone, and watch the cafe’s board count them in.', driver: 'I drive a taxi', driverTry: 'See how many people need a ride off each train, before it gets in.', owner: 'I own a shop or farm', ownerTry: 'See the busy hours for two weeks, and what they could be worth to you.', host: 'I’m hosting people', hostTry: 'A school trip, an iftar, a clean-up: see who’s coming, on which train, and what they need.', learn: 'I’m a parent or teacher', learnTry: 'Read about a place, answer a question and collect its stamp. Or print it for a class.', demo: 'Or watch the 2-minute demo', link: 'See it as a cafe, driver or owner' },
    rideAsk: { title: 'Tell drivers you need a ride', lede: 'Taxis come from far away. This shows drivers how many people need a ride off the {time} train, before it gets in.', button: 'We need a ride: {people}', undo: 'Take it back', dropped: 'Your trip changed, so we took back your ride request. Ask again in Get a ride.', sent: 'Sent. It’s on the page for drivers.', stillThere: 'Drivers can still see your earlier request. We’ll take it back when you’re online.', sentDemo: 'This is the demo, so nothing was sent.', later: 'No connection. We’ll take it back when you’re online and open the app.', refused: 'We couldn’t add this one. Please call a ride below.', notSent: 'Not sent: no connection. Try again.', note: 'This doesn’t book a ride, so call one below too. We send only the day, station, train and how many people.',
      boardTitle: 'Rides wanted', boardWhy: 'For licensed taxi and ride drivers: how many people asked for a ride, train by train. These are requests, not bookings.', none: 'When visitors ask for a ride, their train shows here.', row: '{time} train, {station}', car: '1 car', carsTwo: '2 cars', carsFew: '{n} cars', cars: '{n} cars', jump: 'Do you drive a taxi? See rides wanted',
      see: 'See what drivers see', mine: 'Your group is counted here: {people}' },
    worth: { title: 'What is it worth to you?', lede: 'Use your own numbers. We multiply them by the train visitors we expect over these two weeks.', sale: 'Your average sale per customer (Dh)', ask: 'Of every 100 train visitors, how many would come to you?', share: '{n} of every 100', customers: 'About {n} customers', wrong: 'in two weeks. For dirhams, type a price from 1 to {most}.', typeSale: 'in two weeks. Type your average sale to see it in dirhams.', money: 'About Dh {n}', from: 'in two weeks, from about {n} customers', note: 'A what-if, not a promise: our visitor numbers are high estimates. What you type stays on this page.' },
    wish: { title: 'Couldn’t find something?', lede: 'Tap what you looked for near the station and didn’t find. Local owners and young sellers see what is missing, and when.', private: 'We send only the station and what you tapped. No name, no number, no location.', thanks: 'Thank you. Owners can see it now.', notSent: 'Not sent: no connection. Try again.', what: { coffee: 'Coffee or karak', meal: 'A proper meal', sweets: 'Sweets or luqaimat', dates: 'Dates to take home', drinks: 'Cold water or snacks', gifts: 'Gifts or crafts', toilet: 'A toilet', shade: 'Shade to sit in', charging: 'Phone charging', taxi: 'A taxi' }, boardTitle: 'What visitors couldn’t find (last {days} days)', boardWhy: 'Visitors tap what they looked for near a station and didn’t find. Each row is something you could sell, and when they wanted it.', none: 'When visitors tap, what they looked for shows here.', offline: 'This needs a connection.', mostly: 'mostly {hours}', times: '{n} times', timesOne: 'once', timesTwo: '2 times', timesFew: '{n} times', example: 'Example numbers: made up' },
    online: { title: 'Local shops that deliver', order: 'Order on their website', note: 'You order from the shop and pay the shop, not Qadimoon.' },
    infoOnly: { title: 'Coming soon', soon: 'Coming soon', agreed: 'Agreed to be listed' },
    sample: { tag: 'Example: made up', why: 'Made-up businesses, so you can see how a listing works.', whyFew: 'Made-up businesses, so you can see how a listing works.', title: 'Examples', order: 'This is an example, so nothing is sent. A real listing opens WhatsApp with this message:' },
    feedback: { title: 'Did this plan help?', yes: 'Yes', no: 'Not really', words: 'What would have made it better? (optional)', private: 'Please don’t write a name or phone number. We keep only the date, the station and your answer.', send: 'Send', thanks: 'Thank you! We got your answer.', notSent: 'Not sent: no connection. Try again.' },
    tripLine: 'Train in {arrive} · home {depart}', tripPlaces: '{n} places', tripPlace: '1 place',
    endConfirm: 'End this trip? Your plan is removed from this browser.',
    book: 'Get a ride', share: 'Share my plan', start: 'Start my day', close: 'Close',
    copied: 'Copied. Paste it anywhere.',
    tooLong: 'Not enough time.', dropIt: 'Take out {place}',
    closedInPlan: '{place} is closed then.', unknownInPlan: 'We don’t know the drive to {place}.',
    nothing: 'Not enough time to go far.', nothingMore: 'Stay near the station.', changeTrain: 'Change my train',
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
      in: 'in {time}', now: 'Any minute', ago: '{time} ago', came: 'Here',
      theyCame: 'They came', undo: 'Undo',
      waitTrain: 'The train gets in at {time}. You can mark them after that.',
      expected: 'people expected today', expectedOne: 'person expected today', cameCount: '{n} came',
      empty: 'No visitors yet today', emptyMore: 'When someone taps “I’m coming”, they appear here.',
      later: 'Coming days', live: 'Live', connecting: 'Connecting…',
      lost: 'Connection lost. This may be out of date.', lostSince: 'Last update {time}.',
      badKey: 'This board link doesn’t work. Ask the team for a new one.',
      sound: 'Sound', counts: 'Download counts', notSaved: 'That didn’t save. Try again.',
      clearOld: 'Clear old', cleared: 'Old rows hidden.',
      emptyNow: 'No one is coming right now.',
      line: '{people}, expected {time}, {train} train',
      sayNew: 'New: {line}', sayChanged: 'Changed: {line}', sayGone: 'Cancelled: {line}',
      example: 'Example: a made-up cafe',
    },
    stage: { phone: 'A visitor’s phone', cafe: 'The cafe’s screen', again: 'Start again', title: 'Qadimoon · قادمون: a live example' },
    seeIt: { link: 'Watch it work', linkWhy: 'Tap “I’m coming” on a phone and see it reach a cafe’s screen. An example cafe.', day: 'Try “I’m coming” at an example cafe' },
    // the stage's guide: one line at a time, and what the cafe sees once the visit lands
    guide: {
      step: 'Step {n} of 5', plan: 'On the phone, tap “{button}”.', coming: 'At {place}, tap “{button}”.', send: 'Tap “{button}”. The cafe gets only what you see there.',
      none: '{place} isn’t in this day. Tap “{button}”.',
      done: 'The cafe now expects {people} off the {time} train.', told: 'Everyone on the {time} train sees on their phone that the cafe is ready.', gone: 'Cancelled. The cafe doesn’t expect them any more.', look: 'See the cafe’s screen',
      skip: 'Skip to {time}', in: 'The {time} train is in. When they walk in, tap “{button}” on the board.',
      came: 'The cafe welcomed them, and their phone says so too. No names, no accounts.', back: 'See the visitor’s phone',
    },
    // the day, for a driver to read (js/help.js)
    driver: { title: 'Show your driver', why: 'Your day in Arabic, in big letters.', go: 'Please take us to:', back: 'Back at {station} station by {time}', backNow: 'Back to {station} station now, please', train: 'Our train leaves at {time}.' },
    // "Is it working?" on the cafe's board (js/score.js)
    score: {
      title: 'Is it working?', lede: 'From this board’s finished days. A cancelled visit counts as one that didn’t come.',
      came: 'Tapped “I’m coming”, and came', onTime: 'Came within 20 minutes of their time', of: '{n} of {all}', goal: 'goal: {n}% or more',
      few: 'Fewer than {n} taps so far: too few to judge.', good: 'Both goals met: keep going.', missed: 'A goal was missed: change something, or stop.',
    },

    // Now
    phase: {
      before: 'Nearly there', early: 'All set', plenty: 'Enjoy it', ready: 'Get ready', leave: 'Leave now',
      miss: 'You may miss it', returning: 'On your way', stay: 'Stay close', gone: 'Your train has left',
    },
    arriveIn: 'Train arrives {time}',
    leavePlace: 'Leave {place} at {time}', leaveStation: 'Leave the station at {time}', trainAt: 'Train home {time}', gates: 'Gates close {time}.',
    days: 'days', hours: 'hours', minutes: 'minutes', seconds: 'seconds',
    leaveForTrain: 'Leave for the train', arriveHere: 'Train arrives',
    weLeft: 'We’ve left', notYet: 'Not yet', runLate: 'Running late +15', callRide: 'Call your ride',
    nextTrain: 'Next train', noNextTrain: 'Ask for the next train', callRail: 'Call the railway',
    endDay: 'End my day',
    moved: 'Moved 15 minutes.', redone: 'New train times, so we made a new plan.', cannotMove: '{time} can’t move. The train won’t wait.', tookOut: 'Took out {place}.',

    example: 'Example, not a real trip', play: 'Play the day', pause: 'Pause', clock: 'Pretend time',
    loadError: 'Something didn’t load.', retry: 'Try again',

    // Facts

    // Messages we write for you
    message: 'Hello! We are coming to {place} by train on {date}. {people}, arriving around {time}. Is that OK?',
    counts: { visitors: { one: '1 visitor', two: '2 visitors', few: '{n} visitors', many: '{n} visitors', exact: '{n} visitors' }, people: { one: '1 person', two: '2 people', few: '{n} people', many: '{n} people', exact: '{n} people' } },
    noPeople: '0 people',
    shareTitle: 'Our day in {station}', shareArrive: '{time} train arrives', sharePlace: '{time} {place}',
    shareLeave: '{time} LEAVE for the train', shareTrain: '{time} train home', shareSee: 'See our day: {link}',

    // --- Calendar alarms, the printed plan, and "saved for no signal" ---
    alarms: 'Calendar alarms', alarmsTitle: 'Alarms in your calendar',
    alarmsWhy: 'Your calendar can remind you, even when this app is closed.',
    alarmEvent: 'Leave for the {time} train', alarmReady: 'Get ready: leave at {time}', alarmLeave: 'Leave now for the {time} train',
    addAlarms: 'Add to my calendar', addGoogle: 'Add to Google Calendar', alarmsNoteGoogle: 'Opens Google Calendar with your trip filled in. Press Save there.', alarmsMade: 'Open the file to add it to your calendar.',
    alarmsNote: 'Made on this phone. Nothing is sent. If your plan changes, add it again.',
    printPlan: 'Print my plan', paperTicket: 'Always use the times on your ticket.',
    notAllSaved: 'Not all saved for no signal yet. Open the app again when you have signal.',
    // --- Added: which train to buy, why each stop, the festival and the last train, a day with less driving ---
    hmShort: '{h} h {m}',
    festNoFit: 'No time for the festival.', festNeeds: 'With the drive, and any wait for it to open, it takes about {need}. You have {have}.',
    untilDark: 'You can stay until {time}, before it gets dark.', untilClose: 'You can stay until {time}, when it closes.',
    leaveDark: 'Leave {place} by {time}, before it gets dark.', leaveCloses: 'Leave {place} by {time}, when it closes.',
    dayOn: 'Your day has started. These are the times now.', dayReady: 'Your plan is ready. It starts on {date}, with the {time} train.', backToNow: 'Back to Now',
    undoLate: 'Undo: not late', undone: 'Back to the earlier times.',
    cancelLater: 'No connection. We’ll cancel it when you’re online.',
    goneIn: 'This train has already arrived today.', goneOut: 'This train has already left today.',
    doorTrainsTomorrow: 'Trains tomorrow', copyIt: 'Copy',
    notListed: 'This business isn’t open to visitors yet. Here is other food near the station.',
    whenApproved: 'Your page and its QR code open for visitors as soon as it’s approved.',
    noTimetableShort: 'no timetable yet',
    noTimetableDay: 'We have no train timetable for this day. These are your own times: check them against your ticket.',
    overnight: 'Your train home is the next morning. This plan does not cover the night: arrange somewhere to stay.',
    festTakeHome: 'The {time} home gives you time.', festTakePair: 'The {arrive} and {depart} trains give you time.',
    festNoTrain: 'No train this day leaves time for it.',
    festUseHome: 'Take the {time} train', festUsePair: 'Take those trains',
    whyLunch: 'Lunch here', whyDinner: 'Dinner here', whyLocal: 'Local business', whyDaylight: 'Best in daylight',
    whyOpen: 'Open until {time}', whyOnUntil: 'Festival on until {date}',
    lastTrainNote: 'Open until {close}, but the last train home is {time}.',
    busierLunch: 'Lunch at {place} means {time} more driving.', busierDinner: 'Dinner at {place} means {time} more driving.',
    busierPlaces: 'A day with {places} means {time} more driving.', busierOrder: 'Less waiting means {time} more driving.',
    leanerDay: 'You could drive {time} less.',
    taxiMore: 'Taxis about Dh {cost} more.', taxiLess: 'Taxis about Dh {cost} less.',
    useBusier: 'Change my day', useLeaner: 'Drive less',
    // ---- demand board and audience mode ----
    owner: {
      ready: 'Tell them we’re ready', readySaid: 'They know we’re ready', readyOff: 'Taken back.',
      title: 'Who is coming today', expected: 'Expected', arrived: 'Arrived', onTime: 'On time',
      groupOne: '1 group', groupMany: '{n} groups', onTimeOf: '{n} of {of} groups', onTimeNone: 'No one yet',
      onTimeRule: 'Within 20 min of their time', trainsTitle: 'Trains reaching {station} today',
      train: '{time} train', reachFrom: 'Could reach you from about {time}', reachUnknown: 'We don’t know the drive from the station.',
      noTaps: 'No taps yet', most: 'Most around {time}', next: 'Next', in: 'Got in', notTimetable: 'Not in our timetable',
      notPeople: 'A train arriving is not people coming. Only “I’m coming” taps are people.',
      noTimetable: 'We have no train timetable for today.', demoTaps: '{n} from an audience: a demo, never counted.',
      row: '{train}: {people}, most around {time}', rowEmpty: '{train}: no taps yet',
    },
    biz: {
      how: 'These are estimates, not counts. They come from the train timetable, the 400 seats on each train and how many tickets Etihad Rail sold across its network in its first month. Nobody publishes how many people get off at Liwa. Very hot or rainy days come out lower.',
      listLink: 'Add your business, free', listWhy: 'Your menu, photos and WhatsApp in the app, seen by train visitors. No account.',
      pageTitle: 'For businesses', kicker: 'For businesses',
      title: 'When do visitors come?',
      lede: 'For any shop, cafe or stall in Liwa. Busy and quiet hours for the next two weeks. These are high estimates: they count everyone on the train, and some may get off before Liwa.',
      noWeather: 'No weather forecast right now, so these numbers leave the weather out.',
      about: 'Up to about {visitors} by train', range: 'Our range: {low}–{high}',
      noTrains: 'No trains to Liwa this day.',
      busiest: 'Busiest', quietest: 'Quietest', inLiwa: '~{n} in Liwa',
      byHour: 'Train visitors in Liwa through the day',
      trainsIn: 'Trains in: {times}',
      board: 'See a visitor board (demo)',
      planTitle: 'What to do',
      nowTag: 'Now', share: 'Share this day', print: 'Print the two weeks', shareBusy: 'Busiest {from}–{to}', shareIn: 'Trains in: {times}', shareHome: 'Last train home: {time}', paperDay: 'Day', paperAbout: 'Visitors by train', paperBusy: 'Busiest', paperIn: 'Trains in', paperHome: 'Last train home', paperNote: 'Estimates from the Etihad Rail timetable. Newest at track2.technebula.org', arrivals: 'Trains arriving', onTrain: 'about {n} on board',
      do: { open: 'Open by {time}: the first train gets in.', staff: 'Most staff {from}–{to}: about {n} in Liwa.',
        calm: 'Quieter {from}–{to}: a good time to restock.', last: 'Last train home {time}: visitors leave before then.' },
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
      link: 'Host anything', linkWhy: 'A school trip, a farm morning, an iftar: see who’s coming, and on which train.',
      title: 'Host anything', lede: 'Not only cafes expect people. Make a free arrivals screen for a school trip, a farm morning, an iftar, a match or a clean-up. Guests tell you how many they are, which train they’re on, what they need and what they’ll bring.',
      make: 'Host something', list: 'What’s on', none: 'Nothing public yet. Yours could be the first.', yours: 'You’re hosting', going: 'You’re going to',
      seeExample: 'See an example', example: 'Example: made up', exampleWhy: 'A made-up gathering with made-up guests. Nothing you do here is sent.',
      sample: { title: 'Dune clean-up', place: 'The car park below the dunes', note: 'One hour of tidying, then coffee together.', bags: 'Rubbish bags', gloves: 'Pairs of gloves' },
      kinds: { learn: 'School or workshop', help: 'Volunteering', food: 'Shared meal', farm: 'Farm visit', faith: 'Iftar or mosque', sport: 'Sport', culture: 'Culture and crafts', family: 'Wedding or family', other: 'Something else' },
      needs: { lift: 'A lift from the station', steps: 'A way with no steps', pram: 'Room for a pram', arabic: 'Help in Arabic', english: 'Help in English', veg: 'Vegetarian food' },
      statuses: { on: 'It’s on', full: 'Full', moved: 'Changed', off: 'Cancelled' },
      form: { title: 'What is it?', titleHint: 'Farm morning for grade 5', kind: 'What kind?', place: 'Where do people go?', date: 'Which day?', begin: 'What time does it start?', station: 'Nearest station', noStation: 'No train, by road only', seats: 'How many people fit? (optional)', note: 'Anything to know? (optional)', wants: 'What could guests bring? One on each line (optional)', wantsHint: '20 chairs\n5 pots of coffee',
        open: 'Show it to everyone in What’s on', openWhy: 'We look at it first. Leave this off and only people with your link can see it.', send: 'Make my arrivals screen', private: 'Please don’t write anyone’s name or phone number. We keep no account, and delete it all a week after the day.' },
      wrong: { title: 'Give it a name of up to 60 letters.', place: 'Say where, in up to 80 letters.', note: 'Keep the note under 160 letters.', link: 'Please leave web addresses out.', kind: 'Choose a kind.', date: 'Choose a day in the next 4 months.', begin: 'Choose a start time.', seats: 'Use a whole number up to 5,000.', wants: 'Up to 8 things, one on each line, each up to 40 letters.' },
      problem: { offline: 'No connection. Nothing was sent. Try again.', refused: 'That didn’t go through. Check what you typed.', key: 'This is not the host’s link.', gone: 'This gathering is no longer here.', full: 'There’s no room for that many now, or it’s not taking answers.', busy: 'Too many at once. Try again in a minute.' },
      coming: '{people} coming', of: 'Room for {n}', starts: 'Starts {time}', where: 'Where', free: 'It says nothing about who you are.',
      ask: { title: 'Are you coming?', people: 'How many of you?', fewer: 'One fewer', more: 'One more', how: 'How are you coming?', train: 'On the {time} train', road: 'By road', needs: 'Do you need anything? (optional)', needsWhy: 'The host sees only totals, never who asked. Asking isn’t a promise that it’s there.', bring: 'Can you bring something? (optional)', left: '{n} still needed', done: 'Enough already', send: 'We’re coming', change: 'Save the change', cancel: 'We can’t come', note: 'No name and no phone number. This is not a ticket.' },
      sent: 'The host knows you’re coming', sentAs: '{people}, {how}', changeIt: 'Change my answer', cancelled: 'The host knows you’re not coming.', calendar: 'Add to my calendar', plan: 'Plan the rest of the day', share: 'Share',
      host: { title: 'Your arrivals screen', people: 'people are coming', here: '{n} here', none: 'No answers yet. Share the link and they appear here by themselves.', trainRow: 'Off the {time} train', roadRow: 'By road', group: 'Group of {n}', came: 'Tap when they’re here', undo: 'Here. Tap to undo', needs: 'What they need', groups: '{n} groups', group1: '1 group', bring: 'What they’ll bring', brought: '{n} of {of}', news: 'Tell everyone who’s coming', say: 'A short line (optional)', tell: 'Send to everyone', told: 'Everyone sees it now.',
        invite: 'Invite people', scan: 'Scan to say you’re coming', copy: 'Copy the guests’ link', print: 'Print the poster', guest: 'See it as a guest', keep: 'Keep this page’s address', keepWhy: 'It is your only key to this screen. Don’t share it with guests.', keepCopy: 'Copy my host link', listed: 'It’s in What’s on.', waiting: 'We look at it before it shows in What’s on.', remove: 'Delete this gathering', removeSure: 'Delete it and every answer? This cannot be undone.', lost: 'No connection. These are the last answers we got.' },
    },
    // a whole audience on one train (js/hall.js)
    hall: {
      open: 'Fill the train', title: 'Get on the {time} train', scan: 'Scan to get on', on: 'on the train', first: 'Empty so far. Who’s first?', go: 'Send the train',
      knows: 'Now the cafe knows', off: 'coming off the {time}', around: 'Here around {time}. That’s how many cups to put out.',
      answered: 'The coffee is ready', look: 'One tap from the cafe. Look at your phone.', board: 'See the cafe’s screen',
      fresh: 'New code', lost: 'No connection right now. This screen keeps trying.', note: 'An example cafe. These taps are never counted in our results.',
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
    tagline: 'The train tells Liwa who is coming.',
    doorsTitle: 'Who are you?',
    doorVisit: 'I’m visiting by train', doorVisitWhy: 'Plan your hours in Liwa.',
    homeNote: 'Free. It plans around the train you already booked. It doesn’t sell tickets or book rides.',
    doorOwner: 'I run a place in Liwa', doorOwnerWhy: 'See when visitors come, and how many.',
    foodLink: 'Food near the station', foodLinkWhy: 'Menus, photos and directions',
    askLink: 'Ask about Liwa', askLinkWhy: 'Trains, places and food, answered',
    doorGaps: 'Where would a stall sell?', doorGapsWhy: 'Hours when visitors find nothing open.',
    localOwned: 'Locally owned', localCount: 'Local businesses in your day: {n}', localNone: 'We mark a place as local only when it says so itself.',
    boardCount: 'Places in your day that can see you coming: {n}',
    comingWhy: 'They see how many and which train. No names.',
    // ---- Gap map (gaps.html) ----
    gaps: {
      pageTitle: 'Gap map', kicker: 'Gap map', more: 'Hour by hour, and how we worked it out', details: 'Trains, days and what we don’t know',
      title: 'Where would a stall sell?',
      lede: 'Hours when train visitors have free time in Liwa, and nothing nearby is open.',
      honest: 'We count train windows, not people. One train window = one day on which a visitor can come on one train and leave on another. Nobody publishes how many people get off at Liwa.',
      ceiling: 'Each train can carry up to 400 people (Etihad Rail). That is a ceiling, not a count.',
      working: 'Working it out…', failed: 'We could not load our data. Open this page once with signal.',
      topTitle: 'The dead hours', topNote: '',
      fewRows: 'Our data shows only {n} separate dead hours. We do not split one gap to make more.',
      todoTitle: 'Nothing to do', todoNote: 'Not part of our check with locals, which asks only about food, drink and shops.',
      need: { food: 'Food and drink', shop: 'Shops', do: 'Something to do', nothing: 'Anything at all' },
      missing: 'Nothing open for',
      near: 'Near {places}', station: '{name} station',
      fits: 'Fits', windows: 'train windows',
      trains: 'Trains', trainLine: 'In {arrive}, home {homes}',
      days: 'Days', dayRange: '{n} days, {first} to {last}',
      sunThuDays: 'Sun–Thu: {n}', friSatDays: 'Fri–Sat: {n}', allSunThu: 'All on Sun–Thu', allFriSat: 'All on Fri–Sat',
      busiest: 'Busiest', busiestAt: '{time}: {n} train windows',
      also: 'Also, nothing open for {what} near {area}: {hours}, {n} train windows on {days} days',
      unknown: 'What we don’t know',
      noPeople: 'How many people: no passenger numbers are published.',
      drives: 'Drive times are estimates: a map route plus 25%.',
      nearest: 'Nearest open: {place}, {n} min drive each way.',
      noneOpen: 'Nothing like it is open anywhere for these visitors.',
      depends: 'Hours unconfirmed: {places} might be open the whole time.',
      smaller: 'Might be smaller: {places} (hours unconfirmed).',
      heatTitle: 'Hour by hour',
      heatNote: 'Each square is half an hour. Darker means more train windows with a visitor here and nothing of that kind open nearby.',
      legendDead: 'Visitors could be here, nothing open', legendUnsure: 'Nothing confirmed open; a place with unconfirmed hours might be', legendServed: 'Visitors could be here, something open', legendNone: 'No train visitor can be here',
      stripRuns: 'Nothing open {runs}', stripRun: '{hours} (busiest half hour: {n} train windows)', stripNone: 'Always something open while visitors are here',
      stripUnsure: 'Hatched: hours unconfirmed, {places} might be open then.',
      sameDays: 'Sun–Thu and Fri–Sat have the same dead hours in our data, so there is no day filter.',
      dayFilter: 'Days', all: 'All days', sunThu: 'Sun–Thu', friSat: 'Fri–Sat',
      how5: 'Nobody typed these numbers: the page works them out from our data files, the same way as the planner.',
      evidence: 'Every gap, with the method and its limits', print: 'Print',
      // what a young local could do next: a plain idea, what to check, who to talk to. No permit names or fees.
      doTitle: 'What you could do',
      do: {
        food: 'A food stall or truck here at these hours would fit these trains.',
        shop: 'A small stall selling to visitors here at these hours would fit these trains.',
        do: 'Something for visitors to do here at these hours would fit these trains.',
        nothing: 'Almost anything open here at these hours would fit these trains: food, drink or a small stall.',
      },
      checkFirst: 'Check first: {places} might already be open then.',
      checkLook: 'First: go at these hours and see that nothing has opened.',
      talkTo: 'Talk to: the festival organisers or the municipality about a permit.',
    },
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
    dayLater: 'Choose your trains first.',
    // ---- food left today (js/left.js) ----
    left: {
      title: 'Food left today', lede: 'Local businesses still have this, and want it eaten before they close.', free: 'Free', each: '{price} each', until: 'until {time}',
      portions: { one: '1 portion', two: '2 portions', few: '{n} portions', many: '{n} portions' },
      hello: 'Hello {name}! I saw on Qadimoon that you have {what} left today. Is there still some?',
      ownLede: 'Tell visitors what you still have before you close. It comes down by itself at the time you set.',
      what: 'What is left?', n: 'Portions', price: 'Price for one (Dh)', untilLabel: 'Until', send: 'Show it to visitors',
      more: 'One more portion', less: 'One less portion', allGone: 'All gone, take it down', gone: 'Taken down.',
      waiting: 'Saved. Visitors will see it once we have checked your listing.',
      wrong: { what: 'Write what food is left.', n: 'Portions must be a number from 1 to 99.', price: 'Write a price up to 10000, or tick Free.', until: 'Choose a time later today.' },
    },
  },

  ar: {
    appName: 'قادمون',
    myTrain: 'قطاري', myDay: 'يومي', now: 'الآن',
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
    needBoth: 'اختر القطارين أولًا',

    leaveBy: 'لتلحق بقطار {time}، غادر قبل',
    spare: 'وقت إضافي {time}', noSpare: 'لا وقت إضافي',
    taxis: 'التاكسي نحو {cost} درهم', taxisMany: '{cars} سيارات، نحو {cost} درهم', estimate: 'تقديرنا', taxiThere: 'التاكسي إلى هناك: نحو {cost} درهم',
    trainArrives: 'تصل', drive: 'نحو {n} دقيقة بالسيارة',
    until: 'حتى {time}', opensAt: 'تصل {time} قبل أن يفتح', checkOpen: 'تأكد أنه مفتوح', ownerAgreed: 'وافق المالك',
    backAt: 'العودة إلى المحطة', before: 'قبل قطارك بـ {n} دقيقة', sooner: 'تقديم 10 دقائق', later10: 'تأخير 10 دقائق',
    trainHome: 'قطار العودة',
    edit: 'تغيير {place}', earlier: 'قدّمه', later: 'أخّره', swap: 'بدّل', remove: 'احذف',
    stillTime: 'ما زال لديك {time}', add: 'أضف مكانًا', addTitle: 'أضف مكانًا', swapTitle: 'بدلًا من {place}',
    tooShort: 'سيكون أطول بـ {n} دقيقة', tooShortBy: 'سيضيف {extra}، ولديك {spare}',
    closedThen: 'مغلق حينها', farAway: 'لا نعرف مدة الطريق', full: 'هذا يكفي ليوم واحد',
    tell: 'أخبرهم أنك قادم', call: 'اتصل بهم',
    tellIntro: 'هذه هي الرسالة، وأنت من يرسلها.', openWhatsApp: 'افتح واتساب', callInstead: 'اتصل {phone}',
    tripCard: 'رحلتك', tripOpen: 'افتح يومي', tripNow: 'عُد إلى يومي', tripEnd: 'أنهِ رحلتي', doorTrainsToday: 'قطارات اليوم', eventsTitle: 'فعاليات يمكنك حضورها',
    food: { pageTitle: 'الطعام في ليوا', kicker: 'كُل واشترِ من أهل المنطقة', title: 'الطعام قرب المحطة', lede: 'مطابخ ومقاهٍ وبسطات محلية مع قوائمها وطريق الوصول إليها.', near: 'قرب', local: 'أعمال محلية', more: 'أماكن للأكل', menu: 'القائمة', hideMenu: 'إخفاء القائمة', directions: 'الاتجاهات', call: 'اتصال', whatsapp: 'واتساب', share: 'مشاركة', km: '{n} كم من محطة {station}', here: 'في محطة {station}', price: '{n} درهم', noMenu: 'لا توجد قائمة بعد.', none: 'لا توجد أعمال محلية قرب هذه المحطة بعد.', offline: 'القوائم تحتاج إلى اتصال. الأماكن أدناه تعمل دون اتصال.', hello: 'مرحبًا! وجدت {name} على قادمون.', shareText: '{name} على قادمون: القائمة والاتجاهات', kind: { restaurant: 'مطعم', cafe: 'مقهى', stall: 'بسطة', shop: 'متجر', farm: 'مزرعة', other: 'عمل محلي' }, add: 'لديك مكان؟ أضفه مجانًا', order: 'اطلب عبر واتساب', basket: 'الأصناف: {n} · {total}', basketOne: 'صنف واحد · {total}', more1: 'واحد آخر من {item}', less1: 'واحد أقل من {item}', payAtPickup: 'ادفع عند الاستلام.', orderHello: 'مرحبًا {name}! طلب من قادمون:', orderLine: '{n} × {item}', orderLinePrice: '{n} × {item}: {price}', orderTotal: 'المجموع: {total}', orderTrain: 'سأصل بقطار {time}، {date}.', when: 'متى تريده جاهزًا؟', whenArrive: 'عند وصولي', whenHome: 'لآخذه معي', orderHome: 'أرجو تجهيزه لآخذه معي إلى البيت. قطاري يغادر الساعة {train}، ويجب أن أكون في المحطة قبل {back}.', orderPay: 'سأدفع عند الاستلام.', soldOut: 'نفد اليوم', status: { open: 'مفتوح الآن', busy: 'مزدحم الآن', closed: 'مغلق اليوم' }, checkFirst: 'اتصل بهم أو راسلهم قبل أن تذهب.', report: 'أبلغ عن هذا الإعلان', reportSure: 'هل تبلغ أن هذا الإعلان خاطئ أو غير حقيقي؟', reported: 'شكرًا. سنراجعه.', copied: 'تم نسخ الرابط. الصقه في أي محادثة.' },
    weather: { title: 'الطقس وماذا تحضر', day: 'حتى {max}° نهارًا.', dayNight: 'حتى {max}° نهارًا، و{min}° ليلًا.', hot: 'حار جدًا: لتران من الماء لكل شخص وقبعة وواقٍ من الشمس. الكثبان أجمل في الصباح الباكر أو قرب المساء.', warm: 'دافئ: ماء وقبعة وواقٍ من الشمس.', cool: 'بارد في طريق العودة: أحضر ملابس دافئة لقطار المساء.', windy: 'رياح: نظارات شمسية ووشاح من الرمال المتطايرة.', rain: 'أمطار محتملة: الطرق إلى الكثبان قد تكون بطيئة.', mild: 'معتدل: يكفي الماء والقبعة.' },
    tripPage: { pageTitle: 'يوم في ليوا', kicker: 'يوم مُشارَك', arrive: 'يصل القطار', leave: 'المغادرة إلى القطار', home: 'قطار العودة', titleNone: 'يوم في ليوا', none: 'لا يمكننا عرض هذا الرابط. اطلبه مرة أخرى.', offline: 'تحتاج هذه الصفحة إلى اتصال في المرة الأولى.', note: 'الأوقات محسوبة من بياناتنا. اعتمد على الأوقات في التذكرة.', own: 'خطّط ليومك' },
    history: { title: 'رحلاتك السابقة', places: 'الأماكن: {n}', place: 'مكان واحد', none: 'بلا أماكن', again: 'خطّطها مجددًا', share: 'مشاركة', clear: 'امسح الرحلات السابقة', clearSure: 'هل تمسح رحلاتك السابقة من هذا الهاتف؟', note: 'محفوظة على هذا الهاتف فقط.' },
    eventsThatDay: 'في المهرجان ذلك اليوم: {names}',
    ownTrains: { title: 'زوار القطار اليوم', about: 'نحو {visitors} في محطة {station}', range: 'على الأرجح بين {low} و{high}', aboutTrain: 'نحو {n} عليه', more: 'الأسبوعان القادمان', none: 'لا مزيد من القطارات إلى {station} اليوم.', arrives: 'يصل قطار {time}', post: 'انشر لهذا القطار', text: '{name}: مفتوح لقطار {time} في محطة {station}. القائمة والاتجاهات: {link}', textClosed: '{name} على قادمون: القائمة والاتجاهات: {link}' },
    ask: { pageTitle: 'اسأل عن ليوا', kicker: 'دليلك', title: 'اسأل عن ليوا', lede: 'القطارات والأماكن والطعام والتنقل. الإجابات من معلومات هذا التطبيق فقط.', label: 'سؤالك', placeholder: 'مثلًا: متى آخر قطار للعودة؟', send: 'اسأل', thinking: 'نبحث عن الإجابة…', try1: 'متى آخر قطار للعودة إلى أبوظبي اليوم؟', try2: 'أين آكل قرب محطة ليوا؟', try3: 'كيف أصل إلى تل مرعب من المحطة؟', you: 'أنت', guide: 'قادمون', cannot: 'عذرًا، لا أستطيع الإجابة عن هذا. جرّب صياغة أخرى.', busy: 'كثيرون يسألون الآن. حاول بعد دقيقة.', off: 'السؤال يحتاج إلى اتصال.', none: 'السؤال غير متاح الآن. بقية التطبيق تعمل.', tooLong: 'اجعل سؤالك أقل من 300 حرف.', note: 'يُرسل سؤالك مع بياناتنا إلى Claude، خدمة ذكاء اصطناعي من Anthropic. لا نحتفظ بشيء. لا تكتب أسماء أو أرقام هواتف. قد يخطئ الذكاء الاصطناعي: اعتمد على الوقت المكتوب في تذكرتك.', back: 'خطّط ليومك' },
    own: { pageTitle: 'نشاطك التجاري', kicker: 'للأعمال', addTitle: 'أضف نشاطك التجاري', addLede: 'مجانًا. يرى زوار القطار قائمتك وطريق الوصول إليك. بلا حساب: يحفظ هذا الهاتف رابط التعديل.', editTitle: 'غيّر بياناتك', name: 'اسم النشاط', kind: 'ما نوعه؟', about: 'سطر واحد عنه (اختياري)', where: 'أين بالضبط؟', here: 'أنا في مكان النشاط الآن', hereWhy: 'اضغط لاستخدام هذا المكان. يحصل الزوار على الاتجاهات إليه.', notThere: 'لست هناك الآن؟', placeSet: 'تم تحديد المكان', paste: 'أو اكتب إحداثيات المكان', pasteHow: 'في تطبيق الخرائط، اضغط مطولًا على مكانك ثم انسخ الأرقام التي تظهر.', set: 'المكان: {lat}، {lon}', fromStation: '{n} كم من محطة {station}', check: 'تحقّق على الخريطة', phone: 'الهاتف (اختياري)', whatsapp: 'رقم واتساب', samePhone: 'نفس الرقم على واتساب', cover: 'الصورة الرئيسية', coverAdd: 'أضف صورة', menuTitle: 'القائمة', item: 'الصنف', price: 'السعر (درهم)', priceShort: 'درهم', itemAdd: 'أضف صنفًا', itemPhoto: 'صورة', remove: 'إزالة', save: 'حفظ', saving: 'جارٍ الحفظ…', saved: 'تم الحفظ.', todaySaved: 'يراه الزوار الآن.', todayTitle: 'اليوم', countsLater: 'تبدأ الأرقام عندما يرى الزوار إعلانك.', qrGroup: 'رمز QR الخاص بك', qrCard: 'اطبع بطاقة', qrSticker: 'اطبع ملصقات', qrPicture: 'صورة لحالتك', nameAr: 'الاسم بالعربية (اختياري)', nameArShort: 'بالعربية', coverChange: 'غيّر الصورة', wrong: { name: 'اكتب اسم النشاط من فضلك.', about: 'السطر طويل جدًا.', kind: 'اختر نوعه.', where: 'حدّد المكان: استخدم مكانك أو اكتب إحداثياته.', far: 'هذا المكان خارج منطقة الظفرة.', price: 'السعر رقم حتى 10000.', menu: '20 صنفًا على الأكثر.', phone: 'رقم الهاتف ليس رقمًا إماراتيًا.', whatsapp: 'رقم واتساب ليس رقمًا إماراتيًا.', photo: 'تعذّر استخدام الصورة. جرّب صورة أخرى.', offline: 'لم يُحفظ: لا يوجد اتصال. حاول مرة أخرى.', key: 'لا يمكن لهذا الهاتف تغيير هذا الإعلان.', busy: 'إعلانات كثيرة اليوم. حاول غدًا.', refused: 'لم يُحفظ. حاول مرة أخرى.' }, noLocation: 'تعذّر تحديد مكانك. اكتب إحداثياته بدلًا من ذلك.', status: { waiting: 'بانتظار مراجعتنا، عادةً خلال يوم', shown: 'يراه الزوار' }, counts: 'زوار إعلانك', today: 'اليوم', days14: 'آخر 14 يومًا', what: { view: 'شاهدوه', scan: 'مسحوا رمز QR', menu: 'فتحوا القائمة', directions: 'طلبوا الاتجاهات', share: 'شاركوا إعلانك', order: 'طلبوا عبر واتساب' }, edit: 'تعديل', open: 'شاهده كزائر', shareIt: 'مشاركة', qr: 'اطبع رمز QR', qrTitle: 'امسح لترى قائمتنا', qrNote: 'القائمة والاتجاهات والتواصل على قادمون', keepLink: 'انسخ رابط التعديل', keepNote: 'احفظه سرًا: من يملكه يستطيع تغيير إعلانك. افتحه على هاتف جديد للتعديل منه.', copied: 'تم النسخ', delete: 'احذف الإعلان', deleteSure: 'هل تحذف إعلانك وصوره؟', cancel: 'إلغاء', back: 'زوار القطار' },
    historyLabel: 'تاريخها:',
    cost: { title: 'تكلفة اليوم، {people}:', total: 'من {cost} درهم', train: 'القطار ذهابًا وعودة: {cost} درهم (من {fare} درهم للاتجاه، درجة Comfort)',
      taxi: 'التاكسي: نحو {cost} درهم', entry: 'تذاكر المهرجان: نحو {cost} درهم',
      note: 'الطعام غير محسوب. أسعار القطار ترتفع في القطارات المزدحمة والخصومات غير محسوبة: تذكرتك تُظهر السعر الحقيقي.' },
    help: { emergency: 'الطوارئ في الإمارات', police: 'الشرطة', ambulance: 'الإسعاف', fire: 'الدفاع المدني',
      rail: 'خدمة عملاء قطارات الاتحاد على مدار الساعة:', missTitle: 'إذا فاتك قطار {time}',
      next: 'قطار العودة التالي: {time}', noNext: 'لا يوجد قطار عودة لاحق منشور. اتصل بقطارات الاتحاد.',
      stay: 'المبيت في {place}.', callStay: 'اتصل لتسأل عن غرفة', taxi: 'سيارة أجرة:', ticket: 'اسأل قطارات الاتحاد عن تذكرتك:',
      phrasesTitle: 'عبارات تعرضها على البائع', phrasesWhy: 'بالإنجليزية وبخط كبير ليقرأها البائع' },
    essentials: { link: 'قرب المحطة', linkWhy: 'صيدليات وعيادات ومساجد ووقود، وكم تبعد', title: 'قرب المحطة',
      none: 'لا شيء من هذا على الخريطة قرب هذه المحطة بعد.', note: 'فقط ما تُظهره الخريطة: قد يوجد المزيد، وللمحطة مرافقها.',
      kind: { toilets: 'دورات المياه', mosque: 'المساجد', atm: 'الصرّافات والبنوك', pharmacy: 'الصيدليات', health: 'العيادات والمستشفيات', fuel: 'الوقود' },
      one: { toilets: 'دورة مياه', mosque: 'مسجد', atm: 'صرّاف آلي', pharmacy: 'صيدلية', health: 'عيادة', fuel: 'محطة وقود' } },
    eat: { button: 'أين تأكل', title: 'أين تأكل', km: '{n} كم من المحطة', here: 'في المحطة', map: 'الخريطة', call: 'اتصل', none: 'لا توجد أماكن للأكل على الخريطة قرب هذه المحطة بعد.', kind: { restaurant: 'مطعم', cafe: 'مقهى', fast_food: 'وجبات سريعة' } },
    door: { title: 'ملصق لباب محلك', lede: 'ساعد زوارك على الاسترخاء واللحاق بقطارهم. اطبع هذه الصفحة وعلّقها: تبيّن متى يغادرون محلك للحاق بكل قطار عودة.', name: 'اسم محلك (اختياري)', station: 'أقرب محطة', drive: 'مدة القيادة من محلك إلى المحطة', minutes: '{n} دقيقة', print: 'اطبع الملصق', none: 'لا تتوفر لدينا الآن مواعيد القطارات لهذه المحطة.', link: 'اطبع ملصقًا لباب محلك', posterTitle: 'قطارات العودة من {station}', leave: 'غادر من هنا قبل', train: 'موعد القطار', night: 'بعد منتصف الليل', code: 'امسح الرمز لترتّب يومك حسب موعد قطارك. مجانًا وبدون حساب.', early: 'تصل إلى المحطة قبل القطار بمدة {min} دقيقة، إذا كانت القيادة {drive} دقيقة. احجز سيارتك مبكرًا.', valid: 'من {from} إلى {to}.', oneDay: 'ليوم {from} فقط.', ticket: 'قد تتغير المواعيد: راجع تذكرتك. قطارات الاتحاد: {phone}.' },
    trainCal: { title: 'تذكير بالقطارات', lede: 'أضف قطارات هذا الأسبوع إلى تقويم هاتفك. يذكّرك قبل وصول كل قطار بمدة {min} دقيقة، حتى لو كان التطبيق مغلقًا.', button: 'أضف قطارات هذا الأسبوع', made: 'تم. افتح الملف لإضافة القطارات. إضافته مرة أخرى تحدّثها.', event: 'يصل قطار {time} (نحو {n} زائر كحد أقصى)', about: 'من قادمون. أعداد الزوار تقديرات عالية. قد تتغير مواعيد القطارات، فراجعها كل أسبوع.', place: 'محطة قطار {station}' },
    numbers: { title: 'الأرقام المباشرة', lede: 'الأعداد الحقيقية من التطبيق، حتى الأصفار. لا شيء هنا من العرض التجريبي.', link: 'شاهد أرقام التطبيق المباشرة', read: 'قُرئت الساعة {time}، {date}', agreed: 'أعمال وافقت كتابيًا على إدراجها', listed: 'أعمال أدرجت نفسها وراجعناها', cafes: 'مقاهٍ لديها لوحة تعمل', taps: 'ضغطات «أنا قادم»', came: 'ضغطات قال المقهى إن أصحابها وصلوا', wait: 'تظهر عندما ينضم {n} مقاهٍ، حتى لا تنكشف أرقام مقهى واحد.', rides: 'أشخاص يطلبون سيارة من قطار قادم', wishes: 'أشياء لم يجدها الزوار (آخر {days} يومًا)', helped: 'أشخاص قالوا إن الخطة ساعدتهم، من أصل {all} أجابوا', note: 'لا نحتفظ بأسماء أو أرقام هواتف أو مواقع. يمكن لأي شخص أن يضغط، فهذه أعداد ضغطات وليست إثباتًا للزيارات.' },
    // ---- ما يمكننا إثباته، في صفحة الأرقام ----
    proof: {
      lede: 'ما يمكننا إثباته، وأين تتحقق منه.', counts: 'الأعداد المباشرة',
      title: 'هل تعود في الوقت لقطارك؟',
      rule: 'نخطط يومًا فيه عدة أماكن للزيارة لكل قطار وصول وقطار عودة في جدولنا. «في الوقت» تعني الوصول إلى المحطة قبل القطار بما لا يقل عن 20 دقيقة. أوقات القيادة تقديرات من الخريطة أضفنا إليها 25%.',
      slower: 'إذا استغرقت كل مشاوير السيارة وقتًا أطول', asPlanned: 'كما في الخطة', longer: 'أطول بنسبة {n}%',
      run: 'جرّب الآن', again: 'جرّب مرة أخرى', working: 'يجري الحساب على هذا الجهاز…', failed: 'لم يُحمّل جدول القطارات. تحقق من الاتصال وحاول مرة أخرى.',
      result: 'في الوقت: {onTime} من أصل {pairs} (قطار وصول مع قطار عودة)',
      people: { title: 'الناس', who: 'جرّب التطبيق ثلاثة أشخاص من خارج فريقنا في مكالمات فيديو. أحدهم استخدم هاتفه، ومع الاثنين الآخرين شاركنا شاشتنا.', changed: 'ما غيّرناه بعد المكالمات',
        list: 'سأل أحدهم كيف يضيف مكانه. صفحة الأعمال تبدأ الآن بزر «أضف نشاطك التجاري مجانًا».',
        windows: 'لم يفهم أحدهم معنى «نوافذ القطارات». ترى الأعمال الآن الزوار والقطارات بدلًا منها.',
        booking: 'سأل اثنان هل يحجز التطبيق القطارات أو السيارات. تقول الصفحة الرئيسية الآن إنه لا يحجز.', read: 'اقرأ ملاحظاتنا من المكالمات (بالإنجليزية)' },
      businesses: { title: 'الأعمال', farm: 'مزرعة لا فاميليا، ليوا', farmIs: 'وافقت كتابيًا على إدراجها. يعرضها التطبيق بعلامة «قريبًا».', farmSee: 'شاهدها في التطبيق', farmRead: 'اقرأ ما كتبته المزرعة (بالإنجليزية)',
        honey: 'عسل الظفرة، السلع', honeyIs: 'متجر مدرج في تطبيقنا. يبيع ويوصّل من موقعه.', honeySee: 'شاهد المتجر في التطبيق' },
      fresh: { title: 'الجديد منذ 19 ديسمبر', honey: 'عسل الظفرة في التطبيق، بصوره وأسعاره وموقعه.', audience: 'يمكن لجمهور كامل أن يركب قطارًا واحدًا: اضغط «املؤوا القطار» في المثال المباشر، ثم يمسح الحضور الرمز.', ready: 'يردّ المقهى على قطار كامل بضغطة واحدة، «أخبرهم أننا جاهزون»، ويراها كل هاتف في ذلك القطار.', owner: 'عندما يوافق صاحب المكان، نجهّز له بأمر واحد شاشة تعمل مثل هذه.' },
    },
    passport: {
      home: 'معك أطفال؟ جرّبوا جواز ليوا', link: 'جواز ليوا', linkWhy: 'للعائلات والصفوف: معلومة وسؤال وختم لكل مكان.', title: 'جواز ليوا', lede: 'اقرأ عن مكان، وأجب عن سؤال واحد، واحصل على ختمه. هل يمكنك جمع كل الأختام؟', count: 'الأختام: {n} من {all}', places: 'صفحات جوازك',
      stamped: 'مختومة', notYet: 'بلا ختم بعد', source: 'مصدر هذه المعلومة:', checked: '(راجعناه في {date})',
      again: 'ليست هذه. انظر مرة أخرى: الإجابة في النص أعلاه.', notThis: 'انظر مرة أخرى', right: 'إجابة صحيحة! هذا ختمك.', stampedOn: 'خُتمت في {date}', next: 'الصفحة التالية', seeFull: 'شاهد جوازك المكتمل',
      fullTitle: 'اكتمل جواز ليوا', fullText: 'قرأت عن كل الأماكن، وأجبت عن كل الأسئلة، وجمعت كل الأختام.', printFull: 'اطبعه أو احفظه',
      classTitle: 'للصف المدرسي', classText: 'كل الأسئلة على ورقة واحدة، لمجموعة بلا هواتف. الإجابات الصحيحة غير مبيّنة فيها.', printClass: 'اطبع ورقة الصف',
      sheetTitle: 'جواز ليوا: أسئلة للصف', sheetHow: 'اقرأ عن كل مكان، ثم ضع علامة على إجابة واحدة.', sheetFoot: 'من «قادمون»، تطبيق مجاني لزوار ليوا بالقطار.',
      private: 'تبقى أختامك على هذا الهاتف. لا نسأل عن اسمك.', game: 'هذه لعبة من «قادمون» وليست جوازًا حقيقيًا. الأماكن المذكورة لا تديرها.', restart: 'ابدأ من جديد', restartSure: 'هل تبدأ من جديد؟ ستُحذف كل أختامك من هذا الهاتف.' },
    sides: { title: 'جرّب كل الأدوار', lede: 'قطار واحد يفيد ستة أنواع من الناس. الزوار والمقاهي والضيوف هنا خياليون.', visitor: 'أنا زائر', visitorTry: 'شاهد يومًا مرتّبًا حسب موعد قطار العودة. افتح «احصل على وسيلة نقل» واطلب سيارة.', cafe: 'لدي مقهى', cafeTry: 'اضغط «أنا قادم» على الهاتف، وشاهد لوحة المقهى تعدّ القادمين.', driver: 'أقود سيارة أجرة', driverTry: 'شاهد كم شخصًا يحتاج إلى سيارة من كل قطار قبل وصوله.', owner: 'لدي محل أو مزرعة', ownerTry: 'شاهد ساعات الازدحام لأسبوعين، وكم قد تساوي لك.', host: 'أستضيف ضيوفًا', hostTry: 'رحلة مدرسية أو إفطار أو حملة تنظيف: اعرف من القادم، وفي أي قطار، وماذا يحتاج.', learn: 'أنا ولي أمر أو معلم', learnTry: 'اقرأ عن مكان، وأجب عن سؤال، واجمع ختمه. أو اطبعه للصف.', demo: 'أو شاهد العرض في دقيقتين', link: 'شاهده كمقهى أو سائق أو صاحب عمل' },
    rideAsk: { title: 'أخبر السائقين أنك تحتاج إلى سيارة', lede: 'سيارات الأجرة تأتي من بعيد. يُظهر هذا للسائقين كم شخصًا يحتاج إلى سيارة من قطار {time} قبل وصوله.', button: 'نحتاج إلى سيارة: {people}', undo: 'تراجع عن الطلب', dropped: 'تغيّرت رحلتك، فسحبنا طلب السيارة. اطلبها من جديد في «احصل على وسيلة نقل».', sent: 'أُرسل. يظهر في صفحة السائقين.', stillThere: 'ما زال السائقون يرون طلبك السابق. سنسحبه عندما تتصل بالإنترنت.', sentDemo: 'هذا عرض تجريبي، فلم يُرسل شيء.', later: 'لا يوجد اتصال. سنسحب الطلب عندما تتصل بالإنترنت وتفتح التطبيق.', refused: 'لم نتمكن من إضافة الطلب. اتصل بسيارة من القائمة أدناه.', notSent: 'لم يُرسل: لا يوجد اتصال. حاول مرة أخرى.', note: 'هذا لا يحجز سيارة، فاتصل بواحدة من القائمة أدناه أيضًا. نرسل فقط اليوم والمحطة والقطار وعدد الأشخاص.',
      boardTitle: 'طلبات الركاب', boardWhy: 'لسائقي سيارات الأجرة المرخّصين: كم شخصًا طلب سيارة، لكل قطار. هذه طلبات وليست حجوزات.', none: 'عندما يطلب الزوار سيارة، يظهر قطارهم هنا.', row: 'قطار {time}، {station}', car: 'سيارة واحدة', carsTwo: 'سيارتان', carsFew: '{n} سيارات', cars: '{n} سيارة', jump: 'هل تقود سيارة أجرة؟ شاهد طلبات الركاب',
      see: 'شاهد ما يراه السائقون', mine: 'مجموعتك محسوبة هنا: {people}' },
    worth: { title: 'كم يساوي ذلك لك؟', lede: 'استخدم أرقامك أنت. نضربها في عدد زوار القطار المتوقع خلال هذين الأسبوعين.', sale: 'متوسط ما يدفعه الزبون لديك (درهم)', ask: 'من كل 100 زائر بالقطار، كم سيأتي إليك؟', share: '{n} من كل 100', customers: 'نحو {n} من الزبائن', wrong: 'خلال أسبوعين. لتراه بالدرهم، اكتب سعرًا من 1 إلى {most}.', typeSale: 'خلال أسبوعين. اكتب متوسط البيع لتراه بالدرهم.', money: 'نحو {n} درهم', from: 'خلال أسبوعين، من نحو {n} من الزبائن', note: 'هذا افتراض وليس وعدًا: أعداد الزوار لدينا تقديرات عالية. ما تكتبه يبقى في هذه الصفحة.' },
    wish: { title: 'لم تجد ما تبحث عنه؟', lede: 'اضغط على ما بحثت عنه قرب المحطة ولم تجده. يرى أصحاب الأعمال والشباب البائعون ما ينقص، ومتى.', private: 'نرسل فقط المحطة وما ضغطت عليه. بلا اسم ولا رقم ولا موقع.', thanks: 'شكرًا. يراه أصحاب الأعمال الآن.', notSent: 'لم يُرسل: لا يوجد اتصال. حاول مرة أخرى.', what: { coffee: 'قهوة أو كرك', meal: 'وجبة كاملة', sweets: 'حلويات أو لقيمات', dates: 'تمر لآخذه معي', drinks: 'ماء بارد أو وجبات خفيفة', gifts: 'هدايا أو حِرَف', toilet: 'دورة مياه', shade: 'ظل للجلوس', charging: 'شحن الهاتف', taxi: 'سيارة أجرة' }, boardTitle: 'ما لم يجده الزوار (آخر {days} يومًا)', boardWhy: 'يضغط الزوار على ما بحثوا عنه قرب المحطة ولم يجدوه. كل سطر شيء يمكنك بيعه، ومتى أرادوه.', none: 'عندما يضغط الزوار، يظهر هنا ما بحثوا عنه.', offline: 'يحتاج هذا إلى اتصال.', mostly: 'غالبًا {hours}', times: '{n} مرة', timesOne: 'مرة واحدة', timesTwo: 'مرتان', timesFew: '{n} مرات', example: 'أرقام للمثال: خيالية' },
    online: { title: 'متاجر محلية توصّل إليك', order: 'اطلب من موقعهم', note: 'تطلب من المتجر وتدفع له مباشرة، لا لقادمون.' },
    infoOnly: { title: 'قريبًا', soon: 'قريبًا', agreed: 'وافقت على الإدراج' },
    sample: { tag: 'مثال: خيالي', why: 'أعمال خيالية لترى كيف يعمل الإعلان.', whyFew: 'أعمال خيالية لترى كيف يعمل الإعلان.', title: 'أمثلة', order: 'هذا مثال، فلا يُرسل شيء. الإعلان الحقيقي يفتح واتساب بهذه الرسالة:' },
    feedback: { title: 'هل ساعدتك هذه الخطة؟', yes: 'نعم', no: 'ليس كثيرًا', words: 'ماذا كان سيجعلها أفضل؟ (اختياري)', private: 'لا تكتب اسمًا أو رقم هاتف. نحفظ فقط التاريخ والمحطة وإجابتك.', send: 'أرسل', thanks: 'شكرًا! وصلتنا إجابتك.', notSent: 'لم تُرسل: لا يوجد اتصال. حاول مرة أخرى.' },
    tripLine: 'الوصول {arrive} · العودة {depart}', tripPlaces: 'الأماكن: {n}', tripPlace: 'مكان واحد',
    endConfirm: 'إنهاء هذه الرحلة؟ ستُحذف خطتك من هذا المتصفح.',
    book: 'احصل على وسيلة نقل', share: 'شارك خطتي', start: 'ابدأ يومي', close: 'إغلاق',
    copied: 'تم النسخ. الصقه أينما تريد.',
    tooLong: 'الوقت لا يكفي.', dropIt: 'احذف {place}',
    closedInPlan: '{place}: مغلق حينها.', unknownInPlan: 'لا نعرف مدة الطريق إلى {place}.',
    nothing: 'الوقت لا يكفي للذهاب بعيدًا.', nothingMore: 'ابقَ قرب المحطة.', changeTrain: 'غيّر قطاري',
    openSite: 'الموقع', goodToKnow: 'معلومات مفيدة', perDay: '{low}–{high} درهمًا في اليوم',

    imComing: 'أنا قادم',
    onlyThis: 'هذا كل ما نرسله:', hereAround: 'الوصول نحو',
    card: { people: 'العدد', trainIn: 'قطار الوصول', trainBack: 'قطار العودة' },
    nothingElse: 'ومعه رمز سري، كي لا يغيّره أو يلغيه إلا هذا الهاتف. لا اسم ولا رقم هاتف.',
    send: 'أرسل', sending: 'جارٍ الإرسال…', onBoard: 'ظهر على لوحتهم', cafeReady: 'هم جاهزون لاستقبالكم', notBooking: 'هذا ليس حجزًا.',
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
      in: 'بعد {time}', now: 'في أي لحظة', ago: 'قبل {time}', came: 'وصلوا',
      theyCame: 'وصلوا', undo: 'تراجع',
      waitTrain: 'القطار يصل {time}. يمكنك تسجيل وصولهم بعد ذلك.',
      expected: 'زوار متوقعون اليوم', expectedOne: 'زائر متوقع اليوم', cameCount: 'وصل {n}',
      empty: 'لا زوار اليوم حتى الآن', emptyMore: 'عندما يضغط أحدهم «أنا قادم»، يظهر هنا.',
      later: 'الأيام القادمة', live: 'متصل', connecting: 'جارٍ الاتصال…',
      lost: 'انقطع الاتصال. قد تكون هذه المعلومات قديمة.', lostSince: 'آخر تحديث {time}.',
      badKey: 'رابط اللوحة لا يعمل. اطلب رابطًا جديدًا من الفريق.',
      sound: 'الصوت', counts: 'تنزيل الأعداد', notSaved: 'لم يُحفظ. حاول مجددًا.',
      clearOld: 'امسح القديم', cleared: 'أُخفيت الصفوف القديمة.',
      emptyNow: 'لا أحد قادم الآن.',
      line: '{people}، الوصول المتوقع {time}، قطار {train}',
      sayNew: 'جديد: {line}', sayChanged: 'تغيّر: {line}', sayGone: 'أُلغي: {line}',
      example: 'مثال: مقهى خيالي',
    },
    stage: { phone: 'هاتف الزائر', cafe: 'شاشة المقهى', again: 'ابدأ من جديد', title: 'قادمون · Qadimoon: مثال مباشر' },
    seeIt: { link: 'شاهده يعمل', linkWhy: 'اضغط «أنا قادم» على هاتف وشاهده يصل إلى شاشة مقهى. المقهى مثال.', day: 'جرّب «أنا قادم» مع مقهى المثال' },
    // دليل المسرح: سطر واحد في كل مرة، ثم ما يراه المقهى
    guide: {
      step: 'الخطوة {n} من 5', plan: 'على الهاتف، اضغط «{button}».', coming: 'عند {place}، اضغط «{button}».', send: 'اضغط «{button}». لا يصل إلى المقهى إلا ما تراه هناك.',
      none: '{place} ليس في هذا اليوم. اضغط «{button}».',
      done: 'المقهى ينتظر الآن {people} من قطار {time}.', told: 'كل من في قطار {time} يرى على هاتفه أن المقهى جاهز.', gone: 'أُلغيت الزيارة. لم يعد المقهى ينتظرهم.', look: 'شاهد شاشة المقهى',
      skip: 'انتقل إلى {time}', in: 'وصل قطار {time}. عندما يدخلون، اضغط «{button}» على اللوحة.',
      came: 'رحّب بهم المقهى، ويظهر ذلك على هاتفهم أيضًا. بلا أسماء ولا حسابات.', back: 'شاهد هاتف الزائر',
    },
    // اليوم ليقرأه السائق
    driver: { title: 'اعرضه على السائق', why: 'يومك بالإنجليزية وبخط كبير.', go: 'من فضلك خذنا إلى:', back: 'العودة إلى محطة {station} قبل {time}', backNow: 'العودة إلى محطة {station} الآن من فضلك', train: 'قطارنا يغادر الساعة {time}.' },
    // «هل ينجح؟» على لوحة المقهى
    score: {
      title: 'هل ينجح هذا؟', lede: 'من الأيام المنتهية على هذه اللوحة. الزيارة الملغاة تُحسب زيارة لم تتم.',
      came: 'ضغطوا «أنا قادم» ووصلوا', onTime: 'وصلوا في حدود 20 دقيقة من موعدهم', of: '{n} من {all}', goal: 'الهدف: {n}% أو أكثر',
      few: 'أقل من {n} ضغطات حتى الآن: لا يكفي للحكم.', good: 'تحقق الهدفان: استمر.', missed: 'لم يتحقق أحد الهدفين: غيّر شيئًا أو توقف.',
    },

    phase: {
      before: 'اقتربت', early: 'كل شيء جاهز', plenty: 'استمتع', ready: 'استعد', leave: 'غادر الآن',
      miss: 'قد يفوتك القطار', returning: 'في الطريق', stay: 'ابقَ قريبًا', gone: 'غادر قطارك',
    },
    arriveIn: 'يصل القطار {time}',
    leavePlace: 'غادر {place} عند {time}', leaveStation: 'غادر المحطة عند {time}', trainAt: 'قطار العودة {time}', gates: 'تُغلق البوابات {time}.',
    days: 'يوم', hours: 'ساعة', minutes: 'دقيقة', seconds: 'ثانية',
    leaveForTrain: 'غادر إلى القطار', arriveHere: 'يصل القطار',
    weLeft: 'غادرنا', notYet: 'ليس بعد', runLate: 'تأخرت +15', callRide: 'اتصل بسيارة الأجرة',
    nextTrain: 'القطار التالي', noNextTrain: 'اسأل عن القطار التالي', callRail: 'اتصل بقطارات الاتحاد',
    endDay: 'أنهِ يومي',
    moved: 'أخّرنا الخطة 15 دقيقة.', redone: 'مواعيد قطار جديدة، فأعددنا خطة جديدة.', cannotMove: '{time} لا يتغير. القطار لا ينتظر.', tookOut: 'حذفنا {place}.',

    example: 'مثال وليس رحلة حقيقية', play: 'شغّل اليوم', pause: 'إيقاف', clock: 'وقت تجريبي',
    loadError: 'لم يكتمل التحميل.', retry: 'حاول مجددًا',


    message: 'السلام عليكم، سنأتي بالقطار إلى {place} يوم {date}. عددنا: {people}، ونصل نحو الساعة {time}. هل يناسبكم ذلك؟',
    counts: { visitors: { one: 'زائر واحد', two: 'زائرين', few: '{n} زوار', many: '{n} زائرًا', exact: '{n} زائر' }, people: { one: 'شخص واحد', two: 'شخصان', few: '{n} أشخاص', many: '{n} شخصًا', exact: '{n} شخص' } },
    noPeople: '0 شخص',
    shareTitle: 'يومنا في {station}', shareArrive: '{time} يصل القطار', sharePlace: '{time} {place}',
    shareLeave: '{time} المغادرة إلى القطار', shareTrain: '{time} قطار العودة', shareSee: 'شاهد يومنا: {link}',

    // --- منبّهات التقويم، والخطة المطبوعة، و«محفوظ للعمل دون إشارة» ---
    alarms: 'منبّهات التقويم', alarmsTitle: 'منبّهات في تقويمك',
    alarmsWhy: 'يستطيع تقويمك أن يذكّرك، حتى لو كان هذا التطبيق مغلقًا.',
    alarmEvent: 'غادر إلى قطار {time}', alarmReady: 'استعد: المغادرة عند {time}', alarmLeave: 'غادر الآن إلى قطار {time}',
    addAlarms: 'أضفها إلى تقويمي', addGoogle: 'أضفها إلى تقويم Google', alarmsNoteGoogle: 'يفتح تقويم Google ورحلتك مكتوبة فيه. اضغط حفظ هناك.', alarmsMade: 'افتح الملف لتضيفه إلى تقويمك.',
    alarmsNote: 'يُصنع الملف على هذا الهاتف، ولا يُرسل شيء. إذا تغيّرت خطتك، أضفها مرة أخرى.',
    printPlan: 'اطبع خطتي', paperTicket: 'اعتمد دائمًا على المواعيد المكتوبة في تذكرتك.',
    notAllSaved: 'لم يُحفظ كل شيء بعد للعمل دون إشارة. افتح التطبيق مرة أخرى عند توفر الإشارة.',
    // --- أُضيف: أي قطار تحجز، لماذا كل محطة، المهرجان وآخر قطار، يوم بقيادة أقل ---
    hmShort: '{h} س {m}',
    festNoFit: 'لا وقت للمهرجان.', festNeeds: 'يحتاج مع الطريق وأي انتظار حتى يفتح إلى نحو {need}. لديك {have}.',
    untilDark: 'يمكنك البقاء حتى {time}، قبل حلول الظلام.', untilClose: 'يمكنك البقاء حتى {time}، موعد الإغلاق.',
    leaveDark: 'غادر {place} قبل {time}، قبل حلول الظلام.', leaveCloses: 'غادر {place} قبل {time}، موعد الإغلاق.',
    dayOn: 'بدأ يومك. هذه هي المواعيد الآن.', dayReady: 'خطتك جاهزة. تبدأ يوم {date} مع قطار {time}.', backToNow: 'عُد إلى الآن',
    undoLate: 'تراجع: لم نتأخر', undone: 'عدنا إلى المواعيد السابقة.',
    cancelLater: 'لا يوجد اتصال. سنلغيها عندما تتصل بالإنترنت.',
    goneIn: 'وصل هذا القطار اليوم بالفعل.', goneOut: 'غادر هذا القطار اليوم بالفعل.',
    doorTrainsTomorrow: 'قطارات الغد', copyIt: 'نسخ',
    notListed: 'لم تُفتح صفحة هذا العمل للزوار بعد. إليك أماكن أخرى للطعام قرب المحطة.',
    whenApproved: 'تُفتح صفحتك ورمز QR للزوار فور الموافقة عليها.',
    noTimetableShort: 'لا جدول بعد',
    noTimetableDay: 'ليس لدينا جدول قطارات لهذا اليوم. هذه أوقاتك أنت: تحقق منها في تذكرتك.',
    overnight: 'قطار عودتك في صباح اليوم التالي. هذه الخطة لا تشمل الليل: رتّب مكانًا تبيت فيه.',
    festTakeHome: 'مع قطار العودة {time} يتسع الوقت له.', festTakePair: 'مع قطاري {arrive} و{depart} يتسع الوقت له.',
    festNoTrain: 'لا يترك أي قطار في هذا اليوم وقتًا له.',
    festUseHome: 'اختر قطار {time}', festUsePair: 'اختر هذين القطارين',
    whyLunch: 'غداء هنا', whyDinner: 'عشاء هنا', whyLocal: 'مشروع محلي', whyDaylight: 'الأفضل في ضوء النهار',
    whyOpen: 'مفتوح حتى {time}', whyOnUntil: 'المهرجان مستمر حتى {date}',
    lastTrainNote: 'مفتوح حتى {close}، لكن آخر قطار عودة {time}.',
    busierLunch: 'الغداء في {place} يعني {time} إضافية بالسيارة.', busierDinner: 'العشاء في {place} يعني {time} إضافية بالسيارة.',
    busierPlaces: 'يوم يشمل {places} يعني {time} إضافية بالسيارة.', busierOrder: 'انتظار أقل يعني {time} إضافية بالسيارة.',
    leanerDay: 'يمكنك توفير {time} من القيادة.',
    taxiMore: 'تكلفة التاكسي أعلى بنحو {cost} درهم.', taxiLess: 'تكلفة التاكسي أقل بنحو {cost} درهم.',
    useBusier: 'غيّر يومي', useLeaner: 'قيادة أقل',
    // ---- demand board and audience mode ----
    owner: {
      ready: 'أخبرهم أننا جاهزون', readySaid: 'يعرفون أننا جاهزون', readyOff: 'تم التراجع.',
      title: 'من القادم اليوم', expected: 'متوقعون', arrived: 'وصلوا', onTime: 'في الموعد',
      groupOne: 'مجموعة واحدة', groupMany: 'المجموعات: {n}', onTimeOf: 'المجموعات: {n} من {of}', onTimeNone: 'لا أحد بعد',
      onTimeRule: 'خلال 20 دقيقة من موعدهم', trainsTitle: 'القطارات التي تصل {station} اليوم',
      train: 'قطار {time}', reachFrom: 'قد يصلون إليك من نحو {time}', reachUnknown: 'لا نعرف مدة الطريق من المحطة.',
      noTaps: 'لا ضغطات بعد', most: 'أغلبهم نحو {time}', next: 'التالي', in: 'وصل', notTimetable: 'ليس في جدولنا',
      notPeople: 'وصول القطار لا يعني قدوم الناس. فقط ضغطات «أنا قادم» تعني أشخاصًا.',
      noTimetable: 'لا يوجد لدينا جدول قطارات لليوم.', demoTaps: '{n} من الجمهور: تجربة لا تُحتسب أبدًا.',
      row: '{train}: {people}، أغلبهم نحو {time}', rowEmpty: '{train}: لا ضغطات بعد',
    },
    biz: {
      how: 'هذه تقديرات وليست أعدادًا فعلية. نحسبها من جدول القطارات ومقاعد كل قطار الـ400 وعدد التذاكر التي باعتها قطارات الاتحاد على شبكتها في شهرها الأول. لا أحد ينشر عدد من ينزلون في ليوا. وتقل الأرقام في الأيام شديدة الحر أو الممطرة.',
      listLink: 'أضف نشاطك التجاري مجانًا', listWhy: 'قائمتك وصورك وواتساب في التطبيق، يراها زوار القطار. بلا حساب.',
      pageTitle: 'لأصحاب الأعمال', kicker: 'لأصحاب الأعمال',
      title: 'متى يأتي الزوار؟',
      lede: 'لأي متجر أو مقهى أو كشك في ليوا. ساعات الازدحام والهدوء للأسبوعين القادمين. هذه تقديرات عالية: تشمل كل ركاب القطار، وقد ينزل بعضهم قبل ليوا.',
      noWeather: 'لا توقعات للطقس الآن، فهذه الأرقام لا تحسب الطقس.',
      about: 'حتى نحو {visitors} بالقطار', range: 'تقديرنا: من {low} إلى {high}',
      noTrains: 'لا قطارات إلى ليوا في هذا اليوم.',
      busiest: 'الأكثر ازدحامًا', quietest: 'الأهدأ', inLiwa: 'نحو {n} في ليوا',
      byHour: 'زوار القطار في ليوا على مدار اليوم',
      trainsIn: 'قطارات الوصول: {times}',
      board: 'شاهد لوحة الزوار (عرض تجريبي)',
      planTitle: 'ماذا تفعل',
      nowTag: 'الآن', share: 'شارك هذا اليوم', print: 'اطبع الأسبوعين', shareBusy: 'الأكثر ازدحامًا {from}–{to}', shareIn: 'قطارات الوصول: {times}', shareHome: 'آخر قطار للعودة: {time}', paperDay: 'اليوم', paperAbout: 'زوار القطار', paperBusy: 'الأكثر ازدحامًا', paperIn: 'قطارات الوصول', paperHome: 'آخر قطار للعودة', paperNote: 'تقديرات من جدول قطارات الاتحاد. الأحدث على track2.technebula.org', arrivals: 'القطارات القادمة', onTrain: 'نحو {n} على متنه',
      do: { open: 'افتح قبل {time}: يصل أول قطار.', staff: 'زِد عدد الموظفين من {from} إلى {to}: نحو {n} من الزوار في ليوا.',
        calm: 'أهدأ {from}–{to}: وقت مناسب لتجديد البضاعة.', last: 'آخر قطار عودة {time}: يغادر الزوار قبله.' },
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
      link: 'استضف مناسبتك', linkWhy: 'رحلة مدرسية أو صباح في المزرعة أو إفطار رمضاني: اعرف من القادم وفي أي قطار.',
      title: 'استضف مناسبتك', lede: 'ليست المقاهي وحدها من ينتظر الناس. أنشئ شاشة وصول مجانية لرحلة مدرسية أو صباح في المزرعة أو إفطار رمضاني أو مباراة أو حملة تنظيف. يخبرك الضيوف كم عددهم، وفي أي قطار، وماذا يحتاجون، وماذا سيحضرون.',
      make: 'استضف مناسبة', list: 'المناسبات القادمة', none: 'لا شيء معلنًا بعد. قد تكون مناسبتك الأولى.', yours: 'أنت تستضيف', going: 'أنت ذاهب إلى',
      seeExample: 'شاهد مثالًا', example: 'مثال: خيالي', exampleWhy: 'مناسبة خيالية وضيوف خياليون. لا يُرسل شيء مما تفعله هنا.',
      sample: { title: 'تنظيف الكثبان', place: 'الموقف أسفل الكثبان', note: 'ساعة من التنظيف، ثم قهوة معًا.', bags: 'أكياس قمامة', gloves: 'أزواج قفازات' },
      kinds: { learn: 'مدرسة أو ورشة', help: 'تطوّع', food: 'وجبة مشتركة', farm: 'زيارة مزرعة', faith: 'إفطار رمضاني أو فعالية في المسجد', sport: 'رياضة', culture: 'ثقافة وحرف', family: 'عرس أو عائلة', other: 'شيء آخر' },
      needs: { lift: 'توصيلة من المحطة', steps: 'طريق بلا درجات', pram: 'مكان لعربة أطفال', arabic: 'مساعدة بالعربية', english: 'مساعدة بالإنجليزية', veg: 'طعام نباتي' },
      statuses: { on: 'في موعدها', full: 'اكتمل العدد', moved: 'تغيّرت', off: 'أُلغيت' },
      form: { title: 'ما المناسبة؟', titleHint: 'صباح في المزرعة للصف الخامس', kind: 'ما نوعها؟', place: 'إلى أين يأتي الناس؟', date: 'في أي يوم؟', begin: 'متى تبدأ؟', station: 'أقرب محطة', noStation: 'بلا قطار، بالسيارة فقط', seats: 'كم شخصًا يتسع المكان؟ (اختياري)', note: 'هل من شيء يجب معرفته؟ (اختياري)', wants: 'ماذا يمكن أن يحضر الضيوف؟ شيء في كل سطر (اختياري)', wantsHint: '20 كرسيًا\n5 دلال قهوة',
        open: 'أظهرها للجميع في «المناسبات القادمة»', openWhy: 'نراجعها أولًا. إن لم تختر هذا فلن يراها إلا من لديه رابطك.', send: 'أنشئ شاشة الوصول', private: 'لا تكتب اسم أحد أو رقم هاتفه. لا حساب لدينا، ونحذف كل شيء بعد أسبوع من موعد المناسبة.' },
      wrong: { title: 'اكتب اسمًا لا يزيد على 60 حرفًا.', place: 'اكتب المكان بما لا يزيد على 80 حرفًا.', note: 'اجعل الملاحظة أقل من 160 حرفًا.', link: 'لا تكتب عناوين مواقع.', kind: 'اختر النوع.', date: 'اختر يومًا خلال الأشهر الأربعة القادمة.', begin: 'اختر وقت البداية.', seats: 'اكتب عددًا صحيحًا لا يزيد على 5000.', wants: '8 أشياء على الأكثر، شيء في كل سطر، ولا يزيد كل منها على 40 حرفًا.' },
      problem: { offline: 'لا يوجد اتصال. لم يُرسل شيء. حاول مرة أخرى.', refused: 'لم يتم ذلك. راجع ما كتبته.', key: 'هذا ليس رابط المضيف.', gone: 'لم تعد هذه المناسبة هنا.', full: 'لا يوجد مكان لهذا العدد الآن، أو توقف استقبال الردود.', busy: 'طلبات كثيرة في وقت واحد. حاول بعد دقيقة.' },
      coming: 'القادمون: {people}', of: 'يتسع المكان لعدد {n}', starts: 'تبدأ {time}', where: 'المكان', free: 'لا يذكر شيئًا عن هويتك.',
      ask: { title: 'هل أنتم قادمون؟', people: 'كم عددكم؟', fewer: 'أقل بواحد', more: 'أكثر بواحد', how: 'كيف ستأتون؟', train: 'بقطار {time}', road: 'بالسيارة', needs: 'هل تحتاجون إلى شيء؟ (اختياري)', needsWhy: 'يرى المضيف المجموع فقط، ولا يرى من طلب. الطلب ليس وعدًا بتوفره.', bring: 'هل يمكنكم إحضار شيء؟ (اختياري)', left: 'المتبقي {n}', done: 'اكتمل', send: 'نحن قادمون', change: 'احفظ التغيير', cancel: 'لن نستطيع الحضور', note: 'بلا اسم ولا رقم هاتف. هذه ليست تذكرة.' },
      sent: 'المضيف يعرف أنكم قادمون', sentAs: '{people}، {how}', changeIt: 'غيّر إجابتي', cancelled: 'المضيف يعرف أنكم لن تأتوا.', calendar: 'أضف إلى تقويمي', plan: 'خطّط لبقية اليوم', share: 'شارك',
      host: { title: 'شاشة الوصول الخاصة بك', people: 'عدد القادمين', here: 'وصل {n}', none: 'لا ردود بعد. شارك الرابط وستظهر الردود هنا وحدها.', trainRow: 'من قطار {time}', roadRow: 'بالسيارة', group: 'مجموعة من {n}', came: 'اضغط عند وصولهم', undo: 'وصلوا. اضغط للتراجع', needs: 'ماذا يحتاجون', groups: 'المجموعات: {n}', group1: 'مجموعة واحدة', bring: 'ماذا سيحضرون', brought: '{n} من {of}', news: 'أخبر كل القادمين', say: 'سطر قصير (اختياري)', tell: 'أرسل إلى الجميع', told: 'يراه الجميع الآن.',
        invite: 'ادعُ الناس', scan: 'امسح الرمز لتقول إنك قادم', copy: 'انسخ رابط الضيوف', print: 'اطبع الملصق', guest: 'شاهدها كضيف', keep: 'احتفظ بعنوان هذه الصفحة', keepWhy: 'هو مفتاحك الوحيد لهذه الشاشة. لا تشاركه مع الضيوف.', keepCopy: 'انسخ رابط المضيف', listed: 'تظهر الآن في «المناسبات القادمة».', waiting: 'نراجعها قبل أن تظهر في «المناسبات القادمة».', remove: 'احذف هذه المناسبة', removeSure: 'هل تحذفها مع كل الردود؟ لا يمكن التراجع عن ذلك.', lost: 'لا يوجد اتصال. هذه آخر الردود التي وصلتنا.' },
    },
    // جمهور كامل في قطار واحد
    hall: {
      open: 'املؤوا القطار', title: 'اركبوا قطار {time}', scan: 'امسح الرمز للركوب', on: 'في القطار', first: 'القطار فارغ. من الأول؟', go: 'أطلق القطار',
      knows: 'الآن يعرف المقهى', off: 'من قطار {time}', around: 'يصلون نحو {time}. هذا عدد الفناجين المطلوبة.',
      answered: 'القهوة جاهزة', look: 'ضغطة واحدة من المقهى. انظر إلى هاتفك.', board: 'شاهد شاشة المقهى',
      fresh: 'رمز جديد', lost: 'لا يوجد اتصال الآن. تواصل هذه الشاشة المحاولة.', note: 'مقهى للتجربة. لا تُحتسب هذه الضغطات أبدًا في نتائجنا.',
    },
    join: {
      onTrain: 'أنت في القطار', soFar: 'في القطار الآن: {people}. شاهد الشاشة الكبيرة.', left: 'انطلق القطار. المقهى يعرف أنك قادم.', ready: 'ردّ المقهى على كل من في قطارك.',
      title: 'أنا قادم', ask: 'قادم بالقطار التالي؟', train: 'قطار {time} يصل {station}', here: 'ستصل نحو',
      howMany: 'كم عددكم؟', send: 'أنا قادم',
      note: 'ضغطة تجريبية: تظهر على لوحتهم ولا تُحتسب أبدًا في نتائجنا. بلا اسم وبلا رقم هاتف.',
      noTrain: 'لا قطارات أخرى تصل {station} اليوم.', closed: 'توقف رمز QR هذا عن العمل. اطلب رمزًا جديدًا.',
      busy: 'عدد كبير في الوقت نفسه. انتظر قليلًا ثم حاول مجددًا.',
      gone: 'انتهت صلاحية هذا الرمز. امسح رمز QR مرة أخرى.',
      nobody: 'لا توجد لوحة مفتوحة في هذا المتصفح. افتح لوحة المثال أولًا على هذا الجهاز.',
      badLink: 'هذا الرابط غير مكتمل. امسح رمز QR مرة أخرى.',
    },

    // ---- إعادة التسمية والصفحة الرئيسية ----
    home: 'الرئيسية', back: 'رجوع', brandMeans: 'تعني «إنهم في الطريق»',
    tagline: 'القطار يخبر ليوا بمن هو قادم.',
    doorsTitle: 'من أنت؟',
    doorVisit: 'أنا زائر بالقطار', doorVisitWhy: 'خطّط لساعاتك في ليوا.',
    homeNote: 'مجاني. يرتّب يومك حسب موعد القطار الذي حجزته. لا يبيع التذاكر ولا يحجز سيارات الأجرة.',
    doorOwner: 'لديّ مقهى أو محل في ليوا', doorOwnerWhy: 'اعرف متى يأتي الزوار، وكم عددهم.',
    foodLink: 'الطعام قرب المحطة', foodLinkWhy: 'القوائم والصور والاتجاهات',
    askLink: 'اسأل عن ليوا', askLinkWhy: 'إجابات عن القطارات والأماكن والطعام',
    doorGaps: 'أين يبيع كشك صغير؟', doorGapsWhy: 'ساعات لا يجد فيها الزوار شيئًا مفتوحًا.',
    localOwned: 'مشروع محلي', localCount: 'مشاريع محلية في يومك: {n}', localNone: 'لا نصف مكانًا بأنه محلي إلا إذا قال ذلك بنفسه.',
    boardCount: 'أماكن في يومك ترى أنك قادم: {n}',
    comingWhy: 'يرون العدد والقطار. بلا أسماء.',
    // ---- Gap map (gaps.html) ----
    gaps: {
      pageTitle: 'خريطة الفجوات', kicker: 'خريطة الفجوات', more: 'ساعة بساعة، وكيف حسبناها', details: 'القطارات والأيام وما لا نعرفه',
      title: 'أين يبيع كشك صغير؟',
      lede: 'ساعات يكون فيها لزوار القطار وقت في ليوا، ولا شيء قريب مفتوح.',
      honest: 'نحن نعدّ نوافذ القطار، لا الأشخاص. نافذة القطار الواحدة = يوم واحد يستطيع فيه الزائر أن يصل بقطار ويعود بآخر. لا أحد ينشر عدد من ينزلون في ليوا.',
      ceiling: 'يتسع كل قطار لـ400 راكب كحد أقصى (قطارات الاتحاد). هذا حد أقصى، وليس عددًا.',
      working: 'جارٍ الحساب…', failed: 'تعذّر تحميل بياناتنا. افتح هذه الصفحة مرة واحدة مع وجود اتصال.',
      topTitle: 'الساعات الميتة', topNote: '',
      fewRows: 'تُظهر بياناتنا {n} ساعات ميتة منفصلة فقط. لا نقسم الفجوة الواحدة لنزيد العدد.',
      todoTitle: 'لا شيء لفعله', todoNote: 'ليست جزءًا من سؤالنا للأهالي، فهو عن الأكل والشرب والمتاجر فقط.',
      need: { food: 'أكل وشرب', shop: 'متاجر', do: 'شيء لفعله', nothing: 'لا شيء إطلاقًا' },
      missing: 'غير متوفر',
      near: 'قرب {places}', station: 'محطة {name}',
      fits: 'تناسب', windows: 'نافذة قطار',
      trains: 'القطارات', trainLine: 'الوصول {arrive}، والعودة {homes}',
      days: 'الأيام', dayRange: '{n} يومًا، من {first} إلى {last}',
      sunThuDays: 'من الأحد إلى الخميس: {n}', friSatDays: 'الجمعة والسبت: {n}', allSunThu: 'كلها من الأحد إلى الخميس', allFriSat: 'كلها في الجمعة والسبت',
      busiest: 'الأكثر ازدحامًا', busiestAt: '{time}: {n} نافذة قطار',
      also: 'أيضًا، لا يتوفر {what} قرب {area}: {hours}، {n} نافذة قطار في {days} يومًا',
      unknown: 'ما لا نعرفه',
      noPeople: 'عدد الأشخاص: لا تُنشر أعداد الركاب.',
      drives: 'مدة القيادة تقديرية: مسار الخريطة مع زيادة 25%.',
      nearest: 'أقرب مكان مفتوح: {place}، {n} دقيقة بالسيارة في كل اتجاه.',
      noneOpen: 'لا يوجد مكان مماثل مفتوح لهؤلاء الزوار.',
      depends: 'ساعات غير مؤكدة: قد يكون {places} مفتوحًا طوال الوقت.',
      smaller: 'قد تكون أصغر: {places} (غير مؤكد).',
      heatTitle: 'ساعة بساعة',
      heatNote: 'كل مربع نصف ساعة. كلما كان أغمق، زاد عدد نوافذ القطار التي يكون فيها زائر هنا ولا شيء من هذا النوع مفتوح قريبًا.',
      legendDead: 'قد يكون الزوار هنا، ولا شيء مفتوح', legendUnsure: 'لا شيء مؤكد أنه مفتوح؛ قد يكون مكان ساعاته غير مؤكدة مفتوحًا', legendServed: 'قد يكون الزوار هنا، وهناك شيء مفتوح', legendNone: 'لا يمكن لزائر القطار أن يكون هنا',
      stripRuns: 'لا شيء مفتوح {runs}', stripRun: '{hours} (أكثر نصف ساعة ازدحامًا: {n} نافذة قطار)', stripNone: 'هناك دائمًا شيء مفتوح أثناء وجود الزوار',
      stripUnsure: 'المخطط: غير مؤكد، قد يكون {places} مفتوحًا حينها.',
      sameDays: 'الساعات الميتة نفسها من الأحد إلى الخميس وفي الجمعة والسبت في بياناتنا، لذلك لا يوجد فلتر للأيام.',
      dayFilter: 'الأيام', all: 'كل الأيام', sunThu: 'الأحد–الخميس', friSat: 'الجمعة–السبت',
      how5: 'لم يكتب أحد هذه الأرقام يدويًا: الصفحة تحسبها من ملفات بياناتنا، بالطريقة نفسها التي يعمل بها المخطِّط.',
      evidence: 'كل الفجوات، مع الطريقة وحدودها', print: 'اطبع',
      // ما يمكن أن يفعله شاب من المنطقة: فكرة بسيطة، وما يتحقق منه، ومن يكلّم. بلا أسماء تصاريح أو رسوم.
      doTitle: 'ماذا يمكنك أن تفعل',
      do: {
        food: 'كشك أو عربة طعام هنا في هذه الساعات يناسب هذه القطارات.',
        shop: 'كشك صغير يبيع للزوار هنا في هذه الساعات يناسب هذه القطارات.',
        do: 'نشاط للزوار هنا في هذه الساعات يناسب هذه القطارات.',
        nothing: 'أي شيء مفتوح هنا في هذه الساعات تقريبًا يناسب هذه القطارات: أكل أو شرب أو كشك صغير.',
      },
      checkFirst: 'تحقق أولًا: قد يكون {places} مفتوحًا حينها.',
      checkLook: 'أولًا: اذهب في هذه الساعات وتأكد أنه لم يُفتح شيء.',
      talkTo: 'تحدث مع: منظمي المهرجان أو البلدية بشأن التصريح.',
    },
    // ---- إصلاحات الشكل ----
    todayWord: 'اليوم',
    // ---- حالة المكان: مفتوح أو مزدحم أو مغلق اليوم ----
    ownerSays: {
      title: 'أخبر الزوار عن اليوم', open: 'مفتوح', busy: 'مزدحم', closed: 'مغلق اليوم',
      noteLabel: 'سطر قصير للزوار (اختياري)', notePlaceholder: 'رطب طازج اليوم', save: 'احفظ السطر',
      left: 'بقي {n} حرفًا', none: 'لا يرى الزوار منك شيئًا اليوم.', now: 'يرى الزوار: {status}، منذ {time}.',
      saved: 'تم الحفظ. يرى من يخطط لزيارة اليوم: {status}.', pickFirst: 'اختر أولًا: مفتوح أو مزدحم أو مغلق اليوم.',
      failed: 'لم يُحفظ. تحقق من الاتصال وحاول مرة أخرى.',
      intro: 'لا يراه إلا من يخطط لزيارة اليوم. يُمسح في الرابعة صباحًا. بلا أسماء ولا أرقام.',
      isClosed: '{place} يقول إنه مغلق اليوم', isBusy: '{place} يقول إنه مزدحم الآن', isOpen: '{place} يقول إنه مفتوح',
      saidAt: 'قالها الساعة {time}', remove: 'احذفه من يومي', removed: 'حُذف {place} من يومك.',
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
    dayLater: 'اختر قطاريك أولًا.',
    // ---- طعام باقٍ اليوم (js/left.js) ----
    left: {
      title: 'طعام باقٍ اليوم', lede: 'ما زال هذا متوفرًا لدى مطاعم ومحلات محلية قبل أن تغلق.', free: 'مجانًا', each: '{price} للحصة', until: 'حتى {time}',
      portions: { one: 'حصة واحدة', two: 'حصتان', few: '{n} حصص', many: '{n} حصة' },
      hello: 'مرحبًا {name}! رأيت في قادمون أن لديكم اليوم {what}. هل بقي منه شيء؟',
      ownLede: 'أخبر الزوار بما بقي لديك قبل أن تغلق. يختفي وحده في الوقت الذي تحدده.',
      what: 'ما الذي بقي؟', n: 'عدد الحصص', price: 'سعر الحصة (درهم)', untilLabel: 'حتى الساعة', send: 'اعرضه للزوار',
      more: 'زد حصة', less: 'أنقص حصة', allGone: 'نفدت الكمية، احذفه', gone: 'أُزيل.',
      waiting: 'تم الحفظ. سيراه الزوار بعد أن نراجع إعلانك.',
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
  if (/^(600|800)/.test(d)) return `${d.slice(0, 3)} ${d.slice(3)}`;
  if (/^0[2-9]\d{7}$/.test(d)) return `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}`;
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

// "For the 00:55 train on Sun 20 Dec, leave by": the date too, when the train home is after midnight.
export function leaveByText(trip, timeText) {
  if (trip.depart < DAY) return t('leaveBy', { time: timeText });
  return t('leaveByOn', { time: timeText, date: dateText(addDays(trip.date, Math.floor(trip.depart / DAY))) });
}

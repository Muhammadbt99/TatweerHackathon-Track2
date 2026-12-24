// The story of the demo, one scene at a time. Each scene says:
//   focus    which frame to light up: 'phone', 'side' (the business screen), or 'close' (the last card)
//   side     which business screen shows: 'board' (the cafe's screen) or 'biz' (the page for businesses)
//   steps    what happens, in order:
//              { press }  a button from the SAFE list in runner.js (only: and only if this is on the page;
//                         after: and not before this is on the page; took: what shows the press worked,
//                         and retry: how many times to press again if it does not come)
//              { show }   scroll something into view (to the middle, or block: 'start')
//              { point }  put a ring of light around something
//              { until }  wait until something is on the page (up to `ms`)
//              { wait }   milliseconds
//            look: true marks a step that is only there to be watched. When the demo jumps
//            (Back, or a fresh start), it replays earlier scenes quickly and leaves those out.
//   read     values the caption reads off the screen: { frame, selector, kind, from?, settle?, when? }
//            kind is how it must look (see readValue in runner.js); from: 'value' reads an input;
//            settle: true waits until it is there and is not 0; when: read only if this is on the page;
//            keep: true uses the value read in an earlier scene.
//   pip      true: the phone stays in view, small, beside the cafe's screen (it is the one sending)
//   sound    played once the scene is ready (only after somebody has tapped: js/sound.js)
//   caption  the id of its words in captions.js. It shows as the scene starts, without its numbers,
//            and they are filled in once read.
//   hold     how long the scene stays once its steps are done, in milliseconds
const LEAVE = 'body[data-phase="leave"]'; // the phone says "Leave now"

export const SCENES = [
  {
    id: 'home', focus: 'phone', side: 'board', caption: 'home', sound: 'chime', hold: 6500,
    steps: [],
  },
  {
    id: 'train', focus: 'phone', side: 'board', caption: 'train', hold: 7500,
    steps: [{ press: 'openTrain' }, { wait: 900 }, { show: '#main .times', look: true }],
    read: {
      arrive: { frame: 'phone', selector: '#time-arrive', from: 'value', kind: 'time' },
      depart: { frame: 'phone', selector: '#time-depart', from: 'value', kind: 'time' },
    },
  },
  {
    id: 'day', focus: 'phone', side: 'board', caption: 'day', hold: 7500,
    steps: [{ press: 'planDay' }, { wait: 1400 }],
    read: {
      leaveBy: { frame: 'phone', selector: '#skyline .sky-huge', kind: 'time' },
      depart: { frame: 'phone', selector: '#skyline .sky-small', kind: 'timeIn' },
      local: { frame: 'phone', selector: '#main .helps p span', kind: 'number' },
    },
  },
  {
    // what the day costs: the train there and back, taxis and tickets, at published prices
    id: 'cost', focus: 'phone', side: 'board', caption: 'cost', hold: 7000,
    steps: [{ press: 'openCost' }, { wait: 400 }, { show: '#main details.cost', look: true }],
    read: {
      cost: { frame: 'phone', selector: '#main details.cost summary strong', kind: 'number' },
      people: { frame: 'phone', selector: '#main details.cost summary', kind: 'number' }, // "Cost of the day, 4 people" → 4
    },
  },
  {
    // the nearest pharmacies, clinics, mosques and fuel, each with a map link
    id: 'near', focus: 'phone', side: 'board', caption: 'near', hold: 7000,
    steps: [{ show: '#main .essentials-link', look: true }, { wait: 600, look: true }, { press: 'openNear' }, { wait: 500 }],
  },
  {
    id: 'coming', focus: 'phone', side: 'board', caption: 'coming', hold: 7000,
    steps: [{ press: 'closeNear', only: '#sheet[open] .essentials-note' }, { wait: 300 }, { show: '#main .invite', look: true }, { wait: 1200 }, { press: 'imComing' }, { wait: 700 }],
    read: {
      people: { frame: 'phone', selector: '#sheet .card dd', kind: 'text' },
      expected: { frame: 'phone', selector: '#sheet .card .card-when .sr', kind: 'time' },
    },
  },
  {
    id: 'board', focus: 'side', side: 'board', pip: true, sound: 'ding', caption: 'board', hold: 7500,
    // a language switch closes the phone's sheet, so open it again first if it is closed
    steps: [{ press: 'imComing', only: '#sheet:not([open])' }, { wait: 500 }, { press: 'sendDemo' }, { wait: 1200 }, { show: '#owner-sum .trains', frame: 'board' }],
    read: {
      expectedToday: { frame: 'board', selector: '#owner-more .totals .stat:first-child dd strong', kind: 'number', settle: true },
    },
  },
  {
    id: 'arrivals', focus: 'side', side: 'board', caption: 'arrivals', hold: 7500,
    // the arrivals sit below the totals: bring them into the frame, then point (once the scroll ends)
    steps: [{ show: '#lines .line:not(.blank)', frame: 'board', look: true },
      { point: '#lines .line:not(.blank) .cell.train', frame: 'board', look: true }],
    read: {
      // the numbers on the screen. The flip digits hold extra faces, so people and time come from the row's plain
      // sentence ("4 people, expected 15:55, 15:30 train"): the same numbers, said once.
      people: { frame: 'board', selector: '#lines .line:not(.blank) > p.sr', kind: 'number', settle: true },
      at: { frame: 'board', selector: '#lines .line:not(.blank) > p.sr', kind: 'timeIn', settle: true },
      train: { frame: 'board', selector: '#lines .line:not(.blank) .cell.train', kind: 'timeIn' },
    },
  },
  {
    // The demo's pretend clock runs the day on, until the phone says "Leave now", then stops there.
    // Now draws its clock's play button with the screen, so: press it only once Now has counted
    // (data-phase), check the clock really started (the button turns to pause), else press again.
    id: 'now', focus: 'phone', side: 'board', caption: 'now', hold: 7500,
    steps: [{ press: 'startDay' }, { wait: 1200 },
      { press: 'playDay', after: 'body[data-phase]', took: '#main .demo-play use[href="#i-pause"], body[data-phase="leave"]', retry: 1, look: true },
      { until: 'body[data-phase="leave"]', ms: 20000, look: true },
      { press: 'playDay', only: 'body[data-phase="leave"]', look: true }],
    read: {
      phase: { frame: 'phone', selector: '#main .now-words h1', kind: 'text', when: LEAVE },
      // the next move: "Leave the station at 15:45", to the next place on the list
      moveAt: { frame: 'phone', selector: '#main .now-words p', kind: 'timeIn', when: LEAVE },
      place: { frame: 'phone', selector: '#main .now .rows li.key > span:last-child', kind: 'text', when: LEAVE },
      leaveBy: { frame: 'phone', keep: true }, // read on My day
    },
  },
  {
    // if something goes wrong: the UAE's emergency numbers, and what to do if they miss the train home
    id: 'help', focus: 'phone', side: 'board', caption: 'help', hold: 7500,
    steps: [{ press: 'openMiss' }, { wait: 400 }, { show: '#main .miss-card', block: 'start', look: true }],
    read: {
      depart: { frame: 'phone', keep: true }, // read on My day
    },
  },
  {
    // food near the station: menus with prices and a WhatsApp order. The businesses are made up and say so.
    id: 'food', focus: 'phone', side: 'board', caption: 'food', hold: 7500,
    steps: [{ show: '#main a.food-link', look: true }, { press: 'openFood' }, { until: '#examples .food-card', ms: 6000 },
      { press: 'openExampleMenu' }, { wait: 400 }, { press: 'addExample' }, { wait: 200 }, { press: 'addExample' }, { wait: 300 },
      { show: '#examples .food-card:first-child .basket', look: true }],
    read: {
      name: { frame: 'phone', selector: '#examples .food-card:first-child h2', kind: 'text', settle: true },
    },
  },
  {
    id: 'business', focus: 'side', side: 'biz', caption: 'business', hold: 7500,
    steps: [{ wait: 400 }, { show: '#day', frame: 'biz', block: 'start' }],
    read: {
      about: { frame: 'biz', selector: '.biz-day .biz-big', kind: 'text', settle: true },
      open: { frame: 'biz', selector: '.biz-plan .open', kind: 'timeIn', settle: true },
    },
  },
  {
    // any shop or cafe can put itself in the app, free: the first thing on the page for businesses
    id: 'listing', focus: 'side', side: 'biz', caption: 'listing', hold: 7000,
    steps: [{ show: '#list', frame: 'biz', look: true }, { point: '#list', frame: 'biz', look: true }],
  },
  {
    id: 'close', focus: 'close', side: 'biz', caption: 'close', hold: 10000, fresh: 'phone', // the app as it opens, beside the last card
    steps: [],
  },
];

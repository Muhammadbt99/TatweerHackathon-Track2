// The story of the demo, one scene at a time. Each scene says:
//   focus    which frame to light up: 'phone', 'side' (the business screen), or 'close' (the last card)
//   side     which business screen shows: 'board' (the cafe's screen) or 'gaps' (the gap map)
//   steps    what happens, in order:
//              { press }  a button from the SAFE list in runner.js (only: and only if this is on the page)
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
//   caption  the id of its words in captions.js. early: true shows it before the steps, not after.
//   hold     how long the scene stays once its steps are done, in milliseconds
export const SCENES = [
  {
    id: 'home', focus: 'phone', side: 'board', caption: 'home', hold: 7500,
    steps: [],
  },
  {
    id: 'train', focus: 'phone', side: 'board', caption: 'train', hold: 8500,
    steps: [{ press: 'openTrain' }, { wait: 900 }, { press: 'openPairs' }, { wait: 300 }, { show: '#main details.pairs', look: true }],
    read: {
      arrive: { frame: 'phone', selector: '#time-arrive', from: 'value', kind: 'time' },
      depart: { frame: 'phone', selector: '#time-depart', from: 'value', kind: 'time' },
    },
  },
  {
    id: 'day', focus: 'phone', side: 'board', caption: 'day', hold: 8500,
    steps: [{ press: 'planDay' }, { wait: 1400 }],
    read: {
      leaveBy: { frame: 'phone', selector: '#skyline .sky-huge', kind: 'time' },
      depart: { frame: 'phone', selector: '#skyline .sky-small', kind: 'timeIn' },
      local: { frame: 'phone', selector: '#main .helps p span', kind: 'number' },
    },
  },
  {
    id: 'coming', focus: 'phone', side: 'board', caption: 'coming', hold: 7500,
    steps: [{ show: '#main .invite', look: true }, { wait: 1200 }, { press: 'imComing' }, { wait: 700 }],
    read: {
      people: { frame: 'phone', selector: '#sheet .card dd', kind: 'text' },
      expected: { frame: 'phone', selector: '#sheet .card .card-when .sr', kind: 'time' },
    },
  },
  {
    id: 'board', focus: 'side', side: 'board', caption: 'board', hold: 7500,
    // a language switch closes the phone's sheet, so open it again first if it is closed
    steps: [{ press: 'imComing', only: '#sheet:not([open])' }, { wait: 500 }, { press: 'sendDemo' }, { wait: 1200 }],
    read: {
      expectedToday: { frame: 'board', selector: '#owner-sum .totals .stat:first-child dd strong', kind: 'number', settle: true },
    },
  },
  {
    id: 'arrivals', focus: 'side', side: 'board', caption: 'arrivals', hold: 7500,
    steps: [{ point: '#lines .line:not(.blank) .cell.train', frame: 'board', look: true }],
    read: {
      line: { frame: 'board', selector: '#lines .line:not(.blank) > p.sr', kind: 'text', settle: true },
    },
  },
  {
    // The demo's pretend clock runs the day on, until the phone says "Leave now", then stops there.
    id: 'now', focus: 'phone', side: 'board', caption: 'now', early: true, hold: 6500,
    steps: [{ press: 'startDay' }, { wait: 1200 },
      { press: 'playDay', look: true }, { until: 'body[data-phase="leave"]', ms: 20000, look: true },
      { press: 'playDay', only: 'body[data-phase="leave"]', look: true }],
    read: {
      phase: { frame: 'phone', selector: '#main .now-words h1', kind: 'text', when: 'body[data-phase="leave"]' },
      leaveBy: { frame: 'phone', keep: true }, // read on My day
    },
  },
  {
    id: 'gaps', focus: 'side', side: 'gaps', caption: 'gaps', hold: 9000,
    steps: [{ wait: 400 }, { show: '#top-title', frame: 'gaps', block: 'start' }],
    read: {
      town: { frame: 'gaps', selector: '#cards .card h3', kind: 'text', settle: true },
      hours: { frame: 'gaps', selector: '#cards .card .card-hours', kind: 'hours', settle: true },
      windows: { frame: 'gaps', selector: '#cards .card .card-fits strong', kind: 'count', settle: true },
      need: { frame: 'gaps', selector: '#cards .card .card-need > span:last-child', kind: 'text' },
    },
  },
  {
    id: 'close', focus: 'close', side: 'gaps', caption: 'close', hold: 12000,
    steps: [],
  },
];

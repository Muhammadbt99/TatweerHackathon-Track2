// The story of the demo, one scene at a time. Each scene says:
//   focus    which frame to light up: 'phone', 'side' (the business screen), or 'close' (the last card)
//   side     which business screen shows: 'board' (the cafe's screen) or 'gaps' (the gap map)
//   steps    what happens, in order: { press } a button from the SAFE list in runner.js,
//            { show } scroll something into view (to the middle, or block: 'start'),
//            { point } put a ring of light around something, { wait } milliseconds
//   read     numbers the caption reads off the screen: { frame, selector, kind, from? }
//            kind is how it must look (see readValue in runner.js); from: 'value' reads an input.
//            settle: true waits until it is there and is not 0.
//   caption  the id of its words in captions.js
//   hold     how long the scene stays, in milliseconds, counted from its start
export const SCENES = [
  {
    id: 'home', focus: 'phone', side: 'board', caption: 'home', hold: 8500,
    steps: [],
  },
  {
    id: 'train', focus: 'phone', side: 'board', caption: 'train', hold: 10500,
    steps: [{ press: 'openTrain' }, { wait: 900 }, { press: 'openPairs' }, { wait: 300 }, { show: '#main details.pairs' }],
    read: {
      arrive: { frame: 'phone', selector: '#time-arrive', from: 'value', kind: 'time' },
      depart: { frame: 'phone', selector: '#time-depart', from: 'value', kind: 'time' },
    },
  },
  {
    id: 'day', focus: 'phone', side: 'board', caption: 'day', hold: 10500,
    steps: [{ press: 'planDay' }, { wait: 1600 }, { show: '#main .helps' }],
    read: {
      leaveBy: { frame: 'phone', selector: '#skyline .sky-huge', kind: 'time' },
      depart: { frame: 'phone', selector: '#skyline .sky-small', kind: 'timeIn' },
      local: { frame: 'phone', selector: '#main .helps p span', kind: 'number' },
    },
  },
  {
    id: 'coming', focus: 'phone', side: 'board', caption: 'coming', hold: 9500,
    steps: [{ show: '#main .invite' }, { wait: 1300 }, { press: 'imComing' }, { wait: 700 }],
    read: {
      people: { frame: 'phone', selector: '#sheet .card dd', kind: 'text' },
      expected: { frame: 'phone', selector: '#sheet .card .card-when .sr', kind: 'time' },
    },
  },
  {
    id: 'board', focus: 'side', side: 'board', caption: 'board', hold: 9500,
    steps: [{ wait: 500 }, { press: 'sendDemo' }, { wait: 1200 }],
    read: {
      expectedToday: { frame: 'board', selector: '#today .today-big strong', kind: 'count', settle: true },
    },
  },
  {
    id: 'arrivals', focus: 'side', side: 'board', caption: 'arrivals', hold: 9500,
    steps: [{ point: '#lines .line:not(.blank) .cell.train', frame: 'board' }],
    read: {
      line: { frame: 'board', selector: '#lines .line:not(.blank) > p.sr', kind: 'text', settle: true },
    },
  },
  {
    id: 'now', focus: 'phone', side: 'board', caption: 'now', hold: 9500,
    steps: [{ press: 'startDay' }, { wait: 900 }],
    read: {
      leaveBy: { frame: 'phone', keep: true }, // read on My day; Now shows the same time as a countdown
    },
  },
  {
    id: 'gaps', focus: 'side', side: 'gaps', caption: 'gaps', hold: 11000,
    steps: [{ wait: 400 }, { show: '#top-title', frame: 'gaps', block: 'start' }],
    read: {
      town: { frame: 'gaps', selector: '#cards .card h3', kind: 'text', settle: true },
      hours: { frame: 'gaps', selector: '#cards .card .card-hours', kind: 'hours', settle: true },
      windows: { frame: 'gaps', selector: '#cards .card .card-fits strong', kind: 'count', settle: true },
      need: { frame: 'gaps', selector: '#cards .card .card-need > span:last-child', kind: 'text' },
    },
  },
  {
    id: 'close', focus: 'close', side: 'gaps', caption: 'close', hold: 14000,
    steps: [],
  },
];

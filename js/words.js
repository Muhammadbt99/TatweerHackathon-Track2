// Every word in the app, in both languages, in one place.
// The Arabic is a DRAFT: a fluent speaker should read it before real people use it.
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
    people: 'people', fewer: 'One fewer', more: 'One more',
    arrives: 'My train arrives', leaves: 'My train home leaves',
    nextDay: 'next day',
    noTimes: 'We have no timetable for this day. Check your ticket.', moreTrains: 'More trains stop here. Type the times on your ticket.',
    planIt: 'Plan my day',
    badTime: 'Type it like 13:50',
    needBoth: 'Type both times first',

    // My day
    leaveBy: 'For the {time} train, leave by',
    spare: '{time} to spare', noSpare: 'No time to spare',
    taxis: 'Taxis about Dh {cost}', taxisMany: '{cars} taxis, about Dh {cost}', estimate: 'our estimate', taxiThere: 'Taxi there: about Dh {cost}',
    trainArrives: 'You arrive', drive: 'About {n} min drive',
    until: 'until {time}', opensAt: 'You get there {time}, before it opens', checkOpen: 'Check it’s open', ownerAgreed: 'Owner agreed',
    backAt: 'Back at the station', before: '{n} min before your train', sooner: '10 min sooner', later10: '10 min later',
    trainHome: 'Your train home',
    edit: 'Change {place}', earlier: 'Earlier', later: 'Later', swap: 'Swap', remove: 'Remove',
    stillTime: 'You still have {time}', add: 'Add a place', addTitle: 'Add a place', swapTitle: 'Instead of {place}',
    tooShort: 'Would be {n} min too long', tooShortBy: 'Would add {extra}; you have {spare}',
    closedThen: 'Closed then', farAway: 'We don’t know the drive', full: 'That’s plenty for one day',
    tell: 'Tell them you’re coming', call: 'Call them',
    tellIntro: 'This is the message. You press send.', openWhatsApp: 'Open WhatsApp', callInstead: 'Call {phone}',
    tripCard: 'Your trip', tripOpen: 'Open my day', tripNow: 'Back to my day', tripEnd: 'End my trip', doorTrainsToday: 'Trains in today', doorTagHours: 'Busy hours', doorTagCount: 'Visitor numbers', doorTagDo: 'What to do', eventsTitle: 'Events you could do',
    tripLine: 'Train in {arrive} · home {depart}', tripPlaces: '{n} places', tripPlace: '1 place',
    endConfirm: 'End this trip? Your plan is removed from this browser.',
    book: 'Get a ride', share: 'Share my plan', start: 'Start my day', close: 'Close',
    copied: 'Copied. Paste it anywhere.',
    tooLong: 'Not enough time.', dropIt: 'Take out {place}',
    closedInPlan: '{place} is closed then.', unknownInPlan: 'We don’t know the drive to {place}.',
    nothing: 'Not enough time to go far.', nothingMore: 'Stay near the station.', changeTrain: 'Change my train',
    planned: 'Not confirmed yet', reported: 'Unconfirmed', openSite: 'Website', goodToKnow: 'Good to know', perDay: 'Dh {low}–{high} a day',

    // "I'm coming": telling a cafe's Visitor Board
    imComing: 'I’m coming',
    onlyThis: 'This is all we send:', hereAround: 'Here around',
    card: { people: 'Group', trainIn: 'Train in', trainBack: 'Train home' },
    nothingElse: 'Plus a secret code, so only this phone can change or cancel it. No name, no phone number.',
    send: 'Send', sending: 'Sending…', onBoard: 'On their board', notBooking: 'This is not a booking.',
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
    moved: 'Moved 15 minutes.', cannotMove: '{time} can’t move. The train won’t wait.', tookOut: 'Took out {place}.',

    example: 'Example, not a real trip', play: 'Play the day', pause: 'Pause', clock: 'Pretend time',
    loadError: 'Something didn’t load.', retry: 'Try again',

    // Facts

    // Messages we write for you
    message: 'Hello! We are coming to {place} by train on {date}. {people}, arriving around {time}. Is that OK?',
    onePerson: '1 person', manyPeople: '{n} people',
    shareTitle: 'Our day in {station}', shareArrive: '{time} train arrives', sharePlace: '{time} {place}',
    shareLeave: '{time} LEAVE for the train', shareTrain: '{time} train home',

    // --- Calendar alarms, the printed plan, and "saved for no signal" ---
    alarms: 'Calendar alarms', alarmsTitle: 'Alarms in your calendar',
    alarmsWhy: 'Your calendar can remind you, even when this app is closed.',
    alarmEvent: 'Leave for the {time} train', alarmReady: 'Get ready: leave at {time}', alarmLeave: 'Leave now for the {time} train',
    addAlarms: 'Add to my calendar', addGoogle: 'Add to Google Calendar', alarmsNoteGoogle: 'Opens Google Calendar with your trip filled in. Press Save there.', alarmsMade: 'Open the file to add it to your calendar.',
    alarmsNote: 'Made on this phone. Nothing is sent. If your plan changes, add it again.',
    printPlan: 'Print my plan', paperTicket: 'Always use the times on your ticket.',
    taxiUnchecked: 'Call ahead: cars to the station are not confirmed',
    notAllSaved: 'Not all saved for no signal yet. Open the app again when you have signal.',
    // --- Added: which train to buy, why each stop, the festival and the last train, a day with less driving ---
    hmShort: '{h} h {m}',
    festNoFit: 'No time for the festival.',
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
      pageTitle: 'For businesses', kicker: 'For businesses',
      title: 'When do visitors come?',
      lede: 'For any shop, cafe or stall in Liwa. Busy and quiet hours for the next two weeks. It updates itself.',
      look: { busier: 'Busier than most', usual: 'Like most days', quieter: 'Quieter than most', none: 'No trains' },
      noWeather: 'No weather forecast right now, so these numbers leave the weather out.',
      about: 'About {n} visitors by train', range: 'Likely {low}–{high}', full: 'trains about {n}% full', upTo: 'Up to {n} if every seat on the {trains} trains is full',
      noTrains: 'No trains to Liwa this day.',
      busiest: 'Busiest', quietest: 'Quietest', inLiwa: '~{n} in Liwa',
      byHour: 'Train visitors in Liwa through the day',
      trainsIn: 'Trains in: {times}', trainsHome: 'Trains home: {times}',
      howTitle: 'Where the numbers come from',
      how1: 'Etihad Rail sold {tickets} tickets in its first {days} days, on lines with {trains} trains a day: about {each} people a train.',
      how2: 'A train has {seats} seats, so that is {week}% full over the week. With weekend trains full, weekday trains are about {weekday}% full.',
      peak: 'Weekend or holiday: the {trains} trains are likely sold out',
      howPeak: 'Weekends and holidays: Etihad Rail’s trains sell out then on its other lines, so nearly every seat counts.',
      how3: 'The day is played out {runs} times. Each train’s load varies a little. Each group reaches town 10 to 60 minutes after its train, and sets off 30 to 90 minutes before a train home picked at random. “About” is the middle answer, the range holds 8 in 10.',
      howSchool: 'School break: {n}% more, as UAE winter-holiday bookings rose 25% (Khaleej Times).',
      howWeather: 'Weather: day trips peak near {best}°C and drop on hot days (a 33-year study of daily visits, Aylen et al. 2014). On a hot day fewer take the morning train and more come later. How much is our guess.',
      howFriday: 'Friday: government staff finish at noon (u.ae), so more take the afternoon trains. How many more is our guess.',
      howSwing: 'Real days differ for reasons nobody can see ahead, so each date gets its own random swing, up to {n}% either way. It stays the same for that date. Our own choice.',
      howRain: 'Rain: fewer that day, and some come the next day instead (the same study). How many is our guess.',
      howFestival: 'The last Liwa Festival had about {daily} visitors a day. The trains carry at most {seats}, so on busy days the seats are the limit, not the visitors.',
      how4: 'Workdays use the weekday share. The festival is why these trains run at all.',
      board: 'See a visitor board (demo)',
      planTitle: 'What to do',
      arrivals: 'Trains arriving', onTrain: 'about {n} on board', confirmed: 'On Etihad Rail’s timetable',
      do: { open: 'Open by {time}: the first train gets in.', staff: 'Most staff {from}–{to}: about {n} in Liwa.',
        calm: 'Quieter {from}–{to}: a good time to restock.', last: 'Last train home {time}: visitors leave before then.' },
    },
    busy: {
      busier: 'Likely busier than usual today', usual: 'Likely a usual day', quieter: 'Likely quieter than usual today',
      weekend: 'Weekend', workday: 'Workday', school: 'School break',
      festival: 'Liwa Festival is on', rain: 'Rain today', hot: 'Hot: up to {max}°C', mild: 'Mild weather: up to {max}°C',
    },
    audience: {
      show: 'Scan to try', title: 'Scan, then tap “I’m coming”', code: 'QR code for this link: {link}',
      intro: 'For a live demo. People scan this and tap “I’m coming” for the next train. Their taps show on the board, marked as a demo, and never count in our results.',
      until: 'Works until {time}.', hide: 'Stop audience taps', hidden: 'Audience taps stopped.',
      localOnly: 'This address only works on this computer. Phones need the board on a server they can reach.',
      demoOnly: 'Example: this only works inside this browser, so open it here.',
      openHere: 'Open it in a new tab', tryPhone: 'Try it on the phone', failed: 'Couldn’t start audience taps. Check the connection.',
      tag: 'Demo',
    },
    join: {
      title: 'I’m coming', ask: 'Coming on the next train?', train: 'The {time} train reaches {station}', here: 'You’d be here around',
      howMany: 'How many of you?', send: 'I’m coming',
      note: 'A demo tap: it shows on their board, and never counts in our results. No name, no phone number.',
      noTrain: 'No more trains reach {station} today.', closed: 'This QR code has stopped working. Ask for a new one.',
      busy: 'Lots of people at once. Wait a moment and try again.',
      nobody: 'No board is open in this browser. Open the example board first, on this computer.',
      badLink: 'This link is not complete. Scan the QR code again.',
    },

    // ---- rebrand and home ----
    home: 'Home', brandMeans: 'means “they are coming”',
    tagline: 'The train tells Liwa who is coming.',
    doorsTitle: 'Who are you?',
    doorVisit: 'I’m visiting by train', doorVisitWhy: 'Plan your hours in Liwa.',
    doorOwner: 'I run a place in Liwa', doorOwnerWhy: 'See when visitors come, and how many.',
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
      howTitle: 'How we worked it out',
      how1: 'Every day the trains run, {first} to {last}: {n} train windows.',
      how2: 'Free time: from {leave} min after the train gets in until {back} min before the train home, less the drive there and back.',
      how3: 'Nearby: up to {near} min drive each way.',
      how4: 'Only places with confirmed hours count as open. A place with unconfirmed hours is named on the gap, never counted.',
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
    notJoined: 'Not on Qadimoon yet.',
    nowLater: 'Now starts when your day starts. Plan your day, then press Start my day.',
    dayLater: 'Choose your trains first.',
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
    people: 'أشخاص', fewer: 'أقل بواحد', more: 'أكثر بواحد',
    arrives: 'يصل قطاري', leaves: 'يغادر قطار العودة',
    nextDay: 'اليوم التالي',
    noTimes: 'ليس لدينا جدول لهذا اليوم. راجع تذكرتك.', moreTrains: 'تتوقف هنا قطارات أخرى. اكتب الوقت من تذكرتك.',
    planIt: 'خطّط يومي',
    badTime: 'اكتبه هكذا 13:50',
    needBoth: 'اكتب الوقتين أولًا',

    leaveBy: 'لتلحق بقطار {time}، غادر قبل',
    spare: 'وقت إضافي {time}', noSpare: 'لا وقت إضافي',
    taxis: 'التاكسي نحو {cost} درهم', taxisMany: '{cars} سيارات، نحو {cost} درهم', estimate: 'تقديرنا', taxiThere: 'التاكسي إلى هناك: نحو {cost} درهم',
    trainArrives: 'تصل', drive: 'نحو {n} دقيقة بالسيارة',
    until: 'حتى {time}', opensAt: 'تصل {time} قبل أن يفتح', checkOpen: 'تأكد أنه مفتوح', ownerAgreed: 'وافق المالك',
    backAt: 'العودة إلى المحطة', before: 'قبل قطارك بـ {n} دقيقة', sooner: 'أبكر 10 دقائق', later10: 'أحدث 10 دقائق',
    trainHome: 'قطار العودة',
    edit: 'تغيير {place}', earlier: 'قبل', later: 'بعد', swap: 'بدّل', remove: 'احذف',
    stillTime: 'ما زال لديك {time}', add: 'أضف مكانًا', addTitle: 'أضف مكانًا', swapTitle: 'بدلًا من {place}',
    tooShort: 'سيكون أطول بـ {n} دقيقة', tooShortBy: 'سيضيف {extra}، ولديك {spare}',
    closedThen: 'مغلق حينها', farAway: 'لا نعرف مدة الطريق', full: 'هذا يكفي ليوم واحد',
    tell: 'أخبرهم أنك قادم', call: 'اتصل بهم',
    tellIntro: 'هذه هي الرسالة، وأنت من يرسلها.', openWhatsApp: 'افتح واتساب', callInstead: 'اتصل {phone}',
    tripCard: 'رحلتك', tripOpen: 'افتح يومي', tripNow: 'عُد إلى يومي', tripEnd: 'أنهِ رحلتي', doorTrainsToday: 'قطارات اليوم', doorTagHours: 'ساعات الذروة', doorTagCount: 'أعداد الزوار', doorTagDo: 'ماذا تفعل', eventsTitle: 'فعاليات يمكنك حضورها',
    tripLine: 'الوصول {arrive} · العودة {depart}', tripPlaces: '{n} أماكن', tripPlace: 'مكان واحد',
    endConfirm: 'إنهاء هذه الرحلة؟ ستُحذف خطتك من هذا المتصفح.',
    book: 'احصل على وسيلة نقل', share: 'شارك خطتي', start: 'ابدأ يومي', close: 'إغلاق',
    copied: 'تم النسخ. الصقه أينما تريد.',
    tooLong: 'الوقت لا يكفي.', dropIt: 'احذف {place}',
    closedInPlan: '{place}: مغلق حينها.', unknownInPlan: 'لا نعرف مدة الطريق إلى {place}.',
    nothing: 'الوقت لا يكفي للذهاب بعيدًا.', nothingMore: 'ابقَ قرب المحطة.', changeTrain: 'غيّر قطاري',
    planned: 'مخطط له وغير مؤكد', reported: 'غير مؤكد', openSite: 'الموقع', goodToKnow: 'معلومات مفيدة', perDay: '{low}–{high} درهمًا في اليوم',

    imComing: 'أنا قادم',
    onlyThis: 'هذا كل ما نرسله:', hereAround: 'الوصول نحو',
    card: { people: 'العدد', trainIn: 'قطار الوصول', trainBack: 'قطار العودة' },
    nothingElse: 'ومعه رمز سري، كي لا يغيّره أو يلغيه إلا هذا الهاتف. لا اسم ولا رقم هاتف.',
    send: 'أرسل', sending: 'جارٍ الإرسال…', onBoard: 'ظهر على لوحتهم', notBooking: 'هذا ليس حجزًا.',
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

    phase: {
      before: 'اقتربت', early: 'كل شيء جاهز', plenty: 'استمتع', ready: 'استعد', leave: 'غادر الآن',
      miss: 'قد يفوتك القطار', returning: 'في الطريق', stay: 'ابقَ قريبًا', gone: 'غادر قطارك',
    },
    arriveIn: 'يصل القطار {time}',
    leavePlace: 'غادر {place} عند {time}', leaveStation: 'غادر المحطة عند {time}', trainAt: 'قطار العودة {time}', gates: 'تُغلق البوابات {time}.',
    days: 'يوم', hours: 'ساعة', minutes: 'دقيقة', seconds: 'ثانية',
    leaveForTrain: 'غادر إلى القطار', arriveHere: 'يصل القطار',
    weLeft: 'غادرنا', notYet: 'ليس بعد', runLate: 'تأخرت +15', callRide: 'اتصل بسيارتك',
    nextTrain: 'القطار التالي', noNextTrain: 'اسأل عن القطار التالي', callRail: 'اتصل بالقطار',
    endDay: 'أنهِ يومي',
    moved: 'أخّرنا الخطة 15 دقيقة.', cannotMove: '{time} لا يتغير. القطار لا ينتظر.', tookOut: 'حذفنا {place}.',

    example: 'مثال وليس رحلة حقيقية', play: 'شغّل اليوم', pause: 'إيقاف', clock: 'وقت تجريبي',
    loadError: 'لم يكتمل التحميل.', retry: 'حاول مجددًا',


    message: 'السلام عليكم، سنأتي بالقطار إلى {place} يوم {date}. عددنا: {people}، ونصل نحو الساعة {time}. هل يناسبكم ذلك؟',
    onePerson: 'شخص واحد', manyPeople: '{n} أشخاص',
    shareTitle: 'يومنا في {station}', shareArrive: '{time} يصل القطار', sharePlace: '{time} {place}',
    shareLeave: '{time} المغادرة إلى القطار', shareTrain: '{time} قطار العودة',

    // --- منبّهات التقويم، والخطة المطبوعة، و«محفوظ للعمل دون إشارة» ---
    alarms: 'منبّهات التقويم', alarmsTitle: 'منبّهات في تقويمك',
    alarmsWhy: 'يستطيع تقويمك أن يذكّرك، حتى لو كان هذا التطبيق مغلقًا.',
    alarmEvent: 'غادر إلى قطار {time}', alarmReady: 'استعد: المغادرة عند {time}', alarmLeave: 'غادر الآن إلى قطار {time}',
    addAlarms: 'أضفها إلى تقويمي', addGoogle: 'أضفها إلى تقويم Google', alarmsNoteGoogle: 'يفتح تقويم Google ورحلتك مكتوبة فيه. اضغط حفظ هناك.', alarmsMade: 'افتح الملف لتضيفه إلى تقويمك.',
    alarmsNote: 'يُصنع الملف على هذا الهاتف، ولا يُرسل شيء. إذا تغيّرت خطتك، أضفها مرة أخرى.',
    printPlan: 'اطبع خطتي', paperTicket: 'اعتمد دائمًا على المواعيد المكتوبة في تذكرتك.',
    taxiUnchecked: 'اتصل مسبقًا: إرسال سيارات إلى المحطة غير مؤكد',
    notAllSaved: 'لم يُحفظ كل شيء بعد للعمل دون إشارة. افتح التطبيق مرة أخرى عند توفر الإشارة.',
    // --- أُضيف: أي قطار تحجز، لماذا كل محطة، المهرجان وآخر قطار، يوم بقيادة أقل ---
    hmShort: '{h} س {m}',
    festNoFit: 'لا وقت للمهرجان.',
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
    taxiMore: 'التاكسي نحو {cost} درهم إضافية.', taxiLess: 'التاكسي أقل بنحو {cost} درهم.',
    useBusier: 'غيّر يومي', useLeaner: 'قيادة أقل',
    // ---- demand board and audience mode ----
    owner: {
      title: 'من القادم اليوم', expected: 'متوقعون', arrived: 'وصلوا', onTime: 'في الموعد',
      groupOne: 'مجموعة واحدة', groupMany: '{n} مجموعات', onTimeOf: '{n} من {of} مجموعات', onTimeNone: 'لا أحد بعد',
      onTimeRule: 'خلال 20 دقيقة من موعدهم', trainsTitle: 'القطارات التي تصل {station} اليوم',
      train: 'قطار {time}', reachFrom: 'قد يصلون إليك من نحو {time}', reachUnknown: 'لا نعرف مدة الطريق من المحطة.',
      noTaps: 'لا ضغطات بعد', most: 'أغلبهم نحو {time}', next: 'التالي', in: 'وصل', notTimetable: 'ليس في جدولنا',
      notPeople: 'وصول القطار لا يعني قدوم الناس. فقط ضغطات «أنا قادم» تعني أشخاصًا.',
      noTimetable: 'لا يوجد لدينا جدول قطارات لليوم.', demoTaps: '{n} من الجمهور: تجربة لا تُحتسب أبدًا.',
      row: '{train}: {people}، أغلبهم نحو {time}', rowEmpty: '{train}: لا ضغطات بعد',
    },
    biz: {
      pageTitle: 'لأصحاب الأعمال', kicker: 'لأصحاب الأعمال',
      title: 'متى يأتي الزوار؟',
      lede: 'لأي متجر أو مقهى أو كشك في ليوا. ساعات الازدحام والهدوء للأسبوعين القادمين، وتتحدّث تلقائيًا.',
      look: { busier: 'أكثر من معظم الأيام', usual: 'كمعظم الأيام', quieter: 'أهدأ من معظم الأيام', none: 'لا قطارات' },
      noWeather: 'لا توقعات للطقس الآن، فهذه الأرقام لا تحسب الطقس.',
      about: 'نحو {n} زائر بالقطار', range: 'غالبًا {low}–{high}', full: 'القطارات ممتلئة بنحو {n}%', upTo: 'حتى {n} إذا امتلأت كل مقاعد القطارات الـ{trains}',
      noTrains: 'لا قطارات إلى ليوا في هذا اليوم.',
      busiest: 'الأكثر ازدحامًا', quietest: 'الأهدأ', inLiwa: 'نحو {n} في ليوا',
      byHour: 'زوار القطار في ليوا على مدار اليوم',
      trainsIn: 'قطارات الوصول: {times}', trainsHome: 'قطارات العودة: {times}',
      howTitle: 'من أين تأتي الأرقام',
      how1: 'باعت قطارات الاتحاد {tickets} تذكرة في أول {days} يومًا، على خطوط فيها {trains} قطارًا في اليوم: نحو {each} شخصًا في القطار.',
      how2: 'في القطار {seats} مقعد، أي أنه ممتلئ بنسبة {week}% على مدى الأسبوع. ومع امتلاء قطارات نهاية الأسبوع، تمتلئ قطارات أيام العمل بنحو {weekday}%.',
      peak: 'عطلة نهاية أسبوع أو عيد: القطارات الـ{trains} غالبًا ممتلئة',
      howPeak: 'في العطل ونهاية الأسبوع تمتلئ قطارات الاتحاد على خطوطها الأخرى، فتُعدّ معظم المقاعد.',
      how3: 'يُمثَّل اليوم {runs} مرة. يتغيّر حمل كل قطار قليلًا. تصل كل مجموعة إلى البلدة بعد قطارها بـ10 إلى 60 دقيقة، وتنطلق قبل قطار عودة يُختار عشوائيًا بـ30 إلى 90 دقيقة. «نحو» هو الجواب الأوسط، والمدى يضم 8 من كل 10.',
      howSchool: 'العطلة المدرسية: {n}% أكثر، فقد ارتفعت حجوزات عطلة الشتاء في الإمارات 25% (خليج تايمز).',
      howWeather: 'الطقس: تبلغ الرحلات اليومية ذروتها قرب {best}°م وتقل في الأيام الحارة (دراسة لزيارات يومية على مدى 33 عامًا، آيلين وزملاؤه 2014). في اليوم الحار يركب عدد أقل قطار الصباح ويأتي المزيد لاحقًا. المقدار تقدير منا.',
      howFriday: 'الجمعة: ينهي موظفو الحكومة عملهم ظهرًا (u.ae)، فيركب المزيد قطارات بعد الظهر. كم عددهم تقدير منا.',
      howSwing: 'تختلف الأيام الحقيقية لأسباب لا يراها أحد مسبقًا، لذا يأخذ كل تاريخ تأرجحًا عشوائيًا خاصًا به، حتى {n}% زيادة أو نقصًا. ويبقى ثابتًا لذلك التاريخ. اختيار منا.',
      howRain: 'المطر: عدد أقل في ذلك اليوم، ويأتي بعضهم في اليوم التالي (الدراسة نفسها). كم عددهم تقدير منا.',
      howFestival: 'استقبل مهرجان ليوا الماضي نحو {daily} زائر يوميًا. والقطارات تحمل {seats} على الأكثر، ففي الأيام المزدحمة المقاعد هي الحد لا الزوار.',
      how4: 'أيام العمل تستخدم نسبة أيام العمل. والمهرجان هو سبب تشغيل هذه القطارات أصلًا.',
      board: 'شاهد لوحة الزوار (عرض تجريبي)',
      planTitle: 'ماذا تفعل',
      arrivals: 'القطارات القادمة', onTrain: 'نحو {n} على متنه', confirmed: 'في جدول قطارات الاتحاد',
      do: { open: 'افتح قبل {time}: يصل أول قطار.', staff: 'أكبر عدد من الموظفين {from}–{to}: نحو {n} في ليوا.',
        calm: 'أهدأ {from}–{to}: وقت مناسب لتجديد البضاعة.', last: 'آخر قطار عودة {time}: يغادر الزوار قبله.' },
    },
    busy: {
      busier: 'غالبًا أكثر ازدحامًا من المعتاد اليوم', usual: 'غالبًا يوم عادي', quieter: 'غالبًا أهدأ من المعتاد اليوم',
      weekend: 'عطلة نهاية الأسبوع', workday: 'يوم عمل', school: 'عطلة مدرسية',
      festival: 'مهرجان ليوا قائم', rain: 'مطر اليوم', hot: 'حار: حتى {max}°م', mild: 'طقس معتدل: حتى {max}°م',
    },
    audience: {
      show: 'امسح للتجربة', title: 'امسح الرمز ثم اضغط «أنا قادم»', code: 'رمز QR لهذا الرابط: {link}',
      intro: 'لعرض مباشر. يمسح الحضور الرمز ويضغطون «أنا قادم» للقطار التالي. تظهر ضغطاتهم على اللوحة بعلامة تجربة، ولا تُحتسب أبدًا في نتائجنا.',
      until: 'يعمل حتى {time}.', hide: 'أوقف ضغطات الجمهور', hidden: 'أُوقفت ضغطات الجمهور.',
      localOnly: 'هذا العنوان يعمل على هذا الجهاز فقط. تحتاج الهواتف إلى لوحة على خادم يمكنها الوصول إليه.',
      demoOnly: 'مثال: يعمل داخل هذا المتصفح فقط، فافتحه هنا.',
      openHere: 'افتحه في علامة تبويب جديدة', tryPhone: 'جرّبه على الهاتف', failed: 'تعذّر بدء ضغطات الجمهور. تحقق من الاتصال.',
      tag: 'تجربة',
    },
    join: {
      title: 'أنا قادم', ask: 'قادم بالقطار التالي؟', train: 'قطار {time} يصل {station}', here: 'ستصل نحو',
      howMany: 'كم عددكم؟', send: 'أنا قادم',
      note: 'ضغطة تجريبية: تظهر على لوحتهم ولا تُحتسب أبدًا في نتائجنا. بلا اسم وبلا رقم هاتف.',
      noTrain: 'لا قطارات أخرى تصل {station} اليوم.', closed: 'توقف رمز QR هذا عن العمل. اطلب رمزًا جديدًا.',
      busy: 'عدد كبير في الوقت نفسه. انتظر قليلًا ثم حاول مجددًا.',
      nobody: 'لا توجد لوحة مفتوحة في هذا المتصفح. افتح لوحة المثال أولًا على هذا الجهاز.',
      badLink: 'هذا الرابط غير مكتمل. امسح رمز QR مرة أخرى.',
    },

    // ---- إعادة التسمية والصفحة الرئيسية ----
    home: 'الرئيسية', brandMeans: 'تعني «إنهم في الطريق»',
    tagline: 'القطار يخبر ليوا بمن هو قادم.',
    doorsTitle: 'من أنت؟',
    doorVisit: 'أنا زائر بالقطار', doorVisitWhy: 'خطّط لساعاتك في ليوا.',
    doorOwner: 'أدير مكانًا في ليوا', doorOwnerWhy: 'اعرف متى يأتي الزوار، وكم عددهم.',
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
      howTitle: 'كيف حسبنا ذلك',
      how1: 'كل يوم يعمل فيه القطار، من {first} إلى {last}: {n} نافذة قطار.',
      how2: 'الوقت المتاح: من {leave} دقيقة بعد وصول القطار حتى {back} دقيقة قبل قطار العودة، ناقص مدة القيادة ذهابًا وإيابًا.',
      how3: 'قريب: حتى {near} دقيقة بالسيارة في كل اتجاه.',
      how4: 'لا يُعدّ مفتوحًا إلا مكان ساعاته مؤكدة. المكان الذي ساعاته غير مؤكدة يُذكر على الفجوة ولا يُعدّ.',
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
    notJoined: 'لم ينضم إلى قادمون بعد.',
    nowLater: 'تبدأ شاشة «الآن» عندما يبدأ يومك. خطط ليومك، ثم اضغط «ابدأ يومي».',
    dayLater: 'اختر قطاريك أولًا.',
  },
};

let lang = 'en';
export const language = () => lang;
export function setLanguage(code) { lang = WORDS[code] ? code : 'en'; }

const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

// t('spare', { time: '10 min' }) → "10 min to spare", in the chosen language.
// `code` picks a language on purpose, for messages to a business.
export function t(key, vars = {}, code = lang) {
  const text = key.split('.').reduce((o, k) => o?.[k], WORDS[code]);
  return fill(text ?? key, vars);
}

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

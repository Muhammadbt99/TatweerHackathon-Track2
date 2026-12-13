// Every word in the app, in both languages, in one place.
// The Arabic is a DRAFT: a fluent speaker should read it before real people use it.
// {curly} parts are filled in by the app.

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
    timesChecked: 'Train times checked {date}',
    noTimes: 'We have no timetable for this day. Check your ticket.', moreTrains: 'More trains stop here. Type the times on your ticket.',
    planIt: 'Plan my day',
    badTime: 'Type it like 13:50',
    needBoth: 'Type both times first',
    small: 'A school project, not an official railway app.',
    sources: 'Where our facts come from',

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
    book: 'Get a ride', share: 'Share my plan', start: 'Start my day', close: 'Close',
    copied: 'Copied. Paste it anywhere.',
    tooLong: 'Not enough time.', dropIt: 'Take out {place}',
    closedInPlan: '{place} is closed then.', unknownInPlan: 'We don’t know the drive to {place}.',
    nothing: 'Not enough time to go far.', nothingMore: 'Stay near the station.', changeTrain: 'Change my train',
    planned: 'Planned, not confirmed', reported: 'Not checked by us', openSite: 'Open website', goodToKnow: 'Good to know', perDay: 'Dh {low}–{high} a day',

    // "I'm coming": telling a cafe's Visitor Board
    imComing: 'I’m coming', madeUp: 'Made-up cafe',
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
      sound: 'Sound', full: 'Full screen', counts: 'Download counts', notSaved: 'That didn’t save. Try again.',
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
    factsTitle: 'Where our facts come from',
    factTrains: 'Train times', factPlaces: 'Places', factRides: 'Rides', factDrives: 'Driving times',
    checkedOn: 'Checked {date}',
    ourChoices: 'We add {pct}% to every drive and get you back {n} min early. Those are our own choices.',

    // Messages we write for you
    message: 'Hello! We are coming to {place} by train on {date}. {people}, arriving around {time}. Is that OK?',
    onePerson: '1 person', manyPeople: '{n} people',
    shareTitle: 'Our day in {station}', shareArrive: '{time} train arrives', sharePlace: '{time} {place}',
    shareLeave: '{time} LEAVE for the train', shareTrain: '{time} train home',

    // --- Calendar alarms, the printed plan, and "saved for no signal" ---
    alarms: 'Calendar alarms', alarmsTitle: 'Alarms in your calendar',
    alarmsWhy: 'Your phone’s calendar can warn you, even when this app is closed.',
    alarmEvent: 'Leave for the {time} train', alarmReady: 'Get ready: leave at {time}', alarmLeave: 'Leave now for the {time} train',
    addAlarms: 'Add to my calendar', alarmsMade: 'Open the file to add it to your calendar.',
    alarmsNote: 'Made on this phone. Nothing is sent. If your plan changes, add it again.',
    printPlan: 'Print my plan', paperTicket: 'Always use the times on your ticket.',
    savedOffline: 'Ready offline · works with no signal',
    taxiUnchecked: 'Not checked that it sends cars to the station',
    notAllSaved: 'Not all saved for no signal yet. Open the app again when you have signal.',
    // --- Added: which train to buy, why each stop, the festival and the last train, a day with less driving ---
    hmShort: '{h} h {m}',
    pairsTitle: 'Which train should I buy?', pairsIn: 'in', pairsHome: 'home',
    pairsFest: 'Time for the festival', pairsBest: 'Shortest day with the festival',
    pairsLeave: 'Leave by', pairsDh: 'Dh', pairsTaxi: 'Taxis (our estimate)', pairsNoFest: 'The festival is not on this day.',
    pairLabel: 'Train in {arrive}, home {depart}: {length} there.', pairLeave: 'Leave by {time}.', pairTaxi: 'Taxis about Dh {cost}.',
    pairFest: 'Time for the festival.', pairNoFest: 'No time for the festival.', pairBest: 'The shortest day with the festival.',
    festNoFit: 'No time for the festival with these trains.',
    festTakeHome: 'With the {time} train home, there is.', festTakePair: 'With the {arrive} and {depart} trains, there is.',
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
    audience: {
      show: 'Audience QR', title: 'Scan, then tap “I’m coming”', code: 'QR code for this link: {link}',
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
    doorVisit: 'I’m visiting by train', doorVisitWhy: 'Plan a few hours in Liwa, and tell a place you’re coming.',
    doorOwner: 'I run a place in Liwa', doorOwnerWhy: 'See who is coming, by train and time. Open the example board.',
    ownerHow: 'A real board is a private link for your place’s screen, made by our team when you ask. Visitors can send to it only after you agree. It keeps no names and no phone numbers.',
    doorGaps: 'Where would a stall sell?', doorGapsWhy: 'The hours when train visitors are in Liwa with time to spare, and little open near them.',
    howTitle: 'How it works',
    how1: 'The train timetable says when visitors arrive, and when they must leave.',
    how2: 'Visitors tell a place they’re coming: how many, which train, about when.',
    how3: 'Owners see who is coming. Locals see the empty hours where a stall would sell.',
    localOwned: 'Locally owned', localCount: 'Local businesses in your day: {n}', localNone: 'We mark a place as local only when it says so itself.',
    boardCount: 'Places in your day that can see you coming: {n}',
    comingWhy: 'Their screen shows how many, which train and about when. No names.',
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
    timesChecked: 'مواعيد القطار، راجعناها في {date}',
    noTimes: 'ليس لدينا جدول لهذا اليوم. راجع تذكرتك.', moreTrains: 'تتوقف هنا قطارات أخرى. اكتب الوقت من تذكرتك.',
    planIt: 'خطّط يومي',
    badTime: 'اكتبه هكذا 13:50',
    needBoth: 'اكتب الوقتين أولًا',
    small: 'مشروع مدرسي، وليس تطبيقًا رسميًا للقطار.',
    sources: 'مصادر معلوماتنا',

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
    book: 'احصل على وسيلة نقل', share: 'شارك خطتي', start: 'ابدأ يومي', close: 'إغلاق',
    copied: 'تم النسخ. الصقه أينما تريد.',
    tooLong: 'الوقت لا يكفي.', dropIt: 'احذف {place}',
    closedInPlan: '{place}: مغلق حينها.', unknownInPlan: 'لا نعرف مدة الطريق إلى {place}.',
    nothing: 'الوقت لا يكفي للذهاب بعيدًا.', nothingMore: 'ابقَ قرب المحطة.', changeTrain: 'غيّر قطاري',
    planned: 'مخطط له وغير مؤكد', reported: 'لم نتحقق منه', openSite: 'افتح الموقع', goodToKnow: 'معلومات مفيدة', perDay: '{low}–{high} درهمًا في اليوم',

    imComing: 'أنا قادم', madeUp: 'مقهى خيالي',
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
      sound: 'الصوت', full: 'ملء الشاشة', counts: 'تنزيل الأعداد', notSaved: 'لم يُحفظ. حاول مجددًا.',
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

    factsTitle: 'مصادر معلوماتنا',
    factTrains: 'مواعيد القطار', factPlaces: 'الأماكن', factRides: 'السيارات والحافلات', factDrives: 'مدة الطريق',
    checkedOn: 'راجعناها في {date}',
    ourChoices: 'نضيف {pct}% إلى كل طريق، ونعيدك قبل القطار بـ {n} دقيقة. هذا اختيارنا.',

    message: 'السلام عليكم، سنأتي بالقطار إلى {place} يوم {date}. عددنا: {people}، ونصل نحو الساعة {time}. هل يناسبكم ذلك؟',
    onePerson: 'شخص واحد', manyPeople: '{n} أشخاص',
    shareTitle: 'يومنا في {station}', shareArrive: '{time} يصل القطار', sharePlace: '{time} {place}',
    shareLeave: '{time} المغادرة إلى القطار', shareTrain: '{time} قطار العودة',

    // --- منبّهات التقويم، والخطة المطبوعة، و«محفوظ للعمل دون إشارة» ---
    alarms: 'منبّهات التقويم', alarmsTitle: 'منبّهات في تقويمك',
    alarmsWhy: 'يستطيع تقويم هاتفك أن ينبّهك، حتى لو كان هذا التطبيق مغلقًا.',
    alarmEvent: 'غادر إلى قطار {time}', alarmReady: 'استعد: المغادرة عند {time}', alarmLeave: 'غادر الآن إلى قطار {time}',
    addAlarms: 'أضفها إلى تقويمي', alarmsMade: 'افتح الملف لتضيفه إلى تقويمك.',
    alarmsNote: 'يُصنع الملف على هذا الهاتف، ولا يُرسل شيء. إذا تغيّرت خطتك، أضفها مرة أخرى.',
    printPlan: 'اطبع خطتي', paperTicket: 'اعتمد دائمًا على المواعيد المكتوبة في تذكرتك.',
    savedOffline: 'جاهز دون إنترنت · يعمل بلا إشارة',
    taxiUnchecked: 'لم نتحقق من أنه يرسل سيارات إلى المحطة',
    notAllSaved: 'لم يُحفظ كل شيء بعد للعمل دون إشارة. افتح التطبيق مرة أخرى عند توفر الإشارة.',
    // --- أُضيف: أي قطار تحجز، لماذا كل محطة، المهرجان وآخر قطار، يوم بقيادة أقل ---
    hmShort: '{h} س {m}',
    pairsTitle: 'أي قطار أحجز؟', pairsIn: 'الوصول', pairsHome: 'العودة',
    pairsFest: 'وقت كافٍ للمهرجان', pairsBest: 'أقصر يوم مع المهرجان',
    pairsLeave: 'غادر قبل', pairsDh: 'درهم', pairsTaxi: 'التاكسي (تقديرنا)', pairsNoFest: 'المهرجان غير مقام في هذا اليوم.',
    pairLabel: 'الوصول {arrive}، والعودة {depart}: {length} هناك.', pairLeave: 'غادر قبل {time}.', pairTaxi: 'التاكسي نحو {cost} درهم.',
    pairFest: 'وقت كافٍ للمهرجان.', pairNoFest: 'لا وقت للمهرجان.', pairBest: 'أقصر يوم مع المهرجان.',
    festNoFit: 'لا وقت للمهرجان مع هذين القطارين.',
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
    audience: {
      show: 'رمز QR للجمهور', title: 'امسح الرمز ثم اضغط «أنا قادم»', code: 'رمز QR لهذا الرابط: {link}',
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
    doorVisit: 'أنا زائر بالقطار', doorVisitWhy: 'خطّط لساعات في ليوا، وأخبر مكانًا أنك قادم.',
    doorOwner: 'أدير مكانًا في ليوا', doorOwnerWhy: 'اعرف من القادم، بالقطار والوقت. افتح لوحة المثال.',
    ownerHow: 'اللوحة الحقيقية رابط خاص بشاشة مكانك، يصنعه فريقنا عندما تطلبه. لا يستطيع الزوار الإرسال إليها إلا بعد موافقتك. لا تحفظ أسماء ولا أرقام هواتف.',
    doorGaps: 'أين يبيع كشك صغير؟', doorGapsWhy: 'الساعات التي يكون فيها زوار القطار في ليوا ولديهم وقت، وقليل مفتوح بقربهم.',
    howTitle: 'كيف يعمل',
    how1: 'جدول القطار يقول متى يصل الزوار، ومتى يجب أن يغادروا.',
    how2: 'يخبر الزوار مكانًا أنهم قادمون: كم عددهم، وأي قطار، ومتى تقريبًا.',
    how3: 'يرى أصحاب الأماكن من القادم، ويرى أهل المنطقة الساعات الفارغة التي يبيع فيها كشك.',
    localOwned: 'مشروع محلي', localCount: 'مشاريع محلية في يومك: {n}', localNone: 'لا نصف مكانًا بأنه محلي إلا إذا قال ذلك بنفسه.',
    boardCount: 'أماكن في يومك ترى أنك قادم: {n}',
    comingWhy: 'تعرض شاشتهم العدد والقطار والوقت التقريبي. بلا أسماء.',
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

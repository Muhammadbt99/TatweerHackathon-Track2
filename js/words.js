// Every word in the app, in both languages, in one place.
// The Arabic is a DRAFT: a fluent speaker should read it before real people use it.
// {curly} parts are filled in by the app.

export const WORDS = {
  en: {
    appName: 'Liwa by Train',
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
    tooShort: 'Needs {n} more min', closedThen: 'Closed then', farAway: 'We don’t know the drive', full: 'That’s plenty for one day',
    tell: 'Tell them you’re coming', call: 'Call them',
    tellIntro: 'This is the message. You press send.', openWhatsApp: 'Open WhatsApp', callInstead: 'Call {phone}',
    book: 'Book my ride', share: 'Share my plan', start: 'Start my day', close: 'Close',
    copied: 'Copied. Paste it anywhere.',
    tooLong: 'Not enough time.', dropIt: 'Take out {place}',
    closedInPlan: '{place} is closed then.', unknownInPlan: 'We don’t know the drive to {place}.',
    nothing: 'Not enough time to go far.', nothingMore: 'Stay near the station.', changeTrain: 'Change my train',
    planned: 'Planned, not confirmed', reported: 'Not checked by us', openSite: 'Open website', goodToKnow: 'Good to know', perDay: 'Dh {low}–{high} a day',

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
  },

  ar: {
    appName: 'ليوا بالقطار',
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
    tooShort: 'ينقصك {n} دقيقة', closedThen: 'مغلق حينها', farAway: 'لا نعرف مدة الطريق', full: 'هذا يكفي ليوم واحد',
    tell: 'أخبرهم أنك قادم', call: 'اتصل بهم',
    tellIntro: 'هذه هي الرسالة، وأنت من يرسلها.', openWhatsApp: 'افتح واتساب', callInstead: 'اتصل {phone}',
    book: 'احجز سيارة', share: 'شارك خطتي', start: 'ابدأ يومي', close: 'إغلاق',
    copied: 'تم النسخ. الصقه أينما تريد.',
    tooLong: 'الوقت لا يكفي.', dropIt: 'احذف {place}',
    closedInPlan: '{place}: مغلق حينها.', unknownInPlan: 'لا نعرف مدة الطريق إلى {place}.',
    nothing: 'الوقت لا يكفي للذهاب بعيدًا.', nothingMore: 'ابقَ قرب المحطة.', changeTrain: 'غيّر قطاري',
    planned: 'مخطط له وغير مؤكد', reported: 'لم نتحقق منه', openSite: 'افتح الموقع', goodToKnow: 'معلومات مفيدة', perDay: '{low}–{high} درهمًا في اليوم',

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

// The words of the self-playing demo, in English and Arabic (the Arabic is a draft).
// A {blank} is a number read off the app's own screen. If it cannot be read, the demo shows the
// fallback, which has no number in it. We never type a number here.

export const CAPTIONS = {
  home: {
    kicker: { en: 'Qadimoon · قادمون', ar: 'قادمون · Qadimoon' },
    main: { en: 'The train tells Liwa who is coming.', ar: 'القطار يخبر ليوا بمن هو قادم.' },
    sub: {
      en: 'A visitor’s phone, playing an example day in the real app. A Liwa cafe’s screen joins in when it hears from them.',
      ar: 'هاتف زائر يعرض يومًا تجريبيًا في التطبيق الحقيقي. وتنضم شاشة مقهى في ليوا حين يصلها خبره.',
    },
  },
  train: {
    kicker: { en: 'The visitor', ar: 'الزائر' },
    main: { en: 'In on the {arrive}, home on the {depart}: the train sets the day.', ar: 'الوصول بقطار {arrive} والعودة بقطار {depart}: القطار يحدد اليوم.' },
    fallback: { en: 'First, the visitor picks their trains: the train sets the day.', ar: 'أولًا، يختار الزائر قطاريه: القطار يحدد اليوم.' },
    sub: {
      en: 'Not sure which ticket to buy? This grid compares every train in and home.',
      ar: 'لست متأكدًا أي تذكرة تشتري؟ هذا الجدول يقارن كل قطارات الذهاب والعودة.',
    },
  },
  day: {
    kicker: { en: 'The visitor · My day', ar: 'الزائر · يومي' },
    main: { en: 'A plan that ends on time: leave by {leaveBy} for the {depart} train.', ar: 'خطة تنتهي في وقتها: غادر قبل {leaveBy} لتلحق بقطار {depart}.' },
    fallback: { en: 'A plan for the day that gets them back for the train home.', ar: 'خطة لليوم تعيدهم في الوقت لقطار العودة.' },
    sub: { en: 'Local businesses in your day: {local}. The plan puts Liwa’s own places first.', ar: 'مشاريع محلية في يومك: {local}. الخطة تقدّم أماكن ليوا أولًا.' },
    subFallback: { en: 'The plan puts Liwa’s own places first.', ar: 'الخطة تقدّم أماكن ليوا أولًا.' },
  },
  coming: {
    kicker: { en: 'The visitor · I’m coming', ar: 'الزائر · أنا قادم' },
    main: { en: 'One tap tells the cafe: {people}, here around {expected}.', ar: 'نقرة واحدة تخبر المقهى: {people}، يصلون نحو {expected}.' },
    fallback: { en: 'One tap on “I’m coming” tells the cafe how many, and when.', ar: 'نقرة واحدة على «أنا قادم» تخبر المقهى بالعدد والوقت.' },
    sub: { en: 'No name. No phone number. Not a booking.', ar: 'بلا اسم. بلا رقم هاتف. وليس حجزًا.' },
  },
  board: {
    kicker: { en: 'The cafe owner', ar: 'صاحب المقهى' },
    main: { en: 'The cafe’s screen climbs: {expectedToday} people expected today.', ar: 'ترتفع شاشة المقهى: {expectedToday} أشخاص متوقعون اليوم.' },
    fallback: { en: 'The cafe’s screen hears it at once, and its count climbs.', ar: 'تسمع شاشة المقهى ذلك فورًا، ويرتفع العدد.' },
    sub: {
      en: 'Example Cafe is made up. Here the tap travels inside this browser, and nothing is saved.',
      ar: 'مقهى المثال خيالي. هنا تنتقل النقرة داخل هذا المتصفح، ولا يُحفظ شيء.',
    },
  },
  arrivals: {
    kicker: { en: 'The cafe owner · Arrivals', ar: 'صاحب المقهى · الوصول' },
    main: { en: 'Arrivals by train: “{line}”', ar: 'الوصول بالقطار: «{line}»' },
    fallback: { en: 'The owner sees who is coming, by train and time.', ar: 'يرى صاحب المقهى من القادم، بالقطار والوقت.' },
    sub: {
      en: 'When they walk in, the owner taps “They came”. That is how we will measure it.',
      ar: 'عندما يدخلون، ينقر صاحب المقهى «وصلوا». هكذا سنقيس ذلك.',
    },
  },
  now: {
    kicker: { en: 'The visitor · Now', ar: 'الزائر · الآن' },
    main: { en: 'On the day, the phone counts down to every move, then says “{phase}”.', ar: 'في اليوم نفسه، يعدّ الهاتف تنازليًا لكل انتقال، ثم يقول «{phase}».' },
    fallback: { en: 'On the day, the phone counts down to every move, and to the train home.', ar: 'في اليوم نفسه، يعدّ الهاتف تنازليًا لكل انتقال، ولقطار العودة.' },
    // two "leave" times on screen: the next move, and the train home. Say which is which.
    sub: {
      en: 'This move: leave for {place} at {moveAt}. The train home: leave by {leaveBy}.',
      ar: 'هذا الانتقال: غادر إلى {place} عند {moveAt}. قطار العودة: غادر قبل {leaveBy}.',
    },
    subFallback: { en: 'Each move has its own time to leave, and so does the train home.', ar: 'لكل انتقال وقت مغادرة، ولقطار العودة وقته أيضًا.' },
  },
  gaps: {
    kicker: { en: 'A young local · Gap map', ar: 'شاب من المنطقة · خريطة الفجوات' },
    main: { en: '{town}, {hours}: a stall here fits {windows} train windows.', ar: '{town}، {hours}: كشك هنا يناسب {windows} نافذة قطار.' },
    fallback: { en: 'Where would a stall sell? The hours when visitors are free, and nothing is open.', ar: 'أين يبيع كشك؟ الساعات التي يكون فيها الزوار متفرغين، ولا شيء مفتوح.' },
    sub: {
      en: '{need}. From the timetable alone: no users needed. Train windows, not people.',
      ar: '{need}. من جدول القطار وحده: لا تحتاج إلى مستخدمين. نوافذ قطار، لا أشخاص.',
    },
    subFallback: {
      en: 'Worked out from the timetable: it needs no users. Train windows, not people.',
      ar: 'محسوبة من جدول القطار: لا تحتاج إلى مستخدمين. نوافذ قطار، لا أشخاص.',
    },
  },
  close: {
    kicker: { en: 'Honest limits', ar: 'حدود صريحة' },
    main: { en: 'What is real, and what is not yet.', ar: 'ما هو حقيقي، وما لم يتحقق بعد.' },
    sub: { en: 'Try it on your phone: scan the code.', ar: 'جرّبه على هاتفك: امسح الرمز.' },
  },
};

// The last card: what is real today, and what is not yet. From the README's "Limits and honesty".
export const HONEST = {
  real: {
    title: { en: 'Real today', ar: 'حقيقي اليوم' },
    items: {
      en: [
        'The real app you just watched, working offline',
        'Train times and places, each with a source',
        'The gap map, worked out from the timetable',
      ],
      ar: [
        'التطبيق الحقيقي الذي شاهدته، ويعمل بلا إنترنت',
        'مواعيد القطارات والأماكن، ولكل منها مصدر',
        'خريطة الفجوات، محسوبة من جدول القطار',
      ],
    },
  },
  notYet: {
    title: { en: 'Not yet', ar: 'لم يتحقق بعد' },
    items: {
      en: [
        'No cafe has joined. Example Cafe is made up',
        'No test results yet. Our claims were written down first',
        'No passenger counts: we count train windows, not people',
      ],
      ar: [
        'لم ينضم أي مقهى بعد. مقهى المثال خيالي',
        'لا نتائج اختبار بعد. كتبنا ادعاءاتنا أولًا',
        'لا أعداد للركاب: نعدّ نوافذ القطار، لا الأشخاص',
      ],
    },
  },
};

// The demo's own buttons and labels.
export const UI = {
  en: {
    title: 'Qadimoon: the demo', heading: 'Qadimoon · the demo',
    phone: 'A visitor’s phone', board: 'A Liwa cafe’s screen', gaps: 'The gap map',
    phoneFrame: 'The visitor app, playing an example day', boardFrame: 'The cafe’s screen, with example data', gapsFrame: 'The gap map',
    pause: 'Pause', play: 'Play', back: 'Back', next: 'Next', other: 'عربي', otherName: 'Switch to Arabic',
    scene: 'Scene {n} of {all}', example: 'Example data. Nothing is saved or sent.',
    keys: 'Space pauses. The arrow keys go back and next.',
    byline: 'How it works, scene by scene', tryIt: 'Try it on your phone', qr: 'QR code for the live app',
    sound: 'Sound', soundOn: 'on', soundOff: 'off',
    controls: 'Demo controls', progress: 'Progress through the demo',
  },
  ar: {
    title: 'قادمون: العرض', heading: 'قادمون · العرض',
    phone: 'هاتف زائر', board: 'شاشة مقهى في ليوا', gaps: 'خريطة الفجوات',
    phoneFrame: 'تطبيق الزائر، يعرض يومًا تجريبيًا', boardFrame: 'شاشة المقهى، ببيانات تجريبية', gapsFrame: 'خريطة الفجوات',
    pause: 'إيقاف مؤقت', play: 'تشغيل', back: 'السابق', next: 'التالي', other: 'EN', otherName: 'Switch to English',
    scene: 'المشهد {n} من {all}', example: 'بيانات تجريبية. لا يُحفظ شيء ولا يُرسل.',
    keys: 'المسافة توقف العرض مؤقتًا. والأسهم للسابق والتالي.',
    byline: 'كيف يعمل، مشهدًا بمشهد', tryIt: 'جرّبه على هاتفك', qr: 'رمز QR للتطبيق',
    sound: 'الصوت', soundOn: 'يعمل', soundOff: 'متوقف',
    controls: 'أزرار العرض', progress: 'التقدم في العرض',
  },
};

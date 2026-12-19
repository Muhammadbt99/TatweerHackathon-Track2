// The words of the self-playing demo, in English and Arabic.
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
      en: 'Tap a train time from the timetable, or type the times on your ticket.',
      ar: 'اضغط على موعد قطار من الجدول، أو اكتب مواعيد تذكرتك.',
    },
  },
  day: {
    kicker: { en: 'The visitor · My day', ar: 'الزائر · يومي' },
    main: { en: 'A plan that ends on time: leave by {leaveBy} for the {depart} train.', ar: 'خطة تنتهي في وقتها: غادر قبل {leaveBy} لتلحق بقطار {depart}.' },
    fallback: { en: 'A plan for the day that gets them back for the train home.', ar: 'خطة لليوم تعيدهم في الوقت لقطار العودة.' },
    sub: { en: 'Local businesses in your day: {local}. And if a later train home gives more time, it says so.', ar: 'مشاريع محلية في يومك: {local}. وإذا كان قطار عودة أحدث يمنحك وقتًا أطول، ينبّهك إليه.' },
    subFallback: { en: 'Liwa’s own places come first. And if a later train home gives more time, it says so.', ar: 'أماكن ليوا أولًا. وإذا كان قطار عودة أحدث يمنحك وقتًا أطول، ينبّهك إليه.' },
  },
  cost: {
    kicker: { en: 'The visitor · Cost of the day', ar: 'الزائر · كلفة اليوم' },
    main: { en: 'The day for {people} people: from Dh {cost}, with the train both ways and taxis.', ar: 'اليوم لـ{people} أشخاص: من {cost} درهمًا، مع القطار ذهابًا وإيابًا وسيارات الأجرة.' },
    fallback: { en: 'What the day costs: the train there and back, taxis, and any tickets.', ar: 'كلفة اليوم: القطار ذهابًا وإيابًا وسيارات الأجرة وأي تذاكر.' },
    sub: { en: 'At the lowest published fares. Food and discounts are left out, and it says so.', ar: 'بأقل الأسعار المنشورة. الطعام والخصومات غير محسوبة، وهذا مكتوب فيه.' },
  },
  near: {
    kicker: { en: 'The visitor · Near the station', ar: 'الزائر · قرب المحطة' },
    main: { en: 'Near the station: the nearest mosques, pharmacies, clinics and fuel.', ar: 'قرب المحطة: أقرب المساجد والصيدليات والعيادات ومحطات الوقود.' },
    sub: { en: 'Each with how far it is, and a map link.', ar: 'لكل منها المسافة ورابط للخريطة.' },
  },
  coming: {
    kicker: { en: 'The visitor · I’m coming', ar: 'الزائر · أنا قادم' },
    main: { en: '“I’m coming”, then Send, tells the cafe: {people}, here around {expected}.', ar: '«أنا قادم» ثم «أرسل» يخبران المقهى: {people}، يصلون نحو {expected}.' },
    fallback: { en: '“I’m coming”, then Send, tells the cafe how many, and when.', ar: '«أنا قادم» ثم «أرسل» يخبران المقهى بالعدد والوقت.' },
    sub: { en: 'No name. No phone number. Not a booking.', ar: 'بلا اسم. بلا رقم هاتف. وليس حجزًا.' },
  },
  board: {
    kicker: { en: 'The cafe owner', ar: 'صاحب المقهى' },
    main: { en: 'The cafe’s count climbs: {expectedToday} people expected today.', ar: 'يرتفع العدد على شاشة المقهى: {expectedToday} أشخاص متوقعون اليوم.' },
    fallback: { en: 'The cafe’s screen hears it at once, and its count climbs.', ar: 'تسمع شاشة المقهى ذلك فورًا، ويرتفع العدد.' },
    sub: {
      en: 'The tap travels inside this browser. Nothing is saved.',
      ar: 'تنتقل النقرة داخل هذا المتصفح. لا يُحفظ شيء.',
    },
  },
  arrivals: {
    kicker: { en: 'The cafe owner · Arrivals', ar: 'صاحب المقهى · الوصول' },
    main: { en: 'Arrivals: {people} people off the {train} train, here around {at}.', ar: 'الوصول: {people} أشخاص من قطار {train}، يصلون نحو {at}.' },
    fallback: { en: 'The owner sees who is coming, by train and time.', ar: 'يرى صاحب المقهى من القادم، بالقطار والوقت.' },
    sub: {
      en: 'When they walk in, the owner taps “They came”. That is how we will measure if the app brings visitors.',
      ar: 'عندما يدخلون، ينقر صاحب المقهى «وصلوا». هكذا نقيس إن كان التطبيق يأتي بالزوار.',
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
  help: {
    kicker: { en: 'The visitor · If something goes wrong', ar: 'الزائر · إذا حدث طارئ' },
    main: { en: 'If they miss the {depart} train home: the next train, a hotel to call, taxis and Etihad Rail.', ar: 'إذا فاتهم قطار {depart} للعودة: القطار التالي وفندق للاتصال به وسيارات الأجرة وقطارات الاتحاد.' },
    fallback: { en: 'If they miss the train home: the next train, a hotel to call, taxis and Etihad Rail.', ar: 'إذا فاتهم قطار العودة: القطار التالي وفندق للاتصال به وسيارات الأجرة وقطارات الاتحاد.' },
    sub: { en: 'And the UAE’s emergency numbers, one tap each: 999 police, 998 ambulance, 997 fire.', ar: 'وأرقام الطوارئ في الإمارات، بنقرة واحدة: 999 الشرطة، 998 الإسعاف، 997 الدفاع المدني.' },
  },
  food: {
    kicker: { en: 'The visitor · Food near the station', ar: 'الزائر · الطعام قرب المحطة' },
    main: { en: 'Menus with prices. {name} is an example, and says so.', ar: 'قوائم بالأسعار. {name} مثال خيالي، ومكتوب عليه ذلك.' },
    fallback: { en: 'Menus with prices, from local businesses. These examples are made up, and say so.', ar: 'قوائم بالأسعار من أعمال محلية. هذه الأمثلة خيالية، ومكتوب عليها ذلك.' },
    sub: { en: 'Pick dishes and the order goes to the owner on WhatsApp. Pay at pickup.', ar: 'اختر الأطباق ويصل الطلب إلى صاحب العمل عبر واتساب. الدفع عند الاستلام.' },
  },
  business: {
    kicker: { en: 'Any Liwa business · For businesses', ar: 'أي عمل في ليوا · للأعمال' },
    main: { en: '{about} today. Open by {open}.', ar: '{about} اليوم. افتح قبل {open}.' },
    fallback: { en: 'When do visitors come, and how many? Two weeks ahead, for any shop or cafe.', ar: 'متى يأتي الزوار، وكم عددهم؟ أسبوعان مقدمًا، لأي متجر أو مقهى.' },
    sub: {
      en: 'From train times, 400 seats a train, ticket sales, holidays and weather. An estimate.',
      ar: 'من مواعيد القطار و400 مقعد لكل قطار ومبيعات التذاكر والعطل والطقس، وهو تقدير.',
    },
  },
  listing: {
    kicker: { en: 'Any Liwa business · Add your business', ar: 'أي عمل في ليوا · أضف نشاطك' },
    main: { en: 'Any shop or cafe can add itself, free.', ar: 'أي متجر أو مقهى يمكنه إضافة نفسه مجانًا.' },
    sub: { en: 'A menu with prices, photos and WhatsApp. No account. Train visitors see it under Food near the station.', ar: 'قائمة بالأسعار وصور وواتساب. بلا حساب. يراها زوار القطار في «الطعام قرب المحطة».' },
  },

  close: {
    kicker: { en: 'What is real', ar: 'ما هو حقيقي' },
    main: { en: 'What is real, and what is an example.', ar: 'ما هو حقيقي، وما هو مثال.' },
    sub: { en: 'Try it on your phone: scan the code.', ar: 'جرّبه على هاتفك: امسح الرمز.' },
  },
};

// The last card: what is real today, and what is an example (JUDGES.md, "What is real").
export const HONEST = {
  real: {
    title: { en: 'Real today', ar: 'حقيقي اليوم' },
    items: {
      en: [
        'The real app you just watched, working offline',
        'Train times and places, each with a source',
        'Two weeks of visitor estimates for any business',
        'Tried by 3 people outside our team, on video calls',
        'Of 50 people a volunteer asked, 28 would use it and 16 said maybe',
        'A farm in Liwa agreed in writing to be listed',
      ],
      ar: [
        'التطبيق الحقيقي الذي شاهدته، ويعمل بلا إنترنت',
        'مواعيد القطارات والأماكن، ولكل منها مصدر',
        'تقديرات الزوار لأسبوعين لأي عمل',
        'جرّبه 3 أشخاص من خارج فريقنا عبر مكالمات فيديو',
        'سأل متطوع 50 شخصًا: 28 سيستخدمونه و16 قالوا ربما',
        'مزرعة في ليوا وافقت كتابيًا على إدراجها',
      ],
    },
  },
  example: {
    title: { en: 'Examples and estimates', ar: 'أمثلة وتقديرات' },
    items: {
      en: [
        'The cafe, its visitors and the menus shown are made up',
        'Visitor numbers are our estimates, from published ticket sales',
        'Next: a four-week pilot with one Liwa cafe and one driver',
      ],
      ar: [
        'المقهى وزواره والقوائم المعروضة خيالية',
        'أعداد الزوار تقديرات منا، من مبيعات التذاكر المنشورة',
        'التالي: تجربة لأربعة أسابيع مع مقهى واحد وسائق واحد في ليوا',
      ],
    },
  },
};

// The demo's own buttons and labels.
export const UI = {
  en: {
    title: 'Qadimoon: the demo', heading: 'Qadimoon · the demo',
    phone: 'A visitor’s phone', board: 'A Liwa cafe’s screen', biz: 'For businesses',
    phoneFrame: 'The visitor app, playing an example day', boardFrame: 'The cafe’s screen, with example data', bizFrame: 'The page for businesses',
    pause: 'Pause', play: 'Play', back: 'Back', next: 'Next', other: 'عربي', otherName: 'Switch to Arabic',
    scene: 'Scene {n} of {all}', example: 'Example data. Nothing is saved or sent.',
    keys: 'Space pauses. The arrow keys go back and next.',
    byline: 'How it works, scene by scene', tryIt: 'Try it on your phone', qr: 'QR code for the live app',
    sound: 'Sound', soundOn: 'on', soundOff: 'off',
    controls: 'Demo controls', progress: 'Progress through the demo',
  },
  ar: {
    title: 'قادمون: العرض', heading: 'قادمون · العرض',
    phone: 'هاتف زائر', board: 'شاشة مقهى في ليوا', biz: 'للأعمال',
    phoneFrame: 'تطبيق الزائر، يعرض يومًا تجريبيًا', boardFrame: 'شاشة المقهى، ببيانات تجريبية', bizFrame: 'صفحة الأعمال',
    pause: 'إيقاف', play: 'تشغيل', back: 'السابق', next: 'التالي', other: 'EN', otherName: 'Switch to English',
    scene: 'المشهد {n} من {all}', example: 'بيانات تجريبية. لا يُحفظ شيء ولا يُرسل.',
    keys: 'مفتاح المسافة يوقف العرض مؤقتًا، والأسهم للسابق والتالي.',
    byline: 'كيف يعمل، مشهدًا بمشهد', tryIt: 'جرّبه على هاتفك', qr: 'رمز QR للتطبيق',
    sound: 'الصوت', soundOn: 'يعمل', soundOff: 'متوقف',
    controls: 'أزرار العرض', progress: 'التقدم في العرض',
  },
};

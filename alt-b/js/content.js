// What Noa says at each step. Every Hebrew text here is a proposal for Amir (see alt-b/README.md).
import { MIN, KITCHENS, PREHEAT, recipe as makeRecipe } from './plan.js';

export const STAGES = {
  refresh: { name: 'רענון', flex: true },
  feed: { name: 'האכלה', flex: true },
  dough: { name: 'בצק', flex: false },
  shape: { name: 'עיצוב', flex: false },
  oven: { name: 'תנור', flex: true },
  eat: { name: 'פורסים', flex: true },
  grow: { name: 'מחמצת', flex: true },
};

const FOLDS = 4;

// One bake's steps, from its anchor times. check: a checkpoint where Noa asks what the baker sees.
export function buildSteps(a, rec, kitchen, focus) {
  const k = KITCHENS[kitchen] || KITCHENS.mild;
  const s = [];
  a.wakes.forEach((t, i) => s.push({
    id: `wake${i + 1}`, stage: 'refresh', at: t,
    title: a.wakes.length > 1 ? `האכלת התעוררות ${i + 1}` : 'האכלת התעוררות',
    body: [
      i === 0 ? 'מוציאים את המחמצת מהמקרר.' : 'המחמצת תפחה מאז ההאכלה הקודמת.',
      'משליכים את רובה ומשאירים בצנצנת 20 גרם.',
      'מוסיפים 20 גרם קמח ו־20 גרם מים, מערבבים ומכסים.',
    ],
    why: 'מחמצת שישנה במקרר איטית. האכלה בטמפרטורת החדר מעירה אותה, כדי שתתפח בזמן ביום הבצק.',
  }));
  s.push({
    id: 'feed', stage: 'feed', at: a.F, title: 'האכלה סופית',
    body: [
      a.slow
        ? 'בצנצנת נקייה מערבבים 10 גרם מחמצת, 50 גרם קמח ו־50 גרם מים. היחס הגבוה מאט את המחמצת, כדי שתגיע לשיא בזמן לבצק.'
        : 'בצנצנת נקייה מערבבים 15 גרם מחמצת, 40 גרם קמח ו־40 גרם מים.',
      'מסמנים את הגובה בגומייה או בטוש.',
      'את שאר המחמצת מחזירים למקרר.',
    ],
    why: `זו המחמצת שתיכנס לבצק. במטבח של כ־${k.temp}° היא מגיעה לשיא בתוך כ־${Math.round((a.slow ? k.peak * 1.8 : k.peak) / 3600000)} שעות, והסימון יראה כמה תפחה.`,
  });
  s.push({
    id: 'starter', stage: 'dough', at: a.M, title: 'בודקים את המחמצת', check: 'starter',
    body: ['הגיע הזמן לבצק. קודם מסתכלים על הצנצנת: מה רואים?'],
    why: 'מחמצת בשיא מלאה בגז ובשמרים פעילים. אם היא עוד לא שם, הבצק יתפח לאט והלחם ייצא דחוס.',
  });
  s.push({
    id: 'mix', stage: 'dough', at: a.M, title: 'ערבוב',
    body: [
      `בקערה גדולה: ${rec.bread} גרם קמח לחם, ${rec.whole} גרם קמח מלא, ${rec.mixWater} גרם מים פושרים ו־${rec.starter} גרם מחמצת.`,
      'מערבבים ביד רטובה עד שאין קמח יבש, ומכסים.',
      `שומרים בצד ${rec.saltWater} גרם מים ו־${rec.salt} גרם מלח.`,
    ],
    why: 'הקמח סופג מים בחצי השעה הראשונה והגלוטן מתחיל להיבנות לבד. לכן אין לישה.',
  });
  s.push({
    id: 'salt', stage: 'dough', at: a.M + 30 * MIN, title: 'מוסיפים מלח',
    body: [
      `מפזרים את ${rec.salt} גרם המלח ואת ${rec.saltWater} גרם המים על הבצק.`,
      'צובטים ומקפלים ביד רטובה כ־2 דקות, עד שהמלח נעלם.',
    ],
    why: 'המלח מחזק את הגלוטן ומאט את השמרים, ולכן נכנס אחרי שהקמח ספג מים.',
  });
  for (let i = 1; i <= FOLDS; i++) {
    s.push({
      id: `fold${i}`, stage: 'dough', at: a.M + (30 + 30 * i) * MIN, title: `קיפול ${i} מתוך ${FOLDS}`,
      body: [
        'ביד רטובה אוחזים בקצה הבצק, מותחים למעלה ומקפלים אל המרכז.',
        'מסובבים את הקערה רבע סיבוב, ארבע פעמים, ומכסים.',
      ].concat(i === FOLDS ? ['זה הקיפול האחרון. מעכשיו הבצק תופח לבד.'] : []),
      why: i === 1
        ? 'הקיפולים בונים את הגלוטן, הרשת שתחזיק את הגז. הבצק יהיה חלק יותר בכל קיפול.'
        : 'כל קיפול מוסיף חוזק. אם הבצק כבר מחזיק צורה וחלק, אפשר לדלג על הקיפול האחרון.',
      skippable: i >= 2,
    });
  }
  s.push({
    id: 'rise', stage: 'shape', at: a.B, title: 'בודקים את הבצק', check: 'rise',
    body: [
      'מסתכלים על הבצק מהצד: כמה גדל מאז הערבוב?',
      `במטבח של כ־${k.temp}° מכוונים לגידול של ${k.rise[0]}–${k.rise[1]}%. הבצק תפוח, רוטט כשמנערים את הקערה, ויש בועות בשוליים.`,
    ],
    why: 'סוף התפיחה קובע את הלחם יותר מכל צעד אחר. בצק חם צריך לגדול פחות, בצק קר יותר. לכן בודקים את הבצק, לא את השעון.',
  });
  s.push({
    id: 'preshape', stage: 'shape', at: a.B, title: 'עיצוב ראשון',
    body: [
      'הופכים את הבצק על משטח לא מקומח.',
      'בעזרת מגרדת אוספים אותו לכדור רפוי, ומשאירים 25 דקות, מכוסה.',
    ],
    why: 'העיצוב הראשון מארגן את הבצק. המנוחה מרפה את הגלוטן, כדי שהעיצוב השני לא יקרע אותו.',
  });
  s.push({
    id: 'shape', stage: 'shape', at: a.B + 30 * MIN, title: 'עיצוב שני ומקרר',
    body: [
      'מקמחים את פני הבצק והופכים.',
      'מקפלים את הצדדים אל המרכז, ומגלגלים מלמעלה למטה בחוזקה.',
      'מעבירים לקערה עם מגבת מקומחת, התפר כלפי מעלה. מכסים בשקית ומכניסים למקרר.',
    ].concat(focus === 'shape' ? [
      'הפעם מתמקדים במתח: בכל גלגול מושכים את הבצק אליכם על המשטח. פני הכיכר נמתחים וחלקים, כמו בלון.',
    ] : []),
    why: 'המתח על פני הכיכר הוא מה שמחזיק אותה גבוהה בתנור. המקרר מאט את התפיחה, מוסיף טעם ומקל על החריצה.',
  });
  s.push({
    id: 'preheat', stage: 'oven', at: a.O - PREHEAT, title: 'חימום התנור',
    body: [
      'מכניסים לתנור סיר עם מכסה ומחממים ל־250° למשך 45 דקות.',
      'הבצק נשאר במקרר בינתיים.',
    ],
    why: 'סיר לוהט ומכוסה שומר את האדים של הבצק. האדים משאירים את הקרום רך בדקות הראשונות, והכיכר נפתחת למעלה.',
  });
  s.push({
    id: 'poke', stage: 'oven', at: a.O, title: 'בדיקת אצבע', check: 'poke',
    body: ['מוציאים את הבצק מהמקרר. לוחצים באצבע מקומחת לעומק סנטימטר: מה קורה?'],
    why: 'השקע מראה כמה כוח נשאר בבצק. אחרי לילה במקרר הבדיקה סלחנית, ובכל מקרה אופים עכשיו. התשובה עוזרת בסיכום.',
  });
  s.push({
    id: 'bake', stage: 'oven', at: a.O, title: 'לתנור',
    body: [
      'הופכים את הבצק על נייר אפייה וחורצים חריץ אחד לאורכו, בעומק חצי סנטימטר.',
      'מורידים לסיר בעזרת הנייר, מכסים ואופים 20 דקות.',
    ],
    why: 'החריץ מכוון את המקום שבו הכיכר תיפתח. בלעדיו היא נקרעת בצד.',
  });
  s.push({
    id: 'uncover', stage: 'oven', at: a.O + 20 * MIN, title: 'מסירים את המכסה',
    body: ['מסירים את המכסה, מורידים ל־230° ואופים עוד 20–25 דקות, עד קרום חום כהה.'],
    why: 'בלי המכסה האדים יוצאים והקרום מתייבש ומשחים. קרום כהה הוא טעם, לא שריפה.',
  });
  s.push({
    id: 'out', stage: 'oven', at: a.O + 45 * MIN, title: 'מוציאים מהתנור',
    body: ['מוציאים את הלחם לרשת. אין לחתוך אותו לפחות שעתיים.'],
    why: 'הפנים עוד נאפים מהחום. לחם שנחתך חם נעשה דביק בפנים.',
  });
  s.push({
    id: 'eat', stage: 'eat', at: a.eat, title: 'פורסים', check: 'crumb',
    body: ['הגיע הזמן לפרוס. מצלמים פרוסה מהאמצע, או בוחרים מה הכי דומה לה:'],
    why: 'הפנים של הלחם מספרים מה קרה בתפיחה. מהם נדע מה לשנות בפעם הבאה.',
  });
  return s.map((x) => ({ ...x, status: 'pending' }));
}

export function recipeFor(profile) {
  return makeRecipe(profile.water || 70);
}

// Checkpoint answers, with the picture that illustrates each one (see art.js).
export const CHECKS = {
  starter: [
    { id: 'flat', label: 'שטוחה, מעט בועות', art: 'jar:flat' },
    { id: 'peak', label: 'תפחה, כיפה מלאה בועות', art: 'jar:peak' },
    { id: 'fallen', label: 'תפחה ושקעה', art: 'jar:fallen' },
  ],
  rise: [
    { id: '10', label: 'כמעט לא גדל', art: 'bowl:10' },
    { id: '30', label: 'גדל בכשליש', art: 'bowl:30' },
    { id: '50', label: 'גדל בחצי', art: 'bowl:50' },
    { id: '90', label: 'כמעט הכפיל', art: 'bowl:90' },
  ],
  poke: [
    { id: 'fast', label: 'חוזר מיד', art: 'poke:fast' },
    { id: 'slow', label: 'חוזר לאט, נשאר שקע קטן', art: 'poke:slow' },
    { id: 'stays', label: 'השקע נשאר', art: 'poke:stays' },
  ],
  crumb: [
    { id: 'open', label: 'אוורירי ואחיד', art: 'crumb:open' },
    { id: 'dense', label: 'דחוס ודביק', art: 'crumb:dense' },
    { id: 'tunnel', label: 'חורים גדולים למעלה', art: 'crumb:tunnel' },
    { id: 'flat', label: 'שטוח ורחב', art: 'crumb:flat' },
  ],
  grow: [
    { id: 'none', label: 'אין בועות', art: 'jar:none' },
    { id: 'some', label: 'מעט בועות', art: 'jar:flat' },
    { id: 'double', label: 'תפחה פי שניים', art: 'jar:peak' },
  ],
};

// Questions the baker can tap instead of typing. Each one is answered by diagnose.js.
export const TOPICS = [
  'הבצק דביק',
  'הבצק לא תופח',
  'המחמצת לא מבעבעת',
  'לא אהיה בבית',
  'שכחתי את המלח',
  'למה זה לוקח יומיים?',
];

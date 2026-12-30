import { COURSES } from "@/data/courses";

/**
 * منطق ردود مساعد Mindivora — نقي وقابل للاختبار.
 * بيفهم السن بالأرقام العربية والمشرقية وبالكلمات، وبيفتكر سن الطالب
 * والكورس اللي اتكلم عنه في نفس المحادثة، وبيرشح مستويات محددة
 * حسب مسارات السن الحقيقية في الموقع بدل الرد العام.
 */

export type ChatContext = { age?: number; courseSlug?: string };
export type ChatReply = { text: string; context: ChatContext };

export const KB_AR =
  "Mindivora أكاديمية STEAM أونلاين للأطفال والشباب من 7 إلى 18 سنة. الكورسات: Robotics (5 مستويات)، Game Development (6)، Mobile Development (6)، Web Development (12)، 3D Design (11). مسارات السن: Web من 7-11 مستويات 1-3، 12-14 مستويات 4-7، 15-18 مستويات 8-12. و3D Design من 7-10 مستويات 1-3، 11-13 مستويات 4-6، 13-18 مستويات 7-11. المستوى الواحد 8 حصص، الحصة 90 دقيقة، حصتين في الأسبوع (4 أسابيع). المجموعة بحد أقصى 6 طلاب. السعر 980 جنيه للمستوى بدل 1400 بخصم رأس السنة 30% حتى 7 يناير 2027. فيه حصة تجريبية مجانية، وتقارير شهرية لولي الأمر. الحجز من صفحة الحجز في الموقع. كل الكورسات أونلاين بالكامل وشغالة طول الوقت على مدار السنة، مفيش مكان حضوري.";
export const KB_EN =
  "Mindivora is an online STEAM academy for ages 7-18. Courses: Robotics (5 levels), Game Development (6), Mobile Development (6), Web Development (12), 3D Design (11). Age tracks: Web 7-11 levels 1-3, 12-14 levels 4-7, 15-18 levels 8-12. 3D Design 7-10 levels 1-3, 11-13 levels 4-6, 13-18 levels 7-11. Each level is 8 sessions, 90 minutes each, 2 per week (4 weeks). Max 6 students per group. Price EGP 980 per level instead of 1,400 (30% New Year discount until January 7, 2027). Free trial session available, monthly parent reports. Booking is on the website booking page. All courses are fully online and run all year round; there is no physical location.";

export function normalize(s: string) {
  return s
    .toLowerCase()
    // أرقام عربية مشرقية ٠١٢٣٤٥٦٧٨٩ وفارسية ۰۱۲۳۴۵۶۷۸۹ -> غربية
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[ً-ٰٟ]/g, "")
    .replace(/[إأآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي");
}
const has = (q: string, words: string[]) => words.some((w) => q.includes(normalize(w)));

const COURSE_KEYS: Record<string, string[]> = {
  robotics: ["روبوت", "روبوتيكس", "robot", "arduino", "اردوينو", "الكترونيات", "electronics"],
  "game-development": ["لعبه", "العاب", "جيم", "game", "unity", "scratch", "سكراتش"],
  "mobile-development": ["موبايل", "تطبيق", "ابلكيشن", "mobile", "app", "flutter", "اندرويد", "android"],
  "web-development": ["ويب", "موقع", "برمجه مواقع", "web", "website", "html"],
  "3d-design": ["ثري دي", "ثلاثي", "تصميم", "3d", "tinkercad", "طباعه"],
};

export function detectCourse(q: string): string | undefined {
  for (const c of COURSES) if (has(q, COURSE_KEYS[c.slug] ?? [])) return c.slug;
  return undefined;
}

// السن بالكلمات (مصري وفصحى وإنجليزي)
const AGE_WORDS: Record<string, number> = {
  "سبعه": 7, "سبع": 7, "تمانيه": 8, "ثمانيه": 8,
  "تمن": 8, "تسعه": 9, "عشره": 10, "عشر": 10,
  "حداشر": 11, "احد عشر": 11, "اتناشر": 12, "اثنا عشر": 12,
  "اثني عشر": 12, "تلاتاشر": 13, "تلتاشر": 13, "ثلاثة عشر": 13,
  "اربعتاشر": 14, "اربعة عشر": 14, "خمستاشر": 15, "خمسة عشر": 15,
  "ستاشر": 16, "ستة عشر": 16, "سبعتاشر": 17, "سبعة عشر": 17,
  "تمنتاشر": 18, "ثمانية عشر": 18, "تمنطاشر": 18, "تسعتاشر": 19,
  "تسعة عشر": 19, "عشرين": 20, "seven": 7, "eight": 8,
  "nine": 9, "ten": 10, "eleven": 11, "twelve": 12,
  "thirteen": 13, "fourteen": 14, "fifteen": 15, "sixteen": 16,
  "seventeen": 17, "eighteen": 18,
};

export function parseAge(raw: string): number | undefined {
  const q = normalize(raw);
  const ageContext = has(q, ["سن", "سنه", "سنين", "عمر", "عنده", "عندها", "age", "years", "year old", "old", "ابني", "بنتي", "ابنك", "بنتك", "طفل"]);
  const nums = [...q.matchAll(/\d{1,2}/g)].map((m) => parseInt(m[0], 10));
  for (const n of nums) {
    if (n < 4 || n > 25) continue;
    // رقم لوحده في رسالة قصيرة (متابعة) أو جنبه سياق سن
    if (ageContext || q.replace(/\d/g, "").trim().length <= 6) return n;
  }
  for (const [w, n] of Object.entries(AGE_WORDS).sort((a, b) => b[0].length - a[0].length)) {
    if (q.includes(normalize(w)) && (ageContext || q.trim().split(/\s+/).length <= 4)) return n;
  }
  return undefined;
}

function priceText(ar: boolean) {
  return ar
    ? "سعر المستوى الواحد 980 جنيه بدل 1400 بخصم رأس السنة 30% حتى 7 يناير 2027، والمستوى 8 حصص، الحصة 90 دقيقة، حصتين في الأسبوع."
    : "One level is EGP 980 instead of 1,400 (30% New Year discount until January 7, 2027): 8 sessions, 90 minutes each, 2 per week.";
}

const trialAr = "احجز حصة تجريبية مجانية وهنقيّم مستواه ونبدأ من النقطة الصح.";
const trialEn = "Book a free trial session and we will assess their level and start at exactly the right point.";

/** ترشيح محدد لكورس وسن معينين حسب مسارات الموقع. */
export function recommend(age: number, slug: string | undefined, ar: boolean): string {
  if (age < 7)
    return ar
      ? `كورساتنا بتبدأ من سن 7 سنين، فسن ${age} لسه صغير شوية عليها. أول ما يتم 7 يقدر يبدأ على طول، ولو حابب نتابع معاك وقتها احجز وسيب بياناتك وهنكلمك.`
      : `Our courses start at age 7, so ${age} is a little young yet. As soon as they turn 7 they can start right away.`;
  if (age > 18)
    return ar
      ? `كورساتنا مصممة من سن 7 إلى 18 سنة. سن ${age} بره النطاق ده، بس كلمنا على واتساب من زرار «تواصل معانا» وهنشوف أنسب حاجة ليه.`
      : `Our courses are designed for ages 7-18. Age ${age} is outside that range, but message us on WhatsApp via the contact button and we will see what fits best.`;

  if (slug === "web-development") {
    const [lo, hi] = age <= 11 ? [1, 3] : age <= 14 ? [4, 7] : [8, 12];
    return ar
      ? `لسن ${age} سنة، كورس Web Development المناسب ليه مسار المستويات ${lo} إلى ${hi} من 12 مستوى. ${age >= 15 ? "ده المسار المتقدم: بيشتغل زي مطور محترف، صفحات تفاعلية وتطبيقات ويب وخوادم." : age >= 12 ? "هيبني مواقع متجاوبة وبيانات حقيقية من الإنترنت." : "هيبدأ بصفحته الأولى ويخليها جميلة وتفاعلية."} ${priceText(ar)} ${trialAr}`
      : `For age ${age}, Web Development fits levels ${lo}-${hi} of 12. ${priceText(ar)} ${trialEn}`;
  }
  if (slug === "3d-design") {
    const [lo, hi] = age <= 10 ? [1, 3] : age < 13 ? [4, 6] : [7, 11];
    return ar
      ? `لسن ${age} سنة، كورس 3D Design المناسب ليه مسار المستويات ${lo} إلى ${hi} من 11 مستوى. ${age >= 13 ? "ده مسار التصميم الاحترافي: نمذجة سريعة وواثقة وتصميم منتجات حقيقية من الفكرة للمنتج النهائي." : age >= 11 ? "هيصمم بمقاسات دقيقة ونماذج بتتحرك وتنور ويطبع منتج حقيقي." : "هيبدأ بنماذج ثلاثية الأبعاد بسيطة على Tinkercad وتحديات تصميم ممتعة."} ${priceText(ar)} ${trialAr}`
      : `For age ${age}, 3D Design fits levels ${lo}-${hi} of 11. ${priceText(ar)} ${trialEn}`;
  }
  if (slug === "robotics") {
    const start =
      age <= 9 ? "يبدأ من المستوى 1 (Basic Electronics) ويتعلم الدوائر الكهربائية بمشاريع بسيطة وممتعة"
      : age <= 12 ? "يبدأ من المستوى 1 أو 2 (Arduino Fundamentals) حسب خبرته، ويبرمج روبوتات بحساسات"
      : age <= 15 ? "الأنسب ليه المستوى 2 أو 3 (Arduino with Sensors) لو عنده أساسيات، ولو مبتدئ خالص يبدأ من المستوى 1 بسرعة أكبر تناسب سنه"
      : "الأنسب ليه المسار المتقدم: المستوى 4 (ESP32 وإنترنت الأشياء) أو المستوى 5 (AI with Electronics) حسب خبرته، ولو مبتدئ هنغطي الأساسيات بسرعة في الأول";
    return ar
      ? `لسن ${age} سنة في Robotics: ${start}. الكورس 5 مستويات لحد روبوت ذكي بالذكاء الاصطناعي. ${priceText(ar)} ${trialAr}`
      : `For age ${age} in Robotics (5 levels up to an AI robot), the free trial assessment will place them at the right level${age >= 16 ? " — likely the advanced ESP32/IoT or AI track" : ""}. ${priceText(ar)} ${trialEn}`;
  }
  if (slug === "game-development") {
    const start =
      age <= 9 ? "يبدأ من المستوى 1 (Game Basics with Scratch) ويعمل ألعابه الأولى"
      : age <= 12 ? "يبدأ من المستوى 2 أو 3 (PictoBlox وعوالم 3D) حسب خبرته"
      : "الأنسب ليه مسار Unity من المستوى 4 لحد 6، يعمل ألعاب 2D و3D حقيقية";
    return ar
      ? `لسن ${age} سنة في Game Development: ${start}. الكورس 6 مستويات. ${priceText(ar)} ${trialAr}`
      : `For age ${age} in Game Development (6 levels)${age >= 13 ? ", the Unity track (levels 4-6) fits best" : ""}, the free trial will confirm the exact starting level. ${priceText(ar)} ${trialEn}`;
  }
  if (slug === "mobile-development") {
    const start =
      age <= 10 ? "يبدأ من المستوى 1 (Your First Mobile App) ويعمل أول تطبيق ليه"
      : age <= 13 ? "يبدأ من المستوى 2 أو 3 (تطبيقات تفاعلية وبتفتكر البيانات) حسب خبرته"
      : "الأنسب ليه المستويات المتقدمة لحد Flutter وFigma في المستوى 5 و6، برمجة تطبيقات حقيقية وتصميم واجهات احترافية";
    return ar
      ? `لسن ${age} سنة في Mobile Development: ${start}. الكورس 6 مستويات. ${priceText(ar)} ${trialAr}`
      : `For age ${age} in Mobile Development (6 levels)${age >= 14 ? ", the advanced Flutter/Figma levels fit best" : ""}, the free trial will confirm the exact starting level. ${priceText(ar)} ${trialEn}`;
  }

  // سن معروف من غير كورس: أنسب مستوى في كل كورس لسن الطالب + سؤال اهتمام واحد
  const web = age <= 11 ? "1-3" : age <= 14 ? "4-7" : "8-12";
  const d3 = age <= 10 ? "1-3" : age < 13 ? "4-6" : "7-11";
  const robo = age <= 9 ? "المستوى 1" : age <= 12 ? "المستوى 1 أو 2" : age <= 15 ? "المستوى 2 أو 3" : "المستوى 4 أو 5 (ESP32 وAI)";
  const game = age <= 9 ? "المستوى 1 (Scratch)" : age <= 12 ? "المستوى 2 أو 3" : "مستويات 4-6 (Unity)";
  const mobile = age <= 10 ? "المستوى 1" : age <= 13 ? "المستوى 2 أو 3" : "مستويات 4-6 (لحد Flutter)";
  return ar
    ? `لسن ${age} سنة، دي أنسب بداية في كل كورس عندنا:\n• Robotics: ${robo}\n• Game Development: ${game}\n• Mobile Development: ${mobile}\n• Web Development: مستويات ${web}\n• 3D Design: مستويات ${d3}\nهو ميال لإيه أكتر؟ وأرشح لك كورس واحد بالظبط. وفي كل الأحوال ${trialAr}`
    : `For age ${age}, the best starting point in each course:\n• Robotics: ${age >= 16 ? "level 4 or 5 (ESP32 & AI)" : age >= 13 ? "level 2 or 3" : age >= 10 ? "level 1 or 2" : "level 1"}\n• Game Development: ${age >= 13 ? "levels 4-6 (Unity)" : age >= 10 ? "level 2 or 3" : "level 1 (Scratch)"}\n• Mobile Development: ${age >= 14 ? "levels 4-6 (up to Flutter)" : age >= 11 ? "level 2 or 3" : "level 1"}\n• Web Development: levels ${web}\n• 3D Design: levels ${d3}\nWhat are they most into? Either way, ${trialEn}`;
}

export function cannedReply(raw: string, ar: boolean, ctx: ChatContext): ChatReply | null {
  const q = normalize(raw);
  const price = priceText(ar);
  const age = parseAge(raw) ?? ctx.age;
  const slug = detectCourse(q) ?? ctx.courseSlug;
  const next: ChatContext = { age, courseSlug: slug };
  const done = (text: string): ChatReply => ({ text, context: next });

  const asksRecommend = has(q, ["مناسب", "يبدا", "يبدأ", "ابدأ", "ابدا", "ترشح", "ارشح", "انسب", "مستوي", "ليفل", "level", "start", "recommend", "suitable", "fit"]);
  const ageInMsg = parseAge(raw);
  const courseInMsg = detectCourse(q);
  const shortMsg = q.trim().split(/\s+/).length <= 4;

  // سن في الرسالة (أو متابعة قصيرة بسن) -> ترشيح محدد على طول، مش رد عام
  if (ageInMsg !== undefined && (asksRecommend || courseInMsg || shortMsg || has(q, ["سن", "عمر", "سنه", "سنين", "age"]))) {
    // نفس السن اتقال تاني من غير كورس: رد مختلف بيطلب الاهتمام بدل تكرار الترشيح
    if (ageInMsg === ctx.age && !courseInMsg && shortMsg)
      return done(
        ar
          ? `تمام، سن ${ageInMsg} سنة وصلني ✅ عشان أرشح لك كورس واحد بالظبط، هو ميال لإيه أكتر: روبوتات، ألعاب، تطبيقات موبايل، مواقع، ولا تصميم 3D؟`
          : `Got it, age ${ageInMsg} ✅ To pick one exact course, what are they most into: robotics, games, mobile apps, websites, or 3D design?`
      );
    return done(recommend(ageInMsg, slug, ar));
  }
  // كورس في رسالة متابعة والسن معروف من قبل -> ترشيح لنفس السن
  if (courseInMsg && ctx.age !== undefined && (asksRecommend || shortMsg))
    return done(recommend(ctx.age, courseInMsg, ar));

  // كورس معين
  if (courseInMsg) {
    const c = COURSES.find((x) => x.slug === courseInMsg)!;
    const titles = c.levels.slice(0, 3).map((l) => l.title).join("، ");
    return done(
      ar
        ? `كورس ${c.title} عندنا ${c.levels.length} مستويات، بيبدأ بـ ${titles} وبيكمل لحد مشاريع متقدمة. ${price} ابنك عنده كام سنة؟ وأقولك يبدأ من أنهي مستوى بالظبط.`
        : `${c.title} has ${c.levels.length} levels, starting with ${titles} and building up to advanced projects. ${price} How old is your child? I will tell you exactly which level to start at.`
    );
  }
  if (has(q, ["اونلاين", "online", "حضور", "مكان", "فين", "where", "عنوان", "location", "فرع"]))
    return done(
      ar
        ? "كل الكورسات أونلاين بالكامل وشغالة طول الوقت على مدار السنة، مفيش مكان حضوري. ابنك يحضر من البيت، والمجموعة صغيرة بحد أقصى 6 طلاب عشان المتابعة تبقى قوية."
        : "All courses are fully online and run all year round; there is no physical location. Your child attends from home, in small groups of max 6 students."
    );
  if (has(q, ["سعر", "بكام", "تكلفه", "فلوس", "خصم", "price", "cost", "much", "discount", "offer", "عرض"]))
    return done(price + (ar ? " وفيه حصة تجريبية مجانية قبل ما تقرر." : " A free trial session is available before you decide."));
  if (has(q, ["كورس", "كورسات", "course", "عندكم ايه", "بتقدموا", "البرامج"])) {
    if (ctx.age !== undefined) return done(recommend(ctx.age, undefined, ar));
    return done(
      ar
        ? `عندنا 5 كورسات أونلاين من سن 7 إلى 18: Robotics، Game Development، Mobile Development، Web Development، و3D Design. ${price} ابنك عنده كام سنة وبيحب إيه؟ وأرشح لك الأنسب.`
        : `We offer 5 online courses for ages 7-18: Robotics, Game Development, Mobile Development, Web Development and 3D Design. ${price} How old is your child and what do they enjoy?`
    );
  }
  if (has(q, ["تجريبي", "trial", "اجرب", "مجاني", "free"]))
    return done(
      ar
        ? "أيوه، فيه حصة تجريبية مجانية. احجزها من صفحة الحجز واختار الكورس المناسب لسن ابنك، وهنتواصل معاك لتأكيد المعاد."
        : "Yes, there is a free trial session. Book it from the booking page, choose the course that fits your child's age, and we will contact you to confirm the time."
    );
  if (has(q, ["احجز", "حجز", "اشترك", "تسجيل", "book", "join", "register", "enroll"]))
    return done(
      ar
        ? "الحجز من صفحة الحجز في الموقع: اختار الكورس والمستوى وسيب بياناتك، وهنكلمك نأكد المعاد. ولو لسه متردد، ابدأ بالحصة التجريبية المجانية."
        : "Booking is on the website booking page: choose the course and level, leave your details, and we will call to confirm. Not sure yet? Start with the free trial."
    );
  if (has(q, ["معاد", "مواعيد", "امتي", "يوم", "ساعه", "schedule", "when", "time", "days"]))
    return done(
      ar
        ? "الحصص أونلاين، حصتين في الأسبوع، الحصة 90 دقيقة، والمستوى بيخلص في 4 أسابيع. المواعيد بتتظبط حسب المجموعة المناسبة لسن ابنك بعد الحجز."
        : "Sessions are online, 2 per week, 90 minutes each, and a level finishes in 4 weeks. Exact days/times are set with the group that fits your child's age after booking."
    );
  if (has(q, ["سن", "عمر", "سنه", "age", "old", "طفل", "ابني", "بنتي"])) {
    if (ctx.age !== undefined) return done(recommend(ctx.age, slug, ar));
    return done(
      ar
        ? "كورساتنا من سن 7 إلى 18 سنة، وكل كورس متقسم مستويات حسب السن. قولي سن ابنك بالظبط (مثال: 12 سنة) واهتمامه، وأرشح لك الكورس والمستوى المناسبين على طول."
        : "Our courses are for ages 7-18, with levels matched to age. Tell me your child's exact age (e.g. 12) and interest, and I will recommend the right course and level right away."
    );
  }
  if (has(q, ["مجموعه", "عدد", "group", "students", "طلاب"]))
    return done(
      ar
        ? "المجموعة بحد أقصى 6 طلاب بس، عشان كل طالب ياخد حقه في الشرح والتطبيق والمتابعة."
        : "Groups are capped at 6 students so every student gets proper guidance and hands-on time."
    );
  if (has(q, ["تقرير", "متابعه", "تقدم", "report", "progress", "ولي الامر"]))
    return done(
      ar
        ? "بنبعت لولي الأمر تقرير شهري عن تقدم ابنه ومشاريعه، عشان تبقى شايف هو وصل لفين خطوة بخطوة."
        : "Parents receive a monthly report on their child's progress and projects."
    );
  if (has(q, ["دفع", "ادفع", "payment", "pay", "كاش", "تحويل"]))
    return done(ar ? `الدفع بيكون بعد تأكيد الحجز والتواصل معاك، و${price}` : `Payment is arranged after we confirm your booking and contact you. ${price}`);
  if (has(q, ["مستوي", "ليفل", "level", "حصص", "sessions", "مده", "duration"])) {
    if (ctx.age !== undefined) return done(recommend(ctx.age, slug, ar));
    return done(
      ar
        ? `المستوى الواحد 8 حصص في 4 أسابيع، الحصة 90 دقيقة. Robotics خمسة مستويات، Game وMobile ستة، Web اتناشر، و3D Design حداشر مستوى. قولي سن ابنك وأرشح لك المستوى المناسب. ${price}`
        : `Each level is 8 sessions over 4 weeks, 90 minutes each. Robotics has 5 levels, Game and Mobile 6, Web 12, 3D Design 11. Tell me your child's age for a level recommendation. ${price}`
    );
  }
  if (has(q, ["سلام", "اهلا", "هاي", "hello", "hi", "صباح", "مساء"]))
    return done(
      ar
        ? "أهلًا بيك في Mindivora 👋 اسألني عن الكورسات والأسعار والمواعيد، أو قولي سن ابنك واهتمامه وأرشح لك الكورس المناسب."
        : "Welcome to Mindivora 👋 Ask me about courses, prices and schedules, or tell me your child's age and interest."
    );
  if (has(q, ["شكرا", "thanks", "thank"]))
    return done(ar ? "العفو، تحت أمرك في أي وقت 🌟" : "You are welcome, anytime 🌟");
  if (has(q, ["تواصل", "رقم", "تليفون", "فيسبوك", "facebook", "contact", "phone", "واتساب", "whatsapp"]))
    return done(
      ar
        ? "تقدر تكلمنا واتساب على طول من زرار «تواصل معانا»، أو على صفحتنا على فيسبوك، أو احجز من الموقع وهنكلمك إحنا."
        : "You can WhatsApp us directly via the contact button, message our Facebook page, or book on the site and we will contact you."
    );
  return null;
}

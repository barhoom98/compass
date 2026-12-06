import type { Answer, Axis, Question, RatingField, Session } from '../types'

/**
 * بنك الأسئلة المحلي. الخيارات معرّفة كثوابت لأن محرك التقرير بيقرأ
 * «فهرس» الخيار المختار (مش النص)، فما تغيّر ترتيبها بدون ما تراجع report.ts.
 */
export const O = {
  work: ['موظف دوام كامل', 'دوام جزئي أو أكثر من شغل', 'فريلانسر أو شغل خاص', 'طالب أو بين شغلين'],
  resp: ['أولاد صغار أو مسؤوليات عيلة', 'دراسة', 'شغل أو مشروع ثاني قائم', 'ما عندي مسؤوليات ثابتة كبيرة'],
  why: ['محتاج دخل إضافي ضروري', 'بدي أمان مالي أكثر', 'بدي أستقل عن الوظيفة مع الوقت', 'بدي أستثمر مهاراتي وأفرّغ أفكاري'],
  ask: ['تقنية أو برمجة', 'تصميم أو صور أو فيديو', 'كتابة أو تسويق', 'شرح وتعليم أو نصايح بمجال شغلي'],
  years: ['أقل من سنة', 'من سنة لـ 3 سنين', 'من 3 لـ 7 سنين', 'أكثر من 7 سنين'],
  paid: ['أيوا، أكثر من مرة', 'مرة أو مرتين', 'لا، بس ساعدت ناس ببلاش', 'لا، ولا مرة'],
  started: ['ماشي بوحدة فعلياً', 'بلّشت بوحدة ووقفت', 'لسا كلها أفكار', 'ماشي بأكثر من وحدة بنفس الوقت'],
  hours: ['أقل من 3 ساعات', 'من 3 لـ 6 ساعات', 'من 6 لـ 10 ساعات', 'أكثر من 10 ساعات'],
  peak: ['الصبح بكير', 'الظهر', 'المسا', 'آخر الليل'],
  done: ['ولا وحدة', 'وحدة', 'اثنتين أو ثلاثة', 'أربعة أو أكثر'],
  stop: ['بالبداية، قبل ما أبلّش فعلياً', 'بالنص لما يروح الحماس', 'قرب النهاية، بالتفاصيل والتشطيب', 'لما تجي فكرة جديدة أحلى'],
  drive: ['موعد نهائي حقيقي', 'حدا بستناني أو بيتابعني', 'نتيجة سريعة بشوفها', 'المتعة بالشغل نفسه'],
  blocker: ['انشغلت وما ضل وقت', 'زهقت أو راح الحماس', 'خفت من النتيجة أو من رأي الناس', 'ما كنت عارف شو الخطوة الجاية'],
  support: ['أيوا، في حدا رح يتابع معي فعلاً', 'في ناس بيشجعوا بس ما بيتابعوا', 'بفضّل أشتغل لحالي', 'لا، ما في حدا'],
  draft: ['بنشرها وبحسّنها بعدين', 'بضل أعدّل فيها لأيام', 'بخبّيها وببلّش إشي جديد', 'بوخذ رأي حدا قبل'],
  critic: ['برد بهدوء وبتعلم منه', 'بتضايق بس بكمّل', 'بتضايق كثير وبفكر أوقف', 'ما بهتم'],
  camera: ['مرتاح تماماً', 'ممكن مع شوية تدريب', 'بفضّل صوتي بس، بدون وجه', 'لا، أبداً'],
  mode: ['الكتابة', 'الحكي والشرح', 'التصميم والصور', 'التصوير والمونتاج'],
  platforms: ['إنستغرام', 'تيك توك', 'يوتيوب', 'لينكدإن أو X'],
  posted: ['أيوا، وعندي جمهور صغير', 'جربت كم مرة ووقفت', 'بنشر أشياء شخصية بس', 'ولا مرة'],
  budget: ['صفر', 'أقل من 50 دولار', 'من 50 لـ 300 دولار', 'أكثر من 300 دولار'],
  income: ['خلال شهر', 'خلال 3 شهور', 'خلال 6 شهور', 'ما في استعجال، بدي أبني صح'],
  tools: ['لابتوب منيح', 'موبايل كاميرته منيحة', 'مايك أو إضاءة', 'ولا إشي خاص'],
  // حقول تقييم الفكرة
  kind: ['محتوى (منشورات أو فيديو)', 'خدمة للناس (فريلانس أو استشارة)', 'منتج رقمي (كورس، قالب، كتاب)', 'متجر أو منتج حقيقي'],
  cost: ['ببلاش تقريباً', 'أقل من 100 دولار', 'من 100 لـ 500 دولار', 'أكثر من 500 دولار'],
  firstIncome: ['خلال شهر', 'من شهر لـ 3 شهور', 'من 3 لـ 6 شهور', 'أكثر من 6 شهور'],
} as const

export const MAX_IDEAS = 5

export const RATING_FIELDS: RatingField[] = [
  { key: 'kind', label: 'نوعها', kind: 'chips', options: [...O.kind] },
  { key: 'enjoy', label: 'قديش رح تستمتع فيها؟', kind: 'scale', scale_labels: ['أبداً', 'كثير'] },
  { key: 'skill', label: 'قديش عندك المهارة اللازمة هلّق؟', kind: 'scale', scale_labels: ['ولا إشي', 'جاهز'] },
  { key: 'cost', label: 'قديش بدها مصاري لتبلّش؟', kind: 'chips', options: [...O.cost] },
  { key: 'income', label: 'إمتى واقعياً بتجيب أول دخل؟', kind: 'chips', options: [...O.firstIncome] },
]

/* ---------- قراءة الأجوبة ---------- */

export const answerOf = (s: Session, id: string): Answer | undefined => s.steps.find((x) => x.question.id === id)?.answer

/** فهرس الخيار المختار (اختيار واحد). -1 = «غير هيك» أو ما في جواب */
export function idx(s: Session, id: string, opts: readonly string[]): number {
  const a = answerOf(s, id)
  return a?.selected[0] ? opts.indexOf(a.selected[0]) : -1
}
/** فهارس الخيارات المختارة (أكثر من خيار) */
export function idxs(s: Session, id: string, opts: readonly string[]): number[] {
  return (answerOf(s, id)?.selected ?? []).map((x) => opts.indexOf(x)).filter((i) => i >= 0)
}
export const scaleOf = (s: Session, id: string): number | undefined => answerOf(s, id)?.scale
export const textOf = (s: Session, id: string) => {
  const a = answerOf(s, id)
  return [a?.selected.join('، '), a?.other, a?.text].filter(Boolean).join(' — ')
}

/** الأفكار من سؤال القائمة: سطر لكل فكرة، بدون تكرار، أول 5 */
export function ideasOf(s: Session): string[] {
  const raw = answerOf(s, 'p_list')?.text ?? ''
  const seen = new Set<string>()
  return raw
    .split(/\n|،|,|؛/)
    .map((x) => x.replace(/^[\s\-–•*\d.)]+/, '').trim())
    .filter((x) => x.length >= 2 && !seen.has(x) && seen.add(x))
    .slice(0, MAX_IDEAS)
}
export const allIdeasCount = (s: Session) =>
  (answerOf(s, 'p_list')?.text ?? '').split('\n').map((x) => x.trim()).filter((x) => x.length >= 2).length

/** ساعات الأسبوع الفعلية: لو في سؤال تدقيق، بنعتمد الأقل */
export function hoursIdx(s: Session): number {
  const first = idx(s, 't_hours', O.hours)
  const probe = idx(s, 't_probe', O.hours)
  if (probe >= 0 && first >= 0) return Math.min(first, probe)
  return probe >= 0 ? probe : first
}

/** في تناقض بين الساعات المعلنة والظروف؟ */
export function hoursLookInflated(s: Session): boolean {
  const h = idx(s, 't_hours', O.hours)
  if (h < 2) return false
  const fullTime = idx(s, 's_work', O.work) === 0
  const resp = idxs(s, 's_resp', O.resp).filter((i) => i !== 3).length
  const tired = scaleOf(s, 't_tired') ?? 0
  return fullTime || resp >= 2 || tired >= 4
}

/* ---------- تعريف الأسئلة ---------- */

type Built = Omit<Question, 'id' | 'axis' | 'source'>
interface Def {
  id: string
  axis: Axis
  /** null = تخطّى هالسؤال (حسب الأجوبة السابقة) */
  build: (s: Session) => Built | null
}

const single = (question: string, options: readonly string[], why_asking: string): Built =>
  ({ question, type: 'single', options: [...options], allow_other: true, why_asking })
const multi = (question: string, options: readonly string[], why_asking: string): Built =>
  ({ question, type: 'multi', options: [...options], allow_other: true, why_asking })
const scale = (question: string, labels: [string, string], why_asking: string): Built =>
  ({ question, type: 'scale', options: [], allow_other: false, why_asking, scale_labels: labels })
const text = (question: string, why_asking: string): Built =>
  ({ question, type: 'text', options: [], allow_other: false, why_asking })

/** ترتيب الأسئلة. أسئلة المتابعة بتظهر بس إذا الأجوبة استدعتها. */
export function definitions(s: Session): Def[] {
  const ideas = ideasOf(s)
  const ratingDefs: Def[] = ideas.map((idea, i) => ({
    id: `rate_${i}`,
    axis: 'projects',
    build: () => ({
      question: `قيّم فكرة: «${idea}»`,
      type: 'rating',
      options: [],
      allow_other: false,
      why_asking: 'تقييمك لكل فكرة على نفس المعايير هو اللي بيخليني أقارن بينهم بعدل.',
      rating: { idea, fields: RATING_FIELDS },
    }),
  }))

  return [
    // 1. القصة والخلفية
    { id: 's_work', axis: 'story', build: () => single('شو أكثر وصف بيشبه وضعك الشغلي هلّق؟', O.work, 'عشان أعرف قديش وقتك محجوز بالأساس، وشو نقطة انطلاقك.') },
    { id: 's_resp', axis: 'story', build: () => multi('شو المسؤوليات اللي بتاخد من وقتك وطاقتك بشكل ثابت؟', O.resp, 'المسؤوليات الثابتة هي اللي بتحدد الوقت الحقيقي المتاح، مش اللي بنتمناه.') },
    { id: 's_why', axis: 'story', build: () => single('ليش بدك مصدر دخل ثاني هلّق بالذات؟', O.why, 'الدافع بيغيّر التوصية: الحاجة السريعة غير بناء إشي طويل المدى.') },

    // 2. المهارات
    { id: 'k_ask', axis: 'skills', build: () => multi('بشو الناس عادةً بتطلب مساعدتك؟', O.ask, 'اللي الناس بتطلبه منك ببلاش غالباً هو أقرب إشي ممكن يدفعولك عليه.') },
    { id: 'k_years', axis: 'skills', build: () => single('كم سنة خبرة عندك بمهارتك الأقوى؟', O.years, 'الخبرة بتحدد إذا تبدأ كـ«خبير» أو كـ«حدا بيتعلم قدام الناس».') },
    { id: 'k_paid', axis: 'skills', build: () => single('حدا دفعلك قبل على مهارتك، برّا شغلك الأساسي؟', O.paid, 'أول دولار من حدا غريب أقوى دليل إنه المهارة إلها سوق.') },
    { id: 'k_teach', axis: 'skills', build: () => scale('قديش واثق إنك بتقدر تشرح مهارتك لحدا ما بيعرف عنها إشي؟', ['مش واثق أبداً', 'واثق جداً'], 'المحتوى التعليمي من أسرع الطرق لبناء جمهور، بس بده ثقة بالشرح.') },

    // 3. المشاريع والأفكار
    { id: 'p_list', axis: 'projects', build: () => text(`اكتب الأفكار والمشاريع اللي براسك هلّق، كل وحدة بسطر. (رح نقيّم أول ${MAX_IDEAS})`, 'بدي القائمة كاملة عشان أقيّم كل فكرة على نفس المعايير.') },
    ...ratingDefs,
    {
      id: 'p_keep', axis: 'projects',
      build: () => ideas.length >= 3
        ? single('لو لازم تختار وحدة بس وتشطب الباقي هلّق، أي وحدة بتختار؟', ideas.slice(0, 4), 'هاد السؤال بيكشف شو بدك فعلاً، بعيداً عن الحسابات.')
        : null,
    },
    { id: 'p_started', axis: 'projects', build: () => single('من هالأفكار، شو وضعك الفعلي؟', O.started, 'الفرق بين الفكرة والمشروع هو أول خطوة فعلية.') },

    // 4. الوقت والطاقة
    { id: 't_hours', axis: 'time', build: () => single('بأسبوع عادي (مش مثالي)، كم ساعة فعلاً بتقدر تعطي لمشروع جانبي؟', O.hours, 'أغلب الناس بيبالغوا بتقدير وقتهم. فكّر بأسبوعك الحقيقي.') },
    { id: 't_tired', axis: 'time', build: () => scale('قديش حاسس حالك مرهق هالفترة؟', ['مرتاح ومليان طاقة', 'مرهق جداً'], 'الإرهاق بيأثر على أي خطة أكثر من قلة الوقت.') },
    {
      id: 't_probe', axis: 'time',
      build: (s2) => hoursLookInflated(s2)
        ? single('خلينا نكون واقعيين: الأسبوع الماضي بالضبط، كم ساعة اشتغلت على إشي شخصي؟', O.hours, 'قلت إنه عندك ساعات كثيرة، بس ظروفك (الشغل، المسؤوليات، أو الإرهاق) بتقول غير هيك. بدي الرقم الحقيقي.')
        : null,
    },
    { id: 't_peak', axis: 'time', build: () => single('إمتى بتكون بأعلى تركيزك؟', O.peak, 'بدي أحط المهام الصعبة بالخطة بوقت ذروتك مش بوقت تعبك.') },

    // 5. سجل الإنجاز
    { id: 'r_done', axis: 'track', build: () => single('آخر 5 مشاريع شخصية بلّشت فيها، كم وحدة كمّلت للآخر؟', O.done, 'سجلّك بالإنجاز أصدق مؤشر على اللي رح يصير المرة الجاية.') },
    { id: 'r_stop', axis: 'track', build: () => single('وين عادةً بتوقف؟', O.stop, 'نقطة التوقف بتحدد نوع الدعم اللي بتحتاجه بالخطة.') },
    {
      id: 'r_blocker', axis: 'track',
      build: (s2) => idx(s2, 'r_done', O.done) >= 0 && idx(s2, 'r_done', O.done) <= 1
        ? single('آخر مرة وقفت فيها، شو أكثر إشي وقّفك؟', O.blocker, 'بما إنه أغلب مشاريعك ما كمّلت، بدي أعرف السبب الحقيقي عشان الخطة تتجنبه.')
        : null,
    },
    { id: 'r_drive', axis: 'track', build: () => multi('شو اللي بيخليك تكمّل لما تكمّل؟', O.drive, 'رح أبني الخطة حوالين اللي بيشغّلك فعلاً.') },
    { id: 'r_support', axis: 'track', build: () => single('في حدا حواليك ممكن يتابع معك أو يشجعك؟', O.support, 'المتابعة الخارجية بترفع فرصة الاستمرار كثير.') },

    // 6. الشخصية (مواقف)
    { id: 'x_draft', axis: 'personality', build: () => single('خلّصت أول نسخة من شغل وفيها عيوب. شو بتعمل غالباً؟', O.draft, 'الكمالية من أكثر الأسباب اللي بتوقف الناس على السوشال ميديا.') },
    { id: 'x_critic', axis: 'personality', build: () => single('حدا انتقد شغلك قدام الناس بتعليق. شو أقرب ردة فعل إلك؟', O.critic, 'الظهور العام بيجيب انتقاد، وبدي أعرف قديش هاد رح يأثر عليك.') },

    // 7. السوشال ميديا
    { id: 'm_camera', axis: 'social', build: () => single('شو رأيك تطلع بوجهك بالفيديو؟', O.camera, 'هاد بيحدد نوع المحتوى والمنصات المناسبة إلك.') },
    { id: 'm_mode', axis: 'social', build: () => multi('شو الطريقة الأريح إلك للتعبير؟', O.mode, 'المحتوى اللي بيطلع منك بسهولة هو اللي بتقدر تستمر فيه.') },
    { id: 'm_platforms', axis: 'social', build: () => multi('أي منصات بتستخدمها كل يوم؟', O.platforms, 'المنصة اللي بتفهم ثقافتها من جوّا بتكون أسهل للبداية.') },
    { id: 'm_posted', axis: 'social', build: () => single('نشرت محتوى قبل بشكل منتظم؟', O.posted, 'وجود جمهور ولو صغير بيغيّر نقطة البداية.') },

    // 8. الموارد والقيود
    { id: 'c_budget', axis: 'resources', build: () => single('قديش ميزانية بتقدر تصرف على البداية؟', O.budget, 'بعض الطرق بدها أدوات أو إعلانات، وبعضها بيبلّش ببلاش.') },
    { id: 'c_tools', axis: 'resources', build: () => multi('شو الأدوات اللي عندك هلّق؟', O.tools, 'ما بدي أقترح إشي بده معدات مش موجودة.') },
    { id: 'c_income', axis: 'resources', build: () => single('إمتى بدك تشوف أول دخل؟', O.income, 'التوقيت بيغيّر التوصية: خدمة بتجيب دخل أسرع من بناء جمهور.') },
    { id: 'c_risk', axis: 'resources', build: () => scale('قديش بتتحمل مخاطرة (وقت أو مصاري) على إشي مش مضمون؟', ['ما بتحمل أبداً', 'بتحمل كثير'], 'رح أوازن بين الأفكار حسب قديش مريح إلك تخاطر.') },
  ]
}

import type { Session, Trait } from '../types'
import type { Report } from '../engine/reportSchema'
import { scoreBigFive, type TraitScore } from '../engine/bigfive'
import { O, answerOf, hoursIdx, hoursLookInflated, ideasOf, allIdeasCount, idx, idxs, scaleOf, MAX_IDEAS } from './bank'

/**
 * محرك التقرير المحلي: قواعد ثابتة وشفافة، بدون ذكاء اصطناعي.
 * كل رقم إله سبب ودليل من أجوبتك.
 */

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const q = (s: string) => `«${s}»`
const pick = <T,>(arr: readonly T[], i: number, fallback: T): T => (i >= 0 && i < arr.length ? arr[i] : fallback)

/* ---------- الشخصية ---------- */

const TRAIT_NOTES: Record<Trait, [string, string, string]> = {
  O: [
    'بتحب الواضح والمجرّب. هاد ممتاز للاستمرار: اختار قالب محتوى ثابت وكرّره، وما تضيّع وقت بالتجريب الكثير.',
    'عندك توازن بين الفضول والعملية. جرّب صيغة جديدة وحدة بالشهر بس، والباقي ثابت.',
    'فضولك عالي وبتنجذب لأفكار كثيرة. هاد مصدر إبداع، وكمان سبب التشتت. ثبّت القالب وبدّل المواضيع جوّاه بدل ما تبدّل المشروع.',
  ],
  C: [
    'الالتزام الذاتي مش نقطة قوتك، وهاد طبيعي. لا تعتمد على الحماس: حط مواعيد نشر علنية وحدا يتابعك.',
    'التزامك متوسط: بتمشي منيح لما يكون في موعد خارجي. اربط كل أسبوع بموعد واضح.',
    'منظّم وملتزم. خطر عليك الكمالية: حط حد أقصى للوقت لكل منشور وانشر حتى لو مش «كامل».',
  ],
  E: [
    'بتشحن من الهدوء. الكتابة والمحتوى المسجّل أنسب إلك من البث المباشر والتفاعل المستمر.',
    'مرتاح بالحالتين. فيك تمزج بين محتوى مسجّل وتفاعل محدود بالتعليقات.',
    'بتشحن من الناس. المحتوى اللي فيه حكي وتفاعل (فيديو، لايف، تعليقات) رح يعطيك طاقة.',
  ],
  A: [
    'مباشر وصريح. هاد بيخلي آراءك واضحة ومميزة بالمحتوى، بس انتبه لنبرة الرد على التعليقات.',
    'متوازن بين التعاون والحزم. مناسب لتقديم خدمة بدون ما تعطي كلشي ببلاش.',
    'متعاون ومتعاطف، وهاد بيخلي المحتوى التعليمي والمساعدة إلك طبيعيين. انتبه لا تقول «نعم» لكل طلب مجاني.',
  ],
  N: [
    'هادي تحت الضغط. التعليقات السلبية غالباً ما رح توقفك، وهاي ميزة كبيرة على السوشال ميديا.',
    'بتتأثر بالضغط بشكل معتدل. خلي متابعة الأرقام مرة بالأسبوع بس، مش كل يوم.',
    'بتتأثر بالضغط بسرعة. ابدأ بصيغة فيها ظهور أقل، وخلي أول شهر بدون ما تتابع الأرقام يومياً.',
  ],
}
const levelIdx = (t: TraitScore) => (t.level === 'منخفض' ? 0 : t.level === 'مرتفع' ? 2 : 1)
const traitOf = (traits: TraitScore[], k: Trait) => traits.find((t) => t.key === k)!
const high = (t: TraitScore) => t.level === 'مرتفع'
const low = (t: TraitScore) => t.level === 'منخفض'

function personalitySummary(tr: TraitScore[]): string {
  const O_ = traitOf(tr, 'O'), C = traitOf(tr, 'C'), E = traitOf(tr, 'E'), N = traitOf(tr, 'N')
  const parts: string[] = []
  if (high(O_) && !high(C)) parts.push('شخص فضولي بيحب الأفكار الجديدة أكثر من تشطيبها')
  else if (high(O_) && high(C)) parts.push('شخص فضولي ومنظّم بنفس الوقت، وهاد مزيج نادر')
  else if (high(C)) parts.push('شخص عملي وملتزم بيحب يخلّص اللي بيبلّش فيه')
  else parts.push('شخص عملي ومرن')
  parts.push(low(E) ? 'بيشتغل أحسن لحاله وبهدوء' : high(E) ? 'بياخد طاقة من الناس' : 'مرتاح لحاله ومع الناس')
  if (high(N)) parts.push('وبيتأثر بالضغط والتعليقات أكثر من غيره')
  else if (low(N)) parts.push('وما بيهتز بسهولة تحت الضغط')
  return parts.join('، ') + '.'
}

/* ---------- مؤشر القدرة على الإنجاز ---------- */

function capacity(s: Session, tr: TraitScore[]): { comp: Report['capacity']['components']; notes: string[] } {
  const notes: string[] = []
  const hI = hoursIdx(s)
  const firstH = idx(s, 't_hours', O.hours)
  const probeH = idx(s, 't_probe', O.hours)
  const work = idx(s, 's_work', O.work)
  const resp = idxs(s, 's_resp', O.resp).filter((i) => i !== 3)
  const tired = scaleOf(s, 't_tired')
  const done = idx(s, 'r_done', O.done)
  const stop = idx(s, 'r_stop', O.stop)
  const ideasN = allIdeasCount(s)
  const started = idx(s, 'p_started', O.started)
  const support = idx(s, 'r_support', O.support)
  const drive = idxs(s, 'r_drive', O.drive)
  const C = traitOf(tr, 'C')

  // الوقت
  let time = pick([4, 9, 14, 18], hI, 8)
  let timeReason = hI <= 0 ? 'أقل من 3 ساعات بالأسبوع كافية لخطوات صغيرة جداً بس.'
    : hI === 1 ? 'من 3 لـ 6 ساعات كافية لمشروع واحد، مش لأكثر.'
    : hI === 2 ? 'من 6 لـ 10 ساعات وقت محترم لمشروع واحد بإيقاع ثابت.'
    : 'أكثر من 10 ساعات وقت كبير، إذا فعلاً متاح.'
  if (resp.length >= 2) { time -= 2; timeReason += ' وعندك أكثر من مسؤولية ثابتة بتاكل منه.' }
  const timeEv = probeH >= 0 && probeH < firstH
    ? `بالأول قلت ${q(O.hours[firstH])}، ولما فكّرت بالأسبوع الماضي قلت ${q(O.hours[probeH])}. اعتمدت الرقم الثاني.`
    : `جوابك: ${q(pick(O.hours, hI, 'ما في جواب'))}${resp.length ? `، والمسؤوليات: ${resp.map((i) => O.resp[i]).join('، ')}` : ''}.`
  if (probeH >= 0 && probeH < firstH) {
    notes.push(`قدّرت وقتك بـ${q(O.hours[firstH])}، بس الأسبوع الماضي الفعلي كان ${q(O.hours[probeH])}. الخطة مبنية على الرقم الواقعي، ولو طلع معك وقت زيادة، أحسن.`)
  } else if (hoursLookInflated(s) && probeH === firstH) {
    notes.push('أكّدت إنه عندك ساعات كثيرة رغم ظروفك. ممتاز إذا صحيح، بس راقب أول أسبوعين: إذا ما قدرت تلتزم، خفّف الخطة فوراً بدل ما توقف.')
  }

  // الطاقة
  let energy = tired == null ? 10 : [18, 15, 11, 7, 4][tired - 1]
  const energyReason = tired == null ? 'ما في معلومة كافية عن طاقتك.'
    : tired >= 4 ? 'إرهاقك عالي، وهاد بيقلل الساعات الفعالة حتى لو الوقت موجود.'
    : tired === 3 ? 'طاقتك متوسطة: بتكفي لإيقاع ثابت وخفيف.'
    : 'طاقتك منيحة هالفترة، وهاي فرصة للبداية.'
  if (work === 0 && tired != null && tired >= 4) energy -= 1
  if (tired != null && tired >= 4 && hI >= 2) notes.push('عندك ساعات بس طاقتك واطية. الساعة وأنت مرهق ما بتساوي ساعة وأنت مرتاح، فالخطة خفيفة بقصد.')

  // سجل الإنجاز
  let track = pick([3, 8, 13, 18], done, 9)
  let trackReason = done === 0 ? 'ما كمّلت ولا مشروع من آخر 5. هاد مش حكم عليك، بس لازم الخطة تكون أصغر بكثير.'
    : done === 1 ? 'كمّلت مشروع واحد من خمسة. في أساس، بس الاستمرار هو التحدي.'
    : done === 2 ? 'كمّلت 2 أو 3 من خمسة، وهاد سجل جيد.'
    : done === 3 ? 'سجلك قوي: أغلب اللي بتبلّش فيه بتكمّله.' : 'ما في معلومة كافية.'
  if (stop === 3) { track -= 1; trackReason += ' ونقطة توقفك المعتادة هي لما تجي فكرة أحلى.' }

  // التركيز
  let focus = ideasN <= 1 ? 18 : ideasN === 2 ? 15 : ideasN === 3 ? 12 : ideasN === 4 ? 9 : 6
  const focusParts = [`عندك ${ideasN} ${ideasN === 1 ? 'فكرة' : 'أفكار'} بالقائمة`]
  if (started === 3) { focus -= 3; focusParts.push('وماشي بأكثر من وحدة بنفس الوقت') }
  if (stop === 3) { focus -= 2; focusParts.push('وبتوقف لما تجي فكرة جديدة') }
  if (high(C)) focus += 2
  if (low(C)) focus -= 1
  if (ideasN >= 4) notes.push(`عندك ${ideasN} أفكار، وهاد بحد ذاته جزء من التشتت. التقرير رح يطلب منك تأجّل أغلبهم، وهاد مقصود.`)

  // الدعم
  let sup = pick([17, 11, 8, 5], support, 8)
  let supReason = support === 0 ? 'في حدا رح يتابع معك، وهاد من أقوى عوامل الاستمرار.'
    : support === 1 ? 'في تشجيع بس ما في متابعة فعلية.'
    : support === 2 ? 'بتفضّل تشتغل لحالك، فلازم تبني متابعة ذاتية (مواعيد علنية).'
    : 'ما في دعم حواليك حالياً.'
  if (drive.includes(1) && support >= 2) { sup -= 1; supReason += ' وأنت قلت إنه وجود حدا بيستناك من أكثر الأشياء اللي بتخليك تكمّل، فهاد نقص لازم نعالجه.' }
  if (drive.includes(0)) { sup += 2; supReason += ' المواعيد النهائية بتشغّلك، فرح نستخدمها.' }

  const comp: Report['capacity']['components'] = [
    { key: 'time', score: clamp(Math.round(time), 0, 20), reason: timeReason, evidence: timeEv },
    { key: 'energy', score: clamp(Math.round(energy), 0, 20), reason: energyReason, evidence: tired == null ? 'ما في جواب.' : `الإرهاق ${tired} من 5${work === 0 ? '، مع دوام كامل' : ''}.` },
    { key: 'track', score: clamp(Math.round(track), 0, 20), reason: trackReason, evidence: `كمّلت: ${q(pick(O.done, done, 'ما في جواب'))}. بتوقف عادةً: ${q(pick(O.stop, stop, 'ما في جواب'))}.` },
    { key: 'focus', score: clamp(Math.round(focus), 0, 20), reason: focusParts.join('، ') + '.', evidence: `${ideasN} أفكار، الوضع: ${q(pick(O.started, started, 'ما في جواب'))}، يقظة الضمير ${C.score ?? '؟'}/100.` },
    { key: 'support', score: clamp(Math.round(sup), 0, 20), reason: supReason, evidence: `${q(pick(O.support, support, 'ما في جواب'))}${drive.length ? `؛ بيشغّلك: ${drive.map((i) => O.drive[i]).join('، ')}` : ''}.` },
  ]
  return { comp, notes }
}

function verdict(total: number): string {
  if (total >= 75) return 'قدرتك عالية: عندك الوقت والسجل. الخطر الوحيد إنك تحمّل حالك أكثر من مشروع.'
  if (total >= 55) return 'قدرتك حقيقية ومتوسطة: مشروع واحد بإيقاع ثابت، ولا إشي غيره.'
  if (total >= 40) return 'قدرتك محدودة هالفترة: مشروع واحد بخطة صغيرة جداً، والنجاح هون هو الاستمرار مش الحجم.'
  return 'قدرتك هلّق منخفضة، وهاد مش عيب بل واقع ظروفك. ابدأ بخطوة أسبوعية وحدة، وأعد الاختبار لما تتحسن الظروف.'
}

/* ---------- تقييم الأفكار ---------- */

type Kind = 0 | 1 | 2 | 3 | -1

function fitScore(s: Session, kind: Kind, tr: TraitScore[]): number {
  const camera = idx(s, 'm_camera', O.camera)
  const modes = idxs(s, 'm_mode', O.mode)
  const posted = idx(s, 'm_posted', O.posted)
  const critic = idx(s, 'x_critic', O.critic)
  const paid = idx(s, 'k_paid', O.paid)
  const budget = idx(s, 'c_budget', O.budget)
  const risk = scaleOf(s, 'c_risk') ?? 3
  const hI = hoursIdx(s)
  const done = idx(s, 'r_done', O.done)
  const [Ot, C, E, A, N] = (['O', 'C', 'E', 'A', 'N'] as Trait[]).map((k) => traitOf(tr, k))
  let f = 3
  switch (kind) {
    case 0: // محتوى
      if (modes.includes(0) || modes.includes(1)) f += 1
      if (camera === 3 && !modes.includes(0) && !modes.includes(2)) f -= 1
      if (high(E) && camera <= 1) f += 0.5
      if (high(N) || critic === 2) f -= 1
      if (posted === 0) f += 1
      break
    case 1: // خدمة
      if (high(A)) f += 0.5
      if (high(C)) f += 0.5
      if (paid === 0) f += 1.5
      else if (paid === 1) f += 0.5
      if (hI <= 0) f -= 1
      break
    case 2: // منتج رقمي
      if (high(Ot)) f += 0.5
      if (high(C)) f += 0.5
      if (posted >= 2) f -= 1
      if (done >= 2) f += 0.5
      if (low(C) && done <= 0) f -= 1
      break
    case 3: // متجر
      f = 2.5
      if (budget >= 2) f += 1
      if (budget === 0) f -= 1
      if (risk >= 4) f += 1
      if (high(C)) f += 0.5
      break
  }
  return clamp(Math.round(f), 1, 5)
}

export interface IdeaEval {
  name: string
  kind: Kind
  fit: number; skill: number; time_to_income: number; cost: number; enjoyment: number
  total: number
  /** للترتيب النهائي: المجموع + تعديلات (الاستعجال، الاختيار القلبي، القدرة) */
  rank: number
  note: string
}

function evalIdeas(s: Session, tr: TraitScore[], capacityTotal: number): IdeaEval[] {
  const ideas = ideasOf(s)
  const keep = answerOf(s, 'p_keep')?.selected[0]
  const urgent = idx(s, 'c_income', O.income) === 0
  return ideas.map((name, i) => {
    const r = answerOf(s, `rate_${i}`)?.rating ?? {}
    const kind = (r.kind ?? -1) as Kind
    const fit = fitScore(s, kind, tr)
    const skill = clamp(r.skill ?? 3, 1, 5)
    const enjoyment = clamp(r.enjoy ?? 3, 1, 5)
    const cost = pick([5, 4, 2, 1], r.cost ?? -1, 3)
    const time_to_income = pick([5, 4, 2, 1], r.income ?? -1, 3)
    const total = fit + skill + time_to_income + cost + enjoyment
    let rank = total
    const why: string[] = []
    if (keep === name) { rank += 2; why.push('اخترتها لما طلبت منك تختار وحدة بس') }
    if (urgent) rank += (time_to_income - 3) * 0.75
    if (capacityTotal < 50 && cost <= 2) { rank -= 1.5; why.push('تكلفتها عالية مقارنة بقدرتك الحالية') }
    if (skill <= 2) why.push('بدها مهارة لسا ما عندك ياها')
    if (enjoyment <= 2) why.push('ما رح تستمتع فيها، وهاد بيصعّب الاستمرار')
    if (time_to_income >= 4 && cost >= 4) why.push('سريعة ورخيصة')
    if (fit >= 4) why.push('مناسبة لشخصيتك وطريقة تعبيرك')
    if (fit <= 2) why.push('مش مناسبة كثير لشخصيتك أو لطريقة ظهورك')
    return { name, kind, fit, skill, time_to_income, cost, enjoyment, total, rank, note: why.length ? why.join('، ') + '.' : 'متوازنة بالمعايير.' }
  })
}

/* ---------- الصيغة والمنصة ---------- */

function formatFor(s: Session) {
  const camera = idx(s, 'm_camera', O.camera)
  const modes = idxs(s, 'm_mode', O.mode)
  const plats = idxs(s, 'm_platforms', O.platforms)
  const hasCamPhone = idxs(s, 'c_tools', O.tools).includes(1)
  const video = camera <= 1 && (modes.includes(3) || modes.includes(1))
  const voiceOnly = camera === 2 && modes.includes(1)
  const writing = modes.includes(0) || (!video && !voiceOnly)
  const design = modes.includes(2)
  let format: string, platform: string
  if (video) {
    format = 'فيديوهات قصيرة (30 لـ 60 ثانية)'
    platform = plats.includes(1) ? 'تيك توك' : plats.includes(0) ? 'إنستغرام (ريلز)' : plats.includes(2) ? 'يوتيوب شورتس' : 'إنستغرام (ريلز)'
  } else if (voiceOnly) {
    format = 'فيديوهات قصيرة بصوتك بدون وجه (شاشة أو صور)'
    platform = plats.includes(2) ? 'يوتيوب شورتس' : plats.includes(1) ? 'تيك توك' : 'إنستغرام (ريلز)'
  } else if (writing && plats.includes(3)) {
    format = design ? 'منشورات مكتوبة وكاروسيل' : 'منشورات مكتوبة قصيرة'
    platform = 'لينكدإن أو X'
  } else if (design || writing) {
    format = 'منشورات كاروسيل (صور بنص)'
    platform = plats.includes(0) ? 'إنستغرام' : plats.includes(3) ? 'لينكدإن' : 'إنستغرام'
  } else {
    format = 'منشورات قصيرة'
    platform = 'المنصة اللي بتستخدمها أكثر'
  }
  const hI = hoursIdx(s)
  const perWeek = pick([2, 3, 4, 5], hI, 3)
  return { format, platform, perWeek, video, needsPhone: video && !hasCamPhone }
}

/* ---------- الخطة ---------- */

function plan(kind: Kind, idea: string, f: ReturnType<typeof formatFor>, peak: string, hasAudience: boolean): { plan30: Report['plan30']; first48h: string[]; metrics: Report['metrics'] } {
  const n = f.perWeek
  const when = peak ? ` (بوقت ذروتك: ${peak})` : ''
  if (kind === 1) {
    return {
      first48h: [
        `اكتب وصف خدمة وحدة واضحة لـ«${idea}» بثلاث أسطر: لمين، شو بتحل، وبقديش.`,
        'ابعت لـ5 أشخاص بتعرفهم إنك بتقدم هالخدمة واطلب منهم يرشحوك.',
        `انشر أول منشور على ${f.platform} عن مشكلة بتحلها هالخدمة.`,
      ],
      plan30: [
        { week: 1, focus: 'العرض', tasks: ['حدد سعر بداية بسيط', 'جهّز صفحة أو رسالة تعريف بالخدمة', `منشورين على ${f.platform}${when}`] },
        { week: 2, focus: 'أول عميل', tasks: ['تواصل مع 10 أشخاص مناسبين', 'اعرض أول خدمة بسعر تجريبي', 'منشورين عن نتائج أو أمثلة'] },
        { week: 3, focus: 'التسليم والتوثيق', tasks: ['سلّم أول شغل', 'اطلب رأي أو شهادة', 'حوّل التجربة لمنشور'] },
        { week: 4, focus: 'التثبيت', tasks: ['عدّل السعر حسب التجربة', 'اعمل قالب ثابت للتسليم', 'راجع: كم ساعة أخذ العميل؟'] },
      ],
      metrics: [
        { metric: 'رسائل أو استفسارات عن الخدمة', target: '5', when: 'نهاية الشهر' },
        { metric: 'عملاء دفعوا', target: 'واحد أو اثنين', when: 'نهاية الشهر' },
        { metric: 'منشورات منشورة', target: '8', when: 'نهاية الشهر' },
      ],
    }
  }
  if (kind === 2 && !hasAudience) {
    return {
      first48h: [
        `اكتب 10 أسئلة الناس بتسألها عن موضوع «${idea}».`,
        'حوّل 3 منهم لمسودات محتوى قصيرة.',
        `انشر الأول على ${f.platform}، حتى لو مش كامل.`,
      ],
      plan30: [
        { week: 1, focus: 'الجمهور قبل المنتج', tasks: [`${n} منشورات عن موضوع المنتج`, 'حسّن البروفايل: مين أنت وشو بتقدم', 'رد على كل تعليق'] },
        { week: 2, focus: 'اختبار الطلب', tasks: [`${n} منشورات`, 'اسأل جمهورك: شو أصعب إشي بهالموضوع؟', 'جمّع الأسئلة المتكررة'] },
        { week: 3, focus: 'نسخة صغيرة', tasks: [`${n} منشورات`, 'اعمل نسخة مصغرة ببلاش (دليل PDF أو قالب)', 'اجمع إيميلات أو متابعين مهتمين'] },
        { week: 4, focus: 'قرار المنتج', tasks: [`${n} منشورات`, 'شوف كم واحد نزّل النسخة المجانية', 'قرر: بنكمّل للمنتج المدفوع ولا بنعدّل؟'] },
      ],
      metrics: [
        { metric: 'منشورات منشورة', target: `${n * 4}`, when: 'نهاية الشهر' },
        { metric: 'تنزيلات النسخة المجانية', target: '20', when: 'نهاية الشهر' },
        { metric: 'أسئلة متكررة من الجمهور', target: '10', when: 'نهاية الشهر' },
      ],
    }
  }
  if (kind === 2 || kind === 3) {
    return {
      first48h: [
        `حدد أصغر نسخة ممكنة من «${idea}» (منتج واحد أو ملف واحد).`,
        'اكتب لمين هو بالضبط وبقديش رح تبيعه.',
        `انشر منشور على ${f.platform} بتحكي فيه إنك عم تشتغل عليه واسأل مين مهتم.`,
      ],
      plan30: [
        { week: 1, focus: 'النسخة الأصغر', tasks: ['جهّز المنتج الأول بأبسط شكل', `منشورين على ${f.platform}${when}`, 'جهّز طريقة دفع بسيطة'] },
        { week: 2, focus: 'العرض', tasks: ['اعرضه على 10 أشخاص مهتمين', `${n} منشورات عن المشكلة اللي بيحلها`, 'سجّل الاعتراضات'] },
        { week: 3, focus: 'أول بيعة', tasks: ['عدّل حسب الاعتراضات', 'اطلب من أول مشتري رأي', 'حوّل الرأي لمنشور'] },
        { week: 4, focus: 'المراجعة', tasks: ['احسب: كم كلّف وكم جاب', 'قرر شو بتحسّن', `${n} منشورات`] },
      ],
      metrics: [
        { metric: 'بيعات', target: '3', when: 'نهاية الشهر' },
        { metric: 'أشخاص سألوا عن المنتج', target: '15', when: 'نهاية الشهر' },
        { metric: 'التكلفة مقابل الدخل', target: 'ما تخسر أكثر من ميزانيتك', when: 'نهاية الشهر' },
      ],
    }
  }
  // محتوى (أو غير محدد)
  return {
    first48h: [
      `اكتب 10 أسئلة أو مشاكل الناس بتسألك عنها بخصوص «${idea}».`,
      `اختار 3 منها واعمل مسودات بصيغة ${f.format}.`,
      `انشر الأول على ${f.platform}، حتى لو مش كامل.`,
    ],
    plan30: [
      { week: 1, focus: 'الأساس', tasks: ['حسّن البروفايل: مين أنت وشو رح تقدم', `${n} منشورات${when}`, 'حدد قالب ثابت لكل منشور'] },
      { week: 2, focus: 'الإيقاع', tasks: [`${n} منشورات`, 'رد على كل تعليق ورسالة', 'لاحظ أي منشور جاب تفاعل أكثر'] },
      { week: 3, focus: 'التجربة', tasks: [`${n} منشورات`, 'جرّب صيغة وحدة جديدة بس', 'اسأل جمهورك: شو بدكم أحكي عنه؟'] },
      { week: 4, focus: 'أول عرض', tasks: [`${n} منشورات`, 'اعرض إشي صغير مدفوع (استشارة، مراجعة، قالب)', 'راجع أرقام الشهر مرة وحدة'] },
    ],
    metrics: [
      { metric: 'منشورات منشورة', target: `${n * 4}`, when: 'نهاية الشهر' },
      { metric: 'رسائل أو استفسارات', target: '3 على الأقل', when: 'نهاية الشهر' },
      { metric: 'أسابيع التزمت فيها بالإيقاع', target: '4 من 4', when: 'نهاية الشهر' },
    ],
  }
}

/* ---------- القوة والقيود ---------- */

function strengthsLimits(s: Session, tr: TraitScore[], comp: Report['capacity']['components']) {
  const strengths: Report['strengths'] = []
  const limits: Report['limits'] = []
  const ask = idxs(s, 'k_ask', O.ask)
  const years = idx(s, 'k_years', O.years)
  const paid = idx(s, 'k_paid', O.paid)
  const teach = scaleOf(s, 'k_teach')
  const draft = idx(s, 'x_draft', O.draft)
  const critic = idx(s, 'x_critic', O.critic)
  const posted = idx(s, 'm_posted', O.posted)
  const camera = idx(s, 'm_camera', O.camera)
  const blocker = idx(s, 'r_blocker', O.blocker)
  const C = traitOf(tr, 'C'), N = traitOf(tr, 'N'), A = traitOf(tr, 'A'), Ot = traitOf(tr, 'O')
  const c = (k: string) => comp.find((x) => x.key === k)!.score

  if (ask.length) strengths.push({ title: 'الناس بتطلب منك مساعدة', evidence: `بمجالات: ${ask.map((i) => O.ask[i]).join('، ')}.` })
  if (years >= 2) strengths.push({ title: 'خبرة عملية حقيقية', evidence: `${O.years[years]} بمهارتك الأقوى.` })
  if (paid === 0 || paid === 1) strengths.push({ title: 'مهارتك إلها سوق', evidence: `حدا دفعلك قبل: ${q(O.paid[paid])}.` })
  if (teach != null && teach >= 4) strengths.push({ title: 'بتعرف تشرح', evidence: `ثقتك بالشرح ${teach} من 5.` })
  if (draft === 0) strengths.push({ title: 'بتنشر بدون كمالية', evidence: `لما تخلّص نسخة فيها عيوب: ${q(O.draft[0])}.` })
  if (critic === 0 || critic === 3 || low(N)) strengths.push({ title: 'متماسك قدام الانتقاد', evidence: critic >= 0 ? `ردة فعلك على الانتقاد: ${q(O.critic[critic])}.` : `الحساسية للضغط ${N.score}/100.` })
  if (high(C)) strengths.push({ title: 'منظّم وملتزم', evidence: `يقظة الضمير ${C.score}/100.` })
  if (high(A)) strengths.push({ title: 'قريب من الناس', evidence: `الوداعة ${A.score}/100: مناسب للمحتوى التعليمي والخدمات.` })
  if (posted === 0) strengths.push({ title: 'عندك جمهور صغير جاهز', evidence: `${q(O.posted[0])}.` })
  if (c('track') >= 13) strengths.push({ title: 'بتكمّل اللي بتبلّش فيه', evidence: comp.find((x) => x.key === 'track')!.evidence })

  if (c('time') <= 9) limits.push({ title: 'وقت أقل مما بتتوقع', evidence: comp.find((x) => x.key === 'time')!.evidence })
  if (c('energy') <= 8) limits.push({ title: 'طاقة واطية هالفترة', evidence: comp.find((x) => x.key === 'energy')!.evidence })
  if (c('focus') <= 9) limits.push({ title: 'التشتت بين الأفكار', evidence: comp.find((x) => x.key === 'focus')!.reason })
  if (c('track') <= 8) limits.push({ title: 'الاستمرار للآخر', evidence: comp.find((x) => x.key === 'track')!.evidence })
  if (draft === 1 || draft === 2) limits.push({ title: 'الكمالية', evidence: `لما تخلّص نسخة فيها عيوب: ${q(O.draft[draft])}.` })
  if (critic === 2 || high(N)) limits.push({ title: 'التأثر بالانتقاد', evidence: critic === 2 ? `ردة فعلك: ${q(O.critic[2])}.` : `الحساسية للضغط ${N.score}/100.` })
  if (camera === 3) limits.push({ title: 'ما بدك تطلع بوجهك', evidence: 'هاد مش مشكلة، بس بيحدد صيغ المحتوى المتاحة.' })
  if (blocker >= 0) limits.push({ title: 'سبب التوقف المتكرر', evidence: `آخر مرة وقفت لأنه: ${q(O.blocker[blocker])}.` })
  if (high(Ot) && c('focus') <= 12) limits.push({ title: 'الفضول بيسحبك لأفكار جديدة', evidence: `الانفتاح ${Ot.score}/100 مع ${allIdeasCount(s)} أفكار.` })

  if (!strengths.length) strengths.push({ title: 'جاوبت بصدق وتعمّق', evidence: 'هاد بحد ذاته أول خطوة.' })
  if (!limits.length) limits.push({ title: 'ما في قيود واضحة من أجوبتك', evidence: 'الخطر الوحيد: إنك تحمّل حالك أكثر من مشروع.' })
  return { strengths: strengths.slice(0, 5), limits: limits.slice(0, 5) }
}

/* ---------- التقرير الكامل ---------- */

export function buildLocalReport(s: Session): { report: Report; notes: string[]; ideas: IdeaEval[] } {
  const tr = scoreBigFive(s)
  const { comp, notes } = capacity(s, tr)
  const capTotal = comp.reduce((a, c) => a + c.score, 0)
  const ideas = evalIdeas(s, tr, capTotal).sort((a, b) => b.rank - a.rank)
  const f = formatFor(s)
  const peakI = idx(s, 't_peak', O.peak)
  const peak = peakI >= 0 ? O.peak[peakI] : ''
  const hasAudience = idx(s, 'm_posted', O.posted) === 0
  const top = ideas[0]
  const kind = (top?.kind ?? 0) as Kind
  const name = top?.name ?? 'محتوى تعليمي عن مهارتك الأقوى'

  const start =
    kind === 1 ? `ابدأ بـ«${name}» كخدمة صغيرة وواضحة بسعر بداية، وروّجلها بـ${Math.min(f.perWeek, 3)} منشورات بالأسبوع على ${f.platform}.`
    : kind === 2 && !hasAudience ? `ابدأ بـ«${name}»، بس أول 30 يوم ابني جمهور صغير بـ${f.format} عن نفس الموضوع على ${f.platform} (${f.perWeek} بالأسبوع) قبل ما تبني المنتج.`
    : kind === 2 || kind === 3 ? `ابدأ بـ«${name}» بأصغر نسخة ممكنة، واعرضها على ${f.platform}.`
    : `ابدأ بـ«${name}» بصيغة ${f.format} على ${f.platform}، ${f.perWeek} مرات بالأسبوع.`

  const why: string[] = []
  if (top) {
    why.push(`أعلى فكرة بالتقييم: ${top.total}/25 (${top.note.replace(/\.$/, '')}).`)
  }
  if (kind === 0 || kind === -1) why.push(`الصيغة (${f.format}) مبنية على طريقة تعبيرك المفضلة وراحتك بالكاميرا.`)
  why.push(capTotal < 50 ? 'الخطة صغيرة بقصد، لأن قدرتك هالفترة محدودة.' : 'الإيقاع مناسب للوقت والطاقة اللي عندك.')
  if (idx(s, 'c_income', O.income) === 0) why.push('بما إنك بدك دخل خلال شهر، فضّلت الأفكار الأسرع بالدخل.')
  if (f.needsPhone) notes.push('الصيغة المقترحة فيديو، وما ذكرت إنه عندك موبايل بكاميرا منيحة. أي موبايل حديث بيكفي للبداية، ما تأجّل عشان المعدات.')

  const rest = ideas.slice(1)
  const postpone = rest.filter((x) => x.total >= 15).slice(0, 3).map((x) => ({ item: x.name, why: `${x.total}/25. ارجعلها بعد 90 يوم إذا التزمت بالخطة. ${x.note}` }))
  const stop = rest.filter((x) => !postpone.some((p) => p.item === x.name)).map((x) => ({ item: x.name, why: `${x.total}/25. ${x.note} وقّفها هلّق عشان ما تشتتك.` }))
  const totalIdeas = allIdeasCount(s)
  if (totalIdeas > MAX_IDEAS) stop.push({ item: `باقي الأفكار (${totalIdeas - MAX_IDEAS})`, why: 'ما دخلت التقييم. اكتبها بملف وانساها 90 يوم.' })
  if (idx(s, 'p_started', O.started) === 3) stop.push({ item: 'الشغل على أكثر من مشروع بنفس الوقت', why: 'هاد أكبر سبب للتشتت حسب أجوبتك.' })

  const pl = plan(kind, name, f, peak, hasAudience)
  const retest = capTotal < 40
    ? 'أعد الاختبار بعد 60 يوم، أو أول ما تتحسن ظروفك (وقت أو طاقة أكثر).'
    : 'أعد الاختبار بعد 90 يوم، أو إذا تغيّر وضعك (شغل جديد، وقت أكثر، أو خلصت الخطة).'

  const report: Report = {
    personality: { summary: personalitySummary(tr), traits: tr.map((t) => ({ key: t.key, practical: t.score == null ? 'ما في بيانات كافية.' : TRAIT_NOTES[t.key][levelIdx(t)] })) },
    ...strengthsLimits(s, tr, comp),
    capacity: { components: comp, verdict: verdict(capTotal) },
    ideas: ideas.length
      ? ideas.map(({ name: n, fit, skill, time_to_income, cost, enjoyment, note }) => ({ name: n, fit, skill, time_to_income, cost, enjoyment, note }))
      : [{ name, fit: 3, skill: 3, time_to_income: 3, cost: 5, enjoyment: 3, note: 'ما كتبت أفكار، فاقترحت نقطة بداية عامة.' }],
    recommendation: { start, why, postpone, stop },
    plan30: pl.plan30,
    first48h: pl.first48h,
    metrics: pl.metrics,
    retest,
  }
  return { report, notes, ideas }
}

import type { Question, Trait } from '../types'

/**
 * Mini-IPIP (Donnellan, Oswald, Baird & Lucas, 2006) — 20 عبارة من IPIP (ملكية عامة).
 * ترجمة عربية مبسّطة. reverse = عبارة معكوسة بالحساب.
 */
const ITEMS: { id: string; trait: Trait; reverse: boolean; ar: string; en: string }[] = [
  { id: 'E1', trait: 'E', reverse: false, ar: 'أنا روح الجلسة.', en: 'Am the life of the party.' },
  { id: 'A1', trait: 'A', reverse: false, ar: 'بتعاطف مع مشاعر غيري.', en: "Sympathize with others' feelings." },
  { id: 'C1', trait: 'C', reverse: false, ar: 'بخلّص المهام أول بأول.', en: 'Get chores done right away.' },
  { id: 'N1', trait: 'N', reverse: false, ar: 'مزاجي بتقلّب كثير.', en: 'Have frequent mood swings.' },
  { id: 'O1', trait: 'O', reverse: false, ar: 'خيالي واسع.', en: 'Have a vivid imagination.' },
  { id: 'E2', trait: 'E', reverse: true, ar: 'ما بحكي كثير.', en: "Don't talk a lot." },
  { id: 'A2', trait: 'A', reverse: true, ar: 'مشاكل الناس ما بتهمني.', en: "Am not interested in other people's problems." },
  { id: 'C2', trait: 'C', reverse: true, ar: 'كثير بنسى أرجّع الأغراض لمكانها.', en: 'Often forget to put things back in their proper place.' },
  { id: 'N2', trait: 'N', reverse: true, ar: 'بكون مرتاح أغلب الوقت.', en: 'Am relaxed most of the time.' },
  { id: 'O2', trait: 'O', reverse: true, ar: 'ما بهتم بالأفكار المجرّدة.', en: 'Am not interested in abstract ideas.' },
  { id: 'E3', trait: 'E', reverse: false, ar: 'بحكي مع ناس كثير مختلفين بالمناسبات.', en: 'Talk to a lot of different people at parties.' },
  { id: 'A3', trait: 'A', reverse: false, ar: 'بحس بمشاعر اللي حولي.', en: "Feel others' emotions." },
  { id: 'C3', trait: 'C', reverse: false, ar: 'بحب الترتيب.', en: 'Like order.' },
  { id: 'N3', trait: 'N', reverse: false, ar: 'بنزعج بسرعة.', en: 'Get upset easily.' },
  { id: 'O3', trait: 'O', reverse: true, ar: 'بصعب عليّ أفهم الأفكار المجرّدة.', en: 'Have difficulty understanding abstract ideas.' },
  { id: 'E4', trait: 'E', reverse: true, ar: 'بفضّل أضل بالخلفية.', en: 'Keep in the background.' },
  { id: 'A4', trait: 'A', reverse: true, ar: 'مش مهتم كثير بالآخرين.', en: 'Am not really interested in others.' },
  { id: 'C4', trait: 'C', reverse: true, ar: 'بخربط الأمور وبعمل فوضى.', en: 'Make a mess of things.' },
  { id: 'N4', trait: 'N', reverse: true, ar: 'نادراً ما بحس بضيق.', en: 'Seldom feel blue.' },
  { id: 'O4', trait: 'O', reverse: true, ar: 'خيالي مش واسع.', en: 'Do not have a good imagination.' },
]

export const SCALE_LABELS: [string, string] = ['ما بتنطبق عليّ أبداً', 'بتنطبق عليّ تماماً']

export const IPIP_QUESTIONS: Question[] = ITEMS.map((it) => ({
  id: `ipip-${it.id}`,
  axis: 'personality',
  question: it.ar,
  type: 'scale',
  options: [],
  allow_other: false,
  why_asking: 'عبارة من مقياس Mini-IPIP العلمي للسمات الخمس. جاوب بسرعة وبعفوية، ما في جواب صح أو غلط.',
  scale_labels: SCALE_LABELS,
  source: 'ipip',
  ipip: { trait: it.trait, reverse: it.reverse },
}))

/** العبارات بتنعرض كمجموعات من 5 بين المحاور، بعد هالعدد من الأسئلة التكيفية */
export const IPIP_BLOCK_AFTER = [3, 7, 11, 15]
export const IPIP_BLOCK_SIZE = 5

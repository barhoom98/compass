import type { Session, Trait } from '../types'

export const TRAITS: { key: Trait; label: string; low: string; high: string }[] = [
  { key: 'O', label: 'الانفتاح على التجربة', low: 'عملي ومحافظ', high: 'فضولي ومبدع' },
  { key: 'C', label: 'يقظة الضمير', low: 'مرن وعفوي', high: 'منظّم وملتزم' },
  { key: 'E', label: 'الانبساط', low: 'هادي وبتشحن لحالك', high: 'اجتماعي وبتشحن من الناس' },
  { key: 'A', label: 'الوداعة', low: 'مباشر وتنافسي', high: 'متعاون ومتعاطف' },
  { key: 'N', label: 'الحساسية للضغط', low: 'هادي تحت الضغط', high: 'بتتأثر بالضغط بسرعة' },
]

export interface TraitScore {
  key: Trait
  label: string
  /** 0–100 */
  score: number | null
  /** مجموع خام من 4 لـ 20 */
  raw: number | null
  answered: number
  level: 'منخفض' | 'متوسط' | 'مرتفع' | null
}

/**
 * طريقة الحساب نفسها المستخدمة بـ bigfive-web (MIT):
 * كل عبارة من 1 لـ 5، والمعكوسة بتصير 6 − الجواب، والمجموع لكل سمة.
 * بعدين بنحوّل 4–20 لـ 0–100 عشان تكون أسهل بالقراءة.
 */
export function scoreBigFive(session: Session): TraitScore[] {
  const sums: Record<Trait, { sum: number; n: number }> = {
    E: { sum: 0, n: 0 }, A: { sum: 0, n: 0 }, C: { sum: 0, n: 0 }, N: { sum: 0, n: 0 }, O: { sum: 0, n: 0 },
  }
  for (const step of session.steps) {
    const q = step.question
    const v = step.answer?.scale
    if (!q.ipip || v == null) continue
    const val = q.ipip.reverse ? 6 - v : v
    sums[q.ipip.trait].sum += val
    sums[q.ipip.trait].n += 1
  }
  return TRAITS.map(({ key, label }) => {
    const { sum, n } = sums[key]
    if (n === 0) return { key, label, score: null, raw: null, answered: 0, level: null }
    // لو ناقص عبارات، منقدّر المجموع على أساس المتوسط
    const raw = (sum / n) * 4
    const score = Math.round(((raw - 4) / 16) * 100)
    const level = score < 35 ? 'منخفض' : score > 65 ? 'مرتفع' : 'متوسط'
    return { key, label, score, raw: Math.round(raw * 10) / 10, answered: n, level }
  })
}

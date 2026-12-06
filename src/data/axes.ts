import type { Axis } from '../types'

export const AXES: { key: Axis; label: string; short: string }[] = [
  { key: 'story', label: 'القصة والخلفية', short: 'القصة' },
  { key: 'skills', label: 'المهارات والخبرات', short: 'المهارات' },
  { key: 'projects', label: 'المشاريع والأفكار', short: 'الأفكار' },
  { key: 'time', label: 'الوقت والطاقة', short: 'الوقت' },
  { key: 'track', label: 'سجل الإنجاز', short: 'الإنجاز' },
  { key: 'personality', label: 'الشخصية', short: 'الشخصية' },
  { key: 'social', label: 'علاقتك بالسوشال ميديا', short: 'السوشال' },
  { key: 'resources', label: 'الموارد والقيود', short: 'الموارد' },
]

export const axisLabel = (a: Axis) => AXES.find((x) => x.key === a)?.label ?? a

/** عدد الأسئلة التكيفية المستهدف (بدون عبارات Mini-IPIP) */
export const ADAPTIVE_TARGET = 26
export const ADAPTIVE_MAX = 40
/** أقل عدد أسئلة تكيفية قبل ما يُسمح للمحلل يقول «خلصنا» */
export const ADAPTIVE_MIN = 18
/** الحد الأدنى لكل محور قبل الإنهاء */
export const AXIS_MIN = 2

import { AXES } from '../data/axes'
import type { Axis } from '../types'

export function ProgressBar(props: { current: number; total: number; axis: Axis; doneAxes: Set<Axis> }) {
  const pct = Math.min(100, Math.round((props.current / props.total) * 100))
  const label = AXES.find((a) => a.key === props.axis)?.label
  return (
    <div className="no-print" aria-label="التقدّم">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium text-ember">{label}</span>
        <span className="muted tabular-nums">سؤال {props.current} من ~{props.total}</span>
      </div>
      <div className="mt-2 flex gap-1" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        {AXES.map((a) => {
          const state = a.key === props.axis ? 'now' : props.doneAxes.has(a.key) ? 'done' : 'todo'
          return (
            <div key={a.key} title={a.label} className="flex-1">
              <div className={`h-1.5 rounded-full transition-colors ${state === 'now' ? 'bg-ember' : state === 'done' ? 'bg-ink/70 dark:bg-night-ink/70' : 'bg-line dark:bg-night-line'}`} />
            </div>
          )
        })}
      </div>
    </div>
  )
}

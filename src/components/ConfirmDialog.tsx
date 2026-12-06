import { useEffect, useRef } from 'react'

export function ConfirmDialog(props: {
  open: boolean
  title: string
  body: string
  confirmLabel: string
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (props.open && !d.open) d.showModal()
    if (!props.open && d.open) d.close()
  }, [props.open])
  return (
    <dialog
      ref={ref}
      onCancel={(e) => { e.preventDefault(); props.onCancel() }}
      className="card m-auto w-[min(92vw,26rem)] p-6 text-ink backdrop:bg-ink/40 backdrop:backdrop-blur-sm dark:text-night-ink"
    >
      <h2 className="text-lg font-bold">{props.title}</h2>
      <p className="muted mt-2 leading-7">{props.body}</p>
      <div className="mt-6 flex gap-2">
        <button className={props.danger ? 'btn-accent flex-1' : 'btn-primary flex-1'} onClick={props.onConfirm}>{props.confirmLabel}</button>
        <button className="btn-ghost flex-1" onClick={props.onCancel}>إلغاء</button>
      </div>
    </dialog>
  )
}

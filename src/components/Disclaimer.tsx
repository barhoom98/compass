export function Disclaimer({ className = '' }: { className?: string }) {
  return (
    <p className={`rounded-2xl border border-dashed border-line px-4 py-3 text-sm leading-6 muted dark:border-night-line ${className}`}>
      <strong className="font-medium text-ink dark:text-night-ink">تنبيه: </strong>
      هاد تحليل إرشادي مبني على أجوبتك، مش تشخيص نفسي ولا بديل عن مختص. إذا حاسس بضغط نفسي كبير، احكي مع مختص.
    </p>
  )
}

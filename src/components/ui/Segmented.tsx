import { cn } from '@/lib/utils'

type Props<T extends string> = {
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  dark?: boolean
  className?: string
}

/** A set of choices with a thumb that slides to the chosen one. */
export function Segmented<T extends string>({ label, options, value, onChange, dark = false, className }: Props<T>) {
  const index = options.findIndex((o) => o.value === value)
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('relative grid rounded-full p-1', dark ? 'bg-white/10' : 'bg-sparrow-ink/[0.06]', className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-y-1 left-1 rounded-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
          dark ? 'bg-white/20' : 'bg-white shadow-[0_1px_4px_rgba(14,42,36,0.16)]',
        )}
        style={{ width: `calc((100% - 0.5rem) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            'relative z-10 min-h-11 rounded-full px-3 text-sm font-medium whitespace-nowrap transition-colors',
            dark ? 'text-white/70 aria-pressed:text-white' : 'text-sparrow-slate aria-pressed:text-sparrow-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

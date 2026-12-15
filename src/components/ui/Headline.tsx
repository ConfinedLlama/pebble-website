import { cn } from '@/lib/utils'

/** The page's main heading. Words slide up one after another, matching the pebble line further down. */
export function Headline({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  const words = text.split(' ')
  return (
    <h1 className={cn('t-hero text-sparrow-ink', className)}>
      {words.map((w, i) => (
        <span key={i}>
          <span className="word">
            <span style={{ animationDelay: `${delay + i * 60}ms` }}>{w}</span>
          </span>
          {i < words.length - 1 && ' '}
        </span>
      ))}
    </h1>
  )
}

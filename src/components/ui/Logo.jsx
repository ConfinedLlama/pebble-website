import { PebbleMark } from '@/components/brand/PebbleMark'

/**
 * Brand logo: the pebble mark, drawn as a vector so it stays sharp at any size.
 * Its colour is Mint "mark" (#0b0f0e).
 */
export default function Logo({ className = '' }) {
  return (
    <PebbleMark
      title="Pebble"
      className={`h-8 w-auto text-sparrow-mark sm:h-9 ${className}`}
    />
  )
}

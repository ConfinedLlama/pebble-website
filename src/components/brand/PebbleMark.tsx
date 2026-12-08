import type { SVGProps } from 'react'
import { PEBBLE_LOGO, PEBBLE_VIEWBOX } from './pebble-paths'

type Props = SVGProps<SVGSVGElement> & {
  /** Accessible name. Leave empty when the mark sits next to text that already names it. */
  title?: string
}

/** The Pebble mark as a vector. It takes the current text colour, so set colour with text-* classes. */
export function PebbleMark({ title, ...rest }: Props) {
  return (
    <svg
      viewBox={`0 0 ${PEBBLE_VIEWBOX.width} ${PEBBLE_VIEWBOX.height}`}
      fill="currentColor"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title || undefined}
      {...rest}
    >
      <path fillRule="evenodd" d={PEBBLE_LOGO} />
    </svg>
  )
}

export default PebbleMark

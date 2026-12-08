import mark from '../../assets/pebble-mark.png'

/**
 * Brand logo: the pebble symbol.
 *
 * The asset is a transparent PNG sized for retina, dark-on-light. If the logo
 * ever needs to sit on a dark background, export a white version and add it
 * as a variant rather than filtering this one.
 */
export default function Logo({ className = '' }) {
  return (
    <img
      src={mark}
      alt="RehabFlow"
      width={400}
      height={334}
      className={`h-8 w-auto sm:h-9 ${className}`}
    />
  )
}

import Container from './Container.jsx'

/**
 * A page section with consistent vertical spacing.
 * tone: 'paper' | 'muted' | 'mint'
 */
const tones = {
  paper: 'bg-sparrow-paper',
  muted: 'bg-sparrow-mist',
  mint: 'sparrow-mint-bg',
}

export default function Section({
  id,
  tone = 'paper',
  className = '',
  children,
}) {
  return (
    <section
      id={id}
      className={`scroll-mt-24 py-20 sm:py-28 ${tones[tone]} ${className}`}
    >
      <Container>{children}</Container>
    </section>
  )
}

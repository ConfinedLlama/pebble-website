import type { AnchorHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: 'solid' | 'light' | 'text' }

const variants = {
  solid: 'min-h-12 rounded-full bg-sparrow-pine px-6 text-sparrow-on-pine hover:bg-sparrow-pine-deep',
  light: 'min-h-12 rounded-full bg-white px-6 text-sparrow-ink hover:bg-sparrow-mint',
  text: 'group min-h-12 px-1 text-sparrow-pine hover:text-sparrow-pine-deep',
}

/** Every call to action. They all go somewhere, so they are links. "text" gets a chevron that nudges on hover. */
export function Button({ variant = 'solid', className, children, ...rest }: Props) {
  return (
    <a
      className={cn(
        'inline-flex items-center justify-center gap-1.5 text-[17px] font-medium tracking-[-0.01em] whitespace-nowrap transition-[color,background-color,transform] duration-200 active:scale-[0.97]',
        variants[variant],
        className,
      )}
      {...rest}
    >
      {children}
      {variant === 'text' && (
        <svg aria-hidden="true" viewBox="0 0 8 14" className="h-3 w-2 transition-transform duration-200 group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m1.5 1.5 5 5.5-5 5.5" />
        </svg>
      )}
    </a>
  )
}

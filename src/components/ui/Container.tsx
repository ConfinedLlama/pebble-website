import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Keeps every section on the same edges. */
export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('mx-auto w-full max-w-[1120px] px-5 sm:px-8 short:pr-[max(2rem,env(safe-area-inset-right))] short:pl-[max(2rem,env(safe-area-inset-left))]', className)}>{children}</div>
}

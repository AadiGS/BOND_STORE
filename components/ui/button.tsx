import type { ButtonHTMLAttributes, ReactNode } from 'react'
import Link from 'next/link'

import { cn } from '@/lib/utils'

type Variant = 'solid' | 'outline' | 'ghost' | 'inverted'
type Size = 'sm' | 'md' | 'lg'

const VARIANT: Record<Variant, string> = {
  solid:
    'bg-primary text-white border border-primary hover:opacity-90',
  outline:
    'border border-primary text-primary bg-transparent hover:bg-primary hover:text-white',
  ghost:
    'border border-transparent text-primary hover:bg-primary/5',
  inverted:
    'bg-white text-primary border border-white hover:bg-white/90',
}

const SIZE: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-base',
}

const BASE =
  'inline-flex items-center justify-center gap-2 font-medium rounded-[var(--radius)] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50 disabled:pointer-events-none'

type CommonProps = {
  variant?: Variant
  size?: Size
  className?: string
  children: ReactNode
}

type LinkButtonProps = CommonProps & {
  href: string
  newTab?: boolean
  onClick?: () => void
}

type NativeButtonProps = CommonProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined
  }

export function Button(props: LinkButtonProps | NativeButtonProps) {
  const { variant = 'solid', size = 'md', className, children } = props
  const cls = cn(BASE, VARIANT[variant], SIZE[size], className)

  if ('href' in props && props.href) {
    const isExternal =
      props.href.startsWith('http') || props.href.startsWith('mailto:')
    if (isExternal) {
      return (
        <a
          href={props.href}
          className={cls}
          onClick={props.onClick}
          {...(props.newTab
            ? { target: '_blank', rel: 'noopener noreferrer' }
            : {})}
        >
          {children}
        </a>
      )
    }
    return (
      <Link href={props.href} className={cls} onClick={props.onClick}>
        {children}
      </Link>
    )
  }

  const { variant: _v, size: _s, className: _c, children: _ch, ...rest } =
    props as NativeButtonProps
  void _v
  void _s
  void _c
  void _ch
  return (
    <button className={cls} {...rest}>
      {children}
    </button>
  )
}

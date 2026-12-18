import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'pass' | 'quiet'

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-orange text-white font-bold hover:bg-orange-600 disabled:bg-line disabled:text-ink-400 disabled:hover:bg-line',
  secondary:
    'bg-white text-ink-900 font-bold border border-ink-900 hover:bg-subtle disabled:border-line-strong disabled:text-ink-400',
  pass: 'bg-transparent text-ink-500 font-semibold hover:text-red disabled:text-ink-400',
  quiet: 'bg-transparent text-ink-700 font-semibold hover:bg-subtle disabled:text-ink-400',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: 'sm' | 'md'
}

export default function Button({ variant = 'secondary', size = 'md', className = '', type = 'button', ...rest }: Props) {
  const sizing = size === 'sm' ? 'h-8 px-3 text-[13px]' : 'h-10 px-4 text-sm'
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-card transition-colors disabled:cursor-not-allowed ${sizing} ${VARIANTS[variant]} ${className}`}
      {...rest}
    />
  )
}

'use client'

import type { ChangeEvent, ReactNode } from 'react'

import { cn } from '@/lib/utils'

const fieldBase =
  'mt-1 w-full rounded-[var(--radius)] border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40'

type CommonProps = {
  label: string
  id: string
  help?: ReactNode
  className?: string
}

type NumberInputProps = CommonProps & {
  value: number | ''
  onChange: (v: number | '') => void
  step?: number
  min?: number
  max?: number
  unit?: string
  inputMode?: 'decimal' | 'numeric'
}

export function NumberInput({
  label,
  id,
  help,
  value,
  onChange,
  step,
  min,
  max,
  unit,
  inputMode = 'decimal',
  className,
}: NumberInputProps) {
  const handle = (e: ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    if (v === '') {
      onChange('')
      return
    }
    const n = Number(v)
    if (Number.isFinite(n)) onChange(n)
  }
  return (
    <div className={className}>
      <label htmlFor={id} className="text-xs font-medium text-foreground">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="number"
          inputMode={inputMode}
          step={step}
          min={min}
          max={max}
          value={value === '' ? '' : value}
          onChange={handle}
          className={cn(fieldBase, unit ? 'pr-12' : '')}
        />
        {unit ? (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">
            {unit}
          </span>
        ) : null}
      </div>
      {help ? <p className="mt-1 text-[0.7rem] text-muted">{help}</p> : null}
    </div>
  )
}

type SelectInputProps<T extends string> = CommonProps & {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
}

export function SelectInput<T extends string>({
  label,
  id,
  help,
  value,
  onChange,
  options,
  className,
}: SelectInputProps<T>) {
  return (
    <div className={className}>
      <label htmlFor={id} className="text-xs font-medium text-foreground">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className={fieldBase}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {help ? <p className="mt-1 text-[0.7rem] text-muted">{help}</p> : null}
    </div>
  )
}

type DateInputProps = CommonProps & {
  value: string // YYYY-MM-DD
  onChange: (v: string) => void
  min?: string
  max?: string
}

export function DateInput({
  label,
  id,
  help,
  value,
  onChange,
  min,
  max,
  className,
}: DateInputProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="text-xs font-medium text-foreground">
        {label}
      </label>
      <input
        id={id}
        type="date"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        className={fieldBase}
      />
      {help ? <p className="mt-1 text-[0.7rem] text-muted">{help}</p> : null}
    </div>
  )
}

export function CalcLabel({ children }: { children: ReactNode }) {
  return (
    <div className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted">
      {children}
    </div>
  )
}

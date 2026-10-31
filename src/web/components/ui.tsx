import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' }

export function Button({ variant = 'primary', className, ...props }: ButtonProps) {
  return (
    <button
      className={cx(
        'rounded-lg px-4 py-2.5 text-sm font-medium transition disabled:opacity-50',
        variant === 'primary' && 'bg-accent-600 text-white active:bg-accent-700',
        variant === 'secondary' && 'border border-neutral-300 bg-white text-neutral-800 active:bg-neutral-100',
        variant === 'danger' && 'border border-red-200 bg-white text-red-600 active:bg-red-50',
        className,
      )}
      {...props}
    />
  )
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cx(
        'w-full rounded-lg border border-neutral-300 px-3 py-2 text-base outline-none focus:border-accent-600 focus:ring-2 focus:ring-accent-600/20',
        className,
      )}
      {...props}
    />
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-neutral-700">
        {label}
        {hint && <span className="ml-1 font-normal text-neutral-400">{hint}</span>}
      </span>
      {children}
    </label>
  )
}

export function Macros({ kcal, protein, carbs, fat }: { kcal: number; protein: number; carbs: number; fat: number }) {
  return (
    <span className="text-xs text-neutral-500">
      <b className="font-semibold text-neutral-800">{Math.round(kcal)} kcal</b> · P {protein} · C {carbs} · G {fat}
    </span>
  )
}

// Small segmented control, for short fixed lists (locations, units).
export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div className="flex rounded-lg bg-neutral-100 p-0.5 text-sm">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cx(
            'flex-1 rounded-md px-2 py-1.5 font-medium transition',
            o.value === value ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-500',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

// Progress against an optional target; turns amber past 100%.
export function Bar({ label, value, target, unit = 'g' }: { label: string; value: number; target: number | null; unit?: string }) {
  const pct = target ? Math.min(100, (value / target) * 100) : 0
  const over = target !== null && value > target
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-xs">
        <span className="text-neutral-500">{label}</span>
        <span className={cx('whitespace-nowrap', over ? 'font-medium text-amber-600' : 'text-neutral-700')}>
          {Math.round(value)}
          {target ? ` / ${Math.round(target)}` : ''} {unit}
        </span>
      </div>
      {target ? (
        <div className="h-1.5 overflow-hidden rounded-full bg-neutral-100">
          <div className={cx('h-full rounded-full', over ? 'bg-amber-500' : 'bg-accent-600')} style={{ width: `${pct}%` }} />
        </div>
      ) : null}
    </div>
  )
}

// Toggleable pills for multi-choice lists.
export function Chips({ options, value, onChange }: { options: { value: string; label: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o.value)
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
            className={cx(
              'rounded-full border px-3 py-1.5 text-sm',
              on ? 'border-accent-600 bg-accent-50 font-medium text-accent-800' : 'border-neutral-300 text-neutral-600',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function TextArea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      rows={2}
      className={cx(
        'w-full rounded-lg border border-neutral-300 px-3 py-2 text-base outline-none focus:border-accent-600 focus:ring-2 focus:ring-accent-600/20',
        className,
      )}
      {...props}
    />
  )
}

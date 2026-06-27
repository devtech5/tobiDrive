import { Minus, Plus } from 'lucide-react'
import { cn } from '../../lib/cn'

interface CounterProps {
  value: number
  min?: number
  max?: number
  onChange: (value: number) => void
  label: string
  icon?: React.ReactNode
}

export function Counter({ value, min = 0, max = 99, onChange, label, icon }: CounterProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-sm text-gray-600">
        {icon && <span className="text-primary-icon">{icon}</span>}
        <span>{label}</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          className={cn(
            'w-8 h-8 rounded-full border flex items-center justify-center transition-colors',
            value <= min
              ? 'border-gray-200 text-gray-300 cursor-not-allowed'
              : 'border-gray-300 text-gray-600 hover:border-primary hover:text-primary'
          )}
        >
          <Minus size={14} />
        </button>
        <span className="w-6 text-center text-sm font-semibold tabular-nums">{value}</span>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          className={cn(
            'w-8 h-8 rounded-full border flex items-center justify-center transition-colors',
            value >= max
              ? 'border-gray-200 text-gray-300 cursor-not-allowed'
              : 'border-gray-300 text-gray-600 hover:border-primary hover:text-primary'
          )}
        >
          <Plus size={14} />
        </button>
      </div>
    </div>
  )
}

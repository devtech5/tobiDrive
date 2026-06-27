import { Check } from 'lucide-react'
import { cn } from '../lib/cn'
import type { BookingStep } from '../types/booking'

const STEPS = [
  { num: 1, label: 'Trajet' },
  { num: 2, label: 'Estimation' },
  { num: 3, label: 'Vos infos' },
  { num: 4, label: 'Confirmation' },
] as const

interface StepIndicatorProps {
  current: BookingStep
}

export function StepIndicator({ current }: StepIndicatorProps) {
  return (
    <div className="flex items-center justify-between px-1">
      {STEPS.map((step, index) => {
        const done = current > step.num
        const active = current === step.num

        return (
          <div key={step.num} className="flex items-center flex-1">
            <div className="flex flex-col items-center gap-1">
              <div
                className={cn(
                  'w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all',
                  done && 'bg-primary text-white',
                  active && 'bg-primary text-white ring-4 ring-blue-100',
                  !done && !active && 'bg-gray-100 text-gray-400'
                )}
              >
                {done ? <Check size={13} /> : step.num}
              </div>
              <span className={cn('text-[10px] font-medium whitespace-nowrap', active ? 'text-primary' : 'text-gray-400')}>
                {step.label}
              </span>
            </div>
            {index < STEPS.length - 1 && (
              <div className={cn('flex-1 h-0.5 mx-1 mb-4 rounded', current > step.num ? 'bg-primary' : 'bg-gray-200')} />
            )}
          </div>
        )
      })}
    </div>
  )
}

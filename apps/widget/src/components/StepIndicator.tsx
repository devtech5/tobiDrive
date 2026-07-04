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
                  'w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all duration-300',
                  done && 'bg-primary-btn text-white',
                  active && 'bg-primary-btn text-white ring-4 ring-primary-btn/20 scale-110',
                  !done && !active && 'bg-gray-100 text-gray-400'
                )}
              >
                {done ? <Check size={13} /> : step.num}
              </div>
              <span className={cn('text-[10px] font-medium whitespace-nowrap transition-colors duration-300', active ? 'text-primary-btn' : 'text-gray-400')}>
                {step.label}
              </span>
            </div>
            {index < STEPS.length - 1 && (
              <div className={cn('flex-1 h-1 mx-1 mb-4 rounded-full transition-colors duration-300', current > step.num ? 'bg-primary-btn' : 'bg-gray-200')} />
            )}
          </div>
        )
      })}
    </div>
  )
}

import { Check } from 'lucide-react'
import { cn } from '../lib/cn'
import type { BookingStep } from '../types/booking'

const STEPS = [
  { num: 1, label: 'Détails du trajet' },
  { num: 2, label: 'Choisir un véhicule' },
  { num: 3, label: 'Vos informations' },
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
        const filled = done || active

        return (
          <div key={step.num} className="flex items-center flex-1">
            <div className="flex flex-col items-center gap-1">
              <div
                className={cn(
                  'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 border-primary-btn transition-all duration-300',
                  filled ? 'bg-primary-btn text-white' : 'bg-white text-primary-btn',
                  active && 'ring-4 ring-primary-btn/20 scale-110'
                )}
              >
                {done ? <Check size={13} /> : step.num}
              </div>
              <span className="text-[10px] font-semibold whitespace-nowrap text-primary-btn">
                {step.label}
              </span>
            </div>
            {index < STEPS.length - 1 && (
              <div className="flex-1 h-0.5 mx-1 mb-4 rounded-full bg-primary-btn" />
            )}
          </div>
        )
      })}
    </div>
  )
}

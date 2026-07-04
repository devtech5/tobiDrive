import { Minus, Plus } from 'lucide-react'

interface GridCounterProps {
  label: string
  sublabel?: string
  icon: React.ReactNode
  value: number
  min?: number
  max?: number
  onChange: (value: number) => void
}

export function GridCounter({ label, sublabel, icon, value, min = 0, max = 99, onChange }: GridCounterProps) {
  return (
    <div className="bg-gray-50 rounded-xl px-3 py-2.5 flex flex-col gap-2">
      <div className="flex items-center gap-1.5 text-xs text-gray-500">
        <span className="text-gray-400">{icon}</span>
        <span className="truncate">{label}</span>
      </div>
      {sublabel && <p className="text-[10px] text-gray-400 -mt-1">{sublabel}</p>}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center text-gray-500 hover:border-primary-btn hover:text-primary-btn active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed disabled:active:scale-100 transition-all"
        >
          <Minus size={12} />
        </button>
        <span className="text-sm font-semibold tabular-nums w-5 text-center">{value}</span>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center text-gray-500 hover:border-primary-btn hover:text-primary-btn active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed disabled:active:scale-100 transition-all"
        >
          <Plus size={12} />
        </button>
      </div>
    </div>
  )
}

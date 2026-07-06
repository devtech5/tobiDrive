import type { ReactNode } from 'react'
import { AlertCircle } from 'lucide-react'
import { cn } from '../../lib/cn'

interface FieldBoxProps {
  icon: ReactNode
  label: string
  error?: string
  children: ReactNode
}

export function FieldBox({ icon, label, error, children }: FieldBoxProps) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-gray-500">{label}</p>
      <div
        className={cn(
          'flex items-center gap-2.5 rounded-xl border bg-gray-50 px-3 py-2.5 transition-colors',
          error ? 'border-red-400' : 'border-gray-200 focus-within:border-primary'
        )}
      >
        <span className="text-primary-btn flex-shrink-0">{icon}</span>
        {children}
      </div>
      {error && (
        <p className="flex items-center gap-1 text-xs text-red-500">
          <AlertCircle size={11} className="flex-shrink-0" />
          {error}
        </p>
      )}
    </div>
  )
}

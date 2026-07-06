import { MapPin, X, AlertCircle } from 'lucide-react'
import { useCallback, useEffect, useRef } from 'react'
import { useAddressAutocomplete } from '../../hooks/useGoogleMaps'
import { cn } from '../../lib/cn'
import type { PlaceResult } from '../../types/booking'

interface AddressInputProps {
  label: string
  placeholder: string
  value: PlaceResult | null
  onChange: (value: PlaceResult | null) => void
  isLoaded: boolean
  dotColor?: string
  error?: string
  countryCode?: string
}

export function AddressInput({
  label,
  placeholder,
  value,
  onChange,
  isLoaded,
  dotColor = 'text-primary-btn',
  error,
  countryCode,
}: AddressInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  const handleSelect = useCallback(
    (place: PlaceResult) => {
      onChange(place)
      if (inputRef.current) {
        inputRef.current.value = place.adresse
      }
    },
    [onChange]
  )

  useAddressAutocomplete(inputRef, isLoaded, handleSelect, countryCode)

  useEffect(() => {
    if (inputRef.current && value) {
      inputRef.current.value = value.adresse
    }
  }, [value])

  const handleClear = () => {
    onChange(null)
    if (inputRef.current) {
      inputRef.current.value = ''
      inputRef.current.focus()
    }
  }

  return (
    <div className="space-y-1">
      {label && <p className="text-xs text-gray-500">{label}</p>}
      <div className={cn('relative flex items-center gap-2.5 rounded-xl border bg-gray-50 pl-3 pr-8 transition-colors', error ? 'border-red-400' : 'border-gray-200 focus-within:border-primary')}>
        <MapPin size={15} className={cn('flex-shrink-0', dotColor)} />
        <input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          defaultValue={value?.adresse ?? ''}
          className="w-full py-2.5 text-sm bg-transparent outline-none placeholder-gray-400 text-gray-700"
          autoComplete="off"
        />
        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 text-gray-400 hover:text-gray-600"
          >
            <X size={14} />
          </button>
        )}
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

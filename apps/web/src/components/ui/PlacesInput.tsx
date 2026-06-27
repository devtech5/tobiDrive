"use client";
import { useRef, useEffect, useCallback } from "react";
import { MapPin, X, Navigation } from "lucide-react";
import { useAddressAutocomplete, type PlaceResult } from "@/hooks/useGoogleMaps";
import { cn } from "@/lib/utils";

interface PlacesInputProps {
  value: string;
  onChange: (adresse: string, coords?: { lat: number; lng: number }) => void;
  placeholder?: string;
  icon?: "pin" | "navigation";
  isLoaded: boolean;
  className?: string;
  disabled?: boolean;
}

export function PlacesInput({
  value,
  onChange,
  placeholder = "Adresse…",
  icon = "pin",
  isLoaded,
  className,
  disabled,
}: PlacesInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSelect = useCallback(
    (place: PlaceResult) => {
      onChange(place.adresse, { lat: place.lat, lng: place.lng });
      if (inputRef.current) inputRef.current.value = place.adresse;
    },
    [onChange]
  );

  useAddressAutocomplete(inputRef, isLoaded, handleSelect);

  // Sync when value changes externally (e.g. clearing)
  useEffect(() => {
    if (inputRef.current && inputRef.current.value !== value) {
      inputRef.current.value = value;
    }
  }, [value]);

  const Icon = icon === "navigation" ? Navigation : MapPin;

  return (
    <div className={cn("relative flex items-center", className)}>
      <Icon
        size={14}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-500 pointer-events-none z-10"
      />
      <input
        ref={inputRef}
        type="text"
        placeholder={placeholder}
        defaultValue={value}
        disabled={disabled}
        autoComplete="off"
        className={cn(
          "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors",
          "placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "pl-8 pr-7",
          "border-blue-200 focus:border-blue-400 bg-blue-50/30"
        )}
        onChange={e => onChange(e.target.value)}
      />
      {value && !disabled && (
        <button
          type="button"
          onClick={() => {
            onChange("");
            if (inputRef.current) {
              inputRef.current.value = "";
              inputRef.current.focus();
            }
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        >
          <X size={12} />
        </button>
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react'
import { Loader } from '@googlemaps/js-api-loader'

let loaderInstance: Loader | null = null
let loadPromise: Promise<typeof google> | null = null

export function useGoogleMaps(apiKey: string) {
  const [isLoaded, setIsLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!apiKey) {
      setError('Clé Google Maps manquante')
      return
    }

    if (!loaderInstance) {
      loaderInstance = new Loader({
        apiKey,
        version: 'weekly',
        libraries: ['places', 'geometry'],
        language: 'fr',
      })
    }

    if (!loadPromise) {
      loadPromise = loaderInstance.load()
    }

    loadPromise
      .then(() => setIsLoaded(true))
      .catch(() => setError('Impossible de charger Google Maps'))
  }, [apiKey])

  return { isLoaded, error }
}

export function useAddressAutocomplete(
  inputRef: React.RefObject<HTMLInputElement | null>,
  isLoaded: boolean,
  onSelect: (place: { adresse: string; lat: number; lng: number }) => void,
  countryCode?: string,
) {
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null)

  useEffect(() => {
    if (!isLoaded || !inputRef.current) return

    const opts: google.maps.places.AutocompleteOptions = {
      types: ['geocode', 'establishment'],
      fields: ['formatted_address', 'geometry'],
    }
    // Restreindre les suggestions au pays de l'opérateur
    if (countryCode) {
      opts.componentRestrictions = { country: countryCode.toLowerCase() }
    }

    autocompleteRef.current = new google.maps.places.Autocomplete(inputRef.current, opts)

    const listener = autocompleteRef.current.addListener('place_changed', () => {
      const place = autocompleteRef.current?.getPlace()
      if (!place?.geometry?.location) return

      onSelect({
        adresse: place.formatted_address ?? '',
        lat: place.geometry.location.lat(),
        lng: place.geometry.location.lng(),
      })
    })

    return () => {
      google.maps.event.removeListener(listener)
    }
  }, [isLoaded, inputRef, onSelect])
}

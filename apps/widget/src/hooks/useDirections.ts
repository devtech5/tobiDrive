import { useCallback, useState } from 'react'
import type { PlaceResult } from '../types/booking'

interface DirectionsResult {
  distance_km: number
  duree_minutes: number
  polyline?: google.maps.DirectionsResult
}

export function useDirections() {
  const [result, setResult] = useState<DirectionsResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const calculate = useCallback(async (depart: PlaceResult, arrivee: PlaceResult) => {
    if (!window.google) return

    setLoading(true)
    setError(null)

    const service = new google.maps.DirectionsService()

    try {
      const response = await service.route({
        origin: { lat: depart.lat, lng: depart.lng },
        destination: { lat: arrivee.lat, lng: arrivee.lng },
        travelMode: google.maps.TravelMode.DRIVING,
      })

      const leg = response.routes[0]?.legs[0]
      if (!leg) throw new Error('Itinéraire introuvable')

      const distance_km = (leg.distance?.value ?? 0) / 1000
      const duree_minutes = Math.ceil((leg.duration?.value ?? 0) / 60)

      setResult({ distance_km, duree_minutes, polyline: response })
    } catch {
      setError('Impossible de calculer l\'itinéraire')
    } finally {
      setLoading(false)
    }
  }, [])

  return { result, loading, error, calculate }
}

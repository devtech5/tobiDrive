import { useEffect, useRef } from 'react'
import { cn } from '../../lib/cn'
import type { PlaceResult } from '../../types/booking'
import type { MapCenter } from '../../types/widget-config'

const DEFAULT_CENTER: MapCenter = { lat: 5.3599517, lng: -4.0082563, zoom: 12 }

interface MapViewProps {
  isLoaded: boolean
  depart: PlaceResult | null
  arrivee: PlaceResult | null
  directions?: google.maps.DirectionsResult
  fullHeight?: boolean
  mapCenter?: MapCenter
  /** Classes de taille pour le mode non-fullHeight (par défaut 'w-full h-44 rounded-xl'). */
  className?: string
}

export function MapView({ isLoaded, depart, arrivee, directions, fullHeight, mapCenter, className }: MapViewProps) {
  const center = mapCenter ?? DEFAULT_CENTER
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<google.maps.Map | null>(null)
  const directionsRendererRef = useRef<google.maps.DirectionsRenderer | null>(null)
  const markersRef = useRef<google.maps.Marker[]>([])

  useEffect(() => {
    if (!isLoaded || !mapRef.current) return

    mapInstanceRef.current = new google.maps.Map(mapRef.current, {
      zoom: center.zoom,
      center: { lat: center.lat, lng: center.lng },
      disableDefaultUI: true,
      zoomControl: fullHeight,
      // Carte plein cadre (desktop) : 'cooperative' — un swipe à un doigt
      // scrolle la page, il faut deux doigts pour déplacer/zoomer la carte.
      // Petite carte mobile (compact, dans le flux du formulaire) : 'none' —
      // en 'cooperative', le premier swipe au-dessus de la carte affiche
      // l'overlay "utilisez deux doigts" et intercepte le geste au lieu de
      // scroller la page, ce qui donne l'impression que la carte "bloque"
      // le défilement. En 'none', aucune interaction n'est captée : le
      // swipe fait toujours défiler la page normalement.
      gestureHandling: fullHeight ? 'cooperative' : 'none',
      styles: [
        { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
        { featureType: 'transit', elementType: 'labels', stylers: [{ visibility: 'off' }] },
      ],
    })

    directionsRendererRef.current = new google.maps.DirectionsRenderer({
      suppressMarkers: true,
      polylineOptions: {
        strokeColor: 'var(--color-btn, #2563EB)',
        strokeWeight: 4,
        strokeOpacity: 0.8,
      },
    })
    directionsRendererRef.current.setMap(mapInstanceRef.current)
  }, [isLoaded])

  useEffect(() => {
    if (!mapInstanceRef.current) return

    markersRef.current.forEach((m) => m.setMap(null))
    markersRef.current = []

    if (directions) {
      directionsRendererRef.current?.setDirections(directions)
      return
    }

    directionsRendererRef.current?.setDirections({ routes: [] } as unknown as google.maps.DirectionsResult)

    const bounds = new google.maps.LatLngBounds()

    if (depart) {
      const marker = new google.maps.Marker({
        position: { lat: depart.lat, lng: depart.lng },
        map: mapInstanceRef.current,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: '#22c55e',
          fillOpacity: 1,
          strokeColor: '#fff',
          strokeWeight: 2,
        },
      })
      markersRef.current.push(marker)
      bounds.extend({ lat: depart.lat, lng: depart.lng })
    }

    if (arrivee) {
      const marker = new google.maps.Marker({
        position: { lat: arrivee.lat, lng: arrivee.lng },
        map: mapInstanceRef.current,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: '#ef4444',
          fillOpacity: 1,
          strokeColor: '#fff',
          strokeWeight: 2,
        },
      })
      markersRef.current.push(marker)
      bounds.extend({ lat: arrivee.lat, lng: arrivee.lng })
    }

    if (depart && arrivee) {
      mapInstanceRef.current.fitBounds(bounds, 60)
    } else if (depart) {
      mapInstanceRef.current.setCenter({ lat: depart.lat, lng: depart.lng })
      mapInstanceRef.current.setZoom(14)
    } else if (arrivee) {
      mapInstanceRef.current.setCenter({ lat: arrivee.lat, lng: arrivee.lng })
      mapInstanceRef.current.setZoom(14)
    }
  }, [depart, arrivee, directions])

  // Mode pleine hauteur : absolute inset-0 pour remplir le conteneur parent
  if (fullHeight) {
    return (
      <div className="absolute inset-0">
        {!isLoaded ? (
          <div className="w-full h-full bg-gray-100 flex items-center justify-center">
            <span className="text-sm text-gray-400 animate-pulse">Chargement de la carte...</span>
          </div>
        ) : (
          <div ref={mapRef} className="w-full h-full" />
        )}
      </div>
    )
  }

  const sizeClass = className ?? 'w-full h-44 rounded-xl'

  if (!isLoaded) {
    return (
      <div className={cn(sizeClass, 'bg-gray-100 flex items-center justify-center')}>
        <span className="text-sm text-gray-400 animate-pulse">Chargement de la carte...</span>
      </div>
    )
  }

  return <div ref={mapRef} className={cn(sizeClass, 'overflow-hidden')} />
}

import { useEffect, useState } from 'react'

// Sélection compacte de devises courantes pour le convertisseur visiteur (le widget ne charge pas la liste complète des ~46 pays du dashboard)
export const COMMON_DEVISES = ['XOF', 'XAF', 'EUR', 'USD', 'GBP', 'NGN', 'GHS', 'GNF', 'MAD', 'CAD']

// Conversion indicative côté visiteur uniquement — le tarif réellement facturé reste toujours dans la devise de l'opérateur (config.devise)
export function usePriceConverter(apiUrl: string | undefined, operatorDevise: string) {
  const [visitorDevise, setVisitorDevise] = useState(operatorDevise)
  const [rate, setRate] = useState<number | null>(1)

  useEffect(() => {
    if (visitorDevise === operatorDevise || !apiUrl) {
      setRate(1)
      return
    }
    let cancelled = false
    setRate(null)
    fetch(`${apiUrl.replace(/\/$/, '')}/api/currency/rates?base=${operatorDevise}`)
      .then((r) => r.json())
      .then((data: { rates?: Record<string, number> }) => {
        if (!cancelled) setRate(data.rates?.[visitorDevise] ?? null)
      })
      .catch(() => {
        if (!cancelled) setRate(null)
      })
    return () => {
      cancelled = true
    }
  }, [visitorDevise, operatorDevise, apiUrl])

  const convertedRate = visitorDevise === operatorDevise ? 1 : rate

  return { visitorDevise, setVisitorDevise, convertedRate }
}

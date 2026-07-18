import { useEffect, useState } from 'react'
import { BookingWidget } from './components/BookingWidget'
import { mockConfig } from './data/mock-config'
import { useReportHeight } from './hooks/useReportHeight'
import type { WidgetConfig } from './types/widget-config'

declare global {
  interface Window {
    TobiDriveConfig?: Partial<WidgetConfig>
  }
}

const _searchParams = new URLSearchParams(window.location.search)
const token   = window.TobiDriveConfig?.token   ?? _searchParams.get('token')   ?? mockConfig.token
const api_url = (window.TobiDriveConfig?.api_url ?? _searchParams.get('api_url') ?? mockConfig.api_url ?? '').replace(/\/$/, '')

function applyTheme(cfg: WidgetConfig) {
  const root = document.documentElement
  root.style.setProperty('--color-primary', cfg.theme.couleur_principale)
  root.style.setProperty('--color-btn',     cfg.theme.couleur_bouton)
  root.style.setProperty('--color-icon',    cfg.theme.couleur_icones)
  root.style.setProperty('--color-text',    cfg.theme.couleur_texte)
  root.style.setProperty('--color-bg',      cfg.theme.couleur_fond)
  root.style.setProperty('--font-family',   `'${cfg.theme.police}', system-ui, sans-serif`)
}

export default function App() {
  const [config, setConfig] = useState<WidgetConfig | null>(null)
  const [error,  setError]  = useState(false)

  useReportHeight()

  useEffect(() => {
    if (!token || !api_url) {
      setConfig({ ...mockConfig, ...window.TobiDriveConfig })
      return
    }

    fetch(`${api_url}/api/widget/${token}`)
      .then(r => {
        if (!r.ok) throw new Error('config error')
        return r.json() as Promise<WidgetConfig>
      })
      .then(remote => {
        // Les surcharges locales (thème custom via snippet) écrasent la réponse API
        const merged: WidgetConfig = {
          ...remote,
          api_url,
          ...(window.TobiDriveConfig ?? {}),
          token,
        }
        applyTheme(merged)
        setConfig(merged)
      })
      .catch(() => {
        // Fallback sur mockConfig si le serveur est inaccessible (dev hors-ligne)
        const fallback = { ...mockConfig, ...window.TobiDriveConfig }
        applyTheme(fallback)
        setConfig(fallback)
        setError(true)
      })
  }, [])

  if (!config) {
    return (
      <div className="min-h-[200px] w-full bg-white flex items-center justify-center md:h-full md:min-h-0">
        <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
      </div>
    )
  }

  return (
    <div className="h-auto w-full overflow-visible bg-white md:h-full md:overflow-hidden">
      {error && (
        <p className="sr-only">Mode hors-ligne — données de démonstration</p>
      )}
      <BookingWidget config={config} />
    </div>
  )
}

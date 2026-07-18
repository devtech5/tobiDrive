import { useEffect } from 'react'

/** Sur mobile, le widget n'a pas de hauteur fixe : il grandit avec son contenu
    (voir styles/index.css). On mesure cette hauteur réelle et on la transmet
    à la fenêtre parente (page /reserve, elle-même potentiellement dans une
    iframe imbriquée côté opérateur) pour qu'elle redimensionne l'iframe —
    c'est la page du site opérateur qui défile, jamais l'intérieur de l'iframe. */
export function useReportHeight() {
  useEffect(() => {
    if (window.parent === window) return

    function report() {
      const height = document.documentElement.scrollHeight
      window.parent.postMessage({ type: 'tobidrive:widget-resize', height }, '*')
    }

    report()
    const observer = new ResizeObserver(report)
    observer.observe(document.documentElement)

    return () => observer.disconnect()
  }, [])
}

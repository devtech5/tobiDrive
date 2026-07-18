"use client";

import { useEffect, useRef, useState } from "react";

interface ReserveFrameProps {
  src: string;
  title: string;
}

/** Le widget (iframe imbriquée) mesure sa propre hauteur et la transmet ici via
    postMessage (voir apps/widget/src/hooks/useReportHeight.ts). Sur mobile, on
    redimensionne l'iframe du widget à cette hauteur exacte et on relaie la même
    valeur au parent (le site de l'opérateur, qui embarque cette page /reserve
    dans sa propre iframe) — pour qu'aucun des deux niveaux d'iframe n'ait de
    scroll interne : c'est toujours la page du site opérateur qui défile.
    Desktop : comportement inchangé (plein cadre, 100dvh). */
export function ReserveFrame({ src, title }: ReserveFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [mobileHeight, setMobileHeight] = useState<number | null>(null);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as { type?: string; height?: number } | undefined;
      if (!data || data.type !== "tobidrive:widget-resize" || typeof data.height !== "number") return;
      if (window.innerWidth >= 768) return;

      setMobileHeight(data.height);
      if (window.parent !== window) {
        window.parent.postMessage({ type: "tobidrive:widget-resize", height: data.height }, "*");
      }
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const isFixed = mobileHeight !== null;

  return (
    <div
      style={{
        height: isFixed ? `${mobileHeight}px` : "100dvh",
        width: "100%",
        overflow: isFixed ? "visible" : "hidden",
        background: "#0F172A",
      }}
    >
      <iframe
        ref={iframeRef}
        src={src}
        style={{
          width: "100%",
          height: isFixed ? `${mobileHeight}px` : "100%",
          border: "none",
          display: "block",
        }}
        allow="geolocation"
        title={title}
      />
    </div>
  );
}

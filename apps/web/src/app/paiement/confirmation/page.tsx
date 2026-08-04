"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";

type State = "loading" | "success" | "error";

function ConfirmationContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const bookingId = searchParams.get("booking_id");
  const sessionId = searchParams.get("session_id");

  const [state, setState] = useState<State>("loading");
  const [message, setMessage] = useState<string>("");

  useEffect(() => {
    if (!token || !bookingId || !sessionId) {
      setState("error");
      setMessage("Lien de confirmation invalide.");
      return;
    }

    fetch(`/api/widget/${token}/booking/${bookingId}/confirm?session_id=${encodeURIComponent(sessionId)}`)
      .then(async res => {
        const json = await res.json();
        if (res.ok && json.success) {
          setState("success");
        } else {
          setState("error");
          setMessage(json.error ?? "Le paiement n'a pas pu être confirmé.");
        }
      })
      .catch(() => {
        setState("error");
        setMessage("Une erreur est survenue lors de la vérification du paiement.");
      });
  }, [token, bookingId, sessionId]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-sm w-full bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
        {state === "loading" && (
          <>
            <Loader2 size={40} className="mx-auto text-blue-600 animate-spin" />
            <p className="mt-4 text-sm text-gray-600">Vérification du paiement en cours…</p>
          </>
        )}
        {state === "success" && (
          <>
            <CheckCircle2 size={48} className="mx-auto text-green-500" />
            <h1 className="mt-4 text-lg font-bold text-gray-900">Paiement confirmé</h1>
            <p className="mt-2 text-sm text-gray-500">
              Votre réservation est confirmée. Un email de confirmation vous a été envoyé.
            </p>
          </>
        )}
        {state === "error" && (
          <>
            <XCircle size={48} className="mx-auto text-red-500" />
            <h1 className="mt-4 text-lg font-bold text-gray-900">Paiement non confirmé</h1>
            <p className="mt-2 text-sm text-gray-500">{message}</p>
          </>
        )}
      </div>
    </div>
  );
}

export default function PaiementConfirmationPage() {
  return (
    <Suspense fallback={null}>
      <ConfirmationContent />
    </Suspense>
  );
}

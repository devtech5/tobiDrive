"use client";

import { XCircle } from "lucide-react";

export default function PaiementAnnulePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-sm w-full bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
        <XCircle size={48} className="mx-auto text-gray-400" />
        <h1 className="mt-4 text-lg font-bold text-gray-900">Paiement annulé</h1>
        <p className="mt-2 text-sm text-gray-500">
          Vous avez annulé le paiement. Votre réservation n&apos;a pas été confirmée — vous pouvez fermer cette page et réessayer.
        </p>
      </div>
    </div>
  );
}

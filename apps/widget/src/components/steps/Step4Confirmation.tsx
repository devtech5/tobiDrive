import { CheckCircle, MapPin, Clock, Car, Mail, Phone, MessageCircle, Download } from 'lucide-react'
import { formatDevise } from '../../lib/tariff'
import { downloadReceipt } from '../../lib/receipt'
import type { BookingFormData } from '../../types/booking'
import type { WidgetConfig } from '../../types/widget-config'

interface Step4Props {
  data: BookingFormData
  config: WidgetConfig
  bookingId?: string
  onReset: () => void
}

export function Step4Confirmation({ data, config, bookingId, onReset }: Step4Props) {
  const vehicle = config.vehicles.find((v) => v.id === data.vehicle_id)

  return (
    <div className="space-y-5 py-2">
      {/* Icône succès */}
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
          <CheckCircle size={36} className="text-green-500" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-gray-900">Réservation confirmée !</h3>
          <p className="text-sm text-gray-500 mt-1">
            Un email de confirmation a été envoyé à <strong>{data.client_email}</strong>
          </p>
          {bookingId && (
            <p className="text-xs text-gray-400 mt-1">Référence : <span className="font-mono font-semibold text-gray-600">{bookingId}</span></p>
          )}
        </div>
      </div>

      {/* Récapitulatif */}
      <div className="border border-gray-200 rounded-xl overflow-hidden">
        <div className="bg-gray-50 px-4 py-2.5 border-b border-gray-200">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Détails de la réservation</p>
        </div>
        <div className="divide-y divide-gray-100">
          <div className="px-4 py-3 flex gap-2">
            <MapPin size={14} className="text-green-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-400">Départ</p>
              <p className="text-sm text-gray-800">{data.depart?.adresse}</p>
            </div>
          </div>
          <div className="px-4 py-3 flex gap-2">
            <MapPin size={14} className="text-red-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-400">Arrivée</p>
              <p className="text-sm text-gray-800">{data.arrivee?.adresse}</p>
            </div>
          </div>
          <div className="px-4 py-3 flex gap-2">
            <Clock size={14} className="text-blue-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-400">Date et heure</p>
              <p className="text-sm text-gray-800">{data.date_aller} à {data.heure_aller}</p>
              {data.type_trajet === 'ROUND_TRIP' && data.date_retour && (
                <p className="text-xs text-blue-600 mt-0.5">Retour : {data.date_retour} à {data.heure_retour}</p>
              )}
            </div>
          </div>
          {vehicle && (
            <div className="px-4 py-3 flex gap-2">
              <Car size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-gray-400">Véhicule</p>
                <p className="text-sm text-gray-800">{vehicle.nom}</p>
              </div>
            </div>
          )}
          <div className="px-4 py-3 flex items-center justify-between">
            <p className="text-sm text-gray-600">Tarif estimé</p>
            <p className="text-base font-bold text-primary">{formatDevise(data.tarif_total, config.devise)}</p>
          </div>
          <div className="px-4 py-3 flex items-center justify-between">
            <p className="text-sm text-gray-600">Paiement</p>
            <p className="text-sm font-medium text-gray-800">
              {data.paiement_mode === 'DRIVER' ? '💵 Paiement au chauffeur' : '💳 En ligne'}
            </p>
          </div>
        </div>
      </div>

      {/* Notifications envoyées */}
      <div className="bg-blue-50 rounded-xl p-3 space-y-2">
        <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">Confirmations envoyées</p>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-sm text-blue-700">
            <Mail size={13} />
            <span>{data.client_email}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-blue-700">
            <Phone size={13} />
            <span>SMS envoyé au {data.client_telephone}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-blue-700">
            <MessageCircle size={13} />
            <span>WhatsApp envoyé au {data.client_telephone}</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => downloadReceipt(data, config, bookingId)}
          className="flex-1 py-3 rounded-xl bg-primary-btn text-white font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-all"
        >
          <Download size={15} />
          Télécharger le reçu
        </button>
        <button
          type="button"
          onClick={onReset}
          className="flex-1 py-3 rounded-xl border-2 border-gray-200 text-gray-600 font-semibold text-sm hover:bg-gray-50 transition-colors"
        >
          Nouvelle réservation
        </button>
      </div>

    </div>
  )
}

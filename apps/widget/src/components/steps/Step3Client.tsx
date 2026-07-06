import { ChevronLeft, ArrowRight, MapPin, Clock, Ruler, CreditCard, Wallet, CheckCircle2, AlertCircle } from 'lucide-react'
import { cn } from '../../lib/cn'
import { usePriceConverter } from '../../lib/currency'
import { formatDevise, formatDuration } from '../../lib/tariff'
import type { BookingFormData } from '../../types/booking'
import type { WidgetConfig } from '../../types/widget-config'

interface Step3Props {
  data: BookingFormData
  config: WidgetConfig
  onChange: (data: Partial<BookingFormData>) => void
  onNext: () => void
  onBack: () => void
  loading?: boolean
}

interface FieldProps {
  label: string
  required?: boolean
  error?: string
  children: React.ReactNode
}

function Field({ label, required, error, children }: FieldProps) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      {children}
      {error && (
        <p className="flex items-center gap-1 text-xs text-red-500">
          <AlertCircle size={11} className="flex-shrink-0" />
          {error}
        </p>
      )}
    </div>
  )
}

const inputClass = (hasError?: boolean) =>
  cn(
    'w-full px-3 py-2.5 text-sm rounded-xl border bg-white outline-none focus:border-primary transition-colors',
    hasError ? 'border-red-400' : 'border-gray-200'
  )

export function Step3Client({ data, config, onChange, onNext, onBack, loading }: Step3Props) {
  const errors: Record<string, string> = {}

  const validate = (): boolean => {
    const errs: Record<string, string> = {}
    if (!data.client_prenom.trim()) errs.prenom = 'Prénom requis'
    if (!data.client_nom.trim()) errs.nom = 'Nom requis'
    if (!data.client_email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.client_email)) errs.email = 'Email valide requis'
    if (!data.client_telephone.trim()) errs.telephone = 'Téléphone requis'
    Object.assign(errors, errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = () => {
    if (validate()) onNext()
  }

  const vehicle = config.vehicles.find((v) => v.id === data.vehicle_id)
  const { visitorDevise, setVisitorDevise, convertedRate } = usePriceConverter(config.api_url, config.devise)

  return (
    <div className="space-y-4">
      {/* Récapitulatif mini */}
      <div className="bg-gray-50 rounded-xl p-3 space-y-1.5">
        <div className="flex items-center gap-2 text-sm text-gray-700">
          <MapPin size={13} className="text-green-500 flex-shrink-0" />
          <span className="line-clamp-1">{data.depart?.adresse}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-700">
          <MapPin size={13} className="text-red-500 flex-shrink-0" />
          <span className="line-clamp-1">{data.arrivee?.adresse}</span>
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-500">
          <span className="flex items-center gap-1"><Clock size={11} />{data.date_aller} à {data.heure_aller}</span>
          {data.distance_km > 0 && (
            <span className="flex items-center gap-1"><Ruler size={11} />{data.distance_km.toFixed(1)} km · {formatDuration(data.duree_minutes)}</span>
          )}
        </div>
        <div className="flex items-center justify-between pt-1 border-t border-gray-200">
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            {vehicle && <span>{vehicle.nom}</span>}
          </div>
          <div className="text-right">
            <span className="text-sm font-bold text-primary">{formatDevise(data.tarif_total, config.devise)}</span>
            {visitorDevise !== config.devise && convertedRate != null && (
              <p className="text-[11px] text-gray-400">≈ {formatDevise(data.tarif_total * convertedRate, visitorDevise)}</p>
            )}
          </div>
        </div>
        <label className="flex items-center justify-end gap-1.5 text-[11px] text-gray-400">
          Devise d&apos;affichage
          <select
            value={visitorDevise}
            onChange={(e) => setVisitorDevise(e.target.value)}
            className="bg-transparent outline-none text-gray-600 font-medium cursor-pointer"
          >
            {['XOF', 'XAF', 'EUR', 'USD', 'GBP', 'NGN', 'GHS', 'GNF', 'MAD', 'CAD'].map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </label>
      </div>

      {/* Formulaire client */}
      <div className="space-y-3">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Vos coordonnées</p>

        <div className="grid grid-cols-2 gap-2">
          <Field label="Prénom" required error={errors.prenom}>
            <input
              type="text"
              placeholder="Jean"
              value={data.client_prenom}
              onChange={(e) => onChange({ client_prenom: e.target.value })}
              className={inputClass(!!errors.prenom)}
            />
          </Field>
          <Field label="Nom" required error={errors.nom}>
            <input
              type="text"
              placeholder="Dupont"
              value={data.client_nom}
              onChange={(e) => onChange({ client_nom: e.target.value })}
              className={inputClass(!!errors.nom)}
            />
          </Field>
        </div>

        <Field label="Email" required error={errors.email}>
          <input
            type="email"
            placeholder="jean.dupont@email.com"
            value={data.client_email}
            onChange={(e) => onChange({ client_email: e.target.value })}
            className={inputClass(!!errors.email)}
          />
        </Field>

        <Field label="Téléphone" required error={errors.telephone}>
          <input
            type="tel"
            placeholder="+225 07 00 00 00 00"
            value={data.client_telephone}
            onChange={(e) => onChange({ client_telephone: e.target.value })}
            className={inputClass(!!errors.telephone)}
          />
        </Field>

        <Field label="Entreprise (optionnel)">
          <input
            type="text"
            placeholder="Nom de l'entreprise"
            value={data.client_entreprise}
            onChange={(e) => onChange({ client_entreprise: e.target.value })}
            className={inputClass()}
          />
        </Field>

        <Field label="N° de vol ou de train (optionnel)">
          <input
            type="text"
            placeholder="ex: VH 123"
            value={data.client_vol_train}
            onChange={(e) => onChange({ client_vol_train: e.target.value })}
            className={inputClass()}
          />
        </Field>

        <Field label="Notes / instructions (optionnel)">
          <textarea
            placeholder="Informations utiles pour le chauffeur..."
            value={data.client_notes}
            onChange={(e) => onChange({ client_notes: e.target.value })}
            rows={2}
            className={cn(inputClass(), 'resize-none')}
          />
        </Field>
      </div>

      {/* Mode de paiement */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Mode de paiement</p>
        <div className="space-y-2">
          {config.paiement_chauffeur && (
            <label className={cn(
              'relative flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all',
              data.paiement_mode === 'DRIVER' ? 'border-primary-btn bg-primary-btn/5' : 'border-gray-200 hover:border-gray-300'
            )}>
              <input
                type="radio"
                name="paiement"
                checked={data.paiement_mode === 'DRIVER'}
                onChange={() => onChange({ paiement_mode: 'DRIVER' })}
                className="sr-only"
              />
              <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0', data.paiement_mode === 'DRIVER' ? 'bg-primary-btn/15' : 'bg-gray-100')}>
                <Wallet size={16} className={data.paiement_mode === 'DRIVER' ? 'text-primary-btn' : 'text-gray-500'} />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-800">Paiement au chauffeur</p>
                <p className="text-xs text-gray-500">Espèces ou mobile money</p>
              </div>
              {data.paiement_mode === 'DRIVER' && (
                <CheckCircle2 size={18} className="text-primary-btn flex-shrink-0" />
              )}
            </label>
          )}
          {config.paiement_en_ligne && (
            <label className={cn(
              'relative flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all',
              data.paiement_mode === 'ONLINE' ? 'border-primary-btn bg-primary-btn/5' : 'border-gray-200 hover:border-gray-300'
            )}>
              <input
                type="radio"
                name="paiement"
                checked={data.paiement_mode === 'ONLINE'}
                onChange={() => onChange({ paiement_mode: 'ONLINE' })}
                className="sr-only"
              />
              <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0', data.paiement_mode === 'ONLINE' ? 'bg-primary-btn/15' : 'bg-gray-100')}>
                <CreditCard size={16} className={data.paiement_mode === 'ONLINE' ? 'text-primary-btn' : 'text-gray-500'} />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-800">Paiement en ligne</p>
                <p className="text-xs text-gray-500">Carte bancaire sécurisée</p>
              </div>
              {data.paiement_mode === 'ONLINE' && (
                <CheckCircle2 size={18} className="text-primary-btn flex-shrink-0" />
              )}
            </label>
          )}
        </div>
      </div>

      {/* CGV */}
      <p className="text-xs text-gray-400 text-center">
        En confirmant, vous acceptez nos{' '}
        <a href="#" className="underline text-primary">conditions générales</a> et notre{' '}
        <a href="#" className="underline text-primary">politique de confidentialité</a>.
      </p>

      {/* Navigation */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 px-4 py-3 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          <ChevronLeft size={16} />
          Retour
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          className="flex-1 py-3 rounded-xl bg-primary-btn text-white font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 active:scale-[0.99] transition-all"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Envoi...
            </>
          ) : (
            <>
              Confirmer la réservation
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </div>
    </div>
  )
}

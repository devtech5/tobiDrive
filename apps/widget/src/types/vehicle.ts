export type VehicleType = 'BERLINE' | 'VAN' | 'LIMOUSINE' | 'MOTO' | 'TRICYCLE' | 'CAMIONNETTE'

export interface Vehicle {
  id: string
  nom: string
  type: VehicleType
  passagers: number
  bagages: number
  tarif_km: number
  tarif_minute?: number
  photos: string[]
  description?: string
  actif: boolean
}

import { BookingWidget } from './components/BookingWidget'
import { mockConfig } from './data/mock-config'

// Version preview avec données pré-remplies — pour screenshots uniquement
const prefilledConfig = {
  ...mockConfig,
  google_maps_key: '',
  afficher_carte: false,
}

export default function PreviewApp() {
  return (
    <div className="flex flex-col gap-8 items-center py-8 px-4 bg-gray-100 min-h-screen">
      <BookingWidget config={prefilledConfig} />
    </div>
  )
}

import { useCallback, useState } from 'react'
import AmenitiesEditor from '../../components/admin/AmenitiesEditor'
import LocationEditor from '../../components/admin/LocationEditor'
import ContactLinksEditor from '../../components/admin/ContactLinksEditor'
import PhotosEditor from '../../components/admin/PhotosEditor'
import PropertyDetailsForm from '../../components/admin/PropertyDetailsForm'
import DashboardShell from '../../components/DashboardShell'
import FormAlert from '../../components/ui/FormAlert'
import { useAsync } from '../../hooks/useAsync'
import { staffNav } from '../../lib/staffNav'
import { fetchProperty } from '../../services/adminService'

type Tab = 'details' | 'location' | 'amenities' | 'photos' | 'contact'

const TABS: { value: Tab; label: string }[] = [
  { value: 'details', label: 'Details' },
  { value: 'location', label: 'Location' },
  { value: 'amenities', label: 'Amenities' },
  { value: 'photos', label: 'Photos' },
  { value: 'contact', label: 'Contact & links' },
]

export default function PropertySettings() {
  const [tab, setTab] = useState<Tab>('details')
  const [version, setVersion] = useState(0)
  const load = useCallback(() => fetchProperty().then((property) => ({ property, version })), [version])
  const state = useAsync(load)

  return (
    <DashboardShell title="Property" nav={staffNav('superhost')}>
      <div role="tablist" aria-label="Property sections" className="mb-8 flex flex-wrap gap-2">
        {TABS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={`rounded-full px-5 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage ${
              tab === value ? 'bg-charcoal text-ivory' : 'border border-champagne hover:bg-champagne/30'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {state.status === 'loading' && <p className="text-sm text-charcoal/60" role="status">Loading property...</p>}
      {state.status === 'error' && <div className="max-w-lg"><FormAlert>{state.message}</FormAlert></div>}
      {state.status === 'ready' && tab === 'details' && (
        <PropertyDetailsForm property={state.data.property} onSaved={() => setVersion((value) => value + 1)} />
      )}
      {state.status === 'ready' && tab === 'location' && (
        <LocationEditor property={state.data.property} onSaved={() => setVersion((value) => value + 1)} />
      )}
      {state.status === 'ready' && tab === 'amenities' && <AmenitiesEditor propertyId={state.data.property.id} />}
      {state.status === 'ready' && tab === 'contact' && (
        <ContactLinksEditor property={state.data.property} onSaved={() => setVersion((value) => value + 1)} />
      )}
      {state.status === 'ready' && tab === 'photos' && <PhotosEditor propertyId={state.data.property.id} />}
    </DashboardShell>
  )
}

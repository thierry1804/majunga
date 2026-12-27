import { useState } from 'react'
import { CheckCircle2, Clock, List, RefreshCw, Search, XCircle } from 'lucide-react'
import { BookingStatus, toProcess } from './bookingData'
import { useAdminBookings } from './useAdminBookings'
import BookingCard from './BookingCard'
import BookingSheet from './BookingSheet'
import { Empty, ErrorState, Loading, PageHeader } from './ui/Page'

const TAB_ICONS = { pending: Clock, confirmed: CheckCircle2, cancelled: XCircle, all: List }

const tabs: { key: BookingStatus | 'all'; label: string }[] = [
  { key: 'pending', label: 'En attente' },
  { key: 'confirmed', label: 'Confirmées' },
  { key: 'cancelled', label: 'Annulées' },
  { key: 'all', label: 'Toutes' },
]

export default function BookingsManagement() {
  const { bookings, loading, error, warning, reload, setStatus } = useAdminBookings()
  const [tab, setTab] = useState<BookingStatus | 'all'>('pending')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = bookings.find((b) => b.id === selectedId)

  const newestFirst = [...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const inTab = (key: BookingStatus | 'all') =>
    key === 'pending' ? toProcess(bookings) : newestFirst.filter((b) => key === 'all' || b.status === key)

  const query = search.trim().toLowerCase()
  const visible = inTab(tab).filter((b) =>
    [b.name, b.email, b.phone, b.label].some((value) => value.toLowerCase().includes(query)),
  )

  return (
    <>
      <PageHeader
        title="Réservations"
        action={
          <button type="button" onClick={reload} aria-label="Actualiser" className="admin-icon-button">
            <RefreshCw className="h-5 w-5" aria-hidden="true" />
          </button>
        }
      >
        <div className="flex gap-1 pb-2" role="group" aria-label="Filtrer par statut">
          {tabs.map(({ key, label }) => {
            const Icon = TAB_ICONS[key]
            return (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
              className={`min-h-11 flex-1 rounded-lg px-1 text-xs font-medium sm:flex-none sm:px-3 sm:text-sm ${
                tab === key ? 'bg-ocean-600 text-sand-50' : 'text-ink-muted'
              }`}
            >
              <Icon className="mx-auto mb-0.5 h-4 w-4 sm:mr-1.5 sm:mb-0 sm:inline sm:align-[-0.15em]" aria-hidden="true" />
              {label} <span className="tabular-nums">{loading ? '' : inTab(key).length}</span>
            </button>
            )
          })}
        </div>
      </PageHeader>

      <label className="relative mb-4 block">
        <span className="sr-only">Rechercher par nom, e-mail, téléphone ou service</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Nom, e-mail, service…"
          className="admin-field pl-10"
        />
      </label>

      {warning && <p role="alert" className="mb-4 rounded-lg bg-terracotta-50 p-3 text-sm text-ink">{warning}</p>}

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : visible.length === 0 ? (
        <Empty>{query ? `Aucun résultat pour « ${search.trim()} ».` : 'Aucune réservation ici.'}</Empty>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
          {visible.map((b) => (
            <BookingCard
              key={b.id}
              booking={b}
              onOpen={() => setSelectedId(b.id)}
              onConfirm={() => setStatus(b, 'confirmed')}
            />
          ))}
        </ul>
      )}

      {selected && <BookingSheet booking={selected} onStatus={setStatus} onClose={() => setSelectedId(null)} />}
    </>
  )
}

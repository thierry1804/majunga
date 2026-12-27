import { useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw, ArrowRight } from 'lucide-react';
import {
  addDays,
  departures,
  formatDay,
  formatPrice,
  localDay,
  monthSummary,
  people,
  toProcess,
} from './bookingData'
import { useAdminBookings } from './useAdminBookings'
import BookingCard from './BookingCard'
import BookingSheet from './BookingSheet'
import { Empty, ErrorState, Loading, PageHeader } from './ui/Page'

type Departures = ReturnType<typeof departures>

function DayList({ day, data }: { day: string; data: Departures }) {
  if (!data.shuttles.length && !data.tours.length && !data.other.length) {
    return <Empty>Aucun départ prévu {formatDay(day, true)}.</Empty>
  }

  return (
    <ul className="divide-y divide-sand-200 rounded-xl border border-sand-200 bg-white">
      {data.shuttles.map((s) => (
        <li key={s.id} className="flex items-center gap-3 px-4 py-3">
          <span className="w-12 shrink-0 font-semibold tabular-nums text-ink">{s.time}</span>
          <span className="min-w-0 flex-1 text-sm text-ink-muted">{s.trip}</span>
          <span className={`shrink-0 text-sm tabular-nums ${s.reserved ? 'font-semibold text-ink' : 'text-ink-muted'}`}>
            {s.reserved} / {s.capacity}
            <span className="sr-only"> places prises</span>
          </span>
        </li>
      ))}
      {data.tours.map((t) => (
        <li key={t.id} className="px-4 py-3">
          <span className="block font-medium text-ink">{t.label}</span>
          <span className="text-sm text-ink-muted">
            {t.bookings} réservation{t.bookings > 1 ? 's' : ''}, {people(t.people)}
          </span>
        </li>
      ))}
      {data.other.map((b) => (
        <li key={b.id} className="px-4 py-3">
          <span className="block font-medium text-ink">{b.label}</span>
          <span className="text-sm text-ink-muted">
            {b.name}, {people(b.participants)}
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Accueil de l'admin : ce qui attend une réponse, puis ce qui part. */
export default function Dashboard() {
  const { bookings, shuttles, loading, error, warning, reload, setStatus } = useAdminBookings()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = bookings.find((b) => b.id === selectedId)

  const today = localDay()
  const tomorrow = addDays(today, 1)
  const pending = toProcess(bookings)
  const month = monthSummary(bookings, today)

  return (
    <>
      <PageHeader
        title={formatDay(today, true)}
        action={
          <button type="button" onClick={reload} aria-label="Actualiser" className="admin-icon-button">
            <RefreshCw className="h-5 w-5" aria-hidden="true" />
          </button>
        }
      />

      {warning && <p role="alert" className="mb-4 rounded-lg bg-terracotta-50 p-3 text-sm text-ink">{warning}</p>}

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-2">
          <section aria-labelledby="todo">
            <h2 id="todo" className="mb-3 text-base font-semibold text-ink">
              À traiter ({pending.length})
            </h2>
            {pending.length === 0 ? (
              <Empty>Rien à traiter. Toutes les demandes ont une réponse.</Empty>
            ) : (
              <>
                <ul className="space-y-3">
                  {pending.slice(0, 5).map((b) => (
                    <BookingCard
                      key={b.id}
                      booking={b}
                      onOpen={() => setSelectedId(b.id)}
                      onConfirm={() => setStatus(b, 'confirmed')}
                    />
                  ))}
                </ul>
                {pending.length > 5 && (
                  <Link to="/admin/bookings" className="mt-3 flex min-h-11 items-center justify-center font-medium text-ocean-700">
                    <ArrowRight className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
                    Voir les {pending.length} demandes
                  </Link>
                )}
              </>
            )}
          </section>

          <div className="space-y-8">
            <section aria-labelledby="today">
              <h2 id="today" className="mb-3 text-base font-semibold text-ink">
                Départs du jour
              </h2>
              <DayList day={today} data={departures(today, bookings, shuttles)} />
            </section>
            <section aria-labelledby="tomorrow">
              <h2 id="tomorrow" className="mb-3 text-base font-semibold text-ink">
                Demain
              </h2>
              <DayList day={tomorrow} data={departures(tomorrow, bookings, shuttles)} />
            </section>
            <p className="text-sm text-ink-muted">
              Ce mois : {month.count} réservation{month.count > 1 ? 's' : ''} · {formatPrice(month.revenue)} confirmés
            </p>
          </div>
        </div>
      )}

      {selected && <BookingSheet booking={selected} onStatus={setStatus} onClose={() => setSelectedId(null)} />}
    </>
  )
}

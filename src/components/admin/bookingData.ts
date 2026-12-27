/** Données de l'admin : mise en forme et regroupements des réservations (sans React). */
import type { ApiBooking, ApiShuttleSchedule, ApiTour } from '../../api/madabookingApi'

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled'
export type ServiceType = 'tour' | 'shuttle' | 'custom_shuttle'

export interface AdminBooking {
  id: string
  serviceType: ServiceType
  tourId: string
  shuttleId: string
  /** Titre du circuit, trajet de la navette ou « Navette sur mesure ». */
  label: string
  name: string
  email: string
  phone: string
  requests: string
  /** Jour prévu, AAAA-MM-JJ. */
  day: string
  participants: number
  total: number
  status: BookingStatus
  paymentId: string
  createdAt: string
}

const idFromIri = (iri?: string) => iri?.split('/').pop() ?? ''

export const tripLabel = (s: ApiShuttleSchedule) => (s.from && s.to ? `${s.from} → ${s.to}` : s.route)

/** « 06:00:00 » vers « 06:00 ». */
const hour = (time: string) => time.slice(0, 5)

/** `null` : la liste n'a pas pu être chargée, on ne sait pas si le service existe encore. */
export function toBookings(
  bookings: ApiBooking[],
  tours: ApiTour[] | null,
  shuttles: ApiShuttleSchedule[] | null,
): AdminBooking[] {
  const tourById = new Map((tours ?? []).map((t) => [t.id ?? idFromIri(t['@id']), t]))
  const shuttleById = new Map((shuttles ?? []).map((s) => [s.id ?? idFromIri(s['@id']), s]))

  return bookings.map((b) => {
    const serviceType: ServiceType =
      b.serviceType === 'shuttle' || b.serviceType === 'custom_shuttle' ? b.serviceType : 'tour'
    const tourId = serviceType === 'tour' ? idFromIri(b.tour) : ''
    const shuttleId = serviceType === 'shuttle' ? idFromIri(b.shuttleSchedule) : ''
    const shuttle = shuttleById.get(shuttleId)

    let label = 'Navette sur mesure'
    if (serviceType === 'tour') label = tourById.get(tourId)?.title ?? (tours ? 'Circuit supprimé' : 'Circuit')
    if (serviceType === 'shuttle') {
      label = shuttle
        ? `Navette ${tripLabel(shuttle)}, ${hour(shuttle.departureTime)}`
        : shuttles
          ? 'Navette supprimée'
          : 'Navette'
    }

    return {
      id: b.id ?? idFromIri(b['@id']),
      serviceType,
      tourId,
      shuttleId,
      label,
      name: b.userName ?? '',
      email: b.userEmail ?? '',
      phone: b.phone ?? '',
      requests: b.specialRequests ?? '',
      day: (b.bookingDate ?? '').slice(0, 10),
      participants: b.participants || 0,
      total: parseFloat(b.totalPrice) || 0,
      status: (b.status || 'pending') as BookingStatus,
      paymentId: b.paymentId ?? '',
      createdAt: b.createdAt ?? '',
    }
  })
}

/** Réservations en attente, date prévue la plus proche d'abord. */
export function toProcess(bookings: AdminBooking[]): AdminBooking[] {
  return bookings.filter((b) => b.status === 'pending').sort((a, b) => a.day.localeCompare(b.day))
}

export function departures(day: string, bookings: AdminBooking[], shuttles: ApiShuttleSchedule[]) {
  const onDay = bookings.filter((b) => b.day === day && b.status !== 'cancelled')

  const tours = new Map<string, { id: string; label: string; bookings: number; people: number }>()
  for (const b of onDay.filter((x) => x.serviceType === 'tour')) {
    const tour = tours.get(b.tourId) ?? { id: b.tourId, label: b.label, bookings: 0, people: 0 }
    tour.bookings += 1
    tour.people += b.participants
    tours.set(b.tourId, tour)
  }

  const rows = shuttles.map((s) => {
    const id = s.id ?? idFromIri(s['@id'])
    return {
      id,
      active: s.isActive !== false,
      time: hour(s.departureTime),
      trip: tripLabel(s),
      capacity: s.availableSeats ?? 0,
      reserved: onDay.filter((b) => b.shuttleId === id).reduce((sum, b) => sum + b.participants, 0),
    }
  })
  const known = new Set(rows.map((r) => r.id))

  return {
    // Un horaire masqué du site reste à assurer s'il a des passagers
    shuttles: rows.filter((r) => r.active || r.reserved > 0).sort((a, b) => a.time.localeCompare(b.time)),
    tours: [...tours.values()],
    /** Sans ligne d'horaire : navettes sur mesure et navettes dont l'horaire a disparu. */
    other: onDay.filter(
      (b) => b.serviceType === 'custom_shuttle' || (b.serviceType === 'shuttle' && !known.has(b.shuttleId)),
    ),
  }
}

export function monthSummary(bookings: AdminBooking[], today: string) {
  const month = bookings.filter((b) => createdDay(b.createdAt).slice(0, 7) === today.slice(0, 7))
  return {
    count: month.length,
    revenue: month.filter((b) => b.status === 'confirmed').reduce((sum, b) => sum + b.total, 0),
  }
}

/** Jour local (et non UTC) au format AAAA-MM-JJ. */
export function localDay(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Jour local d'un horodatage de l'API ; vide s'il manque. */
export function createdDay(createdAt: string): string {
  const date = new Date(createdAt)
  return Number.isNaN(date.getTime()) ? '' : localDay(date)
}

export function addDays(day: string, count: number): string {
  const [y, m, d] = day.split('-').map(Number)
  return localDay(new Date(y, m - 1, d + count))
}

export function formatDay(day: string, long = false, today = localDay()): string {
  const [y, m, d] = day.split('-').map(Number)
  if (!y || !m || !d) return 'Date non renseignée'
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', {
    weekday: long ? 'long' : 'short',
    day: 'numeric',
    month: long ? 'long' : 'short',
    year: day.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric',
  })
}

export const formatPrice = (amount: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount)

export const people = (n: number) => `${n} pers.`

/** Numéro au format attendu par wa.me ; les numéros locaux (0…) sont pris pour malgaches. */
export function whatsappNumber(phone: string): string | null {
  let digits = phone.replace(/[^\d+]/g, '')
  if (digits.startsWith('+')) digits = digits.slice(1)
  else if (digits.startsWith('00')) digits = digits.slice(2)
  else if (digits.startsWith('0')) digits = `261${digits.slice(1)}`
  return /^\d{8,15}$/.test(digits) ? digits : null
}

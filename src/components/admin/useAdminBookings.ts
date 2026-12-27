import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ApiShuttleSchedule,
  getBookings,
  getShuttleSchedules,
  getTours,
  patchBooking,
} from '../../api/madabookingApi'
import { AdminBooking, BookingStatus, toBookings } from './bookingData'
import { useToast } from './ui/Toast'

export function useAdminBookings() {
  const toast = useToast()
  const [bookings, setBookings] = useState<AdminBooking[]>([])
  const [shuttles, setShuttles] = useState<ApiShuttleSchedule[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  /** Envois en cours par réservation : « Défaire » ne doit pas dépasser la confirmation. */
  const queue = useRef(new Map<string, Promise<unknown>>())

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [apiBookings, tours, schedules] = await Promise.all([getBookings(), getTours(), getShuttleSchedules()])
      setBookings(toBookings(apiBookings, tours, schedules))
      setShuttles(schedules)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de charger les réservations.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const apply = (id: string, status: BookingStatus) =>
    setBookings((list) => list.map((b) => (b.id === id ? { ...b, status } : b)))

  /** L'écran change tout de suite ; si le serveur refuse, l'état précédent revient. */
  const setStatus = (booking: AdminBooking, status: BookingStatus, undoing = false) => {
    const { id, status: previous } = booking
    apply(id, status)

    const send = (queue.current.get(id) ?? Promise.resolve()).then(() => patchBooking(id, { status }))
    queue.current.set(id, send.catch(() => {}))
    send.catch((err) => {
      apply(id, previous)
      toast({ tone: 'error', message: `Non enregistré : ${err instanceof Error ? err.message : 'erreur inconnue'}` })
    })

    if (undoing) return
    toast({
      message: status === 'confirmed' ? 'Réservation confirmée' : 'Réservation annulée',
      action: { label: 'Défaire', run: () => setStatus({ ...booking, status }, previous, true) },
    })
  }

  return { bookings, shuttles, loading, error, reload: load, setStatus }
}

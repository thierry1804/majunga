import { useCallback, useEffect, useState } from 'react'
import {
  ApiShuttleSchedule,
  getBookings,
  getShuttleSchedules,
  getTours,
  patchBooking,
} from '../../api/madabookingApi'
import { AdminBooking, BookingStatus, toBookings } from './bookingData'
import { createStatusSync } from './statusSync'
import { useToast } from './ui/Toast'

const sync = createStatusSync((id, status) => patchBooking(id, { status }))

export function useAdminBookings() {
  const toast = useToast()
  const [bookings, setBookings] = useState<AdminBooking[]>([])
  const [shuttles, setShuttles] = useState<ApiShuttleSchedule[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  /** Les réservations sont là, mais pas les noms des services ou les horaires. */
  const [warning, setWarning] = useState<string | null>(null)

  useEffect(
    () => sync.subscribe((id, status) => setBookings((list) => list.map((b) => (b.id === id ? { ...b, status } : b)))),
    [],
  )

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    setWarning(null)
    await sync.settled()
    const mark = sync.mark()
    const [apiBookings, tours, schedules] = await Promise.allSettled([getBookings(), getTours(), getShuttleSchedules()])
    if (apiBookings.status === 'rejected') {
      const reason = apiBookings.reason
      setError(reason instanceof Error ? reason.message : 'Impossible de charger les réservations.')
    } else {
      const tourList = tours.status === 'fulfilled' ? tours.value : null
      const scheduleList = schedules.status === 'fulfilled' ? schedules.value : null
      setBookings(sync.since(mark, toBookings(apiBookings.value, tourList, scheduleList)))
      setShuttles(scheduleList ?? [])
      if (!tourList || !scheduleList) {
        setWarning('Certains circuits ou horaires n’ont pas pu être chargés. Actualisez dans un instant.')
      }
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const setStatus = (booking: AdminBooking, status: BookingStatus, undoing = false) => {
    sync.change(booking.id, booking.status, status).catch((err) => {
      toast({
        tone: 'error',
        message: `${booking.name} : non enregistré (${err instanceof Error ? err.message : 'erreur inconnue'})`,
      })
    })

    if (undoing) return
    toast({
      message: `${booking.name} : ${status === 'confirmed' ? 'réservation confirmée' : 'réservation annulée'}`,
      action: { label: 'Défaire', run: () => setStatus({ ...booking, status }, booking.status, true) },
    })
  }

  return { bookings, shuttles, loading, error, warning, reload: load, setStatus }
}

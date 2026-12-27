import { Check } from 'lucide-react';
import Button from '../ui/Button'
import { useAuth } from '../../contexts/AuthContext'
import { AdminBooking, formatDay, formatPrice, localDay, people } from './bookingData'
import { StatusBadge } from './BookingSheet'
import { createTapGuard } from './statusSync'

// Commun à toutes les cartes : après une confirmation, la suivante prend la place sous le doigt
const acceptTap = createTapGuard(600)

interface BookingCardProps {
  booking: AdminBooking
  onOpen: () => void
  onConfirm: () => void
}

/** Une réservation dans une liste : le client d'abord, toute la carte ouvre le détail. */
export default function BookingCard({ booking, onOpen, onConfirm }: BookingCardProps) {
  const canManage = useAuth().isEditor()
  const pending = booking.status === 'pending'
  const late = pending && booking.day < localDay()

  return (
    <li className="rounded-xl border border-sand-200 bg-white">
      <button type="button" onClick={onOpen} className="block w-full rounded-xl p-4 text-left">
        <span className="flex items-start justify-between gap-3">
          <span className="min-w-0 text-base font-semibold text-ink">
            {booking.name} <span className="font-normal text-ink-muted">· {people(booking.participants)}</span>
          </span>
          <StatusBadge status={booking.status} />
        </span>
        <span className="mt-1 block text-sm text-ink-muted">{booking.label}</span>
        <span className="mt-1 flex items-baseline justify-between gap-3 text-sm">
          <span className={late ? 'font-semibold text-terracotta-600' : 'text-ink-muted'}>
            {formatDay(booking.day)}
            {late && ' · date passée'}
          </span>
          <span className="font-semibold tabular-nums text-ink">{formatPrice(booking.total)}</span>
        </span>
      </button>
      {pending && canManage && (
        <div className="px-4 pb-4">
          <Button leftIcon={<Check className="h-4 w-4 shrink-0" aria-hidden="true" />} fullWidth className="min-h-11" onClick={() => acceptTap() && onConfirm()} aria-label={`Confirmer la réservation de ${booking.name}`}>
            Confirmer
          </Button>
        </div>
      )}
    </li>
  )
}

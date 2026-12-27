import { Mail, MessageCircle, Phone, Check, XCircle } from 'lucide-react';
import Sheet from './ui/Sheet'
import Button from '../ui/Button'
import { useAuth } from '../../contexts/AuthContext'
import { AdminBooking, BookingStatus, createdDay, formatDay, formatPrice, people, whatsappNumber } from './bookingData'

export function StatusBadge({ status }: { status: BookingStatus }) {
  const styles = {
    pending: ['En attente', 'bg-terracotta-100 text-ink'],
    confirmed: ['Confirmée', 'bg-ocean-100 text-ocean-800'],
    cancelled: ['Annulée', 'bg-sand-200 text-ink-muted line-through'],
  }
  const [label, style] = styles[status] ?? styles.pending
  return <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold ${style}`}>{label}</span>
}

const contactClass =
  'flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border border-sand-300 bg-white text-sm font-medium text-ocean-700'

interface BookingSheetProps {
  booking: AdminBooking
  onStatus: (booking: AdminBooking, status: BookingStatus) => void
  onClose: () => void
}

export default function BookingSheet({ booking, onStatus, onClose }: BookingSheetProps) {
  // Même règle que le serveur : éditeurs et admins
  const canManage = useAuth().isEditor()
  const whatsapp = whatsappNumber(booking.phone)

  const rows = [
    ['Service', booking.label],
    ['Date prévue', formatDay(booking.day, true)],
    ['Participants', people(booking.participants)],
    ['Prix total', formatPrice(booking.total)],
    ['E-mail', booking.email],
    ['Téléphone', booking.phone],
    ['Réservé le', booking.createdAt && formatDay(createdDay(booking.createdAt), true)],
    ['Paiement', booking.paymentId],
    [booking.serviceType === 'custom_shuttle' ? 'Trajet et demandes' : 'Demandes', booking.requests],
  ].filter(([, value]) => value)

  return (
    <Sheet title={booking.name || 'Réservation'} onClose={onClose}>
      {(close) => (
        <div className="space-y-5">
          <StatusBadge status={booking.status} />

          <div className="grid grid-cols-3 gap-2">
            {booking.phone && (
              <a className={contactClass} href={`tel:${booking.phone.replace(/\s/g, '')}`}>
                <Phone className="h-5 w-5" aria-hidden="true" /> Appeler
              </a>
            )}
            {whatsapp && (
              <a className={contactClass} href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-5 w-5" aria-hidden="true" /> WhatsApp
              </a>
            )}
            {booking.email && (
              <a className={contactClass} href={`mailto:${booking.email}`}>
                <Mail className="h-5 w-5" aria-hidden="true" /> E-mail
              </a>
            )}
          </div>

          <dl className="divide-y divide-sand-200">
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-2 text-sm">
                <dt className="shrink-0 text-ink-muted">{label}</dt>
                <dd className="min-w-0 whitespace-pre-line break-words text-right font-medium text-ink">{value}</dd>
              </div>
            ))}
          </dl>

          <p className="text-sm text-ink-muted">
            Le client n'est pas prévenu automatiquement d'une confirmation ou d'une annulation.
          </p>

          {canManage && booking.status === 'pending' && (
            <div className="flex flex-col gap-2">
              <Button leftIcon={<Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                size="lg"
                fullWidth
                onClick={() => {
                  onStatus(booking, 'confirmed')
                  close()
                }}
              >
                Confirmer
              </Button>
              <Button leftIcon={<XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />}
                variant="ghost"
                size="lg"
                fullWidth
                className="!text-terracotta-600"
                onClick={() => {
                  onStatus(booking, 'cancelled')
                  close()
                }}
              >
                Annuler la réservation
              </Button>
            </div>
          )}
        </div>
      )}
    </Sheet>
  )
}

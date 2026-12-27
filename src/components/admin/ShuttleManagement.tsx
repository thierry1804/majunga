import React, { useState, useEffect } from 'react'
import {
  getShuttleSchedules,
  createShuttleSchedule,
  updateShuttleSchedule,
  deleteShuttleSchedule,
  patchShuttleSchedule,
  getShuttleAvailability,
  ApiShuttleSchedule,
  ApiShuttleAvailability
} from '../../api/madabookingApi'
import { Plus, Edit, Trash2, Eye, EyeOff, X } from 'lucide-react'
import ConfirmDelete from './ui/ConfirmDelete'
import { Empty, ErrorState, Loading, PageHeader } from './ui/Page'
import Button from '../ui/Button'
import { useAuth } from '../../contexts/AuthContext'

interface ShuttleSchedule {
  id: string
  departure_time: string
  arrival_time: string
  route: string
  from?: string
  to?: string
  direction?: string
  available_seats?: number
  price: number
  is_active: boolean
  created_at: string
  updated_at: string
}

/** Date du jour au format AAAA-MM-JJ, dans le fuseau local de l'équipe. */
const getTodayIso = () => {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

/** Les horaires modifiés par PATCH doivent respecter le format HH:MM:SS exigé par l'API. */
const toFullTime = (time: string) => (time.length === 5 ? `${time}:00` : time)

export default function ShuttleManagement() {
  const [schedules, setSchedules] = useState<ShuttleSchedule[]>([])
  const [loading, setLoading] = useState(true)
  const [actionError, setActionError] = useState('')
  const [availabilityDate, setAvailabilityDate] = useState(getTodayIso())
  const [availability, setAvailability] = useState<Record<string, ApiShuttleAvailability>>({})
  const [availabilityError, setAvailabilityError] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [loadError, setLoadError] = useState('')
  // Le serveur réserve les créations, modifications et suppressions aux admins
  const canManage = useAuth().isAdmin()
  const [formError, setFormError] = useState('')
  const [toDelete, setToDelete] = useState<ShuttleSchedule | null>(null)
  const [editingSchedule, setEditingSchedule] = useState<ShuttleSchedule | null>(null)
  const [formData, setFormData] = useState({
    departure_time: '',
    arrival_time: '',
    route: '',
    from: '',
    to: '',
    direction: 'airport-to-city' as 'airport-to-city' | 'city-to-airport',
    available_seats: '20',
    price: '',
    is_active: true
  })

  useEffect(() => {
    fetchSchedules()
  }, [])

  // Places restantes de chaque départ pour le jour choisi
  useEffect(() => {
    if (!availabilityDate) return
    let cancelled = false
    setAvailabilityError(false)
    getShuttleAvailability(availabilityDate)
      .then((items) => {
        if (cancelled) return
        const byId: Record<string, ApiShuttleAvailability> = {}
        items.forEach((item) => {
          byId[item.id] = item
        })
        setAvailability(byId)
      })
      .catch((error) => {
        if (cancelled) return
        console.error('Erreur lors du chargement des places restantes:', error)
        setAvailability({})
        setAvailabilityError(true)
      })
    return () => {
      cancelled = true
    }
  }, [availabilityDate, schedules])

  const fetchSchedules = async () => {
    setLoadError('')
    try {
      const apiSchedules = await getShuttleSchedules()
      // Convertir ApiShuttleSchedule vers le format interne
      const convertedSchedules = apiSchedules.map(schedule => ({
        id: schedule.id || extractIdFromIri(schedule['@id']) || '',
        departure_time: schedule.departureTime,
        arrival_time: schedule.arrivalTime,
        route: schedule.route,
        from: schedule.from,
        to: schedule.to,
        direction: schedule.direction,
        available_seats: schedule.availableSeats,
        price: parseFloat(schedule.price) || 0,
        is_active: schedule.isActive !== false,
        created_at: schedule.createdAt || '',
        updated_at: schedule.updatedAt || ''
      }))
      setSchedules(convertedSchedules)
    } catch (error) {
      console.error('Erreur lors du chargement des horaires:', error)
      setLoadError('Impossible de charger les horaires.')
    } finally {
      setLoading(false)
    }
  }

  // Helper pour extraire l'ID depuis un IRI
  const extractIdFromIri = (iri?: string): string => {
    if (!iri) return ''
    const parts = iri.split('/')
    return parts[parts.length - 1] || ''
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    
    try {
      const scheduleData: Partial<ApiShuttleSchedule> = {
        departureTime: formData.departure_time.length === 5 ? `${formData.departure_time}:00` : formData.departure_time,
        arrivalTime: formData.arrival_time.length === 5 ? `${formData.arrival_time}:00` : formData.arrival_time,
        route: formData.route,
        from: formData.from || undefined,
        to: formData.to || undefined,
        direction: formData.direction,
        availableSeats: parseInt(formData.available_seats, 10) || 20,
        price: String(parseFloat(formData.price)),
        isActive: formData.is_active
      }

      if (editingSchedule) {
        await updateShuttleSchedule(editingSchedule.id, scheduleData)
      } else {
        await createShuttleSchedule(scheduleData)
      }

      await fetchSchedules()
      resetForm()
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error)
      setFormError("L'horaire n'a pas été enregistré. Vérifiez les champs et réessayez.")
    }
  }

  const handleEdit = (schedule: ShuttleSchedule) => {
    setEditingSchedule(schedule)
    setFormData({
      departure_time: schedule.departure_time.substring(0, 5),
      arrival_time: schedule.arrival_time.substring(0, 5),
      route: schedule.route,
      from: schedule.from || '',
      to: schedule.to || '',
      direction: (schedule.direction as 'airport-to-city' | 'city-to-airport') || 'airport-to-city',
      available_seats: String(schedule.available_seats ?? 20),
      price: schedule.price.toString(),
      is_active: schedule.is_active
    })
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteShuttleSchedule(id)
      await fetchSchedules()
    } catch (error) {
      console.error('Erreur lors de la suppression:', error)
      setActionError('Suppression impossible. Réessayez dans un instant.')
    }
  }

  const toggleActive = async (schedule: ShuttleSchedule) => {
    setActionError('')
    try {
      await patchShuttleSchedule(schedule.id, {
        departureTime: toFullTime(schedule.departure_time),
        arrivalTime: toFullTime(schedule.arrival_time),
        isActive: !schedule.is_active
      })
      await fetchSchedules()
    } catch (error) {
      console.error('Erreur lors de la mise à jour:', error)
      setActionError('Impossible de modifier l\'état de cet horaire. Réessayez dans un instant.')
    }
  }

  const resetForm = () => {
    setFormError('')
    setFormData({
      departure_time: '',
      arrival_time: '',
      route: '',
      from: '',
      to: '',
      direction: 'airport-to-city',
      available_seats: '20',
      price: '',
      is_active: true
    })
    setEditingSchedule(null)
    setShowModal(false)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount)
  }

  const formatTime = (timeString: string) => {
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getDuration = (departure: string, arrival: string) => {
    const dep = new Date(`2000-01-01T${departure}`)
    const arr = new Date(`2000-01-01T${arrival}`)
    const diff = arr.getTime() - dep.getTime()
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    return `${hours}h${minutes > 0 ? minutes.toString().padStart(2, '0') : ''}`
  }

  const renderSeats = (schedule: ShuttleSchedule) => {
    const info = availability[schedule.id]
    if (!info) return <span>{schedule.available_seats ?? '?'} places par départ</span>
    return (
      <span className={info.remaining <= 0 ? 'font-semibold text-terracotta-600' : ''}>
        {info.remaining <= 0
          ? 'Complet'
          : `${info.remaining} place${info.remaining > 1 ? 's' : ''} restante${info.remaining > 1 ? 's' : ''} sur ${info.capacity}`}
        {info.departed && ' · départ passé'}
      </span>
    )
  }

  const renderSchedule = (schedule: ShuttleSchedule) => (
    <li key={schedule.id} className="rounded-xl border border-sand-200 bg-white p-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-xl font-semibold tabular-nums text-ink">
          {formatTime(schedule.departure_time)}
          <span className="ml-2 text-sm font-normal text-ink-muted">
            arrivée {formatTime(schedule.arrival_time)} ({getDuration(schedule.departure_time, schedule.arrival_time)})
          </span>
        </p>
        <p className="shrink-0 font-semibold tabular-nums text-ink">{formatCurrency(schedule.price)}</p>
      </div>
      <p className="mt-1 text-sm text-ink">{schedule.route}</p>
      <p className="mt-1 text-sm text-ink-muted">{renderSeats(schedule)}</p>
      {canManage && (
        <div className="mt-3 flex items-center gap-2 border-t border-sand-200 pt-3">
          <Button variant="outline" className="min-h-11" leftIcon={<Edit className="h-4 w-4" />} onClick={() => handleEdit(schedule)}>
            Modifier
          </Button>
          <Button
            variant="ghost"
            className="min-h-11"
            leftIcon={schedule.is_active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            onClick={() => toggleActive(schedule)}
          >
            {schedule.is_active ? 'Masquer' : 'Publier'}
          </Button>
          <button
            type="button"
            className="admin-icon-button ml-auto text-terracotta-600"
            aria-label={`Supprimer l'horaire de ${formatTime(schedule.departure_time)}`}
            onClick={() => setToDelete(schedule)}
          >
            <Trash2 className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </li>
  )

  const activeSchedules = schedules.filter(s => s.is_active)
  const inactiveSchedules = schedules.filter(s => !s.is_active)

  if (loading) return <Loading />

  return (
    <div className="space-y-4">
      <PageHeader
        title="Navettes"
        action={
          canManage && (
            <Button className="min-h-11" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setShowModal(true)}>
              Nouvel horaire
            </Button>
          )
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="availability-date" className="text-sm font-medium text-ink-muted">
          Places restantes le
        </label>
        <input
          id="availability-date"
          type="date"
          value={availabilityDate}
          onChange={(e) => setAvailabilityDate(e.target.value)}
          className="admin-field !w-auto"
        />
        {availabilityDate !== getTodayIso() && (
          <Button variant="ghost" className="min-h-11" onClick={() => setAvailabilityDate(getTodayIso())}>
            Aujourd'hui
          </Button>
        )}
      </div>
      {availabilityError && (
        <p className="text-sm text-terracotta-600">Les places restantes sont indisponibles pour le moment.</p>
      )}
      {actionError && (
        <p className="rounded-lg bg-terracotta-50 p-3 text-sm text-ink" role="alert">
          {actionError}
        </p>
      )}

      {loadError ? (
        <ErrorState message={loadError} onRetry={fetchSchedules} />
      ) : (
        <>
          {activeSchedules.length === 0 ? (
            <Empty>Aucun horaire publié.{canManage && ' Ajoutez-en un avec « Nouvel horaire ».'}</Empty>
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2">{activeSchedules.map(renderSchedule)}</ul>
          )}
          {inactiveSchedules.length > 0 && (
            <section className="pt-4">
              <h2 className="mb-3 text-base font-semibold text-ink">Masqués du site ({inactiveSchedules.length})</h2>
              <ul className="grid gap-3 lg:grid-cols-2">{inactiveSchedules.map(renderSchedule)}</ul>
            </section>
          )}
        </>
      )}

      {toDelete && (
        <ConfirmDelete
          title="Supprimer l'horaire"
          message={`Le départ de ${formatTime(toDelete.departure_time)} (${toDelete.route}) sera supprimé. Pour le retirer du site sans le perdre, choisissez plutôt « Masquer ».`}
          onConfirm={() => handleDelete(toDelete.id)}
          onClose={() => setToDelete(null)}
        />
      )}

      {/* Offcanvas */}
      {showModal && (
        <>
          {/* Overlay */}
          <div
            className="fixed inset-0 bg-ink-muted bg-opacity-50 z-50 transition-opacity"
            onClick={resetForm}
          />

          {/* Offcanvas Panel */}
          <div className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-2xl bg-white shadow-xl flex flex-col transform transition-transform duration-300 ease-in-out">
            {/* Header - Fixed */}
            <div className="flex justify-between items-center p-6 border-b flex-shrink-0 bg-white">
              <h3 className="text-lg font-medium text-ink">
                {editingSchedule ? 'Modifier l\'horaire' : 'Nouvel horaire'}
              </h3>
              <button
                onClick={resetForm}
                className="text-ink-light hover:text-ink-muted transition-colors"
                aria-label="Fermer"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Scrollable content */}
            <div className="overflow-y-auto flex-grow p-6">
              <form id="shuttle-form" onSubmit={handleSubmit} className="space-y-4">
                {formError && (
                  <p role="alert" className="rounded-lg bg-terracotta-50 p-3 text-sm text-ink">
                    {formError}
                  </p>
                )}
                <div>
                  <label className="block text-sm font-medium text-ink-muted">
                    Itinéraire
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.route}
                    onChange={(e) => setFormData({ ...formData, route: e.target.value })}
                    placeholder="ex: Majunga - Antananarivo"
                    className="mt-1 block w-full border-sand-300 rounded-md shadow-sm focus:ring-ocean-500 focus:border-ocean-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-ink-muted">Départ (libellé)</label>
                    <input
                      type="text"
                      value={formData.from}
                      onChange={(e) => setFormData({ ...formData, from: e.target.value })}
                      placeholder="ex: Aéroport"
                      className="mt-1 block w-full border-sand-300 rounded-md shadow-sm focus:ring-ocean-500 focus:border-ocean-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-ink-muted">Arrivée (libellé)</label>
                    <input
                      type="text"
                      value={formData.to}
                      onChange={(e) => setFormData({ ...formData, to: e.target.value })}
                      placeholder="ex: Majunga Centre"
                      className="mt-1 block w-full border-sand-300 rounded-md shadow-sm focus:ring-ocean-500 focus:border-ocean-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-ink-muted">Direction</label>
                    <select
                      value={formData.direction}
                      onChange={(e) => setFormData({ ...formData, direction: e.target.value as 'airport-to-city' | 'city-to-airport' })}
                      className="mt-1 block w-full border-sand-300 rounded-md shadow-sm focus:ring-ocean-500 focus:border-ocean-500"
                    >
                      <option value="airport-to-city">Aéroport → Ville</option>
                      <option value="city-to-airport">Ville → Aéroport</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-ink-muted">Places par départ</label>
                    <input
                      type="number"
                      min={0}
                      value={formData.available_seats}
                      onChange={(e) => setFormData({ ...formData, available_seats: e.target.value })}
                      className="mt-1 block w-full border-sand-300 rounded-md shadow-sm focus:ring-ocean-500 focus:border-ocean-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-ink-muted">
                      Heure de départ
                    </label>
                    <input
                      type="time"
                      required
                      value={formData.departure_time}
                      onChange={(e) => setFormData({ ...formData, departure_time: e.target.value })}
                      className="mt-1 block w-full border-sand-300 rounded-md shadow-sm focus:ring-ocean-500 focus:border-ocean-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-ink-muted">
                      Heure d'arrivée
                    </label>
                    <input
                      type="time"
                      required
                      value={formData.arrival_time}
                      onChange={(e) => setFormData({ ...formData, arrival_time: e.target.value })}
                      className="mt-1 block w-full border-sand-300 rounded-md shadow-sm focus:ring-ocean-500 focus:border-ocean-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-ink-muted">
                    Prix (€)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="mt-1 block w-full border-sand-300 rounded-md shadow-sm focus:ring-ocean-500 focus:border-ocean-500"
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="h-4 w-4 text-ocean-600 focus:ring-ocean-500 border-sand-300 rounded"
                  />
                  <label htmlFor="is_active" className="ml-2 block text-sm text-ink">
                    Horaire actif
                  </label>
                </div>
              </form>
            </div>

            {/* Footer - Fixed */}
            <div className="border-t p-6 bg-sand-50 flex justify-end space-x-3 flex-shrink-0">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 border border-sand-300 rounded-md shadow-sm text-sm font-medium text-ink-muted bg-white hover:bg-sand-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ocean-500"
              >
                Annuler
              </button>
              <button
                type="submit"
                form="shuttle-form"
                className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-ocean-600 hover:bg-ocean-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ocean-500"
              >
                {editingSchedule ? 'Mettre à jour' : 'Créer'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

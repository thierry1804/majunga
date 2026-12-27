import { useState, useEffect, useCallback, useRef } from 'react';
import { Calendar, Users, Check, X, ArrowLeft, Bus, CalendarPlus, CreditCard, Map, MapPin, RotateCw, Route } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Tour, ShuttleSchedule, BookingFormData, Location } from '../../types';
import { getToursFromSupabase, getShuttleSchedulesFromSupabase, createBooking } from '../../api/supabaseService';
import { getPublicSiteSettingByKey, getShuttleAvailability } from '../../api/madabookingApi';
import Button from '../ui/Button';
import PayPalButton from './PayPalButton';
import MapSelector from './MapSelector';
import { useBookingSelection } from '../../contexts/BookingSelectionContext';

export default function BookingForm() {
  const { t, i18n } = useTranslation();
  const { selection } = useBookingSelection();
  const appliedSelection = useRef(0);
  const [formData, setFormData] = useState<BookingFormData>({
    name: '',
    email: '',
    phone: '',
    service: 'tour',
    serviceId: 0,
    date: '',
    numberOfPeople: 1,
    specialRequests: '',
  });

  const [tours, setTours] = useState<Tour[]>([]);
  const [schedules, setSchedules] = useState<ShuttleSchedule[]>([]);
  const [loading, setLoading] = useState(false);
  const [paymentStep, setPaymentStep] = useState(false);
  const [success, setSuccess] = useState<boolean | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [bookingEnabled, setBookingEnabled] = useState(true);
  const [maxParticipants, setMaxParticipants] = useState(20);
  const [pricePerKm, setPricePerKm] = useState(0.5);
  // Places restantes par navette (clé : identifiant API) pour la date choisie
  const [availability, setAvailability] = useState<Record<string, { remaining: number; departed: boolean }>>({});
  const [mapMode, setMapMode] = useState<'from' | 'to'>('from');

  useEffect(() => {
    const loadData = async () => {
      try {
        const [toursData, schedulesData, enabledSetting, maxSetting, priceSetting] = await Promise.all([
          getToursFromSupabase(),
          getShuttleSchedulesFromSupabase(),
          // Les réglages sont facultatifs : un échec ici ne doit jamais vider la liste des circuits et navettes.
          getPublicSiteSettingByKey('booking_enabled').catch(() => null),
          getPublicSiteSettingByKey('max_booking_participants').catch(() => null),
          getPublicSiteSettingByKey('price_per_km').catch(() => null),
        ]);

        setTours(toursData);
        setSchedules(schedulesData);

        if (enabledSetting?.value !== undefined && enabledSetting?.value !== null) {
          setBookingEnabled(enabledSetting.value === true || enabledSetting.value === 'true');
        }
        if (maxSetting?.value) {
          const max = parseInt(String(maxSetting.value), 10);
          if (!Number.isNaN(max) && max > 0) {
            setMaxParticipants(max);
          }
        }

        if (priceSetting?.value) {
          const price = parseFloat(String(priceSetting.value));
          if (!Number.isNaN(price) && price > 0) {
            setPricePerKm(price);
          }
        }

        if (toursData.length > 0) {
          setFormData((prev) => ({ ...prev, serviceId: toursData[0].id }));
        }
      } catch (error) {
        console.error('Error loading booking form data:', error);
      }
    };

    loadData();
  }, []);

  // Les places se calculent par jour : on les demande dès qu'une date est choisie pour une navette.
  useEffect(() => {
    if (formData.service !== 'shuttle' || !formData.date) {
      setAvailability({});
      return;
    }
    let active = true;
    getShuttleAvailability(formData.date)
      .then((list) => {
        if (active) {
          setAvailability(Object.fromEntries(list.map((a) => [a.id, { remaining: a.remaining, departed: a.departed }])));
        }
      })
      // Sans réponse, on n'affiche pas de compteur : le serveur refuse de toute façon une navette complète.
      .catch(() => {
        if (active) setAvailability({});
      });
    return () => {
      active = false;
    };
  }, [formData.service, formData.date]);

  // Un bouton « Réserver » d'un circuit ou d'une navette présélectionne ce choix dans le formulaire.
  // On attend que les listes soient chargées pour vérifier que le choix existe.
  useEffect(() => {
    if (!selection || selection.nonce === appliedSelection.current) return;
    const list = selection.service === 'tour' ? tours : schedules;
    if (!list.some((item) => item.id === selection.id)) return;

    appliedSelection.current = selection.nonce;
    setFormData((prev) => ({
      ...prev,
      service: selection.service,
      serviceId: selection.id,
      ...(selection.date ? { date: selection.date } : {}),
    }));
    setPaymentStep(false);
    setSuccess(null);
    setErrorMessage(null);

    // Après le défilement, on place le curseur sur la première information à saisir.
    const timer = window.setTimeout(() => {
      document.getElementById('date')?.focus({ preventScroll: true });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [selection, tours, schedules]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'numberOfPeople' ? parseInt(value) || 1 : value,
    }));
  };

  const handleRouteCalculated = useCallback((cost: number) => {
    setFormData((prev) => ({ ...prev, customPrice: cost > 0 ? Math.round(cost * 100) / 100 : undefined }));
  }, []);

  const handleServiceTypeChange = (type: 'tour' | 'shuttle' | 'custom-shuttle') => {
    setFormData((prev) => ({
      ...prev,
      service: type,
      customFromLocation: type === 'custom-shuttle' ? prev.customFromLocation : undefined,
      customToLocation: type === 'custom-shuttle' ? prev.customToLocation : undefined,
      customPrice: type === 'custom-shuttle' ? prev.customPrice : undefined,
      serviceId:
        type === 'tour' && tours.length > 0
          ? tours[0].id
          : type === 'shuttle' && schedules.length > 0
            ? schedules[0].id
            : 0,
    }));
  };

  const validateForm = () => {
    if (!bookingEnabled) {
      setErrorMessage(t('booking.form.errors.disabled'));
      return false;
    }
    if (!formData.name.trim()) {
      setErrorMessage(t('booking.form.errors.name'));
      return false;
    }
    if (!formData.email.trim() || !/^\S+@\S+\.\S+$/.test(formData.email)) {
      setErrorMessage(t('booking.form.errors.email'));
      return false;
    }
    if (!formData.phone.trim()) {
      setErrorMessage(t('booking.form.errors.phone'));
      return false;
    }
    if (!formData.date) {
      setErrorMessage(t('booking.form.errors.date'));
      return false;
    }
    if (formData.numberOfPeople < 1 || formData.numberOfPeople > maxParticipants) {
      setErrorMessage(t('booking.form.errors.maxParticipants', { max: maxParticipants }));
      return false;
    }
    if (formData.service === 'custom-shuttle') {
      if (!formData.customFromLocation || !formData.customToLocation) {
        setErrorMessage(t('booking.form.errors.customPoints'));
        return false;
      }
      if (!formData.customDepartureTime) {
        setErrorMessage(t('booking.form.errors.customTime'));
        return false;
      }
      if (!formData.customPrice) {
        setErrorMessage(t('booking.form.errors.customPrice'));
        return false;
      }
      return true;
    }
    if (formData.service === 'shuttle' && seat) {
      if (seat.departed) {
        setErrorMessage(t('booking.form.seatsDeparted'));
        return false;
      }
      if (seat.remaining <= 0) {
        setErrorMessage(t('booking.form.seatsFull'));
        return false;
      }
      if (formData.numberOfPeople > seat.remaining) {
        setErrorMessage(t('booking.form.seatsOnly', { count: seat.remaining }));
        return false;
      }
    }
    if (formData.serviceId === 0) {
      setErrorMessage(
        t(formData.service === 'tour' ? 'booking.form.errors.serviceTour' : 'booking.form.errors.serviceShuttle')
      );
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    setErrorMessage(null);

    try {
      const amount = getBookingAmount();
      let result;

      if (formData.service === 'tour') {
        const selectedTour = tours.find((tour) => tour.id === formData.serviceId);
        if (!selectedTour?.supabaseId) {
          throw new Error(t('booking.form.errors.serviceTour'));
        }
        result = await createBooking({
          service_type: 'tour',
          tour_id: selectedTour.supabaseId,
          user_email: formData.email,
          user_name: formData.name,
          phone: formData.phone,
          special_requests: formData.specialRequests,
          booking_date: formData.date,
          participants: formData.numberOfPeople,
          total_price: amount,
        });
      } else if (formData.service === 'custom-shuttle') {
        if (!formData.customFromLocation || !formData.customToLocation || !formData.customDepartureTime) {
          throw new Error(t('booking.form.errors.customPoints'));
        }
        result = await createBooking({
          service_type: 'custom_shuttle',
          custom_route: {
            from: formData.customFromLocation,
            to: formData.customToLocation,
            departureTime: formData.customDepartureTime,
          },
          user_email: formData.email,
          user_name: formData.name,
          phone: formData.phone,
          special_requests: formData.specialRequests,
          booking_date: formData.date,
          participants: formData.numberOfPeople,
          total_price: amount,
        });
      } else {
        const selectedSchedule = schedules.find((s) => s.id === formData.serviceId);
        if (!selectedSchedule?.apiId) {
          throw new Error(t('booking.form.errors.serviceShuttle'));
        }
        result = await createBooking({
          service_type: 'shuttle',
          shuttle_id: selectedSchedule.apiId,
          user_email: formData.email,
          user_name: formData.name,
          phone: formData.phone,
          special_requests: formData.specialRequests,
          booking_date: formData.date,
          participants: formData.numberOfPeople,
          total_price: amount,
        });
      }

      const id = result?.[0]?.id;
      if (!id) {
        throw new Error(t('booking.form.errors.network'));
      }

      setBookingId(id);
      setPaymentStep(true);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : t('booking.form.errors.network');
      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSuccess = async (details: { id?: string; transactionID?: string }) => {
    setSuccess(true);
    setBookingId(bookingId || details.id || details.transactionID || `BK${Date.now()}`);
  };

  const handlePaymentError = () => {
    setSuccess(false);
    setErrorMessage(t('booking.form.errors.payment'));
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      service: 'tour',
      serviceId: tours.length > 0 ? tours[0].id : 0,
      date: '',
      numberOfPeople: 1,
      specialRequests: '',
      customFromLocation: undefined,
      customToLocation: undefined,
      customDepartureTime: undefined,
      customPrice: undefined,
    });
    setMapMode('from');
    setPaymentStep(false);
    setSuccess(null);
    setErrorMessage(null);
    setBookingId(null);
  };

  const getBookingAmount = (): number => {
    // Navette sur mesure : le coût estimé du trajet est un forfait (non multiplié par le nombre de personnes)
    if (formData.service === 'custom-shuttle') {
      return formData.customPrice ?? 0;
    }
    if (formData.service === 'tour') {
      const selectedTour = tours.find((tour) => tour.id === formData.serviceId);
      return selectedTour ? selectedTour.price * formData.numberOfPeople : 0;
    }
    const selectedSchedule = schedules.find((schedule) => schedule.id === formData.serviceId);
    return selectedSchedule ? selectedSchedule.price * formData.numberOfPeople : 0;
  };

  const getBookingCurrency = (): string => {
    if (formData.service === 'custom-shuttle') return 'EUR';
    if (formData.service === 'tour') {
      return tours.find((tour) => tour.id === formData.serviceId)?.currency ?? 'EUR';
    }
    return schedules.find((schedule) => schedule.id === formData.serviceId)?.currency ?? 'EUR';
  };

  const getServiceLabel = () => {
    if (formData.service === 'custom-shuttle') {
      return `${formData.customFromLocation?.address ?? ''} → ${formData.customToLocation?.address ?? ''}`;
    }
    if (formData.service === 'tour') {
      return tours.find((tour) => tour.id === formData.serviceId)?.title ?? '';
    }
    const schedule = schedules.find((s) => s.id === formData.serviceId);
    if (!schedule) return '';
    return t('booking.form.shuttleRoute', { from: schedule.from, to: schedule.to });
  };

  // Navette sélectionnée et ses places restantes pour la date choisie
  const selectedSchedule = formData.service === 'shuttle' ? schedules.find((s) => s.id === formData.serviceId) : undefined;
  const seat = selectedSchedule?.apiId ? availability[selectedSchedule.apiId] : undefined;
  // Le nombre de personnes ne peut pas dépasser le maximum du site ni les places restantes
  const seatLimit = seat ? Math.max(1, Math.min(maxParticipants, seat.remaining)) : maxParticipants;

  const seatSuffix = (apiId?: string) => {
    const info = apiId ? availability[apiId] : undefined;
    if (!info) return '';
    if (info.departed) return ` (${t('booking.form.seatsDeparted')})`;
    if (info.remaining <= 0) return ` (${t('shuttle.schedule.full')})`;
    return ` (${t('booking.form.seatsLeft', { count: info.remaining })})`;
  };

  const getMinDate = () => new Date().toISOString().split('T')[0];

  const inputWithIcon = 'field-input pl-10';

  if (!bookingEnabled && success === null && !paymentStep) {
    return (
      <p className="text-ink-muted text-sm">
        {t('booking.form.errors.disabled')}
      </p>
    );
  }

  return (
    <div>
      {success === null ? (
        <>
          {!paymentStep ? (
            <form onSubmit={handleSubmit} noValidate>
              <h3 className="font-display text-2xl font-semibold text-ink mb-6">
                {t('booking.form.title')}
              </h3>

              <div className="mb-6">
                <div
                  className="inline-flex w-full rounded-lg border border-sand-300 bg-sand-50 p-1"
                  role="tablist"
                  aria-label={t('booking.form.title')}
                >
                  {(['tour', 'shuttle', 'custom-shuttle'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      role="tab"
                      aria-selected={formData.service === type}
                      className={`flex-1 min-h-[44px] py-2.5 px-4 text-sm font-medium rounded-md transition-colors duration-200 ${
                        formData.service === type
                          ? 'bg-ocean-600 text-sand-50'
                          : 'text-ink-muted hover:text-ink hover:bg-white/60'
                      }`}
                      onClick={() => handleServiceTypeChange(type)}
                    >
                      {type === 'tour' ? <Map className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" /> : type === 'shuttle' ? <Bus className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" /> : <Route className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />}
                      {t(type === 'tour' ? 'booking.form.tourTab' : type === 'shuttle' ? 'booking.form.shuttleTab' : 'booking.form.customShuttleTab', { defaultValue: type === 'custom-shuttle' ? 'Navette sur mesure' : undefined })}
                    </button>
                  ))}
                </div>
              </div>

              {formData.service === 'custom-shuttle' ? (
                <div className="mb-6">
                  <span className="field-label">
                    {t('booking.form.customMapLabel', { defaultValue: 'Choisissez le départ et l\'arrivée sur la carte' })}
                  </span>
                  <div className="flex gap-2 mb-4" role="group">
                    {(['from', 'to'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        aria-pressed={mapMode === m}
                        onClick={() => setMapMode(m)}
                        className={`min-h-[44px] px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                          mapMode === m ? 'bg-ocean-600 text-sand-50' : 'bg-sand-50 border border-sand-300 text-ink-muted hover:text-ink'
                        }`}
                      >
                        <MapPin className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
                        {m === 'from'
                          ? t('booking.form.pickFrom', { defaultValue: 'Choisir le départ' })
                          : t('booking.form.pickTo', { defaultValue: 'Choisir l\'arrivée' })}
                      </button>
                    ))}
                  </div>
                  <MapSelector
                    mode={mapMode}
                    pricePerKm={pricePerKm}
                    fromLocation={formData.customFromLocation}
                    toLocation={formData.customToLocation}
                    onFromSelect={(location: Location) => setFormData((prev) => ({ ...prev, customFromLocation: location }))}
                    onToSelect={(location: Location) => setFormData((prev) => ({ ...prev, customToLocation: location }))}
                    onRouteCalculated={handleRouteCalculated}
                  />
                  <div className="mt-4">
                    <label htmlFor="customDepartureTime" className="field-label">
                      {t('booking.form.customTime', { defaultValue: 'Heure de départ souhaitée' })}
                    </label>
                    <input
                      type="time"
                      id="customDepartureTime"
                      value={formData.customDepartureTime ?? ''}
                      onChange={(e) => setFormData((prev) => ({ ...prev, customDepartureTime: e.target.value }))}
                      className="field-input"
                      required
                    />
                  </div>
                  {formData.customPrice ? (
                    <p className="mt-4 text-sm text-ink">
                      {t('booking.form.customEstimate', { defaultValue: 'Prix estimé du trajet' })} :{' '}
                      <strong>{formData.customPrice.toFixed(2)} EUR</strong>
                    </p>
                  ) : null}
                </div>
              ) : (
              <div className="mb-6">
                <label htmlFor="serviceId" className="field-label">
                  {t(formData.service === 'tour' ? 'booking.form.selectTour' : 'booking.form.selectShuttle')}
                </label>
                <select
                  id="serviceId"
                  name="serviceId"
                  value={formData.serviceId}
                  onChange={handleInputChange}
                  className="field-input"
                  required
                >
                  <option value={0}>
                    {t(
                      formData.service === 'tour'
                        ? 'booking.form.selectPlaceholderTour'
                        : 'booking.form.selectPlaceholderShuttle'
                    )}
                  </option>
                  {formData.service === 'tour'
                    ? tours.map((tour) => (
                        <option key={tour.id} value={tour.id}>
                          {tour.title} ({tour.price} {tour.currency} {t('booking.form.perPerson')})
                        </option>
                      ))
                    : schedules.map((schedule) => (
                        <option
                          key={schedule.id}
                          value={schedule.id}
                          disabled={!!schedule.apiId && (availability[schedule.apiId]?.remaining === 0 || !!availability[schedule.apiId]?.departed)}
                        >
                          {schedule.from} → {schedule.to}, {schedule.departureTime}
                          {seatSuffix(schedule.apiId)}
                        </option>
                      ))}
                </select>
                {formData.service === 'shuttle' && (
                  <p
                    className={`mt-2 text-sm ${seat && (seat.departed || seat.remaining <= 0) ? 'text-terracotta-600' : 'text-ink-muted'}`}
                    aria-live="polite"
                  >
                    {!formData.date
                      ? t('booking.form.seatsPickDate')
                      : !seat
                        ? null
                        : seat.departed
                          ? t('booking.form.seatsDeparted')
                          : seat.remaining <= 0
                            ? t('booking.form.seatsFull')
                            : t('booking.form.seatsLeft', { count: seat.remaining })}
                  </p>
                )}
              </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div>
                  <label htmlFor="date" className="field-label">
                    {t('booking.form.date')}
                  </label>
                  <div className="relative">
                    <Calendar size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-light pointer-events-none" />
                    <input
                      type="date"
                      id="date"
                      name="date"
                      min={getMinDate()}
                      value={formData.date}
                      onChange={handleInputChange}
                      className={inputWithIcon}
                      required
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="numberOfPeople" className="field-label">
                    {t('booking.form.guests')}
                  </label>
                  <div className="relative">
                    <Users size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-light pointer-events-none" />
                    <input
                      type="number"
                      id="numberOfPeople"
                      name="numberOfPeople"
                      min={1}
                      max={seatLimit}
                      value={formData.numberOfPeople}
                      onChange={handleInputChange}
                      className={inputWithIcon}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="mb-6">
                <label htmlFor="name" className="field-label">
                  {t('booking.form.name')}
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  autoComplete="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="field-input"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div>
                  <label htmlFor="email" className="field-label">
                    {t('booking.form.email')}
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    autoComplete="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="field-input"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="phone" className="field-label">
                    {t('booking.form.phone')}
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    autoComplete="tel"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="field-input"
                    required
                  />
                </div>
              </div>

              <div className="mb-6">
                <label htmlFor="specialRequests" className="field-label">
                  {t('booking.form.specialRequests')}
                </label>
                <textarea
                  id="specialRequests"
                  name="specialRequests"
                  rows={3}
                  value={formData.specialRequests}
                  onChange={handleInputChange}
                  className="field-input resize-y min-h-[5rem]"
                />
              </div>

              {errorMessage && (
                <div className="field-error mb-6" role="alert">
                  {errorMessage}
                </div>
              )}

              <Button leftIcon={<CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />} type="submit" variant="primary" fullWidth isLoading={loading}>
                {t('booking.form.submit')}
              </Button>
            </form>
          ) : (
            <div>
              <h3 className="font-display text-2xl font-semibold text-ink mb-6">
                {t('booking.form.paymentTitle')}
              </h3>

              <div className="bg-ocean-50 border border-ocean-100 p-5 rounded-lg mb-6">
                <h4 className="font-medium text-ink mb-3">{t('booking.form.summaryTitle')}</h4>
                <dl className="space-y-2 text-sm text-ink-muted">
                  <div className="flex justify-between gap-4">
                    <dt>{t('booking.form.summaryService')}</dt>
                    <dd className="text-ink text-right">{getServiceLabel()}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>{t('booking.form.summaryDate')}</dt>
                    <dd className="text-ink">
                      {new Date(formData.date).toLocaleDateString(i18n.language)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>{t('booking.form.summaryGuests')}</dt>
                    <dd className="text-ink">{formData.numberOfPeople}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>{t('booking.form.summaryReference')}</dt>
                    <dd className="text-ink">{bookingId ?? t('booking.form.summaryPending')}</dd>
                  </div>
                </dl>
                <div className="border-t border-ocean-200 mt-4 pt-4">
                  <p className="font-display text-lg font-semibold text-ink">
                    {t('booking.form.summaryTotal')} : {getBookingAmount()} {getBookingCurrency()}
                  </p>
                </div>
              </div>

              <div className="mb-6">
                <PayPalButton
                  amount={getBookingAmount()}
                  currency={getBookingCurrency()}
                  bookingId={bookingId}
                  onSuccess={handlePaymentSuccess}
                  onError={handlePaymentError}
                />
              </div>

              {errorMessage && (
                <div className="field-error mb-6" role="alert">
                  {errorMessage}
                </div>
              )}

              <Button leftIcon={<ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />} variant="outline" fullWidth onClick={() => setPaymentStep(false)}>
                {t('booking.form.backToForm')}
              </Button>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-6">
          {success ? (
            <>
              <div className="mx-auto w-14 h-14 bg-ocean-50 border border-ocean-100 rounded-full flex items-center justify-center mb-5">
                <Check size={28} className="text-ocean-700" aria-hidden="true" />
              </div>
              <h3 className="font-display text-2xl font-semibold text-ink mb-3">
                {t('booking.form.confirmedTitle')}
              </h3>
              <p className="prose-body mx-auto mb-4">{t('booking.form.confirmedBody')}</p>
              <p className="text-sm text-ink-muted mb-6">
                {t('booking.form.summaryReference')} : <span className="font-medium text-ink">{bookingId}</span>
              </p>
            </>
          ) : (
            <>
              <div className="mx-auto w-14 h-14 bg-terracotta-50 border border-terracotta-100 rounded-full flex items-center justify-center mb-5">
                <X size={28} className="text-terracotta-600" aria-hidden="true" />
              </div>
              <h3 className="font-display text-2xl font-semibold text-ink mb-3">
                {t('booking.form.failedTitle')}
              </h3>
              <p className="prose-body mx-auto mb-6">
                {errorMessage ?? t('booking.form.failedBody')}
              </p>
            </>
          )}

          <Button leftIcon={success ? <CalendarPlus className="h-4 w-4 shrink-0" aria-hidden="true" /> : <RotateCw className="h-4 w-4 shrink-0" aria-hidden="true" />} variant={success ? 'primary' : 'outline'} onClick={resetForm}>
            {t(success ? 'booking.form.bookAnother' : 'booking.form.retry')}
          </Button>
        </div>
      )}
    </div>
  );
}

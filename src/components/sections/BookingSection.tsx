import { Check, MessageCircle, Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Container from '../ui/Container';
import SectionHeader from '../ui/SectionHeader';
import BookingForm from '../booking/BookingForm';
import RevealOnScroll from '../motion/RevealOnScroll';
import Editable from '../../content/Editable';
import { useShared } from '../../content/contentStore';
import { telHref, whatsappHref } from '../../content/content';

export default function BookingSection() {
  const { t } = useTranslation();
  const phone = useShared('contact.phone');
  const whatsappUrl = whatsappHref(useShared('contact.whatsapp'));
  const reassuranceItems = t('booking.reassurance.items', {
    returnObjects: true,
  }) as string[];

  return (
    <section id="booking" className="section-padding bg-white">
      <Container>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          <RevealOnScroll className="lg:col-span-5 lg:sticky lg:top-28 lg:self-start" y={32}>
            <SectionHeader
              label={t('booking.sectionLabel')}
              title={t('booking.sectionTitle')}
              description={t('booking.sectionDescription')}
            />

            <div className="mt-2">
              <h3 className="font-medium text-ink mb-4">{t('booking.reassurance.title')}</h3>
              <ul className="space-y-3 mb-8">
                {reassuranceItems.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-ink-muted">
                    <Check size={16} className="text-ocean-600 shrink-0 mt-0.5" strokeWidth={2} />
                    {item}
                  </li>
                ))}
              </ul>

              <div className="rounded-xl bg-ocean-800 p-6 md:p-7 text-sand-50">
                <p className="text-sm text-ocean-100">{t('booking.reassurance.phone')}</p>
                <a
                  href={telHref(phone)}
                  className="mt-1 block font-display text-3xl md:text-4xl font-semibold tracking-[-0.01em] text-sand-50 hover:text-white transition-colors"
                >
                  <Phone className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
                  <Editable k="contact.phone">{phone}</Editable>
                </a>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-terracotta-500 px-4 py-2.5 text-sm font-medium text-sand-50 hover:bg-terracotta-600 transition-colors duration-200"
                >
                  <MessageCircle size={16} className="shrink-0" aria-hidden="true" />
                  <Editable k="contact.whatsapp">{t('booking.reassurance.whatsapp')}</Editable>
                </a>
              </div>
            </div>
          </RevealOnScroll>

          <RevealOnScroll className="lg:col-span-7" delay={120} y={36}>
            <div className="border border-sand-300 bg-sand-50 rounded-xl p-6 md:p-8 shadow-soft">
              <BookingForm />
            </div>
          </RevealOnScroll>
        </div>
      </Container>
    </section>
  );
}

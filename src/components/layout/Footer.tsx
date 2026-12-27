import { anchorIcon } from './sectionIcons';
import { Phone, Mail, MapPin, MessageCircle, CalendarCheck, FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Container from '../ui/Container';
import Button from '../ui/Button';
import { useContext } from 'react';
import { anchorOf, heroFirst, hideClassFor } from '../../layout/layout';
import { useSections } from '../../layout/layoutStore';
import Editable, { EditContext } from '../../content/Editable';
import { useShared, useSiteContent } from '../../content/contentStore';
import { FIELDS, pickPage, telHref, whatsappHref } from '../../content/content';

export default function Footer() {
  const { t } = useTranslation();
  const content = useSiteContent();
  const sections = useSections();
  const editing = !!useContext(EditContext);
  const currentYear = new Date().getFullYear();
  const phone = useShared('contact.phone');
  const email = useShared('contact.email');
  const whatsappUrl = whatsappHref(useShared('contact.whatsapp'));
  const address = useShared('contact.address', t('footer.address'));

  const quickLinks = [
    { href: heroFirst(sections) ? '#home' : '#main-content', label: t('navigation.home') },
    { href: '#about', label: t('navigation.about') },
    { href: '#tours', label: t('tours.title') },
    { href: '#shuttle', label: t('shuttle.title') },
    { href: '#booking', label: t('booking.title') },
  ].filter(({ href }) => sections.every((s) => !s.hidden || `#${anchorOf(s.id)}` !== href));

  return (
    <footer className="bg-ocean-900 text-sand-100">
      <div className="border-b border-ocean-800">
        <Container className="py-12 md:py-14">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <p className="font-display text-xl md:text-2xl font-semibold text-sand-50 mb-2">
                {t('footer.ctaTitle')}
              </p>
              <p className="text-sand-200/75 text-sm max-w-md">{t('footer.ctaDescription')}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <Button leftIcon={<CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />}
                variant="secondary"
                onClick={() =>
                  document.querySelector('#booking')?.scrollIntoView({ behavior: 'smooth' })
                }
              >
                {t('footer.ctaButton')}
              </Button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg font-medium text-sm px-5 py-2.5 border border-sand-50/25 text-sand-50 hover:bg-sand-50/10 transition-colors"
              >
                <MessageCircle size={16} />
                <Editable k="contact.whatsapp">{t('footer.whatsapp')}</Editable>
              </a>
            </div>
          </div>
        </Container>
      </div>

      <Container className="pt-14 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 mb-14">
          <div className="lg:col-span-5">
            <p className="font-display text-2xl font-semibold text-sand-50 mb-1">
              Mada<span className="text-terracotta-400">Booking</span>
            </p>
            <p className="text-sand-200/75 leading-relaxed max-w-sm text-sm mt-3">
              {t('footer.tagline')}
            </p>
          </div>

          <div className="lg:col-span-3">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-ocean-200 mb-4">
              {t('footer.quickLinks')}
            </p>
            <ul className="space-y-2.5">
              {quickLinks.map((link) => (
                <li key={link.href} className={hideClassFor(sections, link.href) || undefined}>
                  <a
                    href={link.href}
                    className="text-sm text-sand-200/75 hover:text-sand-50 transition-colors"
                  >
                    {(() => {
                      const Icon = anchorIcon(link.href)
                      return <Icon className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
                    })()}
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-4">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-ocean-200 mb-4">
              {t('footer.contact')}
            </p>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin size={16} className="text-terracotta-400 mt-0.5 shrink-0" />
                <span className="text-sand-200/75"><Editable k="contact.address">{address}</Editable></span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone size={16} className="text-terracotta-400 shrink-0" />
                <a
                  href={telHref(phone)}
                  className="text-sand-200/75 hover:text-sand-50 transition-colors"
                >
                  <Editable k="contact.phone">{phone}</Editable>
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail size={16} className="text-terracotta-400 shrink-0" />
                <a
                  href={`mailto:${email}`}
                  className="text-sand-200/75 hover:text-sand-50 transition-colors"
                >
                  <Editable k="contact.email">{email}</Editable>
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MessageCircle size={16} className="text-terracotta-400 shrink-0" />
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sand-200/75 hover:text-sand-50 transition-colors"
                >
                  <Editable k="contact.whatsapp">WhatsApp</Editable>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-ocean-800 pt-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <p className="text-sand-300/55 text-xs">
            {t('footer.copyright', { year: currentYear })}
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {[
              { name: 'page.privacy', label: t('footer.privacy') },
              { name: 'page.terms', label: t('footer.terms') },
            ].map(({ name, label }) =>
              // Le lien ne s'active qu'une fois la page rédigée
              !editing && pickPage(content, name, 'fr') ? (
                // Nouvel onglet : la réservation en cours de saisie reste en place
                <a key={name} href={FIELDS[name].page} target="_blank" rel="noopener" className="text-xs text-sand-300/55 hover:text-sand-100 transition-colors">
                  <FileText className="mr-1 inline h-3.5 w-3.5 align-[-0.15em]" aria-hidden="true" />
                  {label}
                </a>
              ) : (
                <span key={name} className="text-xs text-sand-300/55">
                  <FileText className="mr-1 inline h-3.5 w-3.5 align-[-0.15em]" aria-hidden="true" />
                  <Editable k={name}>{label}</Editable>
                </span>
              ),
            )}
          </div>
        </div>
      </Container>
    </footer>
  );
}

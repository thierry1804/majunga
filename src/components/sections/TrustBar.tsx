import { Calendar, Globe, MapPin, Shield } from 'lucide-react';
import { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import Container from '../ui/Container';
import RevealOnScroll from '../motion/RevealOnScroll';
import Editable, { EditContext } from '../../content/Editable';

export default function TrustBar() {
  const { t } = useTranslation();
  // Sur téléphone les précisions sont masquées : on les montre pour pouvoir les modifier
  const editing = !!useContext(EditContext);

  const text = (k: string) => <Editable k={k}>{t(k)}</Editable>;

  const items = [
    { icon: Calendar, key: 'trust.since2015' },
    { icon: MapPin, key: 'trust.localGuides' },
    { icon: Shield, key: 'trust.reliableShuttle' },
    { icon: Globe, key: 'trust.languages' },
  ];

  return (
    <section aria-label={t('trust.ariaLabel')} className="bg-sand-50 border-b border-sand-200">
      <Container className="py-8 md:py-10">
        <RevealOnScroll y={20}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            {items.map(({ icon: Icon, key }) => (
              <div key={key} className="flex gap-3 md:gap-4">
                <div className="shrink-0 w-9 h-9 md:w-10 md:h-10 rounded-lg bg-ocean-50 border border-sand-200 flex items-center justify-center">
                  <Icon size={17} className="text-ocean-600" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-ink text-sm leading-snug">{text(key)}</p>
                  <p className={`text-xs text-ink-muted mt-0.5 leading-relaxed ${editing ? '' : 'hidden sm:block'}`}>
                    {text(`${key}Detail`)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </RevealOnScroll>
      </Container>
    </section>
  );
}

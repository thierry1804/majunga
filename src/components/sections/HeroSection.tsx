import { ArrowDown, Bus, Map } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Container from '../ui/Container';
import Button from '../ui/Button';
import WeatherWidget from '../WeatherWidget';
import HeroBackground from '../motion/HeroBackground';
import HeroEntrance from '../motion/HeroEntrance';
import { EditablePhoto } from '../../content/Editable';
import NextDepartures from './NextDepartures';
import { useSections } from '../../layout/layoutStore';
import { heroFirst, hideClassFor } from '../../layout/layout';
import { useHeroScrollFade } from '../../hooks/useHeroScrollFade';

export default function HeroSection() {
  const { t } = useTranslation();
  // Un bouton vers une section masquée ne mènerait nulle part
  const sections = useSections();
  const shown = (id: string) => sections.every((s) => s.id !== id || !s.hidden);
  // L'effacement suit le défilement depuis le haut : sans objet si la photo n'est plus en tête
  const { style: fadeStyle } = useHeroScrollFade(0.7);
  const contentFadeStyle = heroFirst(sections) ? fadeStyle : undefined;

  return (
    <section
      id="home"
      className="relative min-h-[100dvh] flex flex-col justify-end overflow-hidden"
    >
      {/* Image de fond */}
      <div className="absolute inset-0 z-0">
        <HeroBackground />

        {/* Voile de lisibilité léger, uniquement sous le texte */}
        <div
          className="absolute inset-0"
          aria-hidden="true"
          style={{
            background:
              'linear-gradient(to top, rgba(6,38,38,0.82) 0%, rgba(6,38,38,0.4) 34%, rgba(6,38,38,0) 62%)',
          }}
        />
      </div>

      <EditablePhoto k="photo.hero" className="right-4 top-24" />

      <Container className="relative z-10 w-full pt-28 pb-16 md:pb-20 md:pt-32">
        <div style={contentFadeStyle} className="grid grid-cols-1 lg:grid-cols-12 items-end gap-10 lg:gap-8">
          <div className="lg:col-span-7 max-w-xl lg:max-w-2xl">
          <HeroEntrance delay={0}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-6">
              <p className="section-label text-ocean-200 tracking-[0.16em]">
                {t('hero.location')}
              </p>
              <span className="hidden sm:inline text-sand-100/30" aria-hidden="true">
                ·
              </span>
              <WeatherWidget variant="compact" />
            </div>
          </HeroEntrance>

          <HeroEntrance delay={80}>
            <h1 className="heading-display text-sand-50 text-[3.25rem] sm:text-7xl lg:text-[5.5rem] font-semibold leading-[0.98] tracking-[-0.03em] mb-6">
              {t('hero.title')}
              <span className="block italic text-terracotta-400">{t('hero.city')}</span>
            </h1>
          </HeroEntrance>

          <HeroEntrance delay={180}>
            <p className="text-sand-100 text-lg md:text-xl leading-relaxed max-w-xl mb-8">
              {t('hero.subtitle')}
            </p>
          </HeroEntrance>

          <HeroEntrance delay={280}>
            <div className="flex flex-col sm:flex-row gap-3 mb-8">
              {shown('tours') && (
                <Button leftIcon={<Map className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  size="lg"
                  variant="secondary"
                className={hideClassFor(sections, '#tours')}
                  onClick={() =>
                    document.querySelector('#tours')?.scrollIntoView({ behavior: 'smooth' })
                  }
                >
                  {t('hero.discoverTours')}
                </Button>
              )}
              {shown('shuttle') && (
                <Button leftIcon={<Bus className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  size="lg"
                  variant="outline"
                  className={`${hideClassFor(sections, '#shuttle')} border-sand-50/50 text-sand-50 hover:bg-sand-50/10 hover:border-sand-50/70 bg-ocean-900/20`}
                  onClick={() =>
                    document.querySelector('#shuttle')?.scrollIntoView({ behavior: 'smooth' })
                  }
                >
                  {t('hero.bookShuttle')}
                </Button>
              )}
            </div>
          </HeroEntrance>
          </div>
          {shown('shuttle') && (
            <div className={`contents ${hideClassFor(sections, '#shuttle')}`}>
              <NextDepartures />
            </div>
          )}
        </div>
      </Container>

      {shown('about') && (
        <div className={`absolute bottom-6 left-1/2 -translate-x-1/2 z-10 hidden md:flex flex-col items-center gap-1.5 ${hideClassFor(sections, '#about')}`}>
          <span className="text-[10px] uppercase tracking-[0.18em] text-sand-100/40">
            {t('hero.scrollDown')}
          </span>
          <button
            aria-label={t('hero.scrollDown')}
            onClick={() =>
              document.querySelector('#about')?.scrollIntoView({ behavior: 'smooth' })
            }
            className="text-sand-100/50 hover:text-sand-50 transition-colors p-1.5 motion-safe:scroll-hint"
          >
            <ArrowDown size={16} />
          </button>
        </div>
      )}
    </section>
  );
}

import { Fragment, ReactElement } from 'react';
import SkipLink from './layout/SkipLink';
import ScrollProgress from './motion/ScrollProgress';
import Navbar from './layout/Navbar';
import HeroSection from './sections/HeroSection';
import SectionDivider from './motion/SectionDivider';
import TrustBar from './sections/TrustBar';
import AboutSection from './sections/AboutSection';
import ToursSection from './sections/ToursSection';
import ShuttleSection from './sections/ShuttleSection';
import BookingSection from './sections/BookingSection';
import Footer from './layout/Footer';
import { BookingSelectionProvider } from '../contexts/BookingSelectionContext';
import { Section, SectionId, heroFirst, withDividers } from '../layout/layout';
import { LayoutContext, usePublishedSections } from '../layout/layoutStore';

const BLOCKS: Record<SectionId, ReactElement> = {
  hero: <HeroSection />,
  trust: <TrustBar />,
  about: <AboutSection />,
  tours: <ToursSection />,
  shuttle: <ShuttleSection />,
  booking: <BookingSection />,
};

/** La page publique, partagée par le site, « Modifier le site » et l'aperçu du brouillon. */
export default function Landing({ sections }: { sections?: Section[] }) {
  const published = usePublishedSections();
  const layout = sections ?? published;

  return (
    <LayoutContext.Provider value={layout}>
      <BookingSelectionProvider>
        <div className="min-h-screen bg-sand-50">
          <SkipLink />
          <ScrollProgress />
          <div className="grain-overlay" aria-hidden="true" />
          <Navbar />
          {/* Sans la grande photo en tête, le menu fixe ne doit rien recouvrir */}
          <main id="main-content" className={heroFirst(layout) ? undefined : 'pt-20'}>
            {withDividers(layout).map(({ id, divider }) => (
              <Fragment key={id}>
                {divider && <SectionDivider tone={divider} />}
                <div data-section={id}>{BLOCKS[id]}</div>
              </Fragment>
            ))}
          </main>
          <Footer />
        </div>
      </BookingSelectionProvider>
    </LayoutContext.Provider>
  )
}

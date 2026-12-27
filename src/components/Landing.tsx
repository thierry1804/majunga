import { CSSProperties, Fragment, ReactElement } from 'react';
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
import { BlockId, Section, heroFirst, hideClassFor, isFree, sectionClass, onScreen, withDividers } from '../layout/layout';
import FreeSection from './sections/FreeSection';
import { LayoutContext, usePublishedSections } from '../layout/layoutStore';

const BLOCKS: Record<BlockId, ReactElement> = {
  hero: <HeroSection />,
  trust: <TrustBar />,
  about: <AboutSection />,
  tours: <ToursSection />,
  shuttle: <ShuttleSection />,
  booking: <BookingSection />,
};

/** La page publique, partagée par le site, « Modifier le site » et l'aperçu du brouillon. */
export default function Landing({ sections, draft }: { sections?: Section[]; draft?: Section[] }) {
  const published = usePublishedSections();
  // `draft` : le brouillon tel que les visiteurs le verront ; `sections` : avec ce qui reste à remplir
  const layout = sections ?? draft ?? published;
  // L'aperçu du brouillon montre aussi les sections et éléments à remplir
  const editing = !!sections;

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
            {withDividers(editing ? layout : onScreen(layout)).map(({ id, section, divider }) => (
              <Fragment key={id}>
                {divider && <SectionDivider tone={divider} />}
                <div
                  data-section={id}
                  data-space={section.style?.space}
                  data-bg={section.style?.bg ? '' : undefined}
                  style={section.style?.bg ? ({ '--section-bg': section.style.bg } as CSSProperties) : undefined}
                  className={sectionClass(section, layout) || undefined}
                >
                  {isFree(section) ? <FreeSection section={section} editing={editing} hideClass={(link) => hideClassFor(layout, link)} /> : BLOCKS[section.id]}
                </div>
              </Fragment>
            ))}
          </main>
          <Footer />
        </div>
      </BookingSelectionProvider>
    </LayoutContext.Provider>
  )
}

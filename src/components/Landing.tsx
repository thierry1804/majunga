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

/** La page publique, partagée par le site et par « Modifier le site ». */
export default function Landing() {
  return (
    <BookingSelectionProvider>
      <div className="min-h-screen bg-sand-50">
        <SkipLink />
        <ScrollProgress />
        <div className="grain-overlay" aria-hidden="true" />
        <Navbar />
        <main id="main-content">
          <HeroSection />
          <SectionDivider tone="hero-to-sand" />
          <TrustBar />
          <AboutSection />
          <SectionDivider tone="sand-to-white" />
          <ToursSection />
          <SectionDivider tone="sand-to-sand-light" />
          <ShuttleSection />
          <SectionDivider tone="sand-light-to-white" />
          <BookingSection />
        </main>
        <Footer />
      </div>
    </BookingSelectionProvider>
  )
}

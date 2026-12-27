import { useState } from 'react';
import KenBurnsLayer from './KenBurnsLayer';
import BaobabScene from './BaobabScene';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useSiteImages } from '../../hooks/useSiteImages';

/**
 * Fond du hero. La photo se choisit sur la page, dans « Modifier le site ».
 * Sans photo, on affiche l'illustration de la marque.
 */
export default function HeroBackground() {
  const reduced = usePrefersReducedMotion();
  const { images, loading } = useSiteImages();
  const [failedSrc, setFailedSrc] = useState<string>();
  const photo = images.hero_image !== failedSrc ? images.hero_image : undefined;

  // Pendant le chargement : aplat de marque, pour éviter un flash entre illustration et photo.
  if (loading && !photo) {
    return <div className="absolute inset-0 bg-ocean-900" aria-hidden="true" />;
  }

  if (photo) {
    return (
      <>
        <KenBurnsLayer speed={0.35} maxOffset={80} kenBurns={!reduced}>
          <img
            src={photo}
            onError={() => setFailedSrc(photo)}
            alt=""
            className="w-full h-full min-h-[100dvh] object-cover object-center"
            loading="eager"
            fetchPriority="high"
          />
        </KenBurnsLayer>
        {/* Voile pour garder le texte lisible sur n'importe quelle photo */}
        <div className="absolute inset-0 bg-ocean-900/30" aria-hidden="true" />
        <div
          className="absolute inset-0"
          aria-hidden="true"
          style={{
            background:
              'linear-gradient(to right, rgba(6,38,38,0.62) 0%, rgba(6,38,38,0.22) 50%, rgba(6,38,38,0) 100%)',
          }}
        />
      </>
    );
  }

  return (
    <KenBurnsLayer speed={0.25} maxOffset={60} kenBurns={!reduced}>
      <BaobabScene className="w-full h-full min-h-[100dvh]" />
    </KenBurnsLayer>
  );
}

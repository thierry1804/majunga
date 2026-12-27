import { useEffect, useState } from 'react';
import { getImageUrl, getPublicSiteSettings } from '../api/madabookingApi';
import { SITE_IMAGE_SLOTS, type SiteImageKey } from '../lib/siteImages';
import { FIELDS, pickPhoto } from '../content/content';
import { useContentSettled, useSiteContent } from '../content/contentStore';

export type SiteImages = Partial<Record<SiteImageKey, string>>;

// Une seule requête partagée par toutes les sections de la page.
let cache: Promise<SiteImages> | null = null;

function loadSiteImages(): Promise<SiteImages> {
  if (!cache) {
    cache = getPublicSiteSettings()
      .then((settings) => {
        const images: SiteImages = {};
        for (const slot of SITE_IMAGE_SLOTS) {
          const value = settings.find((s) => s.key === slot.key)?.value?.trim();
          if (value) {
            images[slot.key] = value; // l'adresse est construite une seule fois, par pickPhoto
          }
        }
        return images;
      })
      .catch((error) => {
        console.error('Erreur lors du chargement des photos du site:', error);
        cache = null; // permet de réessayer au prochain rendu
        return {};
      });
  }
  return cache;
}

const PHOTOS = Object.entries(FIELDS).filter(([, field]) => field.photo);

/** Photos à afficher. `loading` reste vrai tant qu'on ne sait pas laquelle montrer. */
export function useSiteImages(): { images: SiteImages; loading: boolean } {
  const [former, setFormer] = useState<SiteImages>({});
  const [formerLoading, setFormerLoading] = useState(true);
  const content = useSiteContent();
  const settled = useContentSettled();

  useEffect(() => {
    let active = true;
    loadSiteImages().then((result) => {
      if (active) {
        setFormer(result);
        setFormerLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const images: SiteImages = {};
  for (const [key, field] of PHOTOS) {
    const slot = field.photo!;
    images[slot] = pickPhoto(content['*']?.[key], settled ? former[slot] : undefined, getImageUrl);
  }

  return { images, loading: formerLoading || !settled };
}

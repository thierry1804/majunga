/** Anciens réglages de photos, encore affichés tant qu'aucune photo n'est choisie sur la page. */
export const SITE_IMAGE_SLOTS = [{ key: 'hero_image' }, { key: 'about_image_main' }, { key: 'about_image_secondary' }] as const;

export type SiteImageKey = (typeof SITE_IMAGE_SLOTS)[number]['key'];

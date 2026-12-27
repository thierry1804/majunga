import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import { markProcessor } from '../content/marking';

import translationFR from './locales/fr/translation.json';
import translationEN from './locales/en/translation.json';
import translationIT from './locales/it/translation.json';

const resources = {
    fr: {
        translation: translationFR
    },
    en: {
        translation: translationEN
    },
    it: {
        translation: translationIT
    }
};

i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .use(markProcessor)
    .init({
        resources,
        fallbackLng: 'fr',
        postProcess: 'mark',
        postProcessPassResolved: true,
        debug: process.env.NODE_ENV === 'development',
        // Redessine l'écran quand le contenu personnalisé arrive
        react: {
            bindI18nStore: 'added'
        },
        interpolation: {
            escapeValue: false
        }
    });

export default i18n; 
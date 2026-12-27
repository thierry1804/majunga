import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { pickPage } from '../content/content'
import { useContentSettled, useSiteContent } from '../content/contentStore'
import LanguageSwitcher from './LanguageSwitcher'
import Container from './ui/Container'

/** Conditions et confidentialité, rédigées dans « Modifier le site ». */
export default function LegalPage({ name, titleKey }: { name: string; titleKey: string }) {
  const { t, i18n } = useTranslation()
  const content = useSiteContent()
  const settled = useContentSettled()
  // Le serveur n'enregistre que du HTML nettoyé
  const html = pickPage(content, name, i18n.language.slice(0, 2))

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [name])

  return (
    <div className="min-h-screen bg-sand-50">
      <header className="border-b border-sand-200">
        <Container className="flex items-center justify-between gap-4 py-4">
          <Link to="/" className="font-display text-xl font-semibold text-ink">
            Mada<span className="text-terracotta-500">Booking</span>
          </Link>
          <LanguageSwitcher />
        </Container>
      </header>
      <main>
        <Container className="max-w-3xl py-10 md:py-16">
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink mb-8">{t(titleKey)}</h1>
          {html ? (
            <div className="legal-prose" dangerouslySetInnerHTML={{ __html: html }} />
          ) : (
            settled && <p className="text-ink-muted">{t('legal.empty')}</p>
          )}
          <p className="mt-12">
            <Link to="/" className="text-ocean-700 underline underline-offset-4">
              <ArrowLeft className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
              {t('legal.back')}
            </Link>
          </p>
        </Container>
      </main>
    </div>
  )
}

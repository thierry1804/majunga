/** En-tête, chargement, erreur et vide : les mêmes sur tous les écrans de l'admin. */
import { RotateCw } from 'lucide-react';
import { ReactNode } from 'react'
import Button from '../../ui/Button'

export function PageHeader({ title, action, children }: { title: string; action?: ReactNode; children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 -mx-4 mb-4 border-b border-sand-200 bg-sand-50 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <div className="flex min-h-16 items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight text-ink first-letter:uppercase lg:text-2xl">{title}</h1>
        {action}
      </div>
      {children}
    </header>
  )
}

export function Loading() {
  return (
    <div role="status" aria-label="Chargement" className="space-y-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-24 animate-pulse rounded-xl bg-sand-100 motion-reduce:animate-none" />
      ))}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-terracotta-100 bg-terracotta-50 p-4">
      <p className="mb-3 text-sm text-ink">{message}</p>
      <Button leftIcon={<RotateCw className="h-4 w-4 shrink-0" aria-hidden="true" />} variant="outline" className="min-h-11" onClick={onRetry}>
        Réessayer
      </Button>
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-sand-300 px-4 py-6 text-center text-ink-muted">{children}</p>
}

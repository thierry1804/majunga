import { Undo2, X } from 'lucide-react';
import { ReactNode, createContext, useCallback, useContext, useEffect, useState } from 'react'

export interface ToastMessage {
  message: string
  tone?: 'error'
  action?: { label: string; run: () => void }
}

const ToastContext = createContext<(toast: ToastMessage) => void>(() => {})

export const useToast = () => useContext(ToastContext)

/** Un message à la fois, au-dessus de la barre de navigation : 6 secondes, ou jusqu'à fermeture pour une erreur. */
export function ToastProvider({ children, raised }: { children: ReactNode; raised?: boolean }) {
  const [toast, setToast] = useState<(ToastMessage & { key: number }) | null>(null)
  const show = useCallback((next: ToastMessage) => setToast({ ...next, key: Date.now() }), [])

  useEffect(() => {
    if (!toast || toast.tone === 'error') return
    const timer = window.setTimeout(() => setToast(null), 6000)
    return () => window.clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[60] flex justify-center px-4 ${raised ? '!bottom-44' : 'lg:bottom-6'}`}
        role="status"
        aria-live="polite"
      >
        {toast && (
          <div
            key={toast.key}
            className={`admin-toast pointer-events-auto flex w-full max-w-sm items-center justify-between gap-3 rounded-xl px-4 py-2 text-sm text-sand-50 shadow-elevated ${
              toast.tone === 'error' ? 'bg-terracotta-600' : 'bg-ink'
            }`}
          >
            <span className="py-2">{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                className="min-h-11 shrink-0 rounded-lg px-3 font-semibold underline underline-offset-4"
                onClick={() => {
                  setToast(null)
                  toast.action?.run()
                }}
              >
                <Undo2 className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
                {toast.action.label}
              </button>
            )}
            {toast.tone === 'error' && (
              <button type="button" className="min-h-11 shrink-0 rounded-lg px-3 font-semibold" onClick={() => setToast(null)}>
                <X className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
                Fermer
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}

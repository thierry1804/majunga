import { ReactNode, createContext, useCallback, useContext, useEffect, useState } from 'react'

export interface ToastMessage {
  message: string
  tone?: 'error'
  action?: { label: string; run: () => void }
}

const ToastContext = createContext<(toast: ToastMessage) => void>(() => {})

export const useToast = () => useContext(ToastContext)

/** Un message à la fois, au-dessus de la barre de navigation, pendant 6 secondes. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastMessage & { key: number }) | null>(null)
  const show = useCallback((next: ToastMessage) => setToast({ ...next, key: Date.now() }), [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 6000)
    return () => window.clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 lg:bottom-6"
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
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}

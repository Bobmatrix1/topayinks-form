import React, { createContext, useCallback, useContext, useState } from 'react'

type ToastType = 'success' | 'error' | 'info'
interface ToastItem { id: number; message: string; type: ToastType }
const Ctx = createContext<{ toast: (message: string, type?: ToastType) => void } | null>(null)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const toast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev, { id, message, type }])
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4500)
  }, [])
  return (
    <Ctx.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed bottom-24 right-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2 sm:bottom-6 sm:right-6">
        {toasts.map((t) => (
          <div key={t.id} className={`glass-strong pointer-events-auto rounded-2xl px-5 py-4 text-sm shadow-glass-lg ${
            t.type === 'error' ? 'border-l-4 border-l-burgundy-700' : t.type === 'success' ? 'border-l-4 border-l-emerald-600' : 'border-l-4 border-l-gold-400'
          }`}><p className="font-medium text-charcoal">{t.message}</p></div>
        ))}
      </div>
    </Ctx.Provider>
  )
}

export function useToast() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx.toast
}

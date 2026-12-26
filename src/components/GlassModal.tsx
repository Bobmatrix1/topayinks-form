import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Check, AlertCircle } from 'lucide-react'

export interface ModalField {
  name: string
  label: string
  placeholder?: string
  defaultValue?: string
  type?: 'text' | 'number' | 'textarea'
  required?: boolean
}

export function GlassModal({ open, title, subtitle, children, onClose, maxWidth = 'max-w-lg' }: {
  open: boolean
  title: string
  subtitle?: string
  children: React.ReactNode
  onClose: () => void
  maxWidth?: string
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-burgundy-950/55 p-4 backdrop-blur-md"
          onClick={onClose}
          role="dialog" aria-modal="true" aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={`glass-strong w-full ${maxWidth} overflow-hidden rounded-[28px] p-6 shadow-glass-lg sm:p-8`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-blackletter text-2xl font-normal leading-none text-burgundy-700">Topayinks</p>
                <h3 className="mt-1.5 font-display text-3xl font-semibold leading-tight text-charcoal">{title}</h3>
                {subtitle && <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">{subtitle}</p>}
              </div>
              <button type="button" onClick={onClose} aria-label="Close"
                className="rounded-xl p-2 text-charcoal-muted transition hover:bg-white/70 hover:text-burgundy-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export function GlassConfirm({ open, title, description, confirmLabel = 'Confirm', cancelLabel = 'Cancel',
  tone = 'primary', onConfirm, onClose }: {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'primary' | 'danger'
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <GlassModal open={open} title={title} onClose={onClose}>
      <div className="flex items-start gap-3 rounded-2xl border border-gold-300/60 bg-gold-50/60 p-4 text-xs leading-relaxed text-charcoal-muted">
        {tone === 'danger' ? <AlertCircle className="h-5 w-5 shrink-0 text-burgundy-700" /> : <Check className="h-5 w-5 shrink-0 text-gold-600" />}
        <p>{description}</p>
      </div>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onClose} className="btn btn-outline !py-2.5 !text-xs">{cancelLabel}</button>
        <button type="button" onClick={() => { onConfirm(); onClose() }}
          className={`btn !py-2.5 !text-xs ${tone === 'danger' ? 'btn-primary' : 'btn-primary'}`}>
          {confirmLabel}
        </button>
      </div>
    </GlassModal>
  )
}

export function GlassPrompt({ open, title, description, fields, confirmLabel = 'Submit', onConfirm, onClose }: {
  open: boolean
  title: string
  description?: string
  fields: ModalField[]
  confirmLabel?: string
  onConfirm: (values: Record<string, string>) => void
  onClose: () => void
}) {
  const [values, setValues] = useState<Record<string, string>>({})
  useEffect(() => {
    if (open) setValues(Object.fromEntries(fields.map((f) => [f.name, f.defaultValue || ''])))
    // Initialise only when the dialog opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (fields.some((f) => f.required && !(values[f.name] || '').trim())) return
    onConfirm(values)
    onClose()
  }

  return (
    <GlassModal open={open} title={title} subtitle={description} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {fields.map((f) => (
          <div key={f.name}>
            <label className="field-label">{f.label}</label>
            {f.type === 'textarea' ? (
              <textarea rows={3} required={f.required} className="field" placeholder={f.placeholder}
                value={values[f.name] || ''} onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))} />
            ) : (
              <input type={f.type || 'text'} required={f.required} className="field" placeholder={f.placeholder}
                value={values[f.name] || ''} onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))} />
            )}
          </div>
        ))}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn btn-outline !py-2.5 !text-xs">Cancel</button>
          <button type="submit" className="btn btn-primary !py-2.5 !text-xs">{confirmLabel}</button>
        </div>
      </form>
    </GlassModal>
  )
}

import React from 'react'
import { motion } from 'framer-motion'
import { AlertCircle, Loader2, Inbox } from 'lucide-react'

export function GlassCard({ children, className = '', strong = false, hover = false, ...props }: {
  children: React.ReactNode
  className?: string
  strong?: boolean
  hover?: boolean
} & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`glass-sheen rounded-3xl ${strong ? 'glass-strong' : 'glass'} ${hover ? 'transition-all duration-300 hover:-translate-y-1 hover:shadow-glass-lg' : ''} ${className}`} {...props}>
      {children}
    </div>
  )
}

export function SectionHeader({ eyebrow, title, subtitle, center = false, light = false }: {
  eyebrow?: string; title: string; subtitle?: string; center?: boolean; light?: boolean
}) {
  return (
    <div className={`${center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'} mb-10`}>
      {eyebrow && <p className={`eyebrow mb-3 ${light ? '!text-gold-200' : ''}`}>{eyebrow}</p>}
      <h2 className={`section-title ${light ? '!text-ivory-50' : ''}`}>{title}</h2>
      {subtitle && <p className={`mt-4 text-[15px] leading-relaxed ${light ? 'text-ivory-200/80' : 'text-charcoal-muted'}`}>{subtitle}</p>}
    </div>
  )
}

export function FadeIn({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function LoadingState({ text = 'Loading…' }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-charcoal-muted">
      <Loader2 className="h-7 w-7 animate-spin text-burgundy-700" />
      <p className="text-sm">{text}</p>
    </div>
  )
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <GlassCard className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <Inbox className="h-10 w-10 text-gold-500" strokeWidth={1.3} />
      <h3 className="font-display text-2xl text-charcoal">{title}</h3>
      {description && <p className="max-w-md text-sm text-charcoal-muted">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </GlassCard>
  )
}

export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <GlassCard className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <AlertCircle className="h-9 w-9 text-burgundy-700" strokeWidth={1.5} />
      <p className="text-sm font-medium text-charcoal">{message}</p>
      {retry && <button className="btn btn-outline mt-2" onClick={retry}>Try again</button>}
    </GlassCard>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: 'bg-gold-100 text-gold-600 border-gold-200',
    awaiting_payment: 'bg-amber-50 text-amber-800 border-amber-200',
    confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    checked_in: 'bg-sky-50 text-sky-800 border-sky-200',
    checked_out: 'bg-stone-100 text-stone-700 border-stone-200',
    cancelled: 'bg-burgundy-50 text-burgundy-700 border-burgundy-100',
    refunded: 'bg-purple-50 text-purple-800 border-purple-200',
    expired: 'bg-stone-100 text-stone-600 border-stone-200',
    paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    failed: 'bg-red-50 text-red-800 border-red-200',
  }
  return (
    <span className={`badge border ${styles[status] || 'bg-white/70 text-charcoal-muted border-white'}`}>
      {(status || '').replace(/_/g, ' ')}
    </span>
  )
}

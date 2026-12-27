import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  CheckCircle2, ChevronDown, ChevronRight, Upload, X, Send,
  Copy, Trash2, FileText, Download, Expand, Minimize,
  Save, Building2, BedDouble, List, Check,
} from 'lucide-react'
import { useToast } from './context/ToastContext'
import { submitIntake, cloudinaryEnabled, type FormFile } from './lib/submit'
import { GlassCard } from './components/Glass'
import { GlassConfirm, GlassModal } from './components/GlassModal'
import { BrandMark } from './components/Icons'
import bankJson from './data/form-questions.json'

type QType = 'TEXT' | 'PARAGRAPH' | 'EMAIL' | 'URL' | 'NUMBER' | 'DATE' | 'MULTIPLE_CHOICE' | 'CHECKBOX' | 'FILE_UPLOAD'
interface Question {
  id: string
  prompt: string
  type: QType
  required?: boolean
  options?: string[]
  placeholder?: string
  helper?: string
  multiple?: boolean
  site_use: string
}
interface Section { title: string; description: string; questions: Question[] }
interface FormSpec { key: string; title: string; description: string; sections: Section[] }
interface Bank { forms: FormSpec[] }

const BANK = bankJson as Bank
const MASTER = BANK.forms.find((f) => f.key === 'master')!
const APT = BANK.forms.find((f) => f.key === 'apartment')!
const ROOMS = (APT.sections[0].questions.find((q) => q.id === 'apt_name')?.options || []) as string[]
const TWO_BEDROOM_ROOMS = ['Paris', 'New York', 'Dubai', 'Tokyo']
const DRAFT_KEY = 'topayinks_intake_draft_v1'

const keyFor = (qid: string, room?: string) => (room ? `apt::${room}::${qid}` : qid)

function QuestionField({
  q, fieldKey, value, files, onChange, onFiles,
}: {
  q: Question
  fieldKey: string
  value: string
  files: File[]
  onChange: (v: string) => void
  onFiles: (f: File[]) => void
}) {
  const [drag, setDrag] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const isChoice = q.type === 'MULTIPLE_CHOICE' || q.type === 'CHECKBOX'

  const addFiles = (list: FileList | File[] | null) => {
    if (!list) return
    const incoming = Array.from(list).filter((f) => {
      const okType = ['image/jpeg', 'image/png', 'image/webp'].includes(f.type)
      return okType && f.size <= 9 * 1024 * 1024
    })
    if (incoming.length) onFiles([...files, ...incoming])
  }

  return (
    <div className="border-t border-white/70 py-4 first:border-t-0 first:pt-1">
      <label htmlFor={`f-${fieldKey}`} className="flex flex-wrap items-baseline gap-2 text-sm font-semibold text-charcoal">
        <span>{q.prompt}</span>
        {q.required && <span className="rounded-full bg-burgundy-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-burgundy-700">Required</span>}
      </label>
      {(q.placeholder || q.helper || q.options?.length) && (
        <p className="mt-1 text-xs leading-relaxed text-charcoal-soft">
          {q.placeholder && <span>Current / example: {q.placeholder}. </span>}
          {q.helper && <span>{q.helper}. </span>}
          {q.options?.length ? <span>Suggestions: {q.options.join(' · ')}</span> : null}
        </p>
      )}

      {q.type === 'FILE_UPLOAD' ? (
        <div className="mt-3">
          <div
            onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files) }}
            onClick={() => inputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${
              drag ? 'border-gold-500 bg-gold-50/80' : 'border-gold-300/70 bg-white/55 hover:border-gold-500 hover:bg-white/80'
            }`}
          >
            <Upload className="h-6 w-6 text-gold-600" />
            <p className="text-xs font-semibold text-burgundy-700">Click to choose or drag & drop {q.multiple ? 'images / files' : 'a file'}</p>
            <p className="text-[11px] text-charcoal-soft">JPEG, PNG or WebP · max 9 MB each</p>
            <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple={!!q.multiple}
              className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
          </div>
          {files.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {files.map((f, i) => (
                <div key={`${f.name}-${i}`} className="group relative flex items-center gap-2 rounded-xl border border-white/80 bg-white/75 p-2">
                  {f.type.startsWith('image/') ? (
                    <img src={URL.createObjectURL(f)} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                  ) : <FileText className="h-8 w-8 shrink-0 text-gold-600" />}
                  <p className="min-w-0 flex-1 truncate text-[11px] text-charcoal">{f.name}</p>
                  <button type="button" onClick={() => onFiles(files.filter((_, n) => n !== i))}
                    className="rounded-full bg-burgundy-700/10 p-1 text-burgundy-700 hover:bg-burgundy-700 hover:text-white">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : q.type === 'PARAGRAPH' ? (
        <textarea id={`f-${fieldKey}`} rows={3} value={value} onChange={(e) => onChange(e.target.value)}
          placeholder="Type your answer here…" className="field mt-2.5 !rounded-xl" />
      ) : isChoice ? (
        <div className="mt-2.5 flex gap-2">
          <input id={`f-${fieldKey}`} type="text" value={value} onChange={(e) => onChange(e.target.value)}
            placeholder="Type your answer, or open suggestions…" className="field !rounded-xl" />
          <button type="button" onClick={() => setPickerOpen(true)} aria-label={`Choose from suggestions for ${q.prompt}`}
            className="btn btn-glass shrink-0 !rounded-xl !px-3.5">
            <List className="h-4 w-4" /> <span className="hidden sm:inline">Options</span>
          </button>
          <GlassModal open={pickerOpen} onClose={() => setPickerOpen(false)}
            title={q.prompt} subtitle="Choose a suggested option below, or type your own exact answer — both are accepted.">
            <div className="space-y-2">
              {(q.options || []).map((opt) => {
                const active = value === opt
                return (
                  <button key={opt} type="button"
                    onClick={() => { onChange(opt); setPickerOpen(false) }}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left text-sm transition ${
                      active ? 'border-burgundy-700/40 bg-burgundy-50 font-semibold text-burgundy-700'
                        : 'border-white/80 bg-white/60 text-charcoal hover:border-gold-400 hover:bg-white/90'
                    }`}>
                    <span>{opt}</span>
                    {active && <Check className="h-4 w-4 shrink-0 text-burgundy-700" />}
                  </button>
                )
              })}
            </div>
            <div className="mt-5 border-t border-white/70 pt-5">
              <label className="field-label">Or type your own answer</label>
              <input type="text" value={value} onChange={(e) => onChange(e.target.value)}
                placeholder="Enter a custom answer…" className="field !rounded-xl" autoFocus />
              <div className="mt-4 flex justify-end gap-2">
                <button type="button" onClick={() => { onChange(''); setPickerOpen(false) }} className="btn btn-outline !py-2 !text-xs">Clear</button>
                <button type="button" onClick={() => setPickerOpen(false)} className="btn btn-primary !py-2 !text-xs">Use this answer</button>
              </div>
            </div>
          </GlassModal>
        </div>
      ) : (
        <input id={`f-${fieldKey}`}
          type={q.type === 'DATE' ? 'date' : q.type === 'EMAIL' ? 'email' : 'text'}
          inputMode={q.type === 'URL' ? 'url' : q.type === 'NUMBER' ? 'numeric' : undefined}
          value={value} onChange={(e) => onChange(e.target.value)}
          placeholder={q.type === 'URL' ? 'https://... (or paste map link / plus code)' : q.type === 'NUMBER' ? 'Enter number.' : 'Type your answer here.'}
          className="field mt-2.5 !rounded-xl" />
      )}
      <p className="mt-1.5 text-[10px] uppercase tracking-wider text-gold-600">Website use: {q.site_use}</p>
    </div>
  )
}

function CollapsibleSection({ title, description, count, total, open, onToggle, children, badge }: {
  title: string; description: string; count: number; total: number; open: boolean
  onToggle: () => void; children: React.ReactNode; badge?: React.ReactNode
}) {
  return (
    <GlassCard className="overflow-hidden">
      <button type="button" onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-white/40 sm:px-7">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-2xl font-semibold text-charcoal">{title}</h3>
            {badge}
          </div>
          <p className="mt-0.5 text-xs text-charcoal-soft">{description}</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${count === total ? 'bg-emerald-50 text-emerald-700' : 'bg-white/80 text-charcoal-muted'}`}>
            {count}/{total}
          </span>
          {open ? <ChevronDown className="h-5 w-5 text-burgundy-700" /> : <ChevronRight className="h-5 w-5 text-burgundy-700" />}
        </div>
      </button>
      {open && <div className="border-t border-white/70 px-5 pb-6 pt-2 sm:px-7">{children}</div>}
    </GlassCard>
  )
}

export default function IntakeForm() {
  const toast = useToast()
  const [statusText, setStatusText] = useState('')
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [files, setFiles] = useState<Record<string, File[]>>({})
  const [submittedBy, setSubmittedBy] = useState('')
  const [open, setOpen] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {}
    MASTER.sections.forEach((s, i) => { init[`m:${i}`] = i < 2 })
    ROOMS.forEach((r, i) => { init[`r:${r}`] = i === 0 })
    return init
  })
  const [activeRoom, setActiveRoom] = useState(ROOMS[0])
  const [copySource, setCopySource] = useState(ROOMS[1] || ROOMS[0])
  const [commonOne, setCommonOne] = useState('')
  const [commonTwo, setCommonTwo] = useState('')
  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState<string>('')
  const [confirmState, setConfirmState] = useState<{
    title: string; description: string; label: string; tone?: 'primary' | 'danger'; action: () => void
  } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<any>(null)
  const roomRefs = useRef<Record<string, HTMLDivElement | null>>({})

  // Restore autosaved draft
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY)
      if (raw) {
        const draft = JSON.parse(raw)
        setAnswers(draft.answers || {})
        setSubmittedBy(draft.submittedBy || '')
        if (draft.savedAt) setSavedAt(draft.savedAt)
      }
    } catch { /* ignore invalid draft */ }
  }, [])

  // Autosave draft (answers only — files cannot be persisted in localStorage)
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const savedAtNow = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ answers, submittedBy, savedAt: savedAtNow }))
        setSavedAt(savedAtNow)
      } catch { /* quota */ }
    }, 800)
    return () => window.clearTimeout(t)
  }, [answers, submittedBy])

  const allQuestions = useMemo(() => {
    const list: { key: string; q: Question; room?: string }[] = []
    MASTER.sections.forEach((s) => s.questions.forEach((q) => list.push({ key: q.id, q })))
    ROOMS.forEach((r) => APT.sections.forEach((s) => s.questions.forEach((q) =>
      list.push({ key: keyFor(q.id, r), q, room: r }))))
    return list
  }, [])

  const requiredList = useMemo(() => allQuestions.filter((x) => x.q.required), [allQuestions])
  const answeredRequired = requiredList.filter((x) => (answers[x.key] || '').trim() || (files[x.key] || []).length).length
  const totalAnswered = allQuestions.filter((x) => (answers[x.key] || '').trim() || (files[x.key] || []).length).length
  const progress = Math.round((answeredRequired / Math.max(1, requiredList.length)) * 100)
  const roomsDone = ROOMS.filter((r) => APT.sections.every((s) => s.questions
    .filter((q) => q.required)
    .every((q) => (answers[keyFor(q.id, r)] || '').trim() || (files[keyFor(q.id, r)] || []).length))).length

  const setAnswer = useCallback((key: string, v: string) => setAnswers((prev) => ({ ...prev, [key]: v })), [])
  const setFileList = useCallback((key: string, f: File[]) => setFiles((prev) => ({ ...prev, [key]: f })), [])
  const toggle = (key: string) => setOpen((prev) => ({ ...prev, [key]: !prev[key] }))
  const expandAll = (val: boolean) => {
    const next: Record<string, boolean> = {}
    MASTER.sections.forEach((_, i) => { next[`m:${i}`] = val })
    ROOMS.forEach((r) => { next[`r:${r}`] = val })
    setOpen(next)
  }

  const gotoRoom = (room: string) => {
    setActiveRoom(room)
    setOpen((prev) => ({ ...prev, [`r:${room}`]: true }))
    window.setTimeout(() => roomRefs.current[room]?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }

  const copyRoomAnswers = (target: string, source: string) => {
    if (target === source) return
    setConfirmState({
      title: `Copy answers into ${target}?`,
      description: `All text answers from "${source}" will be copied into "${target}". Existing answers in ${target} will be replaced — you can edit any differences afterwards.`,
      label: `Copy into ${target}`,
      action: () => {
        setAnswers((prev) => {
          const next = { ...prev }
          APT.sections.forEach((s) => s.questions.forEach((q) => {
            const val = prev[keyFor(q.id, source)]
            if (val) next[keyFor(q.id, target)] = val
            else delete next[keyFor(q.id, target)]
          }))
          return next
        })
        toast(`Answers copied from ${source} to ${target}. You can now edit any differences.`, 'success')
      },
    })
  }

  const applyCommonRates = () => {
    const one = Number(commonOne), two = Number(commonTwo)
    if (!commonOne && !commonTwo) { toast('Enter at least one common rate first.', 'info'); return }
    if ((commonOne && (!Number.isFinite(one) || one <= 0)) || (commonTwo && (!Number.isFinite(two) || two <= 0))) {
      toast('Rates must be positive numbers.', 'error'); return
    }
    setConfirmState({
      title: 'Apply current rates to all 11 rooms?',
      description: 'These rates will be entered for every apartment. You can still change any individual room below before submitting.',
      label: 'Apply to all rooms',
      action: () => {
        setAnswers((prev) => {
          const next = { ...prev }
          ROOMS.forEach((r) => {
            const rate = TWO_BEDROOM_ROOMS.includes(r) ? commonTwo : commonOne
            if (rate) next[keyFor('apt_base_price', r)] = String(Number(rate))
          })
          return next
        })
        toast('Current rates applied to all 11 rooms. Edit any room individually below if needed.', 'success')
      },
    })
  }

  const clearDraft = () => {
    setConfirmState({
      title: 'Clear saved draft?',
      description: 'All answers saved on this device will be removed. This cannot be undone.',
      label: 'Clear draft',
      tone: 'danger',
      action: () => {
        setAnswers({}); setFiles({}); setSubmittedBy('')
        localStorage.removeItem(DRAFT_KEY)
        toast('Draft cleared.', 'info')
      },
    })
  }

  const openSubmitConfirm = () => {
    const missing = requiredList.length - answeredRequired
    setConfirmState({
      title: missing > 0 ? 'Some fields are still blank' : 'Ready to submit',
      description: missing > 0
        ? `${missing} recommended field(s) are empty. You can submit anyway and fill missing details later, or keep filling now.`
        : `All ${requiredList.length} recommended fields are filled, with ${Object.values(files).reduce((n, l) => n + l.length, 0)} attachment(s). Send to Telegram now?`,
      label: missing > 0 ? 'Submit Anyway' : 'Submit to Telegram',
      action: () => { void doSubmit() },
    })
  }

  const doSubmit = async () => {
    setSubmitting(true)
    try {
      const allFiles: FormFile[] = []
      Object.entries(files).forEach(([key, list]) => {
        const isRoom = key.startsWith('apt::')
        const room = isRoom ? key.split('::')[1] : undefined
        const qid = isRoom ? key.split('::')[2] : key
        const q = allQuestions.find((x) => x.q.id === qid)?.q
        list.forEach((f) => allFiles.push({ file: f, room, label: q ? `${room ? room + ' — ' : ''}${q.prompt}` : key }))
      })
      const res = await submitIntake({
        answers, submittedBy, files: allFiles, rooms: ROOMS,
        onProgress: (msg) => setStatusText(msg),
      })
      setResult(res)
      setStatusText('')
      localStorage.removeItem(DRAFT_KEY)
      toast('Form delivered to Telegram.', 'success')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e: any) {
      setStatusText('')
      toast(e.message || 'Could not submit the form', 'error')
    } finally { setSubmitting(false) }
  }

  const downloadAnswers = () => {
    const blob = new Blob([JSON.stringify({ submitted_by: submittedBy, answers, rooms: ROOMS }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = 'Topayinks-Management-Form-Answers.json'; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  if (result) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <GlassCard strong className="p-8 text-center sm:p-12">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <p className="eyebrow mt-6">{result.submission_id}</p>
          <h1 className="mt-3 font-display text-4xl font-medium text-charcoal sm:text-5xl">Submission delivered.</h1>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-charcoal-muted">
            Thank you. Your details and {result.telegram_files} attachment(s) were sent to Topayinks management on Telegram ({result.telegram_messages} message{result.telegram_messages === 1 ? '' : 's'}).
          </p>
          {result.telegram_errors?.length > 0 && (
            <p className="mx-auto mt-4 max-w-lg rounded-2xl bg-burgundy-50 p-4 text-xs text-burgundy-700">
              Some items could not be delivered: {result.telegram_errors.join('; ')}
            </p>
          )}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button onClick={downloadAnswers} className="btn btn-primary"><Download className="h-4 w-4" /> Download Answers Copy</button>
            <button onClick={() => { setResult(null); window.scrollTo({ top: 0 }) }} className="btn btn-outline">Fill Another Submission</button>
          </div>
        </GlassCard>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex items-center gap-3">
            <BrandMark className="h-11 w-11" />
            <div>
              <p className="font-blackletter text-3xl font-normal leading-none text-burgundy-700">Topayinks</p>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-600">Management Portal</p>
            </div>
          </div>
          <h1 className="mt-5 font-display text-5xl font-medium leading-none text-charcoal sm:text-6xl">Property Information Form</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-charcoal-muted">
            One clean form for the entire property — including <strong>all 11 apartments on this page</strong>.
            Type into any box, pick from suggestions or write your own, attach photos, and press <strong>Submit to Telegram</strong> when done.
            Your progress saves automatically on this device.
          </p>
          {!cloudinaryEnabled() && (
            <p className="mt-3 rounded-2xl border border-gold-300/60 bg-gold-50/70 px-4 py-2.5 text-xs text-charcoal-muted">
              <strong className="text-burgundy-700">Photo tip:</strong> without Cloudinary configured, direct photo attachments are limited to about 3 MB total.
              Add <code>VITE_CLOUDINARY_CLOUD_NAME</code> and <code>VITE_CLOUDINARY_UPLOAD_PRESET</code> to upload unlimited high-resolution room photos.
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => expandAll(true)} className="btn btn-glass !py-2.5 !text-xs"><Expand className="h-3.5 w-3.5" /> Expand all</button>
          <button onClick={() => expandAll(false)} className="btn btn-glass !py-2.5 !text-xs"><Minimize className="h-3.5 w-3.5" /> Collapse all</button>
          <button onClick={clearDraft} className="btn btn-outline !py-2.5 !text-xs"><Trash2 className="h-3.5 w-3.5" /> Clear draft</button>
        </div>
      </div>

      {/* Progress / action bar */}
      <GlassCard strong className="mb-8 p-4 sm:p-5 lg:sticky lg:top-[76px] lg:z-30">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
              <span className="font-semibold text-charcoal">{answeredRequired} / {requiredList.length} recommended fields filled</span>
              <span className="text-charcoal-muted">{totalAnswered} / {allQuestions.length} total answers</span>
              <span className="text-charcoal-muted">{roomsDone} / {ROOMS.length} rooms complete</span>
              {savedAt && <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700"><Save className="h-3 w-3" /> Draft saved {savedAt}</span>}
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-ivory-200">
              <div className="h-full rounded-full bg-gradient-to-r from-burgundy-700 to-gold-400 transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <input value={submittedBy} onChange={(e) => setSubmittedBy(e.target.value)}
              placeholder="Your name (optional)" className="field !w-full !py-2.5 !text-xs sm:!w-44" />
            <button onClick={() => openSubmitConfirm()} disabled={submitting}
              className="btn btn-primary w-full whitespace-nowrap !py-2.5 !text-xs sm:w-auto">
              <Send className="h-4 w-4" /> {submitting ? 'Sending…' : 'Submit to Telegram'}
            </button>
          </div>
        </div>
      </GlassCard>

      {submitting && statusText && (
        <GlassCard className="mb-4 flex items-center gap-3 border-gold-300/70 bg-gold-50/80 px-5 py-3 text-xs font-medium text-burgundy-700">
          <Send className="h-4 w-4 animate-pulse" /> {statusText}
        </GlassCard>
      )}

      <div className="mt-4 grid gap-8 lg:grid-cols-[230px_1fr]">
        {/* Sidebar navigation */}
        <aside className="hidden lg:block">
          <GlassCard className="sticky top-[190px] p-4">
            <p className="eyebrow mb-3 px-2">Jump to section</p>
            <nav className="max-h-[65vh] space-y-0.5 overflow-y-auto pr-1 text-xs">
              <p className="px-2 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-gold-600">Property Details</p>
              {MASTER.sections.map((s, i) => (
                <button key={s.title} onClick={() => {
                  setOpen((prev) => ({ ...prev, [`m:${i}`]: true }))
                  document.getElementById(`master-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }} className="block w-full rounded-xl px-2.5 py-2 text-left text-charcoal-muted transition hover:bg-white/80 hover:text-burgundy-700">
                  {s.title}
                </button>
              ))}
              <p className="px-2 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wider text-gold-600">All 11 Apartments</p>
              {ROOMS.map((r) => (
                <button key={r} onClick={() => gotoRoom(r)}
                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-charcoal-muted transition hover:bg-white/80 hover:text-burgundy-700">
                  <span>{r}</span>
                  <BedDouble className="h-3.5 w-3.5 text-gold-500" />
                </button>
              ))}
            </nav>
          </GlassCard>
        </aside>

        <div className="min-w-0 space-y-12">
          {/* PART A */}
          <section>
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-burgundy-700 text-ivory-50"><Building2 className="h-5 w-5" /></div>
              <div><p className="eyebrow">Part A · Fill once</p>
                <h2 className="font-display text-3xl font-semibold text-charcoal">Master Property Details</h2></div>
            </div>
            <div className="space-y-4">
              {MASTER.sections.map((sec, i) => {
                const secKey = `m:${i}`
                const count = sec.questions.filter((q) => (answers[q.id] || '').trim() || (files[q.id] || []).length).length
                return (
                  <div key={sec.title} id={`master-${i}`} className="scroll-mt-48">
                    <CollapsibleSection title={sec.title} description={sec.description}
                      count={count} total={sec.questions.length} open={!!open[secKey]} onToggle={() => toggle(secKey)}>
                      {sec.questions.map((q) => (
                        <QuestionField key={q.id} q={q} fieldKey={q.id}
                          value={answers[q.id] || ''} files={files[q.id] || []}
                          onChange={(v) => setAnswer(q.id, v)} onFiles={(f) => setFileList(q.id, f)} />
                      ))}
                    </CollapsibleSection>
                  </div>
                )
              })}
            </div>
          </section>

          {/* PART B — ALL 11 ROOMS ON ONE PAGE */}
          <section>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gold-400 text-burgundy-900"><BedDouble className="h-5 w-5" /></div>
                <div><p className="eyebrow">Part B · All 11 rooms on this page</p>
                  <h2 className="font-display text-3xl font-semibold text-charcoal">Apartment-by-Apartment Details</h2></div>
              </div>
              <p className="max-w-sm text-xs text-charcoal-muted">
                Every apartment is a card below. Use “Copy into…” inside a room to reuse shared answers, then edit the differences.
              </p>
            </div>

            {/* Room pills */}
            <div className="mb-5 flex flex-wrap gap-2">
              {ROOMS.map((r) => {
                const req = APT.sections.flatMap((s) => s.questions).filter((q) => q.required)
                const done = req.filter((q) => (answers[keyFor(q.id, r)] || '').trim() || (files[keyFor(q.id, r)] || []).length).length
                return (
                  <button key={r} onClick={() => gotoRoom(r)}
                    className={`chip cursor-pointer !px-3.5 !py-2 !text-xs transition ${
                      activeRoom === r ? '!border-burgundy-700/40 !bg-burgundy-700 !text-ivory-50' : 'hover:border-gold-400'
                    }`}>
                    {r} <span className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] ${activeRoom === r ? 'bg-white/20' : 'bg-gold-100 text-burgundy-700'}`}>{done}/{req.length}</span>
                  </button>
                )
              })}
            </div>

            {/* CURRENT PRICES QUICK ENTRY — same state as per-room cards */}
            <GlassCard strong className="mb-6 overflow-hidden">
              <div className="bg-burgundy-700 px-5 py-4 text-ivory-50 sm:px-7">
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-200">Current Pricing · All 11 Residences</p>
                <h3 className="mt-1 font-display text-2xl font-semibold">Enter your latest room prices</h3>
                <p className="mt-1 text-xs text-ivory-200/80">
                  Use your <strong>current / recent rates</strong> — do not copy the old printed menu prices.
                  Anything typed here updates the same field inside each apartment card below.
                </p>
              </div>
              <div className="p-5 sm:p-7">
                <div className="mb-5 grid gap-3 rounded-2xl border border-gold-300/60 bg-gold-50/60 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                  <div><label className="field-label">Common One-Bedroom rate (NGN / night)</label>
                    <input type="number" min={1} className="field !py-2.5" placeholder="Enter current rate" value={commonOne} onChange={(e) => setCommonOne(e.target.value)} /></div>
                  <div><label className="field-label">Common Two-Bedroom rate (NGN / night)</label>
                    <input type="number" min={1} className="field !py-2.5" placeholder="Enter current rate" value={commonTwo} onChange={(e) => setCommonTwo(e.target.value)} /></div>
                  <button type="button" onClick={applyCommonRates} className="btn btn-outline !py-2.5 !text-xs">Apply to all rooms</button>
                </div>
                <div className="space-y-2">
                  <div className="hidden grid-cols-[1.1fr_0.9fr_1fr_1fr_auto] gap-3 px-3 text-[10px] font-semibold uppercase tracking-wider text-charcoal-soft md:grid">
                    <span>Apartment</span><span>Collection</span><span>Current nightly (NGN)</span><span>Current weekend (optional)</span><span>Status</span>
                  </div>
                  {ROOMS.map((room) => {
                    const baseKey = keyFor('apt_base_price', room)
                    const wkKey = keyFor('apt_weekend_price', room)
                    const cat = (answers[keyFor('apt_category', room)] || '').trim() || (TWO_BEDROOM_ROOMS.includes(room) ? 'Two-Bedroom' : 'One-Bedroom')
                    const hasPrice = !!(answers[baseKey] || '').trim()
                    return (
                      <div key={room} className="grid grid-cols-2 gap-2 rounded-2xl border border-white/80 bg-white/55 p-3 md:grid-cols-[1.1fr_0.9fr_1fr_1fr_auto] md:items-center md:gap-3">
                        <button type="button" onClick={() => gotoRoom(room)} className="text-left font-display text-xl font-semibold text-charcoal hover:text-burgundy-700">{room} ↗</button>
                        <span className="text-xs text-charcoal-muted">{cat}</span>
                        <input type="text" inputMode="numeric" aria-label={`${room} current nightly rate`}
                          placeholder="Current rate (NGN)" value={answers[baseKey] || ''} onChange={(e) => setAnswer(baseKey, e.target.value)}
                          className="field !py-2 !text-xs" />
                        <input type="text" inputMode="numeric" aria-label={`${room} current weekend rate`}
                          placeholder="Weekend (optional)" value={answers[wkKey] || ''} onChange={(e) => setAnswer(wkKey, e.target.value)}
                          className="field !py-2 !text-xs" />
                        <span className={`badge justify-self-start border md:justify-self-auto ${hasPrice ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-gold-200 bg-gold-50 text-gold-600'}`}>
                          {hasPrice ? 'Set' : 'Needed'}
                        </span>
                      </div>
                    )
                  })}
                </div>
                <p className="mt-4 text-xs text-charcoal-muted">
                  <strong>{ROOMS.filter((r) => (answers[keyFor('apt_base_price', r)] || '').trim()).length} / 11</strong> current nightly rates entered.
                  You can also set seasonal, peak, and minimum-stay rules inside each room card below and in Part A → Pricing.
                </p>
              </div>
            </GlassCard>

            <div className="space-y-5">
              {ROOMS.map((room, ri) => {
                const rKey = `r:${room}`
                const roomReq = APT.sections.flatMap((s) => s.questions).filter((q) => q.required)
                const done = roomReq.filter((q) => (answers[keyFor(q.id, room)] || '').trim() || (files[keyFor(q.id, room)] || []).length).length
                return (
                  <div key={room} ref={(el) => { roomRefs.current[room] = el }} id={`room-${room.toLowerCase().replace(/\s+/g, '-')}`} className="scroll-mt-48">
                    <CollapsibleSection
                      title={`${room}`}
                      description={APT.sections[0].questions.find((q) => q.id === 'apt_category')?.options?.[0] || 'Apartment details'}
                      count={done} total={roomReq.length}
                      open={!!open[rKey]} onToggle={() => { setActiveRoom(room); toggle(rKey) }}
                      badge={<span className="badge border border-white/80 bg-gold-50 text-gold-600">Residence {ri + 1} of {ROOMS.length}</span>}
                    >
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/55 p-3 text-xs">
                        <span className="text-charcoal-muted">Filling details for <strong className="text-burgundy-700">{room}</strong> · all questions apply to this residence only.</span>
                        <div className="flex items-center gap-2">
                          <span className="text-charcoal-soft">Copy text answers from</span>
                          {(() => {
                            const src = copySource === room ? (ROOMS.find((x) => x !== room) || room) : copySource
                            return <>
                              <select value={src} onChange={(e) => setCopySource(e.target.value)} className="field !w-auto !py-1.5 !text-xs">
                                {ROOMS.filter((x) => x !== room).map((x) => <option key={x} value={x}>{x}</option>)}
                              </select>
                              <button onClick={() => copyRoomAnswers(room, src)} className="btn btn-glass !px-3 !py-1.5 !text-[11px]">
                                <Copy className="h-3 w-3" /> Copy into {room}
                              </button>
                            </>
                          })()}
                        </div>
                      </div>
                      {APT.sections.map((sec) => (
                        <div key={sec.title} className="mb-5">
                          <p className="eyebrow mb-2">{sec.title}</p>
                          <p className="mb-2 text-[11px] text-charcoal-soft">{sec.description}</p>
                          {sec.questions.map((q) => {
                            const fk = keyFor(q.id, room)
                            return (
                              <QuestionField key={fk} q={q} fieldKey={fk}
                                value={answers[fk] || ''} files={files[fk] || []}
                                onChange={(v) => setAnswer(fk, v)} onFiles={(f) => setFileList(fk, f)} />
                            )
                          })}
                        </div>
                      ))}
                    </CollapsibleSection>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Final submit card */}
          <GlassCard strong className="p-8 text-center">
            <CheckCircle2 className="mx-auto h-7 w-7 text-gold-600" />
            <h2 className="mt-3 font-display text-3xl font-semibold text-charcoal">Ready to send?</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-charcoal-muted">
              Submitting sends your complete answers and all attached photos directly to the Topayinks management Telegram chat
              and saves a copy in the admin dashboard. You can come back later — your text answers are saved automatically on this device.
            </p>
            <button onClick={() => openSubmitConfirm()} disabled={submitting} className="btn btn-primary mt-6 !px-9 !py-3.5">
              <Send className="h-4 w-4" /> {submitting ? 'Sending to Telegram…' : 'Submit Entire Form to Telegram'}
            </button>
          </GlassCard>
        </div>
      </div>

      {/* Mobile sticky submit */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/80 bg-ivory-50/95 px-4 py-3 shadow-glass backdrop-blur-2xl lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div><p className="text-[10px] uppercase tracking-wider text-charcoal-soft">Recommended fields</p>
            <p className="font-display text-2xl font-semibold text-burgundy-700">{answeredRequired} / {requiredList.length}</p></div>
          <button onClick={() => openSubmitConfirm()} disabled={submitting} className="btn btn-primary !px-5">
            <Send className="h-4 w-4" /> {submitting ? 'Sending…' : 'Submit'}
          </button>
        </div>
      </div>
      <div className="h-16 lg:hidden" />

      <GlassConfirm
        open={!!confirmState}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.label || 'Confirm'}
        cancelLabel="Keep Filling"
        tone={confirmState?.tone}
        onConfirm={() => confirmState?.action()}
        onClose={() => setConfirmState(null)}
      />
    </main>
  )
}

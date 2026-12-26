import bankJson from '../data/form-questions.json'

const CLOUD_NAME = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined) || ''
const UPLOAD_PRESET = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined) || ''

export interface FormFile {
  file: File
  label: string
  room?: string
}

export const cloudinaryEnabled = () => !!(CLOUD_NAME && UPLOAD_PRESET)

async function uploadToCloudinary(file: File): Promise<{ url: string; content_type: string }> {
  const fd = new FormData()
  fd.append('file', file)
  fd.append('upload_preset', UPLOAD_PRESET)
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`, { method: 'POST', body: fd })
  const data = await res.json()
  if (!res.ok || !data.secure_url) throw new Error(data?.error?.message || `Could not upload ${file.name}`)
  return { url: data.secure_url, content_type: data.resource_type === 'image' ? data.format && `image/${data.format}` || file.type : file.type }
}

function toBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || '').split(',')[1] || '')
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`))
    reader.readAsDataURL(file)
  })
}

export async function submitIntake(payload: {
  answers: Record<string, string>
  submittedBy: string
  files: FormFile[]
  rooms: string[]
  onProgress?: (message: string) => void
}): Promise<any> {
  const { answers, submittedBy, files, rooms, onProgress } = payload
  const image_urls: any[] = []
  const files_base64: any[] = []

  if (cloudinaryEnabled()) {
    for (let i = 0; i < files.length; i++) {
      const { file, label, room } = files[i]
      onProgress?.(`Uploading photo ${i + 1} of ${files.length}…`)
      const uploaded = await uploadToCloudinary(file)
      image_urls.push({ label, room, filename: file.name, url: uploaded.url, content_type: uploaded.content_type,
                        kind: uploaded.content_type?.startsWith('image/') ? 'image' : 'document' })
    }
  } else {
    let total = 0
    for (const { file, label, room } of files) {
      total += file.size
      if (total > 3_200_000) {
        throw new Error('Too many large photos for direct submission. Configure Cloudinary (VITE_CLOUDINARY_CLOUD_NAME + VITE_CLOUDINARY_UPLOAD_PRESET) to attach unlimited photos.')
      }
      onProgress?.(`Preparing ${file.name}…`)
      files_base64.push({ label, room, filename: file.name, content_type: file.type, data: await toBase64(file) })
    }
  }

  onProgress?.('Sending to Telegram…')
  const res = await fetch('/api/submit-intake', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      submitted_by: submittedBy || 'Management',
      answers, rooms, form_spec: bankJson, image_urls, files_base64,
    }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data?.detail || 'Could not submit the form')
  return data
}

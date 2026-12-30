import { uid } from './model'
let db
async function store(mode) {
  if (!db)
    db = await new Promise((resolve, reject) => {
      const op = indexedDB.open('billfolio', 1)
      op.onupgradeneeded = () => op.result.createObjectStore('invoices', { keyPath: 'id' })
      op.onerror = () => reject(op.error)
      op.onsuccess = () => resolve(op.result)
    })
  return db.transaction('invoices', mode).objectStore('invoices')
}
export async function records(method, value) {
  const s = await store(method === 'getAll' ? 'readonly' : 'readwrite')
  return new Promise((resolve, reject) => {
    const op = s[method](value)
    s.transaction.oncomplete = () => resolve(op.result)
    s.transaction.onabort = () => reject(s.transaction.error)
  })
}
export function download(data, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(data)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
export const filename = (d) => d.number.replace(/[^\p{Letter}\p{Number}_.-]/gu, '-') || 'Invoice'
export async function readFile(file, photo = false) {
  if (file.size > 8 * 1024 * 1024) throw Error('Choose a file up to 8 MB.')
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
  if (!photo) return { id: uid(), name: file.name, data, type: file.type }
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
    throw Error('Choose a PNG, WebP or JPEG image.')
  const img = new Image()
  img.src = data
  await img.decode()
  const ratio = Math.min(1, 1600 / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = img.width * ratio
  canvas.height = img.height * ratio
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL(file.type, 0.9)
}
export const bytes = (data) => Uint8Array.from(atob(data.split(',')[1]), (v) => v.charCodeAt(0))
export function reminder(d) {
  const date = d.due.replaceAll('-', '')
  const label = (d.number + ' ' + d.to.name).replace(/[\r\n,;\\]/g, ' ')
  const stamp = new Date()
    .toISOString()
    .replace(/\.\d+Z/, 'Z')
    .replace(/[-:]/g, '')
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Billfolio//Invoice reminder//EN',
    'BEGIN:VEVENT',
    'UID:' + d.id + '@billfolio',
    'DTSTAMP:' + stamp,
    'DTSTART;VALUE=DATE:' + date,
    'SUMMARY:Check payment for ' + label,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Payment follow-up',
    'TRIGGER:-PT15H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
  download(
    new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' }),
    filename(d) + '-reminder.ics',
  )
}

// Keep the address book independent of the invoice snapshots and older open tabs.
let clientsDB
async function directory() {
  if (!clientsDB)
    clientsDB = new Promise((resolve, reject) => {
      const op = indexedDB.open('billfolio-directory', 1)
      op.onupgradeneeded = () => op.result.createObjectStore('clients', { keyPath: 'id' })
      op.onsuccess = () => resolve(op.result)
      op.onerror = () => reject(op.error)
    })
  return clientsDB
}
export const clientKey = (name) => name.trim().replace(/\s+/g, ' ').toLowerCase()
export async function clientRecords(method, value) {
  const db = await directory()
  const tx = db.transaction('clients', method === 'getAll' ? 'readonly' : 'readwrite')
  const store = tx.objectStore('clients')
  return new Promise((resolve, reject) => {
    const request = store[method](value)
    tx.oncomplete = () => resolve(request.result)
    tx.onabort = () => reject(tx.error)
  })
}
export async function initClients(invoices) {
  const existing = await clientRecords('getAll')
  if (localStorage.getItem('billfolio-clients-imported')) return existing
  const names = new Set(existing.map((c) => clientKey(c.name)))
  const added = []
  for (const { to } of invoices) {
    const key = clientKey(to.name)
    if (!key || names.has(key)) continue
    const client = { ...to, id: uid(), name: to.name.trim() }
    names.add(key)
    added.push(client)
  }
  await Promise.all(added.map((c) => clientRecords('put', c)))
  localStorage.setItem('billfolio-clients-imported', 'yes')
  return [...existing, ...added]
}
export function lastIssued() {
  try {
    return localStorage.getItem('billfolio-last-issued') || ''
  } catch {
    return ''
  }
}

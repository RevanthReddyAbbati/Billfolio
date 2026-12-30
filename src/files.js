export const patterns = {
  'Invoice, number, seller and client':
    'invoice-{invoice_number}-{billed_from_name}-{billed_to_name}',
  'Invoice number and client': '{invoice_number}-{billed_to_name}',
  'Date, number and client': '{date}-{invoice_number}-{billed_to_name}',
  'Invoice number only': '{invoice_number}',
}
export const defaultFiles = {
  pattern: Object.values(patterns)[0],
  separator: '-',
  lower: true,
  ask: false,
}
export const tokens = ['invoice_number', 'billed_from_name', 'billed_to_name', 'date', 'currency']
export function fileError(pattern) {
  if (!pattern.trim()) return 'Enter a filename pattern.'
  const rest = pattern.replace(/\{([^{}]+)\}/g, (item, key) =>
    tokens.includes(key.toLowerCase()) ? '' : item,
  )
  if (/[{}]/.test(rest)) return 'Use the available fields and check the braces.'
  if (!/[\p{L}\p{N}]/u.test(pattern)) return 'Include a field, letter or number.'
  return ''
}
export function safeName(text, sep = '-', lower = true) {
  const clean = text
    .normalize('NFC')
    .trim()
    .replace(/\.pdf$/i, '')
    .replace(/['’‘`]/gu, '')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim()
    .replace(/ +/g, sep)
  let result = lower ? clean.toLowerCase() : clean
  if (/^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])$/i.test(result)) result = 'file-' + result
  const encoder = new TextEncoder()
  while (result.length > 0 && encoder.encode(result).length > 220)
    result = Array.from(result)
      .slice(0, Math.min(result.length - 1, 220))
      .join('')
  return result.trim() || 'invoice'
}
export function pdfName(d, settings = defaultFiles) {
  const values = {
    invoice_number: d.number,
    billed_from_name: d.from.name || 'seller',
    billed_to_name: d.to.name || 'client',
    date: d.issued,
    currency: d.currency,
  }
  const text = settings.pattern.replace(
    /\{([^{}]+)\}/g,
    (_, key) => values[key.toLowerCase()] || '',
  )
  return safeName(text, settings.separator, settings.lower) + '.pdf'
}
export function preferences() {
  try {
    return { ...defaultFiles, ...JSON.parse(localStorage.getItem('billfolio-files')) }
  } catch {
    return defaultFiles
  }
}
export function saveCSV(rows, name, download) {
  const escape = (value) => {
    const raw = String(value ?? '')
    const safe = typeof value === 'string' && /^\s*[=+@-]/.test(raw) ? "'" + raw : raw
    return '"' + safe.replaceAll('"', '""') + '"'
  }
  const csv = rows.map((row) => row.map(escape).join(',')).join('\r\n')
  download(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8;' }), name + '.csv')
}

export const eventColor = '#6639bd'
export const upiNote = "Your bank's daily UPI transfer limit may apply."
export const electronicNote =
  'This is an electronically generated document, no signature is required.'
export const eventField = (f) => f.label?.trim().toLowerCase() === 'event'
export const eventLabels = {
  number: 'Invoice No #',
  issued: 'Invoice Date',
  due: 'Due Date',
  from: 'Billed By',
  to: 'Billed To',
  qty: 'Quantity',
  words: 'Total (in words)',
}
export function eventDate(value) {
  return value
    ? new Date(value + 'T12:00').toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      })
    : ''
}

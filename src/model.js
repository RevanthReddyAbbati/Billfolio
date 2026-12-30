import Decimal from 'decimal.js-light'
export const defaults = {
  number: 'Invoice number',
  issued: 'Invoice date',
  due: 'Due date',
  from: 'Billed by',
  to: 'Billed to',
  item: 'Item',
  code: 'HSN/SAC',
  qty: 'Qty',
  rate: 'Rate',
  tax: 'GST',
  amount: 'Amount',
  total: 'Total',
  words: 'Total in words',
  notes: 'Notes',
  terms: 'Terms & conditions',
  signature: 'Authorized signature',
  contact: 'Contact details',
  additional: 'Additional information',
  payment: 'Payment details',
  shipFrom: 'Shipped from',
  shipTo: 'Shipped to',
  transport: 'Transport details',
}
export const colors = ['#008568', '#3568da', '#8554d5', '#e45e5b', '#f39a34', '#243449']
export const states =
  'Andaman and Nicobar Islands|Andhra Pradesh|Arunachal Pradesh|Assam|Bihar|Chandigarh|Chhattisgarh|Dadra and Nagar Haveli and Daman and Diu|Delhi|Goa|Gujarat|Haryana|Himachal Pradesh|Jammu and Kashmir|Jharkhand|Karnataka|Kerala|Ladakh|Lakshadweep|Madhya Pradesh|Maharashtra|Manipur|Meghalaya|Mizoram|Nagaland|Odisha|Puducherry|Punjab|Rajasthan|Sikkim|Tamil Nadu|Telangana|Tripura|Uttar Pradesh|Uttarakhand|West Bengal|Other Territory|Outside India'.split(
    '|',
  )
export const uid = () => crypto.randomUUID?.() || Math.random().toString(36).slice(2)
export const item = (tax = 18) => ({
  id: uid(),
  name: '',
  qty: 1,
  rate: '',
  tax,
  discount: '',
  discountType: '%',
  extra: {},
})
export const day = (offset = 0, base) => {
  const d = base ? new Date(base + 'T12:00') : new Date()
  d.setDate(d.getDate() + offset)
  return dayFromLocal(d)
}
export const dateLabel = (s) =>
  s
    ? new Date(s + 'T12:00').toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : ''
const party = () => ({ name: '', country: 'India', fields: [] })
export const invoice = (number = 1) => ({
  id: uid(),
  number: 'INV-' + String(number).padStart(3, '0'),
  title: 'Invoice',
  issued: day(),
  due: day(15),
  fields: [],
  footerFields: [],
  from: party(),
  to: party(),
  shipFrom: party(),
  shipTo: party(),
  transport: {},
  items: [item()],
  currency: 'INR',
  taxMode: 'GST',
  gst: 'Auto',
  taxRate: 18,
  style: 'Modern',
  color: colors[0],
  labels: { ...defaults },
  cols: [],
  visibility: {},
  formula: 'qty * rate',
  words: true,
  charges: [],
  payments: [],
  files: [],
  bank: {},
  extras: [],
  status: 'Draft',
})
export function gstMode(d) {
  if (d.gst !== 'Auto') return d.gst
  const place = d.place || d.to.state
  return (d.to.country && d.to.country !== 'India' && !d.place) ||
    place === 'Outside India' ||
    (place && d.from.state && place.trim().toLowerCase() !== d.from.state.trim().toLowerCase())
    ? 'IGST'
    : 'CGST + SGST'
}
export const symbol = (c) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: c,
    currencyDisplay: 'narrowSymbol',
  })
    .formatToParts(1)
    .find((p) => p.type === 'currency').value
export const digits = (c) =>
  new Intl.NumberFormat('en', { style: 'currency', currency: c }).resolvedOptions()
    .maximumFractionDigits
export const money = (v, c = 'INR') =>
  new Intl.NumberFormat(c === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency: c,
    currencyDisplay: 'narrowSymbol',
  }).format(v || 0)
const num = (v) => new Decimal(v || 0)
const positive = (n) => (n.lt(0) ? num(0) : n)
// Only parse arithmetic and known field identifiers. No executable expressions.
export function arithmetic(expr, vars) {
  const t = expr.match(/[a-zA-Z]+[0-9]*|(?:\d+\.?\d*|\.\d+)|[^\s]/g) || []
  if (t.length > 80) throw Error('Formula too long')
  function atom() {
    const v = t.shift()
    if (v === '(') {
      let n = sum()
      if (t.shift() !== ')') throw Error('Missing )')
      return n
    }
    if (v === '-') return atom().neg()
    if (Object.hasOwn(vars, v)) return num(vars[v])
    if (!v || !/^([0-9]|\.)/.test(v)) throw Error('Unknown field ' + (v || ''))
    return num(v)
  }
  function product() {
    let n = atom()
    while (['*', '/'].includes(t[0])) n = t.shift() === '*' ? n.times(atom()) : n.div(atom())
    return n
  }
  function sum() {
    let n = product()
    while (['+', '-'].includes(t[0])) n = t.shift() === '+' ? n.plus(product()) : n.minus(product())
    return n
  }
  const n = sum()
  if (t.length || n.abs().gt('1e14')) throw Error('Invalid formula or amount')
  return n
}
export function calculate(d) {
  const round = (n) => n.toDecimalPlaces(digits(d.currency))
  const tax = d.taxMode !== 'None',
    gst = d.taxMode === 'GST',
    split = gst && gstMode(d) !== 'IGST'
  const adjust = (base, val, unit) => round(unit === '%' ? base.times(val || 0).div(100) : num(val))
  let gross = num(),
    discount = num(),
    taxes = num(),
    cess = num(),
    quantity = num(),
    error = ''
  const rows = d.items.map((i, index) => {
    const vars = { qty: i.qty, rate: i.rate, tax: i.tax }
    const extra = {}
    let raw = num()
    try {
      for (const col of d.cols) {
        const val =
          col.type === 'Formula'
            ? arithmetic(col.formula, vars).toDecimalPlaces(4).toString()
            : i.extra[col.id] || ''
        extra[col.id] = val
        if (col.type !== 'Text') vars[col.key] = val || 0
      }
      raw = round(arithmetic(d.formula, vars))
      if (raw.lt(0)) throw Error('Negative item amount')
    } catch (e) {
      error = 'Item ' + (index + 1) + '. Check your formula. ' + e.message
    }
    const off = d.itemDiscount ? adjust(raw, i.discount, i.discountType) : num()
    if (off.gt(raw)) error = 'The item discount exceeds the item amount.'
    const base = positive(raw.minus(off))
    gross = gross.plus(base)
    quantity = quantity.plus(i.qty || 0)
    discount = discount.plus(off)
    return { base, extra, raw: raw.toNumber(), off: off.toNumber() }
  })
  const reduction = adjust(gross, d.discount, d.discountType)
  if (reduction.gt(gross)) error = 'The discount exceeds the subtotal.'
  let remaining = reduction,
    weight = gross
  rows.forEach((r, index) => {
    const share = weight.gt(0) ? round(remaining.times(r.base).div(weight)) : num()
    weight = weight.minus(r.base)
    remaining = remaining.minus(share)
    const base = positive(r.base.minus(share)),
      rate = tax ? positive(num(d.items[index].tax)) : num(),
      cs = gst ? positive(num(d.cess)) : num()
    const taxable = d.inclusive && tax ? round(base.times(100).div(rate.plus(cs).plus(100))) : base
    const fee = round(taxable.times(cs).div(100))
    const lineTax =
      d.inclusive && tax ? base.minus(taxable).minus(fee) : round(taxable.times(rate).div(100))
    taxes = taxes.plus(lineTax)
    cess = cess.plus(fee)
    Object.assign(r, {
      base: taxable.toNumber(),
      tax: lineTax.toNumber(),
      cess: fee.toNumber(),
      total: taxable.plus(gst && d.reverse ? 0 : lineTax.plus(fee)).toNumber(),
    })
  })
  const base = positive(gross.minus(reduction)).minus(d.inclusive ? taxes.plus(cess) : 0)
  const first = round(taxes.div(2)),
    charges = d.charges.map((c) => adjust(base, c.value, c.unit).toNumber())
  let total = base
    .plus(gst && d.reverse ? 0 : taxes.plus(cess))
    .plus(charges.reduce((a, c) => a.plus(c), num()))
  const rounded = d.round ? total.toDecimalPlaces(0) : total
  const paid = round(d.payments.reduce((a, p) => a.plus(p.amount || 0), num()))
  const breakdown = tax
    ? split
      ? [
          ['CGST', first.toNumber()],
          ['SGST', taxes.minus(first).toNumber()],
        ]
      : [
          [
            gst ? 'IGST' : d.taxMode === 'Custom' ? d.customTax || 'Tax' : d.taxMode,
            taxes.toNumber(),
          ],
        ]
    : []
  if (cess.gt(0)) breakdown.push(['Cess', cess.toNumber()])
  return {
    rows,
    error,
    charges,
    breakdown,
    subtotal: gross.plus(discount).toNumber(),
    discount: discount.plus(reduction).toNumber(),
    taxable: base.toNumber(),
    quantity: quantity.toNumber(),
    rounding: rounded.minus(total).toNumber(),
    total: rounded.toNumber(),
    paid: paid.toNumber(),
    balance: rounded.minus(paid).toNumber(),
  }
}
const small =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' ',
  )
function spell(n, india) {
  if (n < 20) return small[n]
  if (n < 100)
    return (
      ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'][
        Math.floor(n / 10)
      ] + (n % 10 ? ' ' + small[n % 10] : '')
    )
  const [size, name] = [
    ...(india
      ? [
          [1e7, 'crore'],
          [1e5, 'lakh'],
        ]
      : [
          [1e12, 'trillion'],
          [1e9, 'billion'],
          [1e6, 'million'],
        ]),
    [1000, 'thousand'],
    [100, 'hundred'],
  ].find(([s]) => n >= s)
  return (
    spell(Math.floor(n / size), india) + ' ' + name + (n % size ? ' ' + spell(n % size, india) : '')
  )
}
export function inWords(n, c) {
  if (!Number.isFinite(n) || Math.abs(n) > 1e14) return 'Amount out of range'
  const [whole, part] = Math.abs(n).toFixed(digits(c)).split('.'),
    ind = c === 'INR'
  const name = ind
    ? +whole === 1
      ? 'rupee'
      : 'rupees'
    : new Intl.DisplayNames('en', { type: 'currency' }).of(c)
  const text =
    spell(+whole, ind) +
    ' ' +
    name +
    (+part
      ? ' and ' +
        (ind
          ? spell(+part, true) + (+part === 1 ? ' paisa' : ' paise')
          : part + '/' + Math.pow(10, digits(c)))
      : '') +
    ' only'
  return text[0].toUpperCase() + text.slice(1)
}
export function validate(d, r) {
  if (
    d.items.some((i) =>
      [i.qty, i.rate, i.tax, i.discount].some((v) => Math.abs(Number(v || 0)) > 1e12),
    ) ||
    !Number.isFinite(r.total) ||
    Math.abs(r.total) > 1e14
  )
    return 'Enter smaller amounts or split the invoice.'
  if (!d.number.trim() || !d.title.trim() || !d.issued)
    return 'Enter an invoice title, number and date.'
  if (d.due && d.due < d.issued) return 'Due date must be on or after the invoice date.'
  if (!d.from.name.trim() || !d.to.name.trim())
    return 'Enter both business names in the billing section.'
  if (d.items.some((i) => !i.name.trim() || !(i.qty > 0) || i.rate === '' || i.rate < 0))
    return 'Each line needs an item name, positive quantity and rate.'
  if (
    d.items.some((i) => i.tax < 0 || i.discount < 0) ||
    d.discount < 0 ||
    d.cess < 0 ||
    d.payments.some((p) => p.amount < 0)
  )
    return 'Tax, discounts and payments cannot be negative.'
  if (d.bank.url && !/^https:\/\/[^\s]+$/i.test(d.bank.url)) return 'Use an HTTPS payment link.'
  if (r.total < 0) return 'The invoice total cannot be negative.'
  return r.error
}

export function nextDate(date, frequency, anchor) {
  if (frequency === 'Weekly') return day(7, date)
  const months = { Monthly: 1, Quarterly: 3, Yearly: 12 }[frequency]
  const target = new Date(date + 'T12:00')
  target.setDate(1)
  target.setMonth(target.getMonth() + months)
  const limit = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  target.setDate(Math.min(limit, anchor || Number(date.slice(-2))))
  return dayFromLocal(target)
}
function dayFromLocal(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}
// Increment the last numeric group, retaining the issuer's prefix, padding and suffix.
export function incrementNumber(value) {
  const match = value.trim().match(/^(.*?)([0-9]+)([^0-9]*)$/u)
  if (!match) return value.trim() + '-001'
  const [, prefix, n, suffix] = match
  return prefix + (BigInt(n) + 1n).toString().padStart(n.length, '0') + suffix
}
export function nextNumber(list, lastIssued = '') {
  const used = new Set(list.map((d) => d.number.trim().toLowerCase()))
  const recent = list
    .filter((d) => d.number.trim())
    .sort((a, b) => (b.generatedAt || b.time || 0) - (a.generatedAt || a.time || 0))
  const base = lastIssued || recent.find((d) => d.status === 'Issued')?.number || recent[0]?.number
  let number = base ? incrementNumber(base) : 'INV-001'
  while (used.has(number.toLowerCase())) number = incrementNumber(number)
  return number
}
// A recurrence produces drafts locally. Existing issues remain unchanged.
export function dueDrafts(list, today = day(), lastIssued = '') {
  const result = [],
    seen = new Set(list.map((x) => x.id))
  let number = nextNumber(list, lastIssued)
  for (const d of list) {
    if (!d.frequency || !d.next || !d.issued) continue
    let date = d.lastRepeat ? nextDate(d.lastRepeat, d.frequency, Number(d.next.slice(-2))) : d.next
    const days = d.due ? Math.max(0, (Date.parse(d.due) - Date.parse(d.issued)) / 86400000) : 0
    while (date <= today && result.length < 24) {
      const id = d.id + '_' + date
      if (!seen.has(id)) {
        result.push({
          ...d,
          id,
          series: d.id,
          pendingClient: false,
          lastRepeat: '',
          number,
          generatedAt: 0,
          generatedNumber: '',
          issued: date,
          due: d.due ? day(days, date) : '',
          next: '',
          frequency: '',
          payments: [],
          status: 'Draft',
          irn: '',
          irnQR: '',
          time: Date.now(),
        })
        seen.add(id)
        number = nextNumber([...list, ...result], number)
      }
      date = nextDate(date, d.frequency, Number(d.next.slice(-2)))
    }
  }
  return result
}

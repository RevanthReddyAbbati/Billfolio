import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calculate, invoice, item, validate, inWords, arithmetic } from '../src/model.js'
function base() {
  const d = invoice()
  d.from.name = 'Test'
  d.to.name = 'Sample'
  d.items[0] = { ...item(), name: 'Service', rate: 100, qty: 2 }
  return d
}
test('split and integrated GST follow place of supply', () => {
  const d = base()
  d.from.state = 'Kerala'
  d.to.state = 'Kerala'
  assert.deepEqual(calculate(d).breakdown, [
    ['CGST', 18],
    ['SGST', 18],
  ])
  d.place = 'Gujarat'
  assert.deepEqual(calculate(d).breakdown, [['IGST', 36]])
  d.cess = '1.5'
  assert.equal(calculate(d).total, 239)
  d.reverse = true
  assert.equal(calculate(d).total, 200)
})
test('exclusive and inclusive tax keep exact decimal totals', () => {
  const d = base()
  d.items[0].rate = 118
  d.inclusive = true
  assert.equal(calculate(d).taxable, 200)
  assert.equal(calculate(d).total, 236)
  d.items[0].rate = 0.03
  d.inclusive = false
  assert.deepEqual(calculate(d).breakdown, [
    ['CGST', 0.01],
    ['SGST', 0],
  ])
  assert.equal(calculate(d).total, 0.07)
  d.currency = 'JPY'
  d.items[0].rate = 15
  assert.equal(calculate(d).total, 35)
})
test('discounts before tax, charges and payments after tax', () => {
  const d = base()
  d.itemDiscount = true
  d.items[0].discount = 10
  d.discount = 30
  d.charges = [{ value: 10, unit: '%' }, { value: -0.35 }]
  d.payments = [{ amount: 20 }]
  assert.equal(calculate(d).total, 191.65)
  d.round = true
  assert.equal(calculate(d).balance, 172)
  d.taxMode = 'None'
  assert.equal(calculate(d).total, 165)
  d.discount = 210
  assert.match(validate(d, calculate(d)), /exceeds/)
})
test('mixed rates prorate discounts, no fractional cents lost', () => {
  const d = base()
  d.items.push({ ...item(5), rate: 100 })
  d.discount = 30
  assert.equal(calculate(d).total, 306.9)
  d.discount = 0.01
  assert.equal(calculate(d).total, 340.99)
})
test('custom formula supports previous numeric fields and rejects code', () => {
  const d = base()
  d.cols = [{ type: 'Formula', id: 'test', key: 'x1', formula: '(rate - 5) / 2' }]
  d.formula = 'qty*x1'
  assert.equal(calculate(d).total, 112.1)
  assert.throws(() => arithmetic('alert(1)', {}))
  assert.throws(() => arithmetic('1/0', {}))
})
test('words and required fields', () => {
  assert.equal(inWords(1200001.05, 'INR'), 'Twelve lakh one rupees and five paise only')
  assert.equal(validate(base(), calculate(base())), '')
  assert.match(validate(invoice(), calculate(invoice())), /business/)
})
import { dueDrafts, nextDate } from '../src/model.js'
test('recurring drafts avoid duplicate numbers and preserve month end', () => {
  const d = base()
  d.issued = '2028-01-01'
  d.due = '2028-01-16'
  d.next = '2028-01-31'
  d.frequency = 'Monthly'
  d.payments = [{ amount: 100 }]
  const drafts = dueDrafts([d], '2028-04-01')
  assert.deepEqual(
    drafts.map((x) => x.issued),
    ['2028-01-31', '2028-02-29', '2028-03-31'],
  )
  assert.equal(drafts[0].due, '2028-02-15')
  assert.equal(drafts[0].payments.length, 0)
  assert.equal(drafts[0].number, 'INV-002')
  assert.equal(dueDrafts([d, ...drafts], '2028-04-01').length, 0)
  assert.equal(nextDate('2027-12-30', 'Weekly'), '2028-01-06')
})
test('invalid inclusive tax stays editable and blocks export', () => {
  const d = base()
  d.inclusive = true
  d.items[0].tax = -100
  assert.match(validate(d, calculate(d)), /cannot be negative/)
})

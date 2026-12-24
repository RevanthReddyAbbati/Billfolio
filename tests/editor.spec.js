import { test, expect } from '@playwright/test'
import { PDFDocument } from 'pdf-lib'
import fs from 'node:fs'
test('desktop and mobile editor', async ({ page }, info) => {
  page.on('pageerror', (e) => console.error(e))
  await page.goto('./')
  await expect(page.getByText('Saved locally')).toBeVisible({ timeout: 4000 })
  await page.evaluate(() => document.fonts.ready)
  for (const width of [1440, 1280, 1024, 941, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 960 })
    await page.screenshot({ path: info.outputPath('editor-' + width + '.png'), fullPage: true })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
})
const button = (p, name) => p.getByRole('button', { name, exact: true })
async function populate(page) {
  await page.goto('./')
  await expect(page.getByText('Saved locally')).toBeVisible()
  await page.getByPlaceholder('Your business name').fill('Cedar & Co.')
  await page.getByPlaceholder('Your email').fill('accounts@example.com')
  await page.getByPlaceholder('Client’s business name').fill('River Studio')
  await page.getByPlaceholder('Item name or SKU').fill('Product photography')
  await page.getByLabel('Qty', { exact: true }).fill('3')
  await page.getByLabel('Rate', { exact: true }).fill('1500')
}
test('edit, preview, download PDF, persist and duplicate', async ({ page }, info) => {
  page.on('pageerror', (e) => console.error(e))
  await populate(page)
  await button(page, 'Add invoice discount').click()
  await page.getByLabel('Discount', { exact: true }).fill('10')
  await button(page, 'Payment details').click()
  await page.getByRole('switch', { name: 'Show payment details' }).click()
  await page.getByLabel('UPI ID').fill('demo@example')
  await page.getByLabel('Payment link (HTTPS)').fill('https://example.com/pay')
  await button(page, 'Notes').click()
  await page.getByPlaceholder('Notes').fill('Thanks for choosing Cedar & Co.')
  await button(page, 'Preview').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('.grand')).toContainText('₹4,779.00')
  await expect(dialog.locator('.qr')).toBeVisible()
  const downloaded = page.waitForEvent('download', { timeout: 8000 })
  await button(dialog, 'Download PDF').click()
  const file = await downloaded
  const path = info.outputPath('Invoice.pdf')
  await file.saveAs(path)
  const pdf = await PDFDocument.load(fs.readFileSync(path))
  expect(pdf.getPageCount()).toBe(1)
  expect(pdf.getPage(0).node.Annots().size()).toBe(1)
  await button(dialog, 'Close').click()
  await expect(page.getByText('Saved locally')).toBeVisible()
  await page.reload()
  await expect(page.getByPlaceholder('Your business name')).toHaveValue('Cedar & Co.')
  await button(page, 'My invoices').click()
  await expect(page.locator('.record')).toHaveCount(1)
  await button(page, 'Duplicate invoice').click()
  await expect(page.getByLabel('Invoice number')).toHaveValue('INV-002')
  await expect(page.getByPlaceholder('Item name or SKU')).toHaveValue('Product photography')
})
test('private columns, read-only sharing and no tax', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await populate(page)
  await page.getByLabel('Tax type').selectOption('None')
  await button(page, 'Edit columns').click()
  await button(page, 'Add column').click()
  await page.getByPlaceholder('Column name').fill('Internal')
  await page.getByLabel('Visibility', { exact: true }).selectOption('Private')
  await button(page, 'Done').click()
  await page.getByLabel('Internal (private)').fill('Private comment')
  await button(page, 'Share').click()
  await button(page, 'Copy invoice link').click()
  await expect(page.getByText('Invoice link copied.')).toBeVisible()
  const url = await page.evaluate(() => navigator.clipboard.readText())
  const viewer = await context.newPage()
  await viewer.goto(url)
  await expect(viewer.locator('.paper')).toContainText('River Studio')
  await expect(viewer.locator('.paper')).not.toContainText('Private comment')
  await expect(viewer.locator('.grand')).toContainText('₹4,500.00')
})
test('mobile, validation, multiple pages and attachments', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./')
  await button(page, 'Download PDF').click()
  await expect(page.getByRole('alert')).toContainText('business names')
  await populate(page)
  await button(page, 'Classic').click()
  await button(page, 'Blue').click()
  for (let i = 0; i < 22; i++) await button(page, 'Duplicate item').last().click()
  await button(page, 'Attachments').click()
  await page.getByLabel('Attach files').setInputFiles({
    name: 'terms.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Payment in 15 days'),
  })
  await expect(page.getByText('terms.txt')).toHaveCount(2)
  const download = page.waitForEvent('download', { timeout: 12000 })
  await button(page, 'Download PDF').click()
  const file = await download
  const path = info.outputPath('long.pdf')
  await file.saveAs(path)
  const pdf = await PDFDocument.load(fs.readFileSync(path))
  expect(pdf.getPageCount()).toBeGreaterThan(1)
})
test('advanced tax, shipping, custom formula, logo, signature and saved formats', async ({
  page,
}, info) => {
  await populate(page)
  await button(page, 'Configure tax').click()
  await page.getByLabel('GST type').selectOption('IGST')
  await page.getByLabel('Cess (%)').fill('2')
  await button(page, 'Done').click()
  await button(page, 'Edit columns').click()
  await page.getByLabel('Base amount formula').fill('qty * rate + 100')
  await button(page, 'Done').click()
  await button(page, 'Shipping & transport').click()
  await page.getByRole('switch', { name: 'Include shipping details' }).click()
  await page.getByRole('switch', { name: 'Same as billing address' }).first().click()
  await page.getByLabel('Vehicle number').fill('Sample vehicle')
  await button(page, 'Signature').click()
  await button(page, 'Draw signature').click()
  const area = await page.locator('canvas').boundingBox()
  await page.mouse.move(area.x + 8, area.y + 8)
  await page.mouse.down()
  await page.mouse.move(area.x + 30, area.y + 30)
  await page.mouse.up()
  await button(page, 'Use signature').click()
  await page.getByLabel('Add logo').setInputFiles({
    name: 'logo.png',
    mimeType: 'image/png',
    buffer: await page.locator('.brand img').screenshot(),
  })
  await expect(page.getByAltText('Add logo')).toBeVisible()
  await button(page, 'More design options').click()
  page.once('dialog', (dialog) => dialog.accept('My format'))
  await button(page, 'Save current format').click()
  await button(page, 'More design options').click()
  await expect(button(page, 'Apply My format')).toBeVisible()
  await button(page, 'Done').click()
  await button(page, 'Preview').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('.grand')).toContainText('₹5,520.00')
  await expect(dialog.locator('.paper')).toContainText('Sample vehicle')
  await expect(dialog.locator('.paper')).toContainText('IGST')
  await expect(dialog.locator('.sign img')).toBeVisible()
  await page.pdf({ path: info.outputPath('printed.pdf'), preferCSSPageSize: true })
})
test.describe('Event design', () => {
  test.use({ deviceScaleFactor: 2 })
  test('Event template creates a single A4 invoice with a QR code and numbered rows', async ({
    page,
  }, info) => {
    await page.goto('./')
    await expect(page.getByText('Saved locally')).toBeVisible()
    await button(page, 'Event').click()
    await expect(page.getByLabel('Tax type')).toHaveValue('None')
    await page.getByLabel('Invoice number').fill('103')
    await page.getByLabel('Invoice date').fill('2026-05-06')
    await page.getByLabel('Due date', { exact: true }).fill('2026-05-07')
    await page.getByLabel('Event', { exact: true }).fill('Summer Showcase')
    await page.getByPlaceholder('Your business name').fill('Billfolio Studio')
    await page.getByPlaceholder('Your phone').fill('+91 00000-00001')
    await page.getByPlaceholder('Client’s business name').fill('River Events')
    await page.getByLabel('Billed to address').fill('Hyderabad')
    await page.getByPlaceholder('Client phone').fill('+91 00000-00002')
    await page
      .getByLabel('Add logo')
      .setInputFiles({
        name: 'logo.png',
        mimeType: 'image/png',
        buffer: await page.locator('.brand').screenshot(),
      })
    await page.getByRole('switch', { name: 'Show UPI & bank details' }).click()
    await page.getByLabel('UPI ID for QR code').fill('sample@example')
    const rows = [
      ['Set of 4 illustrated prints', 9, 260],
      ['Engraved tumblers', 9, 1000],
      ['Pack of 6 stickers', 9, 50],
      ['Set of 2 phone grips', 10, 130],
      ['Greeting card, A5, glossy', 12, 23],
    ]
    for (const [index, [name, qty, rate]] of rows.entries()) {
      if (index) await button(page, 'Add item').click()
      await page.getByPlaceholder('Item name or SKU').nth(index).fill(name)
      await page.getByLabel('Qty', { exact: true }).nth(index).fill(String(qty))
      await page.getByLabel('Rate', { exact: true }).nth(index).fill(String(rate))
    }
    await button(page, 'Preview').click()
    const dialog = page.getByRole('dialog')
    const paper = dialog.locator('.paper.Event')
    await expect(paper.locator('thead th')).toHaveText(['', 'Item', 'Quantity', 'Rate', 'Amount'])
    await expect(paper.locator('tbody .serial')).toHaveText(['1.', '2.', '3.', '4.', '5.'])
    await expect(paper.locator('.grand')).toContainText('₹13,366.00')
    await expect(paper.locator('.words')).toContainText(
      'THIRTEEN THOUSAND THREE HUNDRED SIXTY SIX RUPEES ONLY',
    )
    await expect(paper.locator('.event-meta')).toContainText('May 06, 2026')
    await expect(paper.locator('.event-meta')).toContainText('Summer Showcase')
    await expect(paper.locator('.event-upi img')).toBeVisible()
    await expect(paper.locator('.electronic')).toBeVisible()
    await expect(paper.locator('.totals')).not.toContainText('Subtotal')
    await page.pdf({ path: info.outputPath('print.pdf'), preferCSSPageSize: true })
    const downloaded = page.waitForEvent('download', { timeout: 12000 })
    await button(dialog, 'Download PDF').click()
    await (await downloaded).saveAs(info.outputPath('Event.pdf'))
    for (const name of ['print.pdf', 'Event.pdf']) {
      const pdf = await PDFDocument.load(fs.readFileSync(info.outputPath(name)))
      expect(pdf.getPageCount()).toBe(1)
      expect(pdf.getPage(0).getHeight()).toBeCloseTo(842, 0)
    }
    await button(dialog, 'Close').click()
    await page.reload()
    await expect(page.getByLabel('Event', { exact: true })).toHaveValue('Summer Showcase')
    await page.setViewportSize({ width: 390, height: 844 })
    await button(page, 'Preview').click()
    await expect(paper.locator('.grand')).toContainText('₹13,366.00')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  })

  test('changing to Event preserves existing tax and custom fields', async ({ page }) => {
    await populate(page)
    await button(page, 'Add custom field').first().click()
    await page.getByPlaceholder('Field name').fill('Event')
    await page.getByPlaceholder('Value', { exact: true }).fill('Community Fest')
    await button(page, 'Event').click()
    await expect(page.getByLabel('Event', { exact: true })).toHaveValue('Community Fest')
    await expect(page.getByLabel('Tax type')).toHaveValue('GST')
    await button(page, 'Preview').click()
    const paper = page.getByRole('dialog').locator('.paper')
    await expect(paper.locator('.grand')).toContainText('₹5,310.00')
    await expect(paper.locator('.event-meta')).toContainText('Community Fest')
    await button(page, 'Close').click()
    await button(page, 'Use no tax').click()
    await button(page, 'Preview').click()
    await expect(paper.locator('.grand')).toContainText('₹4,500.00')
  })
})

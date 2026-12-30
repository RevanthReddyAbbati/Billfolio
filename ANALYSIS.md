# Billfolio invoice generator review

## Reference and scope

The [supplied Google link](https://share.google/jkIOsxqTNw8gOqJFT) opened the [Refrens India invoice generator](https://www.refrens.com/free-online-invoice-generator). The public page starts with an example invoice and loads a working editor after **Create Your First Invoice**. It separates invoice entry from optional design and sharing. Its other sections describe business use cases, international billing, templates, payments, connected accounting services and related products.

I inspected the public editor, including tax configuration, column settings, discounts and transport options. I used the published descriptions for downstream capabilities. I did not submit a business record, sign into Refrens, or test its private account services. This review covers the public invoice workflow. It does not establish parity with every account-only feature.

Billfolio opens directly on a blank invoice. The main panel follows document order. A separate panel holds design and tax settings. On small screens these settings follow the form. Preview and PDF export are available from the top. The site uses independent layouts and branding.

## Feature comparison

| Area | Refrens capability | Billfolio implementation |
| --- | --- | --- |
| Document | Title, number, dates, logo, extra fields | Editable title with invoice, tax invoice, bill of supply, cash memo, proforma and bill presets. Automatic numbering, date picker, optional due date, image and custom fields. |
| Parties | Seller and client details | Business names, email, phone, GSTIN, PAN, postal and country details, additional fields and a searchable local client directory with CSV export. |
| Logistics | Shipping and transport | From and to addresses, billing address reuse, transporter, mode, distance, document date and number, vehicle and e-way bill reference. No government lookup. |
| Items | Products, services, SKU, HSN/SAC, quantity, price, images | Add, duplicate, move and remove rows. Add descriptions, images, units and per-item discounts. Saved names suggest prior lines. |
| Columns | Renaming, formulas, private and hidden data | Change labels and visibility. Add text, numeric and formula columns. Arithmetic accepts parentheses, qty, rate, tax and earlier numeric columns. Private values stay out of the customer document. |
| GST | Split or integrated tax, place of supply, reverse charge, cess | State-based selection with manual override, inclusive and exclusive prices, configurable rates, export declarations and LUT reference. Missing domestic states default to split GST. Verify the choice before issuing. |
| Other taxes and currencies | No tax, VAT, PPN, SST, HST and custom rates. International billing | Tax selector and more than 150 currencies in tested Chromium. Manual INR exchange rate. No automatic FX feed. |
| Adjustments | Discounts, fees, quantity summary, total in words | Fixed or percentage line and document discounts, signed charges, quantity, rounding and editable total words. |
| Presentation | Design, branding, template reuse | Four designs including the Event invoice, preset and custom colors, logo, letterhead, footer, saved formats, editable labels and image or drawn signature. |
| Supporting content | Terms, notes, attachments, contact details | Dedicated sections plus additional information. PDF attachments up to 8 MB each, subject to storage and reader support. |
| Delivery | PDF, print, email, WhatsApp, share links | Local A4 PDF export with configurable filenames, embedded attachments and payment links. Browser print for selectable text. Device share where available. Email and WhatsApp prepare messages. Users send them. Small documents support read-only link snapshots. Large documents require sharing the PDF. |
| Collection | Bank, UPI, online payments, advance and partial payments | Bank details, UPI QR for outstanding INR amounts, external HTTPS payment link, manual payment log and outstanding balance. No payment processing or reconciliation. |
| History and reminders | Invoice records, tracking, recurrence, automatic follow-ups | Searchable local history, status filters, currency totals, CSV export, duplicate drafts and calendar reminder download. Due recurring drafts appear on reopening the app. No background messaging, read receipts, cross-device sync or recipient tracking. |
| E-invoicing | Official IRN and signed QR | Accepts an existing IRN and official QR image. A UPI payment QR is separate. Government registration and validation require authorized services. |

Accounts, accounting, inventory, quotations, expense tracking, bank reconciliation, tax filing, CRM, native apps and marketing pages fall outside the requested invoice generator.

## Calculation and QA notes

- Decimal calculations round currency amounts to the currency's minor units. The document discount is prorated over discounted lines. GST and cess use the adjusted base. Additional charge and deduction rows are post-tax. Enter a taxable fee as a line item.
- A ₹4,500 subtotal with 10% discount and 18% GST produces ₹4,050 taxable value, ₹364.50 CGST, ₹364.50 SGST and ₹4,779 total.
- With inclusive pricing, ₹236 at 18% includes ₹36 of tax. The reverse charge setting excludes applicable tax from the amount payable to the seller.
- Automated tests cover arithmetic, invalid inputs, mixed rates, split rounding, monthly recurrence, local persistence, client migration, invoice sequencing, filename settings, privacy of hidden information, PDF generation, attachments, branding and a custom calculation. Desktop and mobile viewport checks include 320, 390, 768, 941, 1024, 1280 and 1440 pixels.
- The direct PDF renders the document as page images, with a separate clickable payment annotation when present. Browser print retains selectable text. Very long free-text blocks may span pages. Verify each invoice against local tax and recordkeeping requirements.
- Tests use Chromium with synthetic data. Live payments, outbound messages, government approvals, mobile share sheets, Safari and Firefox were not exercised.

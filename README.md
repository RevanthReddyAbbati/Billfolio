# Billfolio

A responsive browser-based invoice and bill generator built with React and Vite. It opens directly in the editor. No account, database server or API key is needed.

## Run and test

Use Node.js 24 and npm. Run `npm ci` then `npm run dev`. Run `npm test` for calculation and scheduling tests. Run `npm run e2e` for Chromium tests against a production build served at `/billfolio/`. Set `CHROME_BIN` if Chromium is installed somewhere other than `/usr/bin/chromium`.

## Publish

Run `npm run build` and publish the contents of `dist/` at the root of the `gh-pages` branch. GitHub Pages should serve that branch from `/ (root)`. Relative asset URLs work under the repository path. Leave the source on `main`. No credentials or private invoices belong in either branch.

## Working with invoices

1. Enter the invoice number, dates, issuer, client and line items. Expand **Add more details** for tax identifiers and addresses.
2. Choose a tax type and currency. Use **Configure tax** for place of supply, inclusive prices, reverse charge and cess. Review the selected tax treatment.
3. Choose a template and color. Use **Additional details** for terms, signature, payment details or shipping. **Preview** displays the customer copy.
4. Download the PDF to include attachments, or use **Print** for selectable text. Share through a compatible device or prepare an email or WhatsApp message.
5. **My invoices** lists drafts and issued invoices on this device. **New invoice** carries forward the issuer and design. Duplicate an invoice to reuse its items.

See [the feature analysis](ANALYSIS.md) for implementation details, limitations and verification.

## Clients and shortcuts

Open **Clients** to add, edit or search saved contacts. Choose **Create invoice** on a client card, or **Billed to → Select client** on an existing draft. The first time the directory opens, Billfolio imports the latest client details per business name from this browser's invoices.

Use **Save client** in the editor to save a new client immediately. Previewing, exporting or moving away from the editor within the app also saves a new name. Use **Update client** to apply changed details to a saved contact. Editing or deleting a contact leaves the details on previous invoices intact.

Press **Ctrl+K** or **⌘K** to find clients, invoices or actions. Use **Export CSV** in **Clients** or **My invoices** to export the filtered records. The theme toggle changes the app appearance while keeping invoices white.

## Numbering and PDF settings

After generating a PDF, **New invoice** advances the last numeric part of its number. For example, `128` becomes `129` and `INV-009` becomes `INV-010`. Billfolio skips numbers already used in saved invoices and drafts. Downloading an earlier issued invoice again keeps the current sequence. Review the number before issuing, especially when working across devices or browser tabs.

Open the gear icon or **Download PDF → PDF settings** to change the filename pattern, word separator and capitalization. Enable the prompt to review each filename. The default pattern is `invoice-{invoice_number}-{billed_from_name}-{billed_to_name}.pdf`. A seller named Luna’Ink billing Pixel Esports for invoice 128 gets `invoice-128-lunaink-pixel-esports.pdf`. The browser controls the download location.

## Event invoice

Choose **Invoice design → Event** to use the purple template with numbered rows, two billing panels and a total in words. A fresh blank invoice starts with no tax when you select Event. Existing line items keep their tax settings. Choose **Use no tax** only if appropriate.

Enter the event name below the dates. Add your own logo and phone numbers. For an outstanding INR invoice, enable **Show UPI & bank details** and enter your UPI ID. The payment QR uses the remaining balance. Edit the UPI note to reflect the applicable bank limits. An electronic document notice appears when no signature or custom footer is provided.

## Data handling

Invoices, clients, uploads, bank details and signatures stay in this browser's IndexedDB. The last issued number, filename preferences, theme, active document selection and saved formats use local storage. Anyone using the same browser profile and other sites under the same web origin may be able to access this data. Use a dedicated origin for sensitive billing data. Keep separate copies of important documents. Clearing browser data or changing the hosting origin will make previous records inaccessible from the app.

A shared link contains the visible invoice in a compressed URL fragment. It is readable by anyone with the link, can be modified and cannot be revoked. For confidential invoices, use a PDF through a trusted channel. Only use trusted payment links and verify account details independently.

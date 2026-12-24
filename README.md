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

## Event invoice

Choose **Invoice design → Event** to use the purple template with numbered rows, two billing panels and a total in words. A fresh blank invoice starts with no tax when you select Event. Existing line items keep their tax settings. Choose **Use no tax** only if appropriate.

Enter the event name below the dates. Add your own logo and phone numbers. For an outstanding INR invoice, enable **Show UPI & bank details** and enter your UPI ID. The payment QR uses the remaining balance. Edit the UPI note to reflect the applicable bank limits. An electronic document notice appears when no signature or custom footer is provided.

## Data handling

Drafts, uploads, bank details and signatures stay in this browser's IndexedDB. Active document selection and saved formats use local storage. Anyone using the same browser profile and other sites under the same web origin may be able to access this data. Use a dedicated origin for sensitive billing data. Keep separate copies of important documents. Clearing browser data or changing the hosting origin will make previous records inaccessible from the app.

A shared link contains the visible invoice in a compressed URL fragment. It is readable by anyone with the link, can be modified and cannot be revoked. For confidential invoices, use a PDF through a trusted channel. Only use trusted payment links and verify account details independently.

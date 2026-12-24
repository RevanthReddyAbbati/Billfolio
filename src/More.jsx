import React, { useState } from 'react'
import {
  Plus,
  PenLine,
  Truck,
  Paperclip,
  Landmark,
  Text,
  Notebook,
  Signature as Sign,
  Phone,
  Info,
  X,
  Building2,
  UserRound,
  ChevronDown,
  ChevronUp,
  Download,
  Trash2,
} from 'lucide-react'
import {
  IconButton,
  Button,
  Field,
  Select,
  Toggle,
  UploadBox,
  Area,
  DateInput,
  Party,
  bindings,
  Signature,
} from './Controls'
import { gstMode, day, uid, money } from './model'
import { readFile, download, bytes } from './storage'
export const taxTypes = [
  ['GST', 'GST (India)'],
  ['None', 'No tax'],
  'VAT',
  'PPN',
  'SST',
  'HST',
  'Tax',
  'Custom',
]
export const setTax = (set, d, taxMode) =>
  set({
    taxMode,
    labels: {
      ...d.labels,
      tax: taxMode === 'None' ? 'Tax' : taxMode === 'Custom' ? d.customTax || 'Tax' : taxMode,
    },
  })
export function Tax({ d, set }) {
  const bind = bindings(d, set)
  return (
    <>
      <Select
        label="Tax type"
        value={d.taxMode}
        options={taxTypes}
        onChange={(v) => setTax(set, d, v)}
      />
      {d.taxMode === 'Custom' && (
        <Field
          label="Tax name"
          value={d.customTax}
          onChange={(customTax) => set({ customTax, labels: { ...d.labels, tax: customTax } })}
        />
      )}
      {d.taxMode !== 'None' && (
        <>
          <Field label="Default tax rate (%)" type="number" min="0" {...bind('taxRate')} />
          <Button
            className="link"
            onClick={() => set({ items: d.items.map((i) => ({ ...i, tax: d.taxRate })) })}
          >
            Apply rate to all items
          </Button>
          {d.taxMode === 'GST' && (
            <>
              <Field
                label="Place of supply"
                list="states"
                placeholder={d.to.state || 'Client state'}
                {...bind('place')}
              />
              <Select label="GST type" options={['Auto', 'CGST + SGST', 'IGST']} {...bind('gst')} />
              {d.gst === 'Auto' && (
                <p>
                  Using {gstMode(d)}. Enter your state and the place of supply for automatic
                  selection. Missing states default to split GST for domestic sales.
                </p>
              )}
              <Field label="Cess (%)" type="number" min="0" {...bind('cess')} />
              <Toggle label="Reverse charge" {...bind('reverse')} />
              <Select
                label="Export declaration"
                options={[
                  ['', 'Domestic supply'],
                  'Supply meant for export on payment of integrated tax',
                  'Supply meant for export under bond or Letter of Undertaking without payment of integrated tax',
                ]}
                value={d.exportType}
                onChange={(exportType) =>
                  set({
                    exportType,
                    ...(exportType
                      ? { place: 'Outside India', gst: 'IGST' }
                      : { place: '', gst: 'Auto' }),
                    ...(exportType.includes('without')
                      ? { items: d.items.map((i) => ({ ...i, tax: 0 })), taxRate: 0, cess: 0 }
                      : {}),
                  })
                }
              />
              {d.exportType && <Field label="LUT / export reference" {...bind('lut')} />}
            </>
          )}
          <Toggle label="Rates include tax" {...bind('inclusive')} />
        </>
      )}
    </>
  )
}
const options = [
  ['shipping', 'Shipping & transport', Truck],
  ['payment', 'Payment details', Landmark],
  ['terms', 'Terms & conditions', Notebook],
  ['notes', 'Notes', Text],
  ['files', 'Attachments', Paperclip],
  ['signature', 'Signature', Sign],
  ['additional', 'Additional information', Info],
  ['contact', 'Contact details', Phone],
]
export function More({ d, set, notify, open }) {
  const bind = bindings(d, set)
  const [active, select] = useState('')
  const [draw, toggleDraw] = useState(false)
  return (
    <div className="more stack">
      <h3>Additional details</h3>
      <div className="moregrid">
        {options.map(([key, name, icon]) => {
          const toggle = () => select(active === key ? '' : key)
          return (
            <React.Fragment key={key}>
              <Button
                icon={icon}
                className={
                  (active === key ? 'expanded ' : '') +
                  ((key === 'files' ? d.files.length : d[key]) ? 'filled' : '')
                }
                onClick={toggle}
              >
                {name}
                <span className="spacer" />
                {active === key ? <ChevronUp /> : <ChevronDown />}
              </Button>
              {active === key && (
                <div className="expandedDetails stack">
                  {key === 'shipping' ? (
                    <>
                      <Toggle label="Include shipping details" {...bind('shipping')} />
                      {d.shipping && (
                        <>
                          <div className="pair">
                            {['shipFrom', 'shipTo'].map((k, j) => (
                              <Party
                                key={k}
                                label={d.labels[k]}
                                p={d[k]}
                                change={(patch) => set({ [k]: { ...d[k], ...patch } })}
                                client={j === 1}
                                icon={j ? UserRound : Building2}
                                shipping
                                same={bind(j ? 'sameTo' : 'sameFrom')}
                              />
                            ))}
                          </div>
                          <h3>Transport details</h3>
                          <div className="pair">
                            {[
                              'Transporter',
                              'Distance (km)',
                              'Mode of transport',
                              'Document number',
                              'Document date',
                              'Vehicle type',
                              'Vehicle number',
                              'E-way bill number',
                            ].map((k) => (
                              <Field
                                key={k}
                                label={k}
                                type={k === 'Document date' ? 'date' : 'text'}
                                value={d.transport[k]}
                                onChange={(v) => set({ transport: { ...d.transport, [k]: v } })}
                              />
                            ))}
                          </div>
                        </>
                      )}
                    </>
                  ) : key === 'payment' ? (
                    <>
                      <Toggle label="Show payment details" {...bind('payment')} />
                      {d.payment && (
                        <div className="pair">
                          {[
                            'Account holder',
                            'Bank name',
                            'Account number',
                            'IFSC',
                            'SWIFT / IBAN',
                            'UPI ID',
                            'url',
                            'Instructions',
                          ].map((k) => (
                            <Field
                              key={k}
                              label={k === 'url' ? 'Payment link (HTTPS)' : k}
                              value={d.bank[k]}
                              onChange={(v) => set({ bank: { ...d.bank, [k]: v } })}
                            />
                          ))}
                        </div>
                      )}
                      {d.bank['UPI ID'] && (
                        <p>UPI QR codes appear on INR invoices with a balance due.</p>
                      )}
                      <Button className="link" icon={Plus} onClick={() => open('Record payments')}>
                        Record a payment
                      </Button>
                    </>
                  ) : key === 'signature' ? (
                    <>
                      <UploadBox label="Upload signature" {...bind(key)} notify={notify} />
                      {!d.signature && (
                        <>
                          <Button icon={PenLine} className="link" onClick={() => toggleDraw(!draw)}>
                            Draw signature
                          </Button>
                          {draw && (
                            <Signature
                              onSave={(signature) => {
                                set({ signature })
                                toggleDraw(false)
                              }}
                            />
                          )}
                        </>
                      )}
                    </>
                  ) : key === 'files' ? (
                    <>
                      <label className="attachment">
                        <Paperclip />
                        Attach files
                        <input
                          aria-label="Attach files"
                          type="file"
                          multiple
                          onChange={async (e) => {
                            const files = Array.from(e.target.files)
                            e.target.value = ''
                            try {
                              set({
                                files: [
                                  ...d.files,
                                  ...(await Promise.all(files.map((f) => readFile(f)))),
                                ],
                              })
                            } catch (err) {
                              notify(err.message)
                            }
                          }}
                        />
                      </label>
                      <p>
                        Up to 8 MB each. Open the downloaded PDF in a reader with attachment support
                        to view files.
                      </p>
                      {d.files.map((f) => (
                        <div className="line" key={f.id}>
                          <Button
                            icon={Download}
                            className="link"
                            onClick={() =>
                              download(new Blob([bytes(f.data)], { type: f.type }), f.name)
                            }
                          >
                            {f.name}
                          </Button>
                          <IconButton
                            label="Remove attachment"
                            icon={X}
                            onClick={() => set({ files: d.files.filter((x) => x !== f) })}
                          />
                        </div>
                      ))}
                    </>
                  ) : (
                    <Area placeholder={name} {...bind(key)} />
                  )}
                </div>
              )}
            </React.Fragment>
          )
        })}
      </div>
    </div>
  )
}
export function Payments({ d, set, r }) {
  return (
    <>
      <h3>Balance {money(r.balance, d.currency)}</h3>
      {d.payments.map((p) => {
        const bind = bindings(p, (patch) =>
          set({ payments: d.payments.map((q) => (q === p ? { ...p, ...patch } : q)) }),
        )
        return (
          <div className="stack inset" key={p.id}>
            <div className="line">
              <Field label="Amount" min="0" type="number" {...bind('amount')} />
              <DateInput label="Paid on" {...bind('date')} />
              <IconButton
                icon={Trash2}
                label="Remove payment"
                onClick={() => set({ payments: d.payments.filter((q) => q !== p) })}
              />
            </div>
            <Field placeholder="Method or reference" {...bind('method')} />
          </div>
        )
      })}
      <Button
        icon={Plus}
        className="link"
        onClick={() =>
          set({
            payments: [...d.payments, { id: uid(), amount: Math.max(0, r.balance), date: day() }],
          })
        }
      >
        Add payment
      </Button>
    </>
  )
}

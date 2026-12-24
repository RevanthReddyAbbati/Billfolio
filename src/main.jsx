import { eventField, upiNote } from './event'
import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  CalendarClock,
  FolderClosed,
  CircleHelp,
  Plus,
  Download,
  ChevronDown,
  Eye,
  CloudCheck,
  PenLine,
  Building2,
  UserRound,
  Palette,
  SlidersHorizontal,
  Settings2,
  Printer,
  Share2,
  Mail,
  MessageCircle,
  Copy,
  Trash2,
  Check,
  X,
  ChevronRight,
  Wallet,
  FileText,
  Link,
  Save,
  Hash,
  CloudOff,
  LayoutTemplate,
  FilePenLine,
} from 'lucide-react'
import QRCode from 'qrcode'
import '@fontsource-variable/inter/index.css'
import '@fontsource-variable/manrope/index.css'
import './style.css'
import {
  dueDrafts,
  numbering,
  nextDate,
  invoice,
  uid,
  day,
  dateLabel,
  states,
  calculate,
  symbol,
  defaults,
  money,
  validate,
} from './model'
import { reminder, records, download, filename } from './storage'
import {
  Button,
  IconButton,
  Modal,
  Field,
  Select,
  Toggle,
  UploadBox,
  DateInput,
  bindings,
  CustomFields,
  Party,
  Design,
} from './Controls'
import { Items, Summary, Columns } from './Items'
import { More, Payments, Tax, taxTypes, setTax } from './More'
import { Document, Scaled, createPDF } from './Document'
import { shareURL, sharedInvoice } from './share'

const currencies = [
  ...new Set([
    'INR',
    'USD',
    'EUR',
    'GBP',
    'AED',
    'CAD',
    'AUD',
    'JPY',
    ...Intl.supportedValuesOf('currency'),
  ]),
].map((c) => [c, c + ' – ' + new Intl.DisplayNames('en', { type: 'currency' }).of(c)])
function getFormats() {
  try {
    return JSON.parse(localStorage.getItem('billfolio-formats') || '[]')
  } catch {
    return []
  }
}
function Brand() {
  return (
    <a className="brand" href="./">
      <img src="./mark.svg" alt="" />
      Billfolio
    </a>
  )
}
function useQR(d, r) {
  const [qr, update] = useState('')
  const handle = d.bank['UPI ID']
  const url =
    d.payment && handle && r.balance > 0 && d.currency === 'INR'
      ? 'upi://pay?' +
        new URLSearchParams({
          pa: handle,
          pn: d.from.name,
          am: r.balance.toFixed(2),
          cu: 'INR',
          tn: d.number,
        })
          .toString()
          .replaceAll('+', '%20')
      : ''
  useEffect(() => {
    let mounted = true
    update('')
    if (url)
      QRCode.toDataURL(url, { margin: 1, width: 280 })
        .then((data) => {
          if (mounted) update(data)
        })
        .catch(() => {})
    return () => (mounted = false)
  }, [url])
  return qr
}
function EventFields({ d, set }) {
  const current = d.fields.find(eventField)
  const others = d.fields.filter((f) => f !== current)
  function updateEvent(value) {
    const field = { id: current?.id || uid(), label: 'Event', value }
    set({ fields: [field, ...others] })
  }
  return (
    <div className="event-fields">
      <Field label="Event" placeholder="Event name" value={current?.value} onChange={updateEvent} />
      <CustomFields
        value={others}
        onChange={(fields) => set({ fields: current ? [current, ...fields] : fields })}
      />
    </div>
  )
}
function App() {
  const [d, replace] = useState(invoice),
    [history, load] = useState([]),
    [modal, open] = useState(''),
    [view, viewAs] = useState('editor'),
    [saved, status] = useState('Loading'),
    [notice, message] = useState(''),
    [menu, dropdown] = useState(false),
    [busy, working] = useState(false),
    [query, search] = useState(''),
    [invalid, flag] = useState(false)
  const timer = useRef(),
    current = useRef(),
    pop = useRef()
  function notify(msg) {
    message(msg)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => message(''), 4800)
  }
  const r = calculate(d),
    qr = useQR(d, r),
    bind = bindings(d, set),
    l = d.labels
  const close = () => open('')
  const error =
    validate(d, r) ||
    (history.some((x) => x.id !== d.id && x.number.trim() === d.number.trim())
      ? 'An invoice with this number already exists. Choose a unique number.'
      : '')
  useEffect(() => {
    records('getAll')
      .then(async (list) => {
        const drafts = dueDrafts(list)
        if (drafts.length) {
          await Promise.all(drafts.map((x) => records('put', x)))
          notify(drafts.length + ' recurring draft(s) created in My invoices.')
        }
        for (const parent of list.filter((x) => x.frequency)) {
          const dates = drafts.filter((x) => x.series === parent.id).map((x) => x.issued)
          if (dates.length) {
            parent.lastRepeat = dates.at(-1)
            await records('put', parent)
          }
        }
        const all = [...drafts, ...list].sort((a, b) => b.time - a.time)
        load(all)
        const active = all.find((a) => a.id === localStorage.getItem('billfolio-active')) || all[0]
        if (active) replace(active)
        status('Saved locally')
      })
      .catch(() => status('Storage unavailable'))
  }, [])
  useEffect(() => {
    function dismiss(e) {
      if (!pop.current?.contains(e.target) || e.key === 'Escape') dropdown(false)
    }
    window.addEventListener('pointerdown', dismiss)
    window.addEventListener('keydown', dismiss)
    return () => {
      window.removeEventListener('pointerdown', dismiss)
      window.removeEventListener('keydown', dismiss)
    }
  }, [])
  useEffect(() => {
    if (!d.time) return
    current.current = d
    load((h) => [d, ...h.filter((x) => x.id !== d.id)])
    status('Saving…')
    records('put', d)
      .then(() => {
        if (current.current === d) {
          localStorage.setItem('billfolio-active', d.id)
          status('Saved locally')
        }
      })
      .catch(() => status('Save failed'))
  }, [d])
  function set(patch) {
    replace((prev) => ({ ...prev, ...patch, time: Date.now() }))
  }
  function select(doc) {
    replace({ ...doc, time: Date.now() })
    flag(false)
    close()
    dropdown(false)
    viewAs('editor')
    window.scrollTo(0, 0)
  }
  function fresh(source) {
    const doc = invoice(numbering(history))
    if (source)
      select({
        ...source,
        id: doc.id,
        number: doc.number,
        issued: doc.issued,
        due: doc.due,
        frequency: '',
        next: '',
        lastRepeat: '',
        series: '',
        payments: [],
        status: 'Draft',
        irn: '',
        irnQR: '',
      })
    else
      select({
        ...doc,
        from: d.from,
        logo: d.logo,
        style: d.style,
        ...(d.style === 'Event'
          ? {
              taxMode: d.taxMode,
              taxRate: d.taxRate,
              items: [{ ...doc.items[0], tax: d.taxRate }],
              labels: { ...doc.labels, tax: d.labels.tax },
              customTax: d.customTax,
              upiNote: d.upiNote,
            }
          : {}),
        color: d.color,
        letterhead: d.letterhead,
        footer: d.footer,
        currency: d.currency,
        bank: d.bank,
        payment: d.payment,
      })
  }
  async function remove(doc) {
    if (!confirm('Delete ' + doc.number + ' from this browser?')) return
    try {
      await records('delete', doc.id)
      const left = history.filter((x) => x !== doc)
      load(left)
      if (doc.id === d.id) replace(left[0] || invoice())
    } catch {
      notify('Could not remove invoice.')
    }
  }
  async function output(action) {
    dropdown(false)
    if (error) {
      flag(true)
      close()
      viewAs('editor')
      window.scrollTo(0, 0)
      return
    }
    flag(false)
    if (action === 'share') {
      open('Share invoice')
      return
    }
    if (action === 'print') {
      window.print()
      return
    }
    working(true)
    try {
      const file = await createPDF(d)
      if (action === 'native' && navigator.canShare?.({ files: [file] }))
        await navigator.share({ files: [file], title: d.number })
      else {
        download(file, file.name)
        if (action === 'native') notify('PDF downloaded. Attach it to your message.')
      }
      if (d.status === 'Draft')
        replace((prev) =>
          prev.id === d.id ? { ...prev, status: 'Issued', time: Date.now() } : prev,
        )
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error(err)
        notify('PDF export failed. Use Print to save a PDF.')
      }
    } finally {
      working(false)
    }
  }
  function saveFormat() {
    const name = prompt('Name this format')
    if (!name?.trim()) return
    try {
      const keys = [
        'style',
        'color',
        'labels',
        'title',
        'currency',
        'visibility',
        'cols',
        'formula',
        'taxMode',
        'taxRate',
        'words',
        'quantity',
        'round',
        'terms',
        'notes',
        'contact',
        'units',
        'codes',
        'letterhead',
        'footer',
        'logo',
        'inclusive',
        'itemDiscount',
      ]
      const format = Object.fromEntries(keys.map((k) => [k, d[k] ?? '']))
      const formats = getFormats().filter((x) => x.name !== name)
      localStorage.setItem('billfolio-formats', JSON.stringify([...formats, { name, format }]))
      notify('Format saved on this device.')
      close()
    } catch {
      notify('Unable to save format. Try smaller images.')
    }
  }
  const actions = (
    <div className="actions">
      <Button icon={Eye} onClick={() => open('Preview')}>
        Preview
      </Button>
      <div className="split" ref={pop}>
        <Button icon={Download} disabled={busy} onClick={() => output('pdf')}>
          {busy ? 'Preparing…' : 'Download PDF'}
        </Button>
        <IconButton
          label="More actions"
          icon={ChevronDown}
          aria-expanded={menu}
          onClick={() => dropdown(!menu)}
        />
        {menu && (
          <div className="dropdown">
            <Button icon={Printer} onClick={() => output('print')}>
              Print invoice
            </Button>
            <Button icon={Share2} onClick={() => output('share')}>
              Share invoice
            </Button>
            <Button icon={Copy} onClick={() => fresh(d)}>
              Duplicate invoice
            </Button>
            <Button
              icon={Save}
              onClick={() => {
                dropdown(false)
                saveFormat()
              }}
            >
              Save as format
            </Button>
          </div>
        )}
      </div>
    </div>
  )
  const doc = <Document d={d} r={r} qr={qr} />
  const editor = view === 'editor'
  const showList = () => {
    search('')
    viewAs('history')
    window.scrollTo(0, 0)
  }
  return (
    <>
      <header>
        <div className="wrap top">
          <Brand />
          <nav>
            <Button
              icon={FilePenLine}
              className={editor ? 'active' : ''}
              onClick={() => viewAs('editor')}
            >
              Invoice generator
            </Button>
            <Button icon={FolderClosed} className={!editor ? 'active' : ''} onClick={showList}>
              My invoices
            </Button>
          </nav>
          <div className="topright">
            <Button
              className="help"
              icon={CircleHelp}
              aria-label="Help"
              onClick={() => open('Help')}
            >
              <span>Help</span>
            </Button>
            <span className="divider" />
            <Button icon={Plus} className="new" onClick={() => fresh()}>
              New invoice
            </Button>
          </div>
        </div>
      </header>
      <main className="wrap" inert={saved === 'Loading'}>
        {editor ? (
          <>
            <div className="toolbar">
              <div className="title">
                <h1>Invoice generator</h1>
                <span className="saved" title="Drafts are stored only in this browser">
                  {saved.includes('Save') && saved !== 'Save failed' ? (
                    <CloudCheck size={17} />
                  ) : saved.includes('…') || saved === 'Loading' ? null : (
                    <CloudOff size={17} />
                  )}
                  {saved}
                </span>
              </div>
              {actions}
            </div>
            {invalid && error && (
              <div role="alert" className="alert">
                {error}
                <IconButton icon={X} label="Dismiss" onClick={() => flag(false)} />
              </div>
            )}
            <div className="layout">
              <section className="card editor">
                <div className="section details">
                  <div className="between mast">
                    <UploadBox logo label="Add logo" {...bind('logo')} notify={notify} />
                    <button className="doctype" onClick={() => open('Edit invoice title')}>
                      {d.title || 'Invoice'}
                      <PenLine size={17} />
                    </button>
                  </div>
                  <div className="three">
                    <Field label={l.number} prefix={<Hash size={16} />} {...bind('number')} />
                    <DateInput
                      label={l.issued}
                      {...bind('issued')}
                      onChange={(issued) =>
                        set({
                          issued,
                          ...(issued && d.due && d.due < issued ? { due: day(15, issued) } : {}),
                        })
                      }
                    />
                    <DateInput label={l.due} {...bind('due')} />
                  </div>
                  {d.style === 'Event' ? (
                    <EventFields d={d} set={set} />
                  ) : (
                    <CustomFields {...bind('fields')} />
                  )}
                </div>
                <div className="section billing pair">
                  {['from', 'to'].map((k, j) => (
                    <Party
                      key={d.id + k}
                      label={l[k]}
                      icon={j ? UserRound : Building2}
                      client={j === 1}
                      showPhone={d.style === 'Event'}
                      p={d[k]}
                      change={(patch) => set({ [k]: { ...d[k], ...patch } })}
                      history={history.filter((x) => x.id !== d.id).map((x) => x[k])}
                    />
                  ))}
                </div>
                <div className="section">
                  <Items
                    d={d}
                    set={set}
                    open={open}
                    notify={notify}
                    r={r}
                    history={history.filter((x) => x.id !== d.id)}
                  />
                </div>
                <div className="section">
                  <Summary d={d} set={set} r={r} />
                </div>
                <div className="section">
                  <More d={d} set={set} notify={notify} open={open} />
                </div>
                <div className="section endActions">
                  <Button icon={Printer} onClick={() => output('print')}>
                    Print
                  </Button>
                  <Button icon={Share2} onClick={() => output('share')}>
                    Share
                  </Button>
                  <Button className="primary" icon={Eye} onClick={() => open('Preview')}>
                    Preview invoice
                  </Button>
                </div>
              </section>
              <aside>
                <section className="card side design">
                  <h2>
                    <Palette />
                    Invoice design
                  </h2>
                  <Design d={d} set={set} />
                  {d.style === 'Event' && (
                    <div className="event-settings stack">
                      {d.taxMode !== 'None' && (
                        <>
                          <p>
                            This invoice includes tax. Switch to a four-column bill if tax does not
                            apply.
                          </p>
                          <Button onClick={() => setTax(set, d, 'None')}>Use no tax</Button>
                        </>
                      )}
                      {d.currency === 'INR' && (
                        <>
                          <Toggle label="Show UPI & bank details" {...bind('payment')} />
                          {d.payment && (
                            <>
                              <Field
                                label="UPI ID for QR code"
                                value={d.bank['UPI ID']}
                                placeholder="name@bank"
                                onChange={(v) => set({ bank: { ...d.bank, 'UPI ID': v } })}
                              />
                              <Field
                                label="UPI note"
                                value={d.upiNote ?? upiNote}
                                onChange={(v) => set({ upiNote: v })}
                              />
                            </>
                          )}
                        </>
                      )}
                    </div>
                  )}
                  <Button
                    className="sidefoot"
                    icon={LayoutTemplate}
                    onClick={() => open('Customize design')}
                  >
                    More design options
                    <ChevronRight />
                  </Button>
                </section>
                <section className="card side settings">
                  <h2>
                    <SlidersHorizontal />
                    Invoice settings
                  </h2>
                  <Select
                    label="Currency"
                    options={currencies}
                    {...bind('currency')}
                    prefix={
                      d.currency === 'INR' ? (
                        <span className="flag">🇮🇳</span>
                      ) : (
                        <span>{symbol(d.currency)}</span>
                      )
                    }
                  />
                  {d.currency !== 'INR' && (
                    <Field
                      label="Exchange rate to INR"
                      type="number"
                      placeholder="Optional"
                      {...bind('exchange')}
                    />
                  )}
                  <Select
                    label="Tax type"
                    options={taxTypes}
                    value={d.taxMode}
                    onChange={(v) => setTax(set, d, v)}
                  />
                  <Button className="link" icon={Settings2} onClick={() => open('Tax settings')}>
                    Configure tax
                  </Button>
                  <div className="settingline">
                    <Toggle
                      label="Show due date"
                      value={!!d.due}
                      onChange={(v) => set({ due: v ? day(15, d.issued) : '' })}
                    />
                    <Toggle label="Show total in words" {...bind('words')} />
                  </div>
                </section>
                <section className="card side quick">
                  <Button icon={Wallet} onClick={() => open('Record payments')}>
                    Record payments
                    <ChevronRight />
                  </Button>
                  <Button icon={CalendarClock} onClick={() => open('Schedule & reminders')}>
                    Schedule & reminders
                    <ChevronRight />
                  </Button>
                  <Button icon={PenLine} onClick={() => open('Customize labels')}>
                    Customize labels
                    <ChevronRight />
                  </Button>
                  <Button icon={FileText} onClick={() => open('E-invoice details')}>
                    E-invoice details
                    <ChevronRight />
                  </Button>
                </section>
              </aside>
            </div>
          </>
        ) : (
          <>
            <div className="toolbar">
              <h1>My invoices</h1>
              <Field placeholder="Search invoices" value={query} onChange={search} />
            </div>
            <div className="card history">
              <p>
                Saved in this browser only. Download important invoices before clearing site data.
              </p>
              {history.length === 0 && (
                <Button icon={Plus} onClick={() => fresh()}>
                  Create your first invoice
                </Button>
              )}
              {history
                .filter((x) =>
                  (x.number + ' ' + x.to.name).toLowerCase().includes(query.toLowerCase()),
                )
                .map((x) => {
                  const a = calculate(x)
                  return (
                    <div className="record" key={x.id}>
                      <button onClick={() => select(x)}>
                        <b>{x.number || 'Untitled'}</b>
                        <span>{x.to.name || 'No client'}</span>
                        <span>{dateLabel(x.issued)}</span>
                        <b>{money(a.total, x.currency)}</b>
                        <span>
                          {a.paid && a.balance <= 0
                            ? 'Paid'
                            : a.paid
                              ? 'Part paid'
                              : x.status === 'Issued' && x.due && x.due < day()
                                ? 'Overdue'
                                : x.status}
                        </span>
                      </button>
                      <IconButton label="Duplicate invoice" icon={Copy} onClick={() => fresh(x)} />
                      <IconButton label="Delete invoice" icon={Trash2} onClick={() => remove(x)} />
                    </div>
                  )
                })}
            </div>
          </>
        )}
        <datalist id="states">
          {states.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </datalist>
      </main>
      <div className="output" inert aria-hidden>
        {doc}
      </div>
      {modal && (
        <Modal title={modal} wide={modal === 'Preview'} close={close}>
          {modal === 'Preview' ? (
            <>
              <div className="preview">
                <Scaled>{doc}</Scaled>
              </div>
              <div className="modalfoot">
                <Button icon={Printer} onClick={() => output('print')}>
                  Print
                </Button>
                <Button icon={Share2} onClick={() => output('share')}>
                  Share
                </Button>
                <Button
                  className="primary"
                  disabled={busy}
                  icon={Download}
                  onClick={() => output('pdf')}
                >
                  {busy ? 'Preparing…' : 'Download PDF'}
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="modalbody stack">
                {modal === 'Edit invoice title' && (
                  <>
                    <Field label="Invoice title" autoFocus {...bind('title')} />
                    <div className="line wrapline">
                      {[
                        'Invoice',
                        'Tax Invoice',
                        'Bill of Supply',
                        'Cash Memo',
                        'Proforma Invoice',
                        'Bill',
                      ].map((title) => (
                        <Button key={title} onClick={() => set({ title })}>
                          {title}
                        </Button>
                      ))}
                    </div>
                  </>
                )}
                {modal === 'Tax settings' && <Tax d={d} set={set} />}
                {modal === 'Columns & formulas' && <Columns d={d} set={set} />}
                {modal === 'Record payments' && <Payments d={d} set={set} r={r} />}
                {modal === 'Schedule & reminders' && (
                  <>
                    <h3>Recurring drafts</h3>
                    <p>
                      When you reopen Billfolio, due invoices are copied into My invoices as new
                      drafts, up to 24 at a time. Keep this original invoice to keep the schedule.
                      Review and send each draft yourself.
                    </p>
                    <Select
                      label="Repeat"
                      options={[['', 'Never'], 'Weekly', 'Monthly', 'Quarterly', 'Yearly']}
                      value={d.frequency}
                      onChange={(frequency) =>
                        set({
                          frequency,
                          lastRepeat: '',
                          next: frequency ? nextDate(d.issued || day(), frequency) : '',
                        })
                      }
                    />
                    {d.frequency && (
                      <DateInput
                        label="First repeat date"
                        value={d.next}
                        onChange={(next) => set({ next, lastRepeat: '' })}
                      />
                    )}
                    <h3>Payment reminder</h3>
                    <p>
                      Import the event into your calendar to remind yourself to follow up on the due
                      date.
                    </p>
                    {d.due ? (
                      <Button icon={CalendarClock} onClick={() => reminder(d)}>
                        Download calendar reminder
                      </Button>
                    ) : (
                      <DateInput label="Due date" {...bind('due')} />
                    )}
                  </>
                )}
                {modal === 'E-invoice details' && (
                  <>
                    <p>
                      Add an existing official IRN and signed QR image from your invoice
                      registration portal. Billfolio does not register invoices or issue IRNs.
                    </p>
                    <Field label="Invoice reference number" {...bind('irn')} />
                    <UploadBox label="Upload official QR" {...bind('irnQR')} notify={notify} />
                  </>
                )}
                {modal === 'Customize labels' && (
                  <div className="pair">
                    {Object.entries(defaults).map(([k, name]) => (
                      <Field
                        key={k}
                        label={name}
                        value={l[k]}
                        onChange={(v) => set({ labels: { ...l, [k]: v } })}
                      />
                    ))}
                  </div>
                )}
                {modal === 'Customize design' && (
                  <>
                    <UploadBox label="Upload letterhead" {...bind('letterhead')} notify={notify} />
                    <UploadBox label="Upload footer" {...bind('footer')} notify={notify} />
                    <Button icon={PenLine} onClick={() => open('Customize labels')}>
                      Customize labels
                    </Button>
                    <Button icon={Save} onClick={saveFormat}>
                      Save current format
                    </Button>
                    {getFormats().map((f) => (
                      <Button
                        key={f.name}
                        onClick={() => {
                          set(f.format)
                          close()
                        }}
                      >
                        Apply {f.name}
                      </Button>
                    ))}
                  </>
                )}
                {modal === 'Help' && (
                  <>
                    <h3>Creating your invoice</h3>
                    <p>
                      Enter both business names and add an item with a quantity and rate. Select Add
                      more details for GSTIN, PAN, phone and address fields. Choose No tax for a
                      non-GST bill.
                    </p>
                    <h3>Design and share</h3>
                    <p>
                      Select a template and accent color. Open Preview to check the result, print,
                      share or download a PDF. Add bank or UPI details under Additional details.
                    </p>
                    <h3>Where are my invoices?</h3>
                    <p>
                      My invoices keeps drafts in this browser on this device. Clearing site data
                      removes them. Download important PDFs. Verify tax treatment before issuing a
                      bill.
                    </p>
                  </>
                )}
                {modal === 'Share invoice' && <Share d={d} r={r} output={output} notify={notify} />}
              </div>
              <div className="modalfoot">
                <Button className="primary" icon={Check} onClick={close}>
                  Done
                </Button>
              </div>
            </>
          )}
          {notice && (
            <div className="toast" role="status">
              {notice}
            </div>
          )}
        </Modal>
      )}
      {!modal && notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </>
  )
}
function Share({ d, r, output, notify }) {
  const url = shareURL(d)
  const text = encodeURIComponent(
    [
      d.title + ' ' + d.number + ' from ' + d.from.name,
      'Balance due ' + money(r.balance, d.currency) + (d.due ? ' by ' + dateLabel(d.due) : ''),
      url || 'Please see the attached PDF.',
    ].join('\n'),
  )
  return (
    <>
      <Button icon={Share2} onClick={() => output('native')}>
        Share PDF via device
      </Button>
      {url ? (
        <>
          <p>
            Anyone with this link can read a snapshot. It cannot be revoked. Share only with the
            intended recipient.
          </p>
          <Button
            icon={Link}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url)
                notify('Invoice link copied.')
              } catch {
                prompt('Copy link', url)
              }
            }}
          >
            Copy invoice link
          </Button>
        </>
      ) : (
        <p>
          Images or attachments are too large for a link. Download the PDF and attach it to the
          message yourself.
        </p>
      )}
      <a
        className="button"
        href={
          'mailto:' +
          encodeURIComponent(d.to.email || '') +
          '?subject=' +
          encodeURIComponent(d.title + ' ' + d.number) +
          '&body=' +
          text
        }
      >
        <Mail />
        Email
      </a>
      <a
        className="button"
        target="_blank"
        rel="noopener noreferrer"
        href={'https://wa.me/' + (d.to.phone || '').replace(/\D/g, '') + '?text=' + text}
      >
        <MessageCircle />
        WhatsApp
      </a>
      <Button icon={Download} onClick={() => output('pdf')}>
        Download PDF
      </Button>
    </>
  )
}
function Viewer() {
  const markup = sharedInvoice()
  return (
    <>
      <div className="viewer">
        <Brand />
        <Button className="primary" icon={Printer} onClick={() => window.print()}>
          Print / Save PDF
        </Button>
      </div>
      {markup ? (
        <div className="readable">
          <Scaled>
            <div dangerouslySetInnerHTML={{ __html: markup }} />
          </Scaled>
        </div>
      ) : (
        <p>This invoice link is incomplete.</p>
      )}
    </>
  )
}
const root = createRoot(document.getElementById('root'))
function render() {
  root.render(location.hash.startsWith('#view=') ? <Viewer key={location.hash} /> : <App />)
}
window.addEventListener('hashchange', render)
render()

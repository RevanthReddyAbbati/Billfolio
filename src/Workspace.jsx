import React, { useState } from 'react'
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  Download,
  FilePlus2,
  FileText,
  Mail,
  MapPin,
  PenLine,
  Phone,
  Plus,
  Search,
  Trash2,
  UsersRound,
  CalendarDays,
  UserPlus,
  FolderOpen,
} from 'lucide-react'
import {
  Button,
  IconButton,
  Modal,
  Field,
  Select,
  Toggle,
  CustomFields,
  bindings,
} from './Controls'
import { calculate, day, dateLabel, money } from './model'
import { pdfName, defaultFiles, patterns, fileError, tokens, safeName, saveCSV } from './files'
import { download } from './storage'

export function FileSettings({ d, settings, save, close }) {
  const [draft, update] = useState(settings)
  const bind = bindings(draft, (p) => update({ ...draft, ...p }))
  const error = fileError(draft.pattern)
  const preset = Object.values(patterns).includes(draft.pattern) ? draft.pattern : 'custom'
  return (
    <Modal title="PDF settings" close={close}>
      <div className="modalbody stack">
        <div className="file-preview">
          <FileText />
          <div>
            <small>Filename preview</small>
            <b>{error || pdfName(d, draft)}</b>
          </div>
        </div>
        <Select
          label="Naming format"
          options={[
            ...Object.entries(patterns).map(([k, v]) => [v, k]),
            ['custom', 'Custom pattern'],
          ]}
          value={preset}
          onChange={(v) => update({ ...draft, pattern: v === 'custom' ? '' : v })}
        />
        <Field label="Filename pattern" placeholder="Choose fields below" {...bind('pattern')} />
        <div className="chips">
          {tokens.map((k) => (
            <Button
              key={k}
              icon={Plus}
              onClick={() =>
                update({
                  ...draft,
                  pattern: draft.pattern + (draft.pattern ? '-' : '') + '{' + k + '}',
                })
              }
            >
              {k.replaceAll('_', ' ')}
            </Button>
          ))}
        </div>
        <Select
          label="Word separator"
          options={[
            ['-', 'Hyphen ( - )'],
            ['_', 'Underscore ( _ )'],
            [' ', 'Space'],
          ]}
          {...bind('separator')}
        />
        <Toggle label="Use lowercase" {...bind('lower')} />
        <Toggle label="Ask for a filename before each download" {...bind('ask')} />
        <p>
          The .pdf extension is automatic. Your browser controls the download folder. These
          preferences apply to future PDFs on this device.
        </p>
      </div>
      <div className="modalfoot">
        <Button onClick={() => update(defaultFiles)}>Reset defaults</Button>
        <Button icon={Check} className="primary" disabled={!!error} onClick={() => save(draft)}>
          Save settings
        </Button>
      </div>
    </Modal>
  )
}
export function SaveAs({ name, confirm, close }) {
  const [text, update] = useState(name.slice(0, -4))
  const finalName = safeName(text, '-', false) + '.pdf'
  const preview =
    text.trim() &&
    !/[\\/:*?"<>|\x00-\x1f]/.test(text) &&
    !/^\.+$/.test(text.trim()) &&
    !/^(con|aux|nul|prn|com\d|lpt\d)(\.|$)/i.test(text) &&
    new TextEncoder().encode(text).length < 220
      ? text.trim().replace(/\.pdf$/i, '') + '.pdf'
      : finalName
  return (
    <Modal title="Save PDF as" close={close}>
      <div className="modalbody stack">
        <Field
          label="Filename"
          suffix=".pdf"
          autoFocus
          value={text}
          onChange={update}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && text.trim()) confirm(preview)
          }}
        />
        <p className="filename">{preview}</p>
      </div>
      <div className="modalfoot">
        <Button onClick={close}>Cancel</Button>
        <Button
          className="primary"
          disabled={!text.trim()}
          onClick={() => confirm(preview)}
          icon={Download}
        >
          Save PDF
        </Button>
      </div>
    </Modal>
  )
}
const columns = {
  name: 'Business name',
  email: 'Email',
  phone: 'Phone',
  address: 'Address',
  city: 'City',
  state: 'State',
  postcode: 'Postal code',
  country: 'Country',
  gstin: 'GSTIN',
  pan: 'PAN',
}
export function ClientForm({ client, save, close }) {
  const [error, setError] = useState('')
  const [data, update] = useState(client || { name: '', country: 'India', fields: [] })
  const bind = bindings(data, (p) => update({ ...data, ...p }))
  return (
    <Modal title={client ? 'Edit client' : 'Add client'} close={close}>
      <div className="modalbody stack">
        <div className="client-inputs pair">
          {Object.entries(columns).map(([key, label]) => (
            <Field
              key={key}
              label={label}
              autoFocus={key === 'name'}
              list={key === 'state' ? 'states' : undefined}
              type={key === 'email' ? 'email' : 'text'}
              {...bind(key)}
            />
          ))}
        </div>
        <CustomFields {...bind('fields')} />
        {error && <p role="alert">{error}</p>}
        <p>Changes apply to future invoices. Previous invoices keep their original details.</p>
      </div>
      <div className="modalfoot">
        <Button onClick={close}>Cancel</Button>
        <Button
          disabled={!data.name.trim()}
          className="primary"
          icon={Check}
          onClick={() => save(data).catch((e) => setError(e.message))}
        >
          Save client
        </Button>
      </div>
    </Modal>
  )
}
export function sortedClients(clients, query) {
  return clients
    .filter((c) =>
      Object.keys(columns).some((k) => c[k]?.toLowerCase().includes(query.trim().toLowerCase())),
    )
    .sort((a, b) => a.name.localeCompare(b.name))
}
function Avatar({ name }) {
  return (
    <span className="avatar" style={{ '--hue': 215 + (name.charCodeAt(0) % 7) * 13 }}>
      {name
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0])
        .join('')
        .toUpperCase()}
    </span>
  )
}
export function ClientPicker({ clients, pick, close, add }) {
  const [query, search] = useState('')
  const matches = sortedClients(clients, query)
  return (
    <Modal title="Select client" close={close}>
      <div className="modalbody stack">
        <Field
          autoFocus
          prefix={<Search size={17} />}
          placeholder="Search clients"
          value={query}
          onChange={search}
        />
        {matches.length === 0 && (
          <p>
            {clients.length
              ? 'No clients match your search.'
              : 'Add a client here or enter details under Billed to. Generating an invoice also saves new clients.'}
          </p>
        )}
        {matches.map((c) => (
          <button key={c.id} className="client-option" onClick={() => pick(c)}>
            <Avatar name={c.name} />
            <span>
              <b>{c.name}</b>
              <small>{c.email || c.phone || c.city}</small>
            </span>
            <ChevronRight size={17} />
          </button>
        ))}
      </div>
      <div className="modalfoot">
        <Button icon={UserPlus} className="primary" onClick={add}>
          Add client
        </Button>
      </div>
    </Modal>
  )
}
export function Clients({ clients, edit, remove, start }) {
  const [query, search] = useState('')
  const matches = sortedClients(clients, query)
  const exportData = () =>
    saveCSV(
      [
        [...Object.values(columns), 'Custom fields'],
        ...matches.map((c) => [
          ...Object.keys(columns).map((k) => c[k]),
          c.fields.map((f) => f.label + ' = ' + (f.value || '')).join(' | '),
        ]),
      ],
      'clients',
      download,
    )
  return (
    <>
      <div className="toolbar">
        <div className="title">
          <h1>Clients</h1>
          <span className="badge">{clients.length}</span>
        </div>
        <div className="actions">
          {!!matches.length && (
            <Button icon={Download} onClick={exportData}>
              Export CSV
            </Button>
          )}
          <Button className="primary" icon={UserPlus} onClick={() => edit(null)}>
            Add client
          </Button>
        </div>
      </div>
      <div className="client-toolbar">
        <Field
          prefix={<Search size={16} />}
          placeholder="Search clients"
          value={query}
          onChange={search}
        />
        <p>Saved in this browser</p>
      </div>
      {!matches.length && (
        <div className="card empty">
          <UsersRound />
          <h2>{query ? 'No matching clients' : 'Your client directory'}</h2>
          <p>
            {query
              ? 'Try another name, phone or email.'
              : 'Add a client once and reuse their billing details on future invoices.'}
          </p>
          <Button
            icon={query ? Search : UserPlus}
            onClick={() => (query ? search('') : edit(null))}
          >
            {query ? 'Clear search' : 'Create first client'}
          </Button>
        </div>
      )}
      <div className="client-grid">
        {matches.map((c) => (
          <section key={c.id} className="card contact-card">
            <div className="line">
              <Avatar name={c.name} />
              <h3>{c.name}</h3>
              <span className="spacer" />
              <IconButton label="Edit client" icon={PenLine} onClick={() => edit(c)} />
              <IconButton label="Delete client" icon={Trash2} onClick={() => remove(c)} />
            </div>
            <div className="contact-info">
              {c.email && (
                <span>
                  <Mail />
                  {c.email}
                </span>
              )}
              {c.phone && (
                <span>
                  <Phone />
                  {c.phone}
                </span>
              )}
              {(c.address || c.city || c.country) && (
                <span>
                  <MapPin />
                  {[c.address, c.city, c.state, c.postcode, c.country].filter(Boolean).join(', ')}
                </span>
              )}
            </div>
            <Button className="link" icon={FilePlus2} onClick={() => start(c)}>
              Create invoice <ArrowUpRight />
            </Button>
          </section>
        ))}
      </div>
    </>
  )
}
function status(d, r) {
  if (r.paid && r.balance <= 0) return 'Paid'
  if (d.status === 'Issued' && d.due && d.due < day() && r.balance > 0) return 'Overdue'
  return r.paid ? 'Part paid' : d.status
}
export function History({ history, select, fresh, remove }) {
  const [query, search] = useState(''),
    [filter, setFilter] = useState('All'),
    [currency, change] = useState('')
  const currencies = Array.from(new Set(history.map((d) => d.currency)))
  const rows = history
    .filter(
      (d) =>
        (!currency || d.currency === currency) &&
        (d.number + ' ' + d.to.name + ' ' + d.from.name)
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .map((d) => {
      const r = calculate(d)
      return { d, r, state: status(d, r) }
    })
    .filter((x) => filter === 'All' || filter === x.state)
  const exportData = () =>
    saveCSV(
      [
        [
          'Invoice number',
          'Issued',
          'Due',
          'Billed by',
          'Billed to',
          'Currency',
          'Total',
          'Paid',
          'Balance',
          'Status',
        ],
        ...rows.map(({ d, r, state }) => [
          d.number,
          d.issued,
          d.due,
          d.from.name,
          d.to.name,
          d.currency,
          r.total,
          r.paid,
          r.balance,
          state,
        ]),
      ],
      'invoices',
      download,
    )
  const cur = currency || currencies[0] || 'INR'
  const total = (k) =>
    money(
      rows.filter((x) => x.state !== 'Draft').reduce((sum, x) => sum + x.r[k], 0),
      cur,
    )
  return (
    <>
      <div className="toolbar">
        <div className="title">
          <h1>My invoices</h1>
          <span className="badge">{rows.length}</span>
        </div>
        <div className="actions">
          {!!rows.length && (
            <Button icon={Download} onClick={exportData}>
              Export CSV
            </Button>
          )}
        </div>
      </div>
      {!!history.length && (currency || currencies.length === 1) && (
        <div className="three stats">
          {[
            ['Invoiced', 'total'],
            ['Collected', 'paid'],
            ['Outstanding', 'balance'],
          ].map(([label, k]) => (
            <div key={k} className="card">
              <small>
                {label} · {cur}
              </small>
              <h2>{total(k)}</h2>
            </div>
          ))}
        </div>
      )}
      <div className="card history">
        <div className="filters">
          <Field
            prefix={<Search size={16} />}
            placeholder="Search invoices"
            value={query}
            onChange={search}
          />
          <Select
            aria-label="Invoice status"
            options={['All', 'Draft', 'Issued', 'Part paid', 'Paid', 'Overdue']}
            value={filter}
            onChange={setFilter}
          />
          {currencies.length > 1 && (
            <Select
              aria-label="Filter currency"
              options={[['', 'All currencies'], ...currencies]}
              value={currency}
              onChange={change}
            />
          )}
        </div>
        {currencies.length > 1 && !currency && <p>Choose a currency to see totals.</p>}
        {!rows.length && (
          <div className="empty">
            <FolderOpen />
            <h3>{history.length ? 'No matching invoices' : 'Your invoices will appear here'}</h3>
            {!history.length && (
              <Button icon={Plus} onClick={() => fresh()}>
                Create your first invoice
              </Button>
            )}
          </div>
        )}
        {rows.map(({ d, r, state }) => (
          <div className="record" key={d.id}>
            <button onClick={() => select(d)}>
              <b>{d.number || 'Untitled'}</b>
              <span>{d.to.name || 'No client'}</span>
              <span>{dateLabel(d.issued)}</span>
              <b>{money(r.total, d.currency)}</b>
              <span className={'badge ' + state.replace(' ', '')}>{state}</span>
            </button>
            <IconButton label="Duplicate invoice" icon={Copy} onClick={() => fresh(d)} />
            <IconButton label="Delete invoice" icon={Trash2} onClick={() => remove(d)} />
          </div>
        ))}
      </div>
    </>
  )
}
export function Balance({ d, r, open }) {
  return (
    <section className="balance">
      <svg className="waves" viewBox="0 0 360 180" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="thread">
            <stop stopColor="#b8afff" stopOpacity="0" />
            <stop offset=".5" stopColor="#c4beff" stopOpacity=".5" />
            <stop offset=".78" stopColor="#bfe8ff" stopOpacity=".92" />
            <stop offset="1" stopColor="#efe5ff" stopOpacity=".52" />
          </linearGradient>
        </defs>
        {Array.from({ length: 52 }, (_, i) => (
          <path
            key={i}
            d={`M 30 ${120 + i * 2} C 140 ${170 - i * 1.8} 198 ${70 + i * 4} 270 ${73 + i * 1.8} S 358 ${-30 + i * 4.4} 420 ${4 + i * 2}`}
            stroke="url(#thread)"
            fill="none"
            strokeWidth=".8"
          />
        ))}
      </svg>
      <div className="between">
        <span>Balance due</span>
        <span className="unit">{d.currency}</span>
      </div>
      <strong className={String(r.balance).length > 10 ? 'long' : ''}>
        {money(r.balance, d.currency)}
      </strong>
      <div className="between">
        <span>
          <CalendarDays size={14} />
          {d.due ? 'Due ' + dateLabel(d.due) : 'No due date'}
        </span>
        <button onClick={() => open('Record payments')}>
          Record payment
          <ArrowUpRight size={14} />
        </button>
      </div>
    </section>
  )
}

export function QuickSearch({ close, history, clients, select, fresh, navigate, open }) {
  const [query, search] = useState('')
  const [index, highlight] = useState(0)
  const actions = [
    [FilePlus2, 'New invoice', '', () => fresh()],
    [UsersRound, 'Clients', '', () => navigate('clients')],
    [FolderOpen, 'My invoices', '', () => navigate('history')],
    [FileText, 'PDF settings', '', () => open('PDF settings')],
    [Search, 'Help', '', () => open('Help')],
  ]
  const choices = [
    ...actions.filter(([, name]) => name.toLowerCase().includes(query.toLowerCase())),
    ...history
      .filter((d) =>
        (d.number + ' ' + d.to.name).toLowerCase().includes(query.trim().toLowerCase()),
      )
      .slice(0, 8)
      .map((d) => [
        FileText,
        d.number + ' · ' + (d.to.name || 'Draft'),
        'Open invoice',
        () => select(d),
      ]),
    ...sortedClients(clients, query)
      .slice(0, 8)
      .map((c) => [UsersRound, c.name, 'New invoice', () => fresh(null, c)]),
  ]
  function run(i) {
    if (choices[i]) {
      close()
      choices[i][3]()
    }
  }
  function keydown(e) {
    if (e.key === 'Enter') {
      e.preventDefault()
      run(index)
    }
    if (!choices.length || !['ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    const next = (index + (e.key === 'ArrowUp' ? -1 : 1) + choices.length) % choices.length
    highlight(next)
    document.getElementById('match-' + next)?.scrollIntoView({ block: 'nearest' })
  }
  return (
    <Modal title="Quick search" close={close}>
      <div className="modalbody stack">
        <Field
          prefix={<Search size={17} />}
          placeholder="Find invoices, clients or actions"
          autoFocus
          value={query}
          onChange={(v) => {
            search(v)
            highlight(0)
          }}
          onKeyDown={keydown}
        />
        <div className="matches">
          {!choices.length && <p>No results found.</p>}
          {choices.map(([Icon, name, detail], i) => (
            <Button
              key={i}
              id={'match-' + i}
              className={i === index ? 'highlight' : ''}
              icon={Icon}
              onClick={() => run(i)}
            >
              {name}
              <small>{detail || <ChevronRight size={15} />}</small>
            </Button>
          ))}
        </div>
      </div>
    </Modal>
  )
}

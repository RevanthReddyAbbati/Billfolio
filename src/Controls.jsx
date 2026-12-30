import React, { useEffect, useRef, useState } from 'react'
import {
  X,
  CalendarDays,
  ContactRound,
  Save,
  ChevronDown,
  Plus,
  Upload,
  ImagePlus,
  Check,
  RotateCcw,
} from 'lucide-react'
import { dateLabel, uid, colors } from './model'
import { eventColor } from './event'
import { readFile } from './storage'
export function Button({ icon: Icon, children, className = '', ...attrs }) {
  return (
    <button type="button" className={className} {...attrs}>
      {Icon && <Icon size={17} />}
      {children}
    </button>
  )
}
export function IconButton({ label, ...attrs }) {
  return <Button className="icon" title={label} aria-label={label} {...attrs} />
}
export function Field({
  label,
  placeholder,
  value,
  onChange,
  type = 'text',
  prefix,
  suffix,
  ...props
}) {
  return (
    <label className="field">
      {label && <span>{label}</span>}
      <div className="input">
        {prefix}
        <input
          {...props}
          type={type}
          placeholder={placeholder}
          value={value ?? ''}
          onChange={(e) =>
            onChange(
              type === 'number' && Math.abs(Number(e.target.value)) > 1e12 ? '' : e.target.value,
            )
          }
          aria-label={props['aria-label'] || label || placeholder}
        />
        {suffix}
      </div>
    </label>
  )
}
export function Area({ value, onChange, placeholder, rows = 3 }) {
  return (
    <textarea
      rows={rows}
      placeholder={placeholder}
      aria-label={placeholder}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}
export function Select({ label, options, value, onChange, prefix, ...props }) {
  return (
    <label className="field">
      {label && <span>{label}</span>}
      <div className="input select">
        {prefix}
        <select
          {...props}
          aria-label={props['aria-label'] || label}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((o) =>
            Array.isArray(o) ? (
              <option value={o[0]} key={o[0]}>
                {o[1]}
              </option>
            ) : (
              <option key={o}>{o}</option>
            ),
          )}
        </select>
        <ChevronDown size={16} />
      </div>
    </label>
  )
}
export function DateInput({ value, onChange, label }) {
  return (
    <label className="field">
      <span>{label}</span>
      <div className="input date">
        <CalendarDays size={16} />
        {dateLabel(value) || 'Select date'}
        <input
          type="date"
          aria-label={label}
          value={value || ''}
          onClick={(e) => {
            try {
              e.currentTarget.showPicker()
            } catch {}
          }}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </label>
  )
}
export function Toggle({ label, value, onChange }) {
  return (
    <label className="toggle">
      {label}
      <input
        type="checkbox"
        role="switch"
        checked={!!value}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  )
}
export function Modal({ title, children, close, wide }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={wide ? 'wide' : ''}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal">
        <div className="modalhead">
          <h2>{title}</h2>
          <IconButton icon={X} label="Close" onClick={close} />
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function UploadBox({ label, value, onChange, logo = false, notify }) {
  return (
    <div className={'upload ' + (logo ? 'logo' : '')}>
      {value ? (
        <>
          <img src={value} alt={label} />
          <IconButton label={'Remove ' + label} icon={X} onClick={() => onChange('')} />
        </>
      ) : (
        <label>
          {logo ? <ImagePlus size={23} /> : <Upload size={17} />}
          <span>{label}</span>
          <input
            type="file"
            aria-label={label}
            accept="image/png,image/jpeg,image/webp"
            onChange={async (e) => {
              const f = e.target.files[0]
              e.target.value = ''
              if (f)
                try {
                  onChange(await readFile(f, true))
                } catch (err) {
                  notify(err.message)
                }
            }}
          />
        </label>
      )}
    </div>
  )
}
export function CustomFields({ value = [], onChange, label = 'Add custom field' }) {
  return (
    <div className="custom">
      {value.map((f, i) => (
        <div key={f.id} className="line">
          {['label', 'value'].map((k) => (
            <Field
              key={k}
              placeholder={k === 'label' ? 'Field name' : 'Value'}
              value={f[k]}
              onChange={(v) => onChange(value.map((a) => (a === f ? { ...f, [k]: v } : a)))}
            />
          ))}
          <IconButton
            label="Remove field"
            icon={X}
            onClick={() => onChange(value.filter((a) => a !== f))}
          />
        </div>
      ))}
      <Button icon={Plus} className="link" onClick={() => onChange([...value, { id: uid() }])}>
        {label}
      </Button>
    </div>
  )
}
export const bindings = (obj, change) => (key) => ({
  value: obj[key],
  onChange: (v) => change({ [key]: v }),
})
export function Party({
  label,
  p,
  change,
  client,
  shipping = false,
  showPhone = false,
  icon: Icon,
  same,
  history = [],
  chooseClient,
  saveClient,
  known,
}) {
  const hasExtra = !!(
    (!showPhone && p.phone) ||
    p.city ||
    p.postcode ||
    p.state ||
    p.pan ||
    p.gstin ||
    p.fields.length
  )
  const [more, setMore] = useState(hasExtra)
  useEffect(() => {
    if (hasExtra) setMore(true)
  }, [hasExtra])
  const bind = bindings(p, change)
  const saved = Array.from(new Map(history.filter((x) => x.name).map((x) => [x.name, x])).values())
  const id = React.useId()
  return (
    <div className="party stack">
      <h3>
        <Icon size={19} />
        {label}
        {chooseClient && (
          <Button icon={ContactRound} className="link pick" onClick={chooseClient}>
            Select client
          </Button>
        )}
      </h3>
      {shipping && <Toggle label="Same as billing address" {...same} />}
      {!same?.value && (
        <>
          <Field
            placeholder={client ? 'Client’s business name' : 'Your business name'}
            {...bind('name')}
            list={id}
            onChange={(name) => change(saved.find((x) => x.name === name) || { name })}
          />
          <datalist id={id}>
            {saved.map((x) => (
              <option key={x.name}>{x.name}</option>
            ))}
          </datalist>
          {!shipping && (
            <Field
              placeholder={client ? 'Client’s email' : 'Your email'}
              type="email"
              {...bind('email')}
            />
          )}
          <Field placeholder="Address" aria-label={label + ' address'} {...bind('address')} />
          {showPhone && (
            <Field placeholder={client ? 'Client phone' : 'Your phone'} {...bind('phone')} />
          )}
          {more && (
            <>
              <div className="pair">
                <Field placeholder="City" {...bind('city')} />
                <Field placeholder="Postal code" {...bind('postcode')} />
              </div>
              <div className="pair">
                <Field placeholder="State" list="states" {...bind('state')} />
                <Field placeholder="Country" {...bind('country')} />
              </div>
              {!showPhone && <Field placeholder="Phone number" {...bind('phone')} />}
              <div className="pair">
                <Field placeholder="GSTIN" {...bind('gstin')} />
                <Field placeholder="PAN" {...bind('pan')} />
              </div>
              <CustomFields {...bind('fields')} />
            </>
          )}
          <div className="between party-links">
            <Button
              className="link"
              icon={more ? ChevronDown : Plus}
              onClick={() => setMore(!more)}
            >
              {more ? 'Show less' : 'Add more details'}
            </Button>
            {saveClient && p.name.trim() && (
              <Button className="link" icon={Save} onClick={saveClient}>
                {known ? 'Update client' : 'Save client'}
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
export function Design({ d, set }) {
  const palette = colors.map((c, i) => (d.style === 'Event' && i === 2 ? eventColor : c))
  function choose(style) {
    if (style === d.style) return
    if (style === 'Event') {
      const blank =
        d.status === 'Draft' &&
        d.items.every((i) => !i.name && i.rate === '') &&
        !d.payments.length &&
        !d.charges.length &&
        !d.to.name &&
        !d.from.gstin &&
        !d.inclusive &&
        !d.reverse &&
        !d.place &&
        !d.cess
      set({
        style,
        color: eventColor,
        previousColor: d.color,
        ...(blank && d.taxMode === 'GST' ? { taxMode: 'None' } : {}),
      })
    } else
      set({
        style,
        ...(d.style === 'Event' && d.color === eventColor
          ? { color: d.previousColor || colors[0] }
          : {}),
      })
  }
  return (
    <>
      <div className="templateLabel">Template</div>
      <div className="templates" style={{ '--swatch': d.color }}>
        {['Modern', 'Classic', 'Minimal', 'Event'].map((s) => (
          <button
            key={s}
            className={d.style === s ? 'chosen' : ''}
            aria-pressed={d.style === s}
            onClick={() => choose(s)}
          >
            <div className={'mini ' + s}>
              <svg viewBox="0 0 80 100" aria-hidden="true">
                {s === 'Event' ? (
                  <g fill={eventColor}>
                    <rect x="8" y="8" width="23" height="4" rx="1" />
                    <rect x="8" y="16" width="17" height="2" opacity=".45" />
                    <rect x="55" y="9" width="16" height="10" rx="2" opacity=".65" />
                    <path
                      d="M6 25h32v19H6zM42 25h32v19H42zM8 56h64v8H8zM8 72h64v8H8z"
                      opacity=".13"
                    />
                    <path d="M8 85h9v9H8z" />
                  </g>
                ) : s === 'Modern' ? (
                  <>
                    <rect width="80" height="23" fill="var(--swatch)" />
                    <rect x="8" y="9" width="21" height="4" rx="1" fill="white" />
                    <circle cx="66" cy="11" r="5" fill="white" opacity=".9" />
                  </>
                ) : s === 'Classic' ? (
                  <>
                    <rect x="8" y="10" width="24" height="4" rx="1" fill="var(--swatch)" />
                    <rect x="50" y="10" width="21" height="2.5" rx="1" fill="#bcc6cf" />
                    <path d="M8 21H72" stroke="var(--swatch)" strokeWidth="1.5" />
                  </>
                ) : (
                  <>
                    <rect x="8" y="10" width="12" height="12" rx="2" fill="#30394a" />
                    <rect x="49" y="14" width="23" height="4" rx="1" fill="#30394a" />
                  </>
                )}
                {[29, 34, 39].map((y, i) => (
                  <g key={i} fill={i === 0 ? '#8995a4' : '#cbd2d9'}>
                    <rect x="8" y={y} width={i === 1 ? 25 : 18} height="2.3" rx="1" />
                    <rect
                      x={i === 1 ? 50 : 55}
                      y={y}
                      width={i === 1 ? 22 : 17}
                      height="2.3"
                      rx="1"
                    />
                  </g>
                ))}
                <rect
                  x="8"
                  y="48"
                  width="64"
                  height="7"
                  fill={s === 'Event' ? eventColor : s === 'Classic' ? 'var(--swatch)' : '#e4e9ee'}
                />
                {[60, 68, 76].map((y) => (
                  <g key={y} fill="#c7cfd8">
                    <rect x="8" y={y} width="22" height="2.4" rx="1" />
                    <rect x="42" y={y} width="9" height="2.4" rx="1" />
                    <rect x="60" y={y} width="12" height="2.4" rx="1" />
                  </g>
                ))}
                <rect
                  x="50"
                  y="85"
                  width="22"
                  height="4"
                  rx="1"
                  fill={s === 'Event' ? eventColor : s === 'Minimal' ? '#30394a' : 'var(--swatch)'}
                />
              </svg>
              {d.style === s && (
                <i>
                  <Check size={11} strokeWidth={3} />
                </i>
              )}
            </div>
            {s}
          </button>
        ))}
      </div>
      <div className="templateLabel">Accent color</div>
      <div className="colors">
        {palette.map((color, i) => (
          <button
            key={color}
            aria-label={['Emerald', 'Blue', 'Purple', 'Coral', 'Orange', 'Navy'][i]}
            aria-pressed={d.color === color}
            style={{ background: color }}
            onClick={() => set({ color })}
          >
            {d.color === color && <Check size={15} strokeWidth={3} />}
          </button>
        ))}
        <label
          className="colorpicker"
          style={{ background: palette.includes(d.color) ? '' : d.color }}
        >
          <Plus size={16} />
          <input
            aria-label="Custom accent color"
            type="color"
            value={d.color}
            onChange={(e) => set({ color: e.target.value })}
          />
        </label>
      </div>
    </>
  )
}
export function Signature({ onSave }) {
  const ref = useRef(),
    active = useRef(false)
  function draw(e, start) {
    const c = ref.current,
      box = c.getBoundingClientRect(),
      ctx = c.getContext('2d')
    const x = ((e.clientX - box.left) * c.width) / box.width,
      y = ((e.clientY - box.top) * c.height) / box.height
    if (start) {
      active.current = true
      c.setPointerCapture(e.pointerId)
      ctx.beginPath()
      ctx.moveTo(x, y)
    } else if (active.current) {
      ctx.lineWidth = 4
      ctx.lineCap = 'round'
      ctx.strokeStyle = '#132446'
      ctx.lineTo(x, y)
      ctx.stroke()
    }
  }
  return (
    <div className="stack">
      <canvas
        ref={ref}
        width="900"
        height="270"
        onPointerDown={(e) => draw(e, true)}
        onPointerMove={(e) => draw(e, false)}
        onLostPointerCapture={() => (active.current = false)}
      />
      <div className="line">
        <Button
          icon={RotateCcw}
          onClick={() => {
            ref.current.width = 900
          }}
        >
          Clear
        </Button>
        <Button className="primary" onClick={() => onSave(ref.current.toDataURL())}>
          Use signature
        </Button>
      </div>
    </div>
  )
}

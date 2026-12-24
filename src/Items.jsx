import React from 'react'
import {
  Plus,
  Copy,
  Trash2,
  ImagePlus,
  GripVertical,
  X,
  ChevronUp,
  ChevronDown,
  Settings2,
  List,
} from 'lucide-react'
import {
  Button,
  IconButton,
  Field,
  Area,
  Select,
  Toggle,
  UploadBox,
  bindings,
  CustomFields,
} from './Controls'
import { item, money, symbol, uid, inWords } from './model'
import { Totals } from './Document'
function Adjustment({
  obj,
  change,
  currency,
  k = 'discount',
  unit = 'discountType',
  label = 'Discount',
}) {
  return (
    <div className="adjust">
      <Field
        placeholder="0"
        aria-label={label}
        type="number"
        min={k === 'discount' ? 0 : undefined}
        value={obj[k]}
        onChange={(v) => change({ [k]: v })}
      />
      <Select
        aria-label={label + ' type'}
        value={obj[unit] || 'Fixed'}
        options={['%', ['Fixed', symbol(currency)]]}
        onChange={(v) => change({ [unit]: v })}
      />
    </div>
  )
}
export function Items({ d, set, r, open, notify, history }) {
  const tax = d.taxMode !== 'None' && d.visibility.tax !== 'Hidden',
    l = d.labels,
    cur = d.currency
  const drag = React.useRef(null)
  const move = (j, k) => {
    const items = d.items.slice()
    items.splice(k, 0, ...items.splice(j, 1))
    set({ items })
  }
  const saved = Array.from(
    new Map(
      history
        .flatMap((x) => x.items)
        .filter((x) => x.name)
        .map((x) => [x.name, x]),
    ).values(),
  )
  const vis = (k) => d.visibility[k] !== 'Hidden'
  return (
    <div className="items">
      <div className="between">
        <h3>
          <List size={20} />
          Line items
        </h3>
        <Button icon={Settings2} className="link subtle" onClick={() => open('Columns & formulas')}>
          Edit columns
        </Button>
      </div>
      <datalist id="products">
        {saved.map((i) => (
          <option key={i.name}>{i.name}</option>
        ))}
      </datalist>
      <div
        className="itemgrid"
        style={{
          '--grid':
            'minmax(120px,2.3fr) ' +
            (vis('qty') ? 'minmax(50px,.65fr) ' : '') +
            (vis('rate') ? 'minmax(80px,1.2fr) ' : '') +
            (tax ? 'minmax(70px,.8fr) ' : '') +
            'minmax(80px,1.25fr) 24px',
        }}
      >
        <div className="itemhead row">
          <div>{l.item}</div>
          {vis('qty') && <div>{l.qty}</div>}
          {vis('rate') && <div>{l.rate}</div>}
          {tax && <div>{l.tax} (%)</div>}
          <div>{l.amount}</div>
        </div>
        {d.items.map((i, j) => {
          const change = (patch) =>
            set({ items: d.items.map((a) => (a === i ? { ...i, ...patch } : a)) })
          const bind = bindings(i, change)
          const remove = () =>
            set({ items: d.items.length > 1 ? d.items.filter((a) => a !== i) : [item(d.taxRate)] })
          return (
            <div
              className="itemrow"
              key={i.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                if (drag.current !== null) move(drag.current, j)
                drag.current = null
              }}
            >
              <div className="row">
                <div className="itemname">
                  {d.items.length > 1 && (
                    <span
                      draggable
                      onDragStart={() => (drag.current = j)}
                      onDragEnd={() => (drag.current = null)}
                    >
                      <GripVertical size={16} />
                    </span>
                  )}
                  <Field
                    placeholder="Item name or SKU"
                    list="products"
                    {...bind('name')}
                    onChange={(name) => {
                      const savedItem = saved.find((a) => a.name === name)
                      change(savedItem ? { ...savedItem, id: i.id, extra: {} } : { name })
                    }}
                  />
                </div>
                {vis('qty') && <Field type="number" min="0" label={l.qty} {...bind('qty')} />}
                {vis('rate') && (
                  <Field
                    type="number"
                    min="0"
                    label={l.rate}
                    placeholder="0.00"
                    prefix={symbol(cur)}
                    {...bind('rate')}
                  />
                )}
                {tax && (
                  <Field type="number" min="0" label={l.tax + ' (%)'} {...bind('tax')} suffix="%" />
                )}
                <strong>{money(r.rows[j].total, cur)}</strong>
                <IconButton
                  label={d.items.length > 1 ? 'Delete item' : 'Clear item'}
                  icon={Trash2}
                  onClick={remove}
                />
              </div>
              <div className="itemextras">
                {d.taxMode === 'GST' && vis('code') && (i.code !== undefined || d.codes) && (
                  <Field label={l.code} {...bind('code')} />
                )}
                {(d.units || i.unit !== undefined) && (
                  <Field label="Unit" placeholder="e.g. hours" {...bind('unit')} />
                )}
                {d.itemDiscount && (
                  <div>
                    <small>Discount</small>
                    <Adjustment obj={i} change={change} currency={cur} />
                  </div>
                )}
                {d.cols
                  .filter((c) => c.visibility !== 'Hidden')
                  .map((c) => (
                    <Field
                      key={c.id}
                      label={c.label + (c.visibility === 'Private' ? ' (private)' : '')}
                      type={c.type === 'Text' ? 'text' : 'number'}
                      readOnly={c.type === 'Formula'}
                      value={c.type === 'Formula' ? r.rows[j].extra[c.id] : i.extra[c.id]}
                      onChange={(v) => change({ extra: { ...i.extra, [c.id]: v } })}
                    />
                  ))}
              </div>
              {i.desc !== undefined && (
                <div className="line">
                  <Area rows={2} placeholder="Item description" {...bind('desc')} />
                  <IconButton
                    label="Remove description"
                    icon={X}
                    onClick={() => change({ desc: undefined })}
                  />
                </div>
              )}
              {i.photo !== undefined && (
                <UploadBox
                  label="Upload item image"
                  notify={notify}
                  value={i.photo}
                  onChange={(v) => change({ photo: v || undefined })}
                />
              )}
              <div className="line itemtools">
                {i.desc === undefined && (
                  <Button className="link" icon={Plus} onClick={() => change({ desc: '' })}>
                    Description
                  </Button>
                )}
                {i.photo === undefined && (
                  <Button className="link" icon={ImagePlus} onClick={() => change({ photo: '' })}>
                    Image
                  </Button>
                )}
                {d.taxMode === 'GST' && vis('code') && !d.codes && i.code === undefined && (
                  <Button className="link" icon={Plus} onClick={() => change({ code: '' })}>
                    {l.code}
                  </Button>
                )}
                {!d.units && i.unit === undefined && (
                  <Button className="link" icon={Plus} onClick={() => change({ unit: '' })}>
                    Unit
                  </Button>
                )}
                <span className="spacer" />
                {j > 0 && (
                  <IconButton label="Move up" icon={ChevronUp} onClick={() => move(j, j - 1)} />
                )}
                {j < d.items.length - 1 && (
                  <IconButton label="Move down" icon={ChevronDown} onClick={() => move(j, j + 1)} />
                )}
                <IconButton
                  label="Duplicate item"
                  icon={Copy}
                  onClick={() => {
                    const items = d.items.slice()
                    items.splice(j + 1, 0, { ...i, id: uid() })
                    set({ items })
                  }}
                />
              </div>
            </div>
          )
        })}
      </div>
      <Button
        className="link additem"
        icon={Plus}
        onClick={() => set({ items: [...d.items, item(d.taxRate)] })}
      >
        Add item
      </Button>
      {r.error && <p role="alert">{r.error}</p>}
    </div>
  )
}
export function Summary({ d, set, r }) {
  const bind = bindings(d, set)
  return (
    <div className="summary editorSummary">
      <div className="stack">
        <Toggle label="Item-wise discounts" {...bind('itemDiscount')} />
        {d.discount === undefined ? (
          <Button
            className="link"
            icon={Plus}
            onClick={() => set({ discount: '', discountType: '%' })}
          >
            Add invoice discount
          </Button>
        ) : (
          <div>
            <small>Invoice discount</small>
            <div className="line">
              <Adjustment obj={d} change={set} currency={d.currency} />
              <IconButton
                icon={X}
                label="Remove discount"
                onClick={() => set({ discount: undefined })}
              />
            </div>
          </div>
        )}
        {d.charges.map((c, i) => {
          const change = (patch) =>
            set({ charges: d.charges.map((a) => (a === c ? { ...a, ...patch } : a)) })
          return (
            <div className="line" key={c.id}>
              <Field placeholder="Charge" value={c.name} onChange={(name) => change({ name })} />
              <Adjustment
                obj={c}
                change={change}
                currency={d.currency}
                label="Charge amount"
                k="value"
                unit="unit"
              />
              <IconButton
                icon={X}
                label="Remove charge"
                onClick={() => set({ charges: d.charges.filter((a) => a !== c) })}
              />
            </div>
          )
        })}
        <Button
          className="link"
          icon={Plus}
          onClick={() => set({ charges: [...d.charges, { id: uid(), unit: 'Fixed' }] })}
        >
          Add charge or deduction
        </Button>
        <CustomFields {...bind('footerFields')} />
        <Toggle label="Show total quantity" {...bind('quantity')} />
        <Toggle label="Round off total" {...bind('round')} />
        <Toggle label="Show total in words" {...bind('words')} />
      </div>
      <div>
        <Totals d={d} r={r} />
        {d.words && (
          <div className="wordbox">
            <small>{d.labels.words}</small>
            <Area rows={2} placeholder={inWords(r.total, d.currency)} {...bind('wordText')} />
          </div>
        )}
      </div>
    </div>
  )
}
export function Columns({ d, set }) {
  const options = ['Public', 'Private', 'Hidden']
  return (
    <>
      <p>
        Private columns appear only in the editor. Hidden columns stay in calculations. Reset a
        hidden field to Public to edit its value.
      </p>
      {['item', 'qty', 'rate', 'tax', 'code', 'amount'].map((k) => (
        <div className="line" key={k}>
          <Field
            aria-label={k + ' label'}
            value={d.labels[k]}
            onChange={(v) => set({ labels: { ...d.labels, [k]: v } })}
          />
          {!['item', 'amount'].includes(k) && (
            <Select
              aria-label={k + ' visibility'}
              options={options}
              value={d.visibility[k] || 'Public'}
              onChange={(v) => set({ visibility: { ...d.visibility, [k]: v } })}
            />
          )}
        </div>
      ))}
      {d.cols.map((c, i) => {
        const change = (patch) =>
          set({ cols: d.cols.map((a) => (a === c ? { ...a, ...patch } : a)) })
        const bind = bindings(c, change)
        return (
          <div className="stack inset" key={c.id}>
            <div className="line">
              <b>{c.key}</b>
              <Field placeholder="Column name" {...bind('label')} />
              <IconButton
                label="Delete column"
                icon={Trash2}
                onClick={() => set({ cols: d.cols.filter((a) => a !== c) })}
              />
            </div>
            <div className="pair">
              <Select label="Type" options={['Text', 'Number', 'Formula']} {...bind('type')} />
              <Select label="Visibility" options={options} {...bind('visibility')} />
            </div>
            {c.type === 'Formula' && <Field label="Calculation" {...bind('formula')} />}
          </div>
        )
      })}
      <Button
        icon={Plus}
        className="link"
        onClick={() =>
          set({
            cols: [
              ...d.cols,
              {
                id: uid(),
                key: 'x' + (Number(d.cols.at(-1)?.key.slice(1) || 0) + 1),
                type: 'Text',
                label: 'Custom',
                visibility: 'Public',
                formula: 'qty * rate',
              },
            ],
          })
        }
      >
        Add column
      </Button>
      <Field
        label="Base amount formula"
        value={d.formula}
        onChange={(formula) => set({ formula })}
      />
      <p>
        Use qty, rate, tax (percentage), earlier numeric columns such as x1, and + - * / ( ).
        Discounts and tax apply after this calculation.
      </p>
      <Toggle label="Show units on every row" {...bindings(d, set)('units')} />
      <Toggle label="Show HSN/SAC on every GST row" {...bindings(d, set)('codes')} />
    </>
  )
}

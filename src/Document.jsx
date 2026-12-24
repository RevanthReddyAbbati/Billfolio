import React, { useLayoutEffect, useState } from 'react'
import { money, inWords, dateLabel, gstMode } from './model'
import { bytes, filename } from './storage'
export function Totals({ d, r }) {
  const fmt = (v) => money(v, d.currency)
  return (
    <div className="totals">
      {d.quantity && (
        <div>
          <span>Total quantity</span>
          {r.quantity}
        </div>
      )}
      <div>
        <span>Subtotal{d.inclusive && d.taxMode !== 'None' ? ' (incl. tax)' : ''}</span>
        {fmt(r.subtotal)}
      </div>
      {!!r.discount && (
        <div>
          <span>Discount</span>− {fmt(r.discount)}
        </div>
      )}
      {r.breakdown.length > 0 && (d.inclusive || !!r.discount) && (
        <div>
          <span>Taxable amount</span>
          {fmt(r.taxable)}
        </div>
      )}
      {r.breakdown.map(([name, value], idx) => (
        <div key={idx}>
          <span>
            {name}
            {d.reverse && d.taxMode === 'GST' ? ' (reverse charge)' : ''}
          </span>
          {fmt(value)}
        </div>
      ))}
      {r.charges.map((v, i) => (
        <div key={i}>
          <span>{d.charges[i].name || 'Charge'}</span>
          {fmt(v)}
        </div>
      ))}
      {!!r.rounding && (
        <div>
          <span>Rounding</span>
          {fmt(r.rounding)}
        </div>
      )}
      <div className="grand">
        <span>
          {d.labels.total} ({d.currency})
        </span>
        {fmt(r.total)}
      </div>
      {!!r.paid && (
        <>
          <div>
            <span>Amount paid</span>
            {fmt(r.paid)}
          </div>
          <div className="grand">
            <span>{r.balance < 0 ? 'Credit' : 'Balance due'}</span>
            {fmt(Math.abs(r.balance))}
          </div>
        </>
      )}
    </div>
  )
}
const fields = (list) =>
  list?.map((f) =>
    f.value ? (
      <div key={f.id}>
        <b>{f.label} </b>
        {f.value}
      </div>
    ) : null,
  )
function Party({ p, label, shipping }) {
  if (shipping && !['name', 'address', 'phone', 'postcode', 'state', 'city'].some((k) => p[k]))
    return null
  return (
    <div className="keep">
      <h4>{label}</h4>
      <strong>{p.name || (shipping ? '' : 'Business name')}</strong>
      <div>{[p.address, p.city, p.state, p.postcode, p.country].filter(Boolean).join(', ')}</div>
      <div>{p.email}</div>
      <div>{p.phone}</div>
      {p.gstin && <div>GSTIN {p.gstin}</div>}
      {p.pan && <div>PAN {p.pan}</div>}
      {fields(p.fields)}
    </div>
  )
}
export function Document({ d, r, qr }) {
  const rgb = d.color
    .slice(1)
    .match(/../g)
    .map((v) => parseInt(v, 16))
  const bright = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 152
  const l = d.labels,
    fmt = (v) => money(v, d.currency),
    gst = d.taxMode === 'GST',
    tax = d.taxMode !== 'None',
    show = (k) => !d.visibility[k] || d.visibility[k] === 'Public'
  const cols = d.cols.filter((c) => c.visibility === 'Public')
  const hasCode = gst && show('code') && d.items.some((i) => i.code)
  return (
    <article
      className={'paper ' + d.style + (bright ? ' bright' : '')}
      style={{ '--accent': d.color }}
    >
      {d.letterhead && <img className="letter keep" src={d.letterhead} />}
      <div className="paper-head keep">
        <div>{d.logo ? <img src={d.logo} /> : <strong>{d.from.name}</strong>}</div>
        <div>
          <h1>{d.title}</h1>
          <div>
            {l.number} &nbsp; {d.number}
          </div>
          <div>
            {l.issued} &nbsp; {dateLabel(d.issued)}
          </div>
          {d.due && (
            <div>
              {l.due} &nbsp; {dateLabel(d.due)}
            </div>
          )}
          {fields(d.fields)}
        </div>
      </div>
      <div className="pair">
        <Party p={d.from} label={l.from} />
        <Party p={d.to} label={l.to} />
      </div>
      {d.shipping && (
        <>
          <div className="pair">
            <Party shipping p={d.sameFrom ? d.from : d.shipFrom} label={l.shipFrom} />
            <Party shipping p={d.sameTo ? d.to : d.shipTo} label={l.shipTo} />
          </div>
          <div className="keep">
            {Object.values(d.transport).some(Boolean) && <h4>{l.transport}</h4>}
            {Object.entries(d.transport)
              .filter(([, v]) => v)
              .map(([k, v]) => k + ' ' + v)
              .join(' · ')}
          </div>
        </>
      )}
      {gst && (
        <div className="keep">
          {(d.place || d.to.state) && (
            <>Place of supply &nbsp; {d.place || d.to.state} &nbsp; · &nbsp;</>
          )}
          {gstMode(d)}
          {d.reverse ? ' · Reverse charge applicable' : ''}
        </div>
      )}
      {gst && d.exportType && (
        <div className="keep">
          {d.exportType} {d.lut}
        </div>
      )}
      {d.irn && (
        <div className="keep">
          IRN &nbsp; {d.irn} {d.irnQR && <img className="qr" src={d.irnQR} />}
        </div>
      )}
      <table>
        <thead>
          <tr>
            <th>{l.item}</th>
            {hasCode && <th>{l.code}</th>}
            {cols.map((c) => (
              <th key={c.id}>{c.label}</th>
            ))}
            {show('qty') && <th>{l.qty}</th>}
            {show('rate') && (
              <th>
                {l.rate}
                {tax && d.inclusive ? ' (incl.)' : ''}
              </th>
            )}
            {d.itemDiscount && <th>Discount</th>}
            {tax && show('tax') && <th>{l.tax}</th>}
            <th>{l.amount}</th>
          </tr>
        </thead>
        <tbody>
          {d.items.map((i, j) => (
            <tr key={i.id}>
              <td>
                {i.photo && <img src={i.photo} />}
                <b>{i.name || 'Item'}</b>
                <div>{i.desc}</div>
              </td>
              {hasCode && <td>{i.code}</td>}
              {cols.map((c) => (
                <td key={c.id}>{r.rows[j].extra[c.id]}</td>
              ))}
              {show('qty') && (
                <td>
                  {i.qty} {i.unit}
                </td>
              )}
              {show('rate') && <td>{fmt(i.rate)}</td>}
              {d.itemDiscount && <td>{fmt(r.rows[j].off)}</td>}
              {tax && show('tax') && (
                <td>
                  {i.tax || 0}%<br />
                  {fmt(r.rows[j].tax)}
                </td>
              )}
              <td>{fmt(r.rows[j].total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="summary">
        <div>
          {d.words && (
            <div className="keep">
              <h4>{l.words}</h4>
              {d.wordText || inWords(r.total, d.currency)}
            </div>
          )}
          {fields(d.footerFields)}
          {d.currency !== 'INR' && d.exchange > 0 && (
            <div>
              INR equivalent {money(r.total * d.exchange)} at {d.exchange}
            </div>
          )}
        </div>
        <Totals d={d} r={r} />
      </div>
      {d.payment && (
        <section className="keep pay">
          {qr && <img className="qr" src={qr} />}
          <h4>{l.payment}</h4>
          {Object.entries(d.bank).map(([key, val]) =>
            val && key !== 'url' ? (
              <div key={key}>
                {key} &nbsp; {val}
              </div>
            ) : null,
          )}
          {d.bank.url && /^https:\/\//i.test(d.bank.url) && <a href={d.bank.url}>{d.bank.url}</a>}
        </section>
      )}
      {['terms', 'notes', 'additional', 'contact'].map((k) =>
        d[k] ? (
          <section key={k}>
            <h4>{l[k]}</h4>
            {d[k]}
          </section>
        ) : null,
      )}
      {d.files.length > 0 && (
        <section className="keep">
          <h4>Attachments</h4>
          {d.files.map((f) => f.name).join(', ')}
        </section>
      )}
      {d.signature && (
        <section className="sign keep">
          <img src={d.signature} />
          <div>{l.signature}</div>
        </section>
      )}
      {d.footer && <img className="letter keep" src={d.footer} />}
    </article>
  )
}
export function Scaled({ children }) {
  const [size, setSize] = useState({})
  useLayoutEffect(() => {
    const el = document.querySelector('.scaled')
    const observer = new ResizeObserver(() => {
      const scale = el.clientWidth / 794
      setSize({ scale, height: el.firstChild.offsetHeight * scale })
    })
    observer.observe(el)
    observer.observe(el.firstChild)
    return () => observer.disconnect()
  }, [])
  return (
    <div className="scaled" style={{ height: size.height, '--zoom': size.scale }}>
      {children}
    </div>
  )
}
export async function createPDF(d) {
  const [{ default: capture }, { PDFDocument, PDFName, PDFHexString }] = await Promise.all([
    import('html2canvas'),
    import('pdf-lib'),
  ])
  const el = document.querySelector('.output .paper')
  await document.fonts.ready
  await Promise.all([...el.querySelectorAll('img')].map((im) => im.decode()))
  const pdf = await PDFDocument.create()
  pdf.setTitle(d.title + ' ' + d.number)
  const top = el.getBoundingClientRect().top
  const regions = [
    ...el.querySelectorAll('.keep, tr, .totals, section, .paper-head, .pair, .summary, .letter, a'),
  ].map((node) => {
    const box = node.getBoundingClientRect()
    return { start: Math.floor(box.top - top), end: Math.ceil(box.bottom - top), node }
  })
  const H = 1030
  const table = el.querySelector('table').getBoundingClientRect(),
    head = el.querySelector('thead')
  const repeatHeight = Math.ceil(head.getBoundingClientRect().height)
  let y = 0,
    repeatImage
  while (y < el.offsetHeight) {
    const repeat =
      y >= Math.floor(table.top - top) + repeatHeight && y < Math.floor(table.bottom - top) - 1
    const offset = repeat ? repeatHeight : 0
    let end = Math.min(y + H - offset, el.offsetHeight)
    if (end < el.offsetHeight) {
      const cut = regions
        .filter((b) => b.start > y && b.start < end && b.end > end && b.end - b.start <= H)
        .map((b) => b.start)
      if (cut.length) end = Math.min(...cut)
    }
    const canvas = await capture(el, {
      scale: 2,
      backgroundColor: '#fff',
      height: end - y,
      width: 794,
      y,
      logging: false,
      windowWidth: 1200,
    })
    const pic = await pdf.embedPng(canvas.toDataURL())
    const page = pdf.addPage([595.5, 842])
    if (repeat) {
      if (!repeatImage) {
        const band = await capture(el, {
          scale: 2,
          height: repeatHeight,
          width: 794,
          y: Math.floor(table.top - top),
          logging: false,
          windowWidth: 1200,
        })
        repeatImage = await pdf.embedPng(band.toDataURL())
      }
      page.drawImage(repeatImage, {
        x: 0,
        y: 806 - offset * 0.75,
        width: 595.5,
        height: offset * 0.75,
      })
    }
    page.drawImage(pic, {
      x: 0,
      y: 806 - (end - y + offset) * 0.75,
      width: 595.5,
      height: (end - y) * 0.75,
    })
    for (const { node, start } of regions) {
      if (node.tagName !== 'A' || start < y || start >= end) continue
      const rect = node.getBoundingClientRect(),
        left = rect.left - el.getBoundingClientRect().left
      const link = pdf.context.obj({
        Type: 'Annot',
        Subtype: 'Link',
        Rect: [
          left * 0.75,
          806 - (rect.bottom - top - y + offset) * 0.75,
          (left + rect.width) * 0.75,
          806 - (rect.top - top - y + offset) * 0.75,
        ],
        Border: [0, 0, 0],
        A: {
          Type: 'Action',
          S: 'URI',
          URI: PDFHexString.of(
            Array.from(new TextEncoder().encode(node.href), (b) =>
              b.toString(16).padStart(2, '0'),
            ).join(''),
          ),
        },
      })
      page.node.set(PDFName.of('Annots'), pdf.context.obj([pdf.context.register(link)]))
    }
    if (el.offsetHeight > H) page.drawText(String(pdf.getPageCount()), { x: 550, y: 17, size: 9 })
    y = end
  }
  for (const f of d.files) await pdf.attach(bytes(f.data), f.name, { mimeType: f.type })
  return new File([await pdf.save()], filename(d) + '.pdf', { type: 'application/pdf' })
}

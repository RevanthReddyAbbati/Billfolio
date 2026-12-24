import { zlibSync, unzlibSync, strToU8, strFromU8 } from 'fflate'
import DOMPurify from 'dompurify'
export function shareURL(d) {
  if (d.files.length) return ''
  const html = document.querySelector('.output .paper').outerHTML
  const compressed = zlibSync(strToU8(html))
  if (compressed.length > 5600) return ''
  return location.href.split('#')[0] + '#view=' + btoa(String.fromCharCode(...compressed))
}
export function sharedInvoice() {
  try {
    const data = location.hash.slice(6)
    if (data.length > 8000) throw Error()
    const markup = strFromU8(unzlibSync(Uint8Array.from(atob(data), (x) => x.charCodeAt(0))))
    const doc = DOMPurify.sanitize(markup, {
      ALLOWED_TAGS: [
        'article',
        'section',
        'a',
        'img',
        'h1',
        'h4',
        'div',
        'strong',
        'b',
        'br',
        'span',
        'table',
        'thead',
        'tbody',
        'td',
        'th',
        'tr',
      ],
      ALLOWED_ATTR: ['class', 'style', 'src', 'href'],
      ALLOW_DATA_ATTR: false,
      RETURN_DOM_FRAGMENT: true,
    })
    for (const el of doc.querySelectorAll('*')) {
      if (!/^--accent:\s*#[0-9a-f]{6};?$/i.test(el.getAttribute('style') || ''))
        el.removeAttribute('style')
      if (
        el.hasAttribute('src') &&
        !/^data:image\/(png|jpeg|webp);base64,/i.test(el.getAttribute('src'))
      )
        el.removeAttribute('src')
      if (el.hasAttribute('href') && !/^https:\/\//i.test(el.getAttribute('href')))
        el.removeAttribute('href')
    }
    const article = doc.querySelector('article.paper')
    if (!article) throw Error()
    return article.outerHTML
  } catch {
    return ''
  }
}

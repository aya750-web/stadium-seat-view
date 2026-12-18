import { useEffect, useMemo, useRef, useState } from 'react'
import { createStadium } from './engine'
import { SEC, ROWS, SEATS, L, MAX_CART, seatInfo, isTakenId, sideness, priceOf, sectorName } from './consts'

const PI = Math.PI
const ring = [[[52, 36], [66, 50]], [[68, 52], [82, 66]]]
const pt = (A, B, t) => [A * Math.cos(t), B * Math.sin(t)]
const sectors = Array.from({ length: SEC * 2 }, (_, i) => {
  const t = i < SEC ? 0 : 1, k = i % SEC, [[ai, bi], [ao, bo]] = ring[t]
  const a0 = k * 2 * PI / SEC + .02, a1 = (k + 1) * 2 * PI / SEC - .02
  let d = ''
  for (let s = 0; s <= 8; s++) { const q = pt(ao, bo, a0 + (a1 - a0) * s / 8); d += (s ? 'L' : 'M') + q[0].toFixed(2) + ' ' + q[1].toFixed(2) }
  for (let s = 8; s >= 0; s--) { const q = pt(ai, bi, a0 + (a1 - a0) * s / 8); d += 'L' + q[0].toFixed(2) + ' ' + q[1].toFixed(2) }
  const [lx, ly] = pt((ai + ao) / 2, (bi + bo) / 2, (a0 + a1) / 2)
  return { d: d + 'Z', t, k, lx, ly, ids: Array.from({ length: ROWS * SEATS }, (_, n) => seatInfo(i, Math.floor(n / SEATS) + 1, n % SEATS + 1).id) }
})
const makeCode = () => 'VP-' + Math.random().toString(36).slice(2, 8).toUpperCase()

export default function App() {
  const cv = useRef(null), eng = useRef(null)
  const [sel, setSel] = useState({ sec: 3, row: 6, seat: 6 })
  const [mode, setMode] = useState('orbit')
  const [tab, setTab] = useState('seats')
  const [cart, setCart] = useState([])          // [{sec,row,seat}]
  const [booked, setBooked] = useState([])      // ids
  const [order, setOrder] = useState(null)
  const [msg, setMsg] = useState('')
  const [open, setOpen] = useState(true)
  const panel = useRef(null)

  const bookedSet = useMemo(() => new Set(booked), [booked])
  const isTaken = id => isTakenId(id) || bookedSet.has(id)
  const cartIds = useMemo(() => cart.map(c => seatInfo(c.sec, c.row, c.seat).id), [cart])

  useEffect(() => {
    eng.current = createStadium(cv.current)
    const esc = e => { if (e.key === 'Escape') setMode('orbit') }
    addEventListener('keydown', esc)
    return () => { removeEventListener('keydown', esc); eng.current.dispose() }
  }, [])
  useEffect(() => { eng.current.select(sel.sec, sel.row, sel.seat) }, [sel])
  useEffect(() => { eng.current.setMode(mode) }, [mode])
  useEffect(() => { eng.current.setState(cartIds, booked) }, [cartIds, booked])
  // يزيح الملعب إلى منتصف المساحة الفاضية بجانب اللوحة حتى لا تغطيه
  useEffect(() => {
    const upd = () => {
      const el = panel.current
      if (!open || !el) return eng.current.setOffset(0, 0)
      const r = el.getBoundingClientRect()
      if (innerWidth > 700) {
        const rtl = getComputedStyle(document.documentElement).direction === 'rtl'
        eng.current.setOffset((rtl ? 1 : -1) * (r.width + 28) / 2, 0)
      } else eng.current.setOffset(0, (r.height + 16) / 2)
    }
    upd()
    const ro = new ResizeObserver(upd); if (panel.current) ro.observe(panel.current)
    addEventListener('resize', upd)
    return () => { ro.disconnect(); removeEventListener('resize', upd) }
  }, [open, tab, order])
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 2800); return () => clearTimeout(t) }, [msg])

  const free = useMemo(() => sectors.map(s => s.ids.filter(id => !isTaken(id)).length), [bookedSet])
  const i = seatInfo(sel.sec, sel.row, sel.seat)
  const takenNow = isTaken(i.id), inCart = cartIds.includes(i.id)
  const sd = sideness(sel.sec)
  const type = sd > .8 ? 'جانبي' : sd < .4 ? 'خلف المرمى' : 'زاوية'
  const price = priceOf(sel.sec, sel.row)
  const total = cart.reduce((n, c) => n + priceOf(c.sec, c.row), 0)
  const [[ai, bi], [ao, bo]] = ring[i.tier], f = (sel.row - .5) / ROWS
  const [dx, dy] = pt(ai + (ao - ai) * f, bi + (bo - bi) * f, i.th)
  const seated = mode === 'seat'
  const pick = patch => setSel(v => ({ ...v, ...patch }))

  const toggleCart = () => {
    if (takenNow) return
    if (inCart) return setCart(c => c.filter(x => !(x.sec === sel.sec && x.row === sel.row && x.seat === sel.seat)))
    if (cart.length >= MAX_CART) return setMsg(`الحد الأقصى ${MAX_CART} مقاعد في الطلب الواحد`)
    setCart(c => [...c, { ...sel }]); setMsg('أُضيف المقعد إلى السلة')
  }
  const nearestFree = () => {
    for (let dr = 0; dr < ROWS; dr++) for (const r of [sel.row + dr, sel.row - dr]) {
      if (r < 1 || r > ROWS) continue
      for (let ds = 0; ds < SEATS; ds++) for (const s of [sel.seat + ds, sel.seat - ds]) {
        if (s < 1 || s > SEATS) continue
        const id = seatInfo(sel.sec, r, s).id
        if (!isTaken(id) && !cartIds.includes(id)) return { row: r, seat: s }
      }
    }
    return null
  }
  const jump = () => { const n = nearestFree(); n ? pick(n) : setMsg('هذا القسم ممتلئ، جرّب قسماً آخر') }
  const checkout = () => {
    setOrder({ code: makeCode(), items: cart, total }); setBooked(b => [...b, ...cartIds]); setCart([])
  }

  return (
    <>
      <canvas ref={cv} aria-label="مشهد ثلاثي الأبعاد للملعب" />
      <div className="hint">{seated ? 'اسحب للالتفات · العجلة للتقريب · Esc للخروج' : 'اسحب للدوران · اختر مقعداً من الخريطة'}</div>
      {msg && <div className="toast" role="status">{msg}</div>}
      {!open && <button className="pill" onClick={() => setOpen(true)}>المقاعد والسلة ({cart.length})</button>}
      {open && <aside className="ticket" ref={panel}>
        <div className="head"><h1>ملعب فيلمورا بارك</h1><button className="min" onClick={() => setOpen(false)} aria-label="إخفاء اللوحة">إخفاء ✕</button></div>
        <p>فيلمورا سيتي × أوستراند روفرز · السبت 13 مارس 2027 · 19:45 · الدرجة الأولى</p>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'seats'} className={tab === 'seats' ? 'tab on' : 'tab'} onClick={() => setTab('seats')}>المقاعد</button>
          <button role="tab" aria-selected={tab === 'cart'} className={tab === 'cart' ? 'tab on' : 'tab'} onClick={() => setTab('cart')}>السلة ({cart.length})</button>
        </div>

        {tab === 'seats' && <>
          <svg className="map" viewBox="-86 -70 172 140" role="group" aria-label="خريطة الأقسام">
            <rect x="-38" y="-24.5" width="76" height="49" fill="#2c8a45" stroke="#fff" strokeWidth=".6" />
            <path d="M0 -24.5V24.5" stroke="#fff" strokeWidth=".5" />
            {sectors.map((s, n) => (
              <g key={n} opacity={free[n] ? 1 : .35}>
                <path d={s.d} className={`s s${s.t}${n === sel.sec ? ' on' : ''}`} tabIndex={0}
                  aria-label={`${sectorName(n)}، ${free[n]} مقعد متاح`}
                  onClick={() => pick({ sec: n })}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick({ sec: n }) } }} />
                <text x={s.lx} y={s.ly} className="lb">{L[s.k]}</text>
              </g>
            ))}
            <circle cx={dx} cy={dy} r="1.7" fill={takenNow ? '#ff4d5e' : '#fff'} stroke="#10223a" strokeWidth=".6" />
          </svg>
          <div className="legend"><span><i style={{ background: '#2fa7bf' }} />متاح</span><span><i style={{ background: '#2b3647' }} />محجوز</span><span><i style={{ background: '#ffc233' }} />في سلتك</span></div>
          <label className="fld">الصف
            <input type="range" min="1" max={ROWS} value={sel.row} onChange={e => pick({ row: +e.target.value })} /><b>{sel.row}</b>
          </label>
          <label className="fld">المقعد
            <input type="range" min="1" max={SEATS} value={sel.seat} onChange={e => pick({ seat: +e.target.value })} /><b>{sel.seat}</b>
          </label>
          <div className="perf" />
          <div className="kv">
            <span>القسم</span><b>{sectorName(sel.sec)}</b>
            <span>الموقع</span><b>{type}</b>
            <span>البعد عن وسط الملعب</span><b>≈ {Math.round(Math.hypot(i.p.x, i.p.z))} م</b>
            <span>المتاح في القسم</span><b>{free[sel.sec]} من {ROWS * SEATS}</b>
            <span>حالة المقعد</span><b className={takenNow ? 'bad' : 'good'}>{takenNow ? 'محجوز' : inCart ? 'في سلتك' : 'متاح'}</b>
          </div>
          <div className="kv"><span>سعر المقعد</span><b className="price">${price}</b></div>
          <div className="row2">
            <button className="main" disabled={takenNow} onClick={toggleCart}>{inCart ? 'إزالة من السلة' : takenNow ? 'المقعد محجوز' : 'أضف إلى السلة'}</button>
            <button className="alt" onClick={jump}>أقرب مقعد متاح</button>
          </div>
          <button className="ghost" onClick={() => setMode(seated ? 'orbit' : 'seat')}>{seated ? 'العودة إلى الملعب' : 'اجلس على المقعد'}</button>
        </>}

        {tab === 'cart' && !order && <>
          {cart.length === 0 && <p className="empty">السلة فارغة. اختر مقعداً متاحاً وأضفه من تبويب المقاعد.</p>}
          <ul className="items">
            {cart.map(c => (
              <li key={`${c.sec}-${c.row}-${c.seat}`}>
                <button className="link" onClick={() => { setSel(c); setTab('seats') }}>{sectorName(c.sec)} · صف {c.row} · مقعد {c.seat}</button>
                <b>${priceOf(c.sec, c.row)}</b>
                <button className="x" aria-label="إزالة" onClick={() => setCart(a => a.filter(y => y !== c))}>×</button>
              </li>
            ))}
          </ul>
          {cart.length > 0 && <>
            <div className="perf" />
            <div className="kv"><span>المجموع ({cart.length} مقاعد)</span><b className="price">${total}</b></div>
            <button className="main" onClick={checkout}>إتمام الحجز</button>
            <p className="note">حجز تجريبي: لا يوجد دفع حقيقي ولا يُحفظ شيء بعد إعادة تحميل الصفحة.</p>
          </>}
        </>}

        {tab === 'cart' && order && (
          <div className="done">
            <h2>تم الحجز</h2>
            <div className="code">{order.code}</div>
            <ul className="items">{order.items.map(c => <li key={`${c.sec}-${c.row}-${c.seat}`}><span>{sectorName(c.sec)} · صف {c.row} · مقعد {c.seat}</span><b>${priceOf(c.sec, c.row)}</b></li>)}</ul>
            <div className="kv"><span>المجموع</span><b className="price">${order.total}</b></div>
            <button className="main" onClick={() => { setOrder(null); setTab('seats') }}>حجز جديد</button>
          </div>
        )}
      </aside>}
    </>
  )
}

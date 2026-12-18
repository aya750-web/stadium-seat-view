import * as THREE from 'three'
import { SEC, SEATS, ROWS, rowPos, ell, seatInfo, isTakenId } from './consts.js'

export function createStadium(cv) {
const T = THREE, PI = Math.PI, TAU = PI * 2
const BG = 0x0c0a22
const R = new T.WebGLRenderer({ canvas: cv, antialias: true })
R.setPixelRatio(Math.min(devicePixelRatio, 2))
const S = new T.Scene(); S.background = new T.Color(BG); S.fog = new T.Fog(BG, 340, 950)
const cam = new T.PerspectiveCamera(50, 1, .1, 1400)
S.add(new T.HemisphereLight(0xb7c4ff, 0x2a1a3a, .9))
const sun = new T.DirectionalLight(0xffe9c8, .55); sun.position.set(60, 140, 50); S.add(sun)

/* ---------- helpers ---------- */
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] }
const tex = c => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t }
// شريط بيضاوي بين حلقتين (a و b: {rx,rz,y})
function band(a, b, N = 96, ru = 1) {
  const P = [], U = [], I = []
  for (let i = 0; i <= N; i++) {
    const t = i / N * TAU, p = ell(a.rx, a.rz, t, a.y), q = ell(b.rx, b.rz, t, b.y)
    P.push(p.x, p.y, p.z, q.x, q.y, q.z); U.push(i / N * ru, 0, i / N * ru, 1)
    if (i < N) { const n = i * 2; I.push(n, n + 1, n + 3, n, n + 3, n + 2) }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2))
  g.setIndex(I); g.computeVertexNormals(); return g
}
const dots = (list, colors, size) => {
  const P = [], C = [], c = new T.Color()
  list.forEach(([x, y, z]) => { P.push(x, y, z); c.set(colors[Math.floor(Math.random() * colors.length)]); C.push(c.r, c.g, c.b) })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3))
  return new T.Points(g, new T.PointsMaterial({ size, vertexColors: true, sizeAttenuation: true }))
}

/* ---------- pitch ---------- */
{
  const [c, g] = canvas(1050, 680)
  for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#2f9a4b' : '#27823f'; g.fillRect(i * 75, 0, 75, 680) }
  for (let i = 0; i < 9000; i++) { g.fillStyle = Math.random() < .5 ? '#ffffff08' : '#00000010'; g.fillRect(Math.random() * 1050, Math.random() * 680, 2, 2) }
  g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(3, 3, 1044, 674)
  g.beginPath(); g.moveTo(525, 0); g.lineTo(525, 680); g.stroke()
  g.beginPath(); g.arc(525, 340, 91.5, 0, TAU); g.stroke()
  g.fillStyle = '#fff'; g.beginPath(); g.arc(525, 340, 5, 0, TAU); g.fill();
  [0, 1].forEach(s => {
    const f = s ? -1 : 1, x0 = s ? 1050 : 0
    g.strokeRect(s ? 1050 - 165 : 0, 138.5, 165, 403); g.strokeRect(s ? 1050 - 55 : 0, 248.5, 55, 183)
    g.beginPath(); g.arc(x0 + f * 110, 340, 5, 0, TAU); g.fill()
    g.beginPath(); g.arc(x0 + f * 110, 340, 91.5, s ? PI - .93 : -.93, s ? PI + .93 : .93); g.stroke()
  })
  const t = new T.CanvasTexture(c); t.anisotropy = 8
  S.add(new T.Mesh(new T.PlaneGeometry(105, 68).rotateX(-PI / 2), new T.MeshLambertMaterial({ map: t })))
  const m = new T.Mesh(new T.PlaneGeometry(134, 92).rotateX(-PI / 2), new T.MeshLambertMaterial({ color: 0x1d5a31 })); m.position.y = -.05; S.add(m)
  const wm = new T.MeshLambertMaterial({ color: 0xffffff })
  ;[-1, 1].forEach(s => {
    ;[-3.66, 3.66].forEach(z => { const b = new T.Mesh(new T.BoxGeometry(.15, 2.44, .15), wm); b.position.set(s * 52.5, 1.22, z); S.add(b) })
    const bar = new T.Mesh(new T.BoxGeometry(.15, .15, 7.32), wm); bar.position.set(s * 52.5, 2.44, 0); S.add(bar)
  })
  // لوحات الإعلانات المضيئة حول الملعب
  const [ac, ag] = canvas(512, 32)
  ;['#00b4d8', '#f72585', '#ffd166', '#06d6a0', '#ffffff', '#ff7b00'].forEach((col, i) => { ag.fillStyle = col; ag.fillRect(i * 85.33, 0, 85.33, 32); ag.fillStyle = '#0009'; ag.fillRect(i * 85.33 + 14, 12, 57, 8) })
  const board = (len, x, z, ry) => {
    const tt = new T.CanvasTexture(ac); tt.wrapS = T.RepeatWrapping; tt.repeat.set(len / 12, 1)
    const m = new T.Mesh(new T.BoxGeometry(len, .9, .15), new T.MeshBasicMaterial({ map: tt })); m.position.set(x, .45, z); m.rotation.y = ry; S.add(m)
  }
  board(115, 0, -37.5, 0); board(115, 0, 37.5, 0); board(75, -57.5, 0, PI / 2); board(75, 57.5, 0, PI / 2)
}

/* ---------- stands ---------- */
const OUT = rowPos(ROWS * 2 - 1), OX = OUT.rx + .95, OZ = OUT.rz + .95   // حافة المدرج الخارجية
{
  const P = [], C = [], I = []
  const quad = (a, b, c, d, col) => { const n = P.length / 3; [a, b, c, d].forEach(v => { P.push(v.x, v.y, v.z); C.push(col.r, col.g, col.b) }); I.push(n, n + 1, n + 2, n, n + 2, n + 3) }
  const tr = new T.Color(0x8e9aa6), ai = new T.Color(0x3d4652), ri = new T.Color(0x56616d), N = 96, d = .95
  for (let g = 0; g < ROWS * 2; g++) {
    const a = rowPos(g), pv = g ? rowPos(g - 1) : null, yb = pv ? pv.y : -.1
    for (let i = 0; i < N; i++) {
      const t0 = i / N * TAU, t1 = (i + 1) / N * TAU, col = i % 8 === 0 ? ai : tr   // ممرات بين الأقسام
      quad(ell(a.rx, a.rz, t0, a.y), ell(a.rx + d, a.rz + d, t0, a.y), ell(a.rx + d, a.rz + d, t1, a.y), ell(a.rx, a.rz, t1, a.y), col)
      quad(ell(a.rx, a.rz, t0, yb), ell(a.rx, a.rz, t1, yb), ell(a.rx, a.rz, t1, a.y), ell(a.rx, a.rz, t0, a.y), ri)
      if (g === ROWS) quad(ell(pv.rx + d, pv.rz + d, t0, pv.y), ell(a.rx, a.rz, t0, pv.y), ell(a.rx, a.rz, t1, pv.y), ell(pv.rx + d, pv.rz + d, t1, pv.y), tr)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(C, 3)); geo.setIndex(I); geo.computeVertexNormals()
  S.add(new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })))
}

/* ---------- facade, roof ---------- */
{
  const [c, g] = canvas(512, 256)
  g.fillStyle = '#141b2e'; g.fillRect(0, 0, 512, 256)
  for (let x = 0; x < 512; x += 8) { g.fillStyle = '#26324e'; g.fillRect(x, 0, 2, 256) }
  ;[[28, 78, '#ff9fb2'], [96, 156, '#ffb26b'], [172, 232, '#ff9fb2']].forEach(([a, b, col]) => {
    for (let x = 0; x < 512; x += 8) { g.fillStyle = Math.random() < .82 ? col : '#34283f'; g.fillRect(x + 2, a, 5, b - a) }
  })
  const ft = tex(c); ft.repeat.set(1, 1)
  S.add(new T.Mesh(band({ rx: OX, rz: OZ, y: 0 }, { rx: OX, rz: OZ, y: 31 }, 96, 6), new T.MeshBasicMaterial({ map: ft, side: T.DoubleSide })))
  const ri = { rx: 78, rz: 60, y: 26 }, ro = { rx: OX + 2.5, rz: OZ + 2.5, y: 32 }
  S.add(new T.Mesh(band(ri, ro), new T.MeshLambertMaterial({ color: 0xcfd6e2, emissive: 0x20283a, side: T.DoubleSide })))
  S.add(new T.Mesh(band({ rx: ro.rx, rz: ro.rz, y: 30.5 }, { rx: ro.rx, rz: ro.rz, y: 33 }), new T.MeshLambertMaterial({ color: 0x8a94a6, side: T.DoubleSide })))
  S.add(new T.Mesh(band({ rx: 78, rz: 60, y: 25.2 }, { rx: 78, rz: 60, y: 26.4 }), new T.MeshBasicMaterial({ color: 0xfff2cf, side: T.DoubleSide })))
  const lights = new T.InstancedMesh(new T.SphereGeometry(.7, 6, 6), new T.MeshBasicMaterial({ color: 0xfffbe8 }), 96), o = new T.Object3D()
  for (let i = 0; i < 96; i++) { o.position.copy(ell(77.6, 59.6, i / 96 * TAU, 25)); o.updateMatrix(); lights.setMatrixAt(i, o.matrix) }
  S.add(lights)
}

/* ---------- surroundings ---------- */
{
  const ground = new T.Mesh(new T.CircleGeometry(1000, 48).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0x0d0b1f })); ground.position.y = -.4; S.add(ground)
  const [c, g] = canvas(256, 256), gr = g.createRadialGradient(128, 128, 20, 128, 128, 128)
  gr.addColorStop(0, '#9a5a86'); gr.addColorStop(.5, '#4b2c63'); gr.addColorStop(1, '#0d0b1f00')
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256)
  const glow = new T.Mesh(new T.PlaneGeometry(620, 620).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); glow.position.y = -.2; S.add(glow)
  const road = (k, w) => S.add(new T.Mesh(band({ rx: OX + k, rz: OZ + k, y: -.1 }, { rx: OX + k + w, rz: OZ + k + w, y: -.1 }), new T.MeshBasicMaterial({ color: 0x1a1428, side: T.DoubleSide })))
  road(50, 9); road(95, 9)
  const ring = (k, n, y, cols, size) => S.add(dots(Array.from({ length: n }, (_, i) => { const p = ell(OX + k, OZ + k, i / n * TAU, y); return [p.x, p.y, p.z] }), cols, size))
  ring(18, 120, 3.5, ['#ffd9a0', '#ffe9c8'], 2.4); ring(46, 160, .4, ['#ff9a3c', '#ffd166'], 1.6); ring(99, 220, .4, ['#ff9a3c', '#ffe08a'], 1.6)
  const city = Array.from({ length: 7000 }, () => { const r = 230 + Math.pow(Math.random(), .8) * 340, t = Math.random() * TAU; return [r * Math.cos(t) * 1.2, Math.random() * 6, r * Math.sin(t)] })
  S.add(dots(city, ['#ffd9a0', '#ffffff', '#9ad6ff', '#ff9f68', '#ffb3d1'], 1.5))
}

/* ---------- seats + crowd ---------- */
const TOT = ROWS * 2 * SEC * SEATS, ZERO = new T.Matrix4().makeScale(0, 0, 0)
const seats = new T.InstancedMesh(new T.BoxGeometry(.6, .5, .5), new T.MeshLambertMaterial(), TOT)
const crowd = new T.InstancedMesh(new T.CylinderGeometry(.2, .28, .75, 6), new T.MeshLambertMaterial(), TOT)
const realM = []
const tierCol = [new T.Color(0x2fa7bf), new T.Color(0x23799b)], hiCol = [new T.Color(0x86e8f7), new T.Color(0x62c3e0)]
const takenCol = new T.Color(0x2b3647), gold = new T.Color(0xffc233)
const booked = new Set(), cart = new Set()
let selId = -1, selSec = -1
const taken = id => isTakenId(id) || booked.has(id)
const secOf = id => (id >= ROWS * SEC * SEATS ? SEC : 0) + Math.floor(id / SEATS) % SEC
const secIds = sec => { const out = [], k = sec % SEC, t = sec < SEC ? 0 : 1; for (let r = 0; r < ROWS; r++) for (let j = 0; j < SEATS; j++) out.push(((t * ROWS + r) * SEC + k) * SEATS + j); return out }
function paint(id) {
  const t = id >= ROWS * SEC * SEATS ? 1 : 0
  seats.setColorAt(id, cart.has(id) ? gold : taken(id) ? takenCol : (secOf(id) === selSec ? hiCol : tierCol)[t])
  crowd.setMatrixAt(id, taken(id) && id !== selId ? realM[id] : ZERO)
}
const flush = () => { seats.instanceColor.needsUpdate = true; crowd.instanceMatrix.needsUpdate = true }
{
  const o = new T.Object3D(), shirts = ['#e63946', '#f5f5f5', '#2fa7bf', '#ffd166', '#f5f5f5', '#2b5d9b', '#ff9f68']
  for (let g = 0; g < ROWS * 2; g++) for (let k = 0; k < SEC; k++) for (let j = 0; j < SEATS; j++) {
    const id = (g * SEC + k) * SEATS + j, th = (k + (j + .5) / SEATS) * TAU / SEC, a = rowPos(g), p = ell(a.rx + .5, a.rz + .5, th, a.y)
    o.position.set(p.x, p.y + .25, p.z); o.lookAt(0, p.y + .25, 0); o.updateMatrix(); seats.setMatrixAt(id, o.matrix)
    o.position.y = p.y + .8; o.updateMatrix(); realM[id] = o.matrix.clone()
    crowd.setColorAt(id, new T.Color(shirts[Math.floor(Math.random() * shirts.length)])); paint(id)
  }
  S.add(seats, crowd); flush()
}

/* ---------- marker ---------- */
const mk = new T.Group()
mk.add(new T.Mesh(new T.CylinderGeometry(.14, .14, 14, 8), new T.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: .9 })).translateY(7))
mk.add(new T.Mesh(new T.SphereGeometry(.9, 12, 12), new T.MeshBasicMaterial({ color: 0xffd166 })).translateY(14.4))
S.add(mk)
const markerColor = () => mk.children.forEach(m => m.material.color.set(selId >= 0 && taken(selId) ? 0xff4d5e : 0xffd166))

/* ---------- camera state ---------- */
const st = { sec: 3, row: 6, seat: 6, mode: 'orbit', th: .9, ph: .95, dist: 250, yaw: 0, pit: 0, fov: 60, tr: null, focus: null, drag: false }
const tc = new T.PerspectiveCamera()
const poseOrbit = () => {
  const p = new T.Vector3(st.dist * Math.sin(st.ph) * Math.cos(st.th), st.dist * Math.cos(st.ph), st.dist * Math.sin(st.ph) * Math.sin(st.th))
  tc.position.copy(p); tc.lookAt(0, 0, 0); return { p, q: tc.quaternion.clone(), f: 50 }
}
const poseSeat = () => {
  const e = seatInfo(st.sec, st.row, st.seat).p.clone().add(new T.Vector3(0, 1.15, 0)), d = e.clone().negate(), h = Math.hypot(d.x, d.z)
  const q = new T.Quaternion().setFromEuler(new T.Euler(Math.atan2(d.y, h) + st.pit, Math.atan2(-d.x, -d.z) + st.yaw, 0, 'YXZ'))
  return { p: e, q, f: st.fov }
}
const pose = () => st.mode === 'orbit' ? poseOrbit() : poseSeat()
function go(mode) {
  const a = { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov }
  st.mode = mode; if (mode === 'seat') { st.yaw = 0; st.pit = 0; st.fov = 60 }
  st.tr = { a, b: pose(), t: 0 }; mk.visible = true
}

/* ---------- public API ---------- */
function select(sec, row, seat) {
  const old = selId, oldSec = selSec, i = seatInfo(sec, row, seat)
  Object.assign(st, { sec, row, seat }); selId = i.id; selSec = sec
  if (oldSec !== sec) { if (oldSec >= 0) secIds(oldSec).forEach(paint); secIds(sec).forEach(paint) }
  if (old >= 0) paint(old); paint(selId); flush()
  mk.position.copy(i.p); markerColor()
  if (st.mode === 'orbit') st.focus = i.th; else go('seat')
}
function setState(cartIds, bookedIds) {
  const ch = new Set([...cart, ...booked, ...cartIds, ...bookedIds])
  cart.clear(); booked.clear(); cartIds.forEach(x => cart.add(x)); bookedIds.forEach(x => booked.add(x))
  ch.forEach(paint); flush(); markerColor()
}
const setMode = m => { if (m !== st.mode) go(m) }

/* ---------- controls ---------- */
let lx = 0, ly = 0
const down = e => { st.drag = true; lx = e.clientX; ly = e.clientY; st.focus = null; cv.setPointerCapture(e.pointerId) }
const up = () => { st.drag = false }
const move = e => {
  if (!st.drag || st.tr) return
  const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY
  if (st.mode === 'orbit') { st.th -= dx * .006; st.ph = Math.min(1.45, Math.max(.25, st.ph - dy * .005)) }
  else { const k = st.fov / 60 * .005; st.yaw = Math.max(-2.4, Math.min(2.4, st.yaw + dx * k)); st.pit = Math.max(-.7, Math.min(.8, st.pit + dy * k)) }
}
const wheel = e => {
  e.preventDefault(); if (st.tr) return
  if (st.mode === 'orbit') st.dist = Math.min(420, Math.max(140, st.dist + e.deltaY * .25)); else st.fov = Math.min(70, Math.max(25, st.fov + e.deltaY * .04))
}
cv.addEventListener('pointerdown', down); cv.addEventListener('pointerup', up); cv.addEventListener('pointermove', move)
cv.addEventListener('wheel', wheel, { passive: false })
const off = { x: 0, y: 0, tx: 0, ty: 0 }
const applyOffset = () => {
  if (Math.abs(off.x) < .5 && Math.abs(off.y) < .5) cam.clearViewOffset()
  else cam.setViewOffset(innerWidth, innerHeight, off.x, off.y, innerWidth, innerHeight)
}
const resize = () => { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); applyOffset() }
addEventListener('resize', resize); resize()

/* ---------- loop ---------- */
let raf, alive = true, prev = performance.now()
function loop(now) {
  if (!alive) return
  const dt = Math.min(.05, (now - prev) / 1000); prev = now
  if (st.tr) {
    const t = st.tr; t.t = Math.min(1, t.t + dt / 1.5); const e = t.t < .5 ? 2 * t.t * t.t : 1 - Math.pow(-2 * t.t + 2, 2) / 2
    cam.position.lerpVectors(t.a.p, t.b.p, e); cam.quaternion.copy(t.a.q).slerp(t.b.q, e); cam.fov = t.a.f + (t.b.f - t.a.f) * e; cam.updateProjectionMatrix()
    if (t.t >= 1) { st.tr = null; mk.visible = st.mode === 'orbit' }
  } else {
    if (st.mode === 'orbit' && !st.drag) {
      if (st.focus !== null) { const d = Math.atan2(Math.sin(st.focus - st.th), Math.cos(st.focus - st.th)); st.th += d * Math.min(1, dt * 3); if (Math.abs(d) < .01) st.focus = null }
      else st.th += dt * .04
    }
    const p = pose(); cam.position.copy(p.p); cam.quaternion.copy(p.q)
    if (Math.abs(cam.fov - p.f) > .01) { cam.fov = p.f; cam.updateProjectionMatrix() }
  }
  if (Math.abs(off.x - off.tx) > .01 || Math.abs(off.y - off.ty) > .01) {
    const k = Math.min(1, dt * 6); off.x += (off.tx - off.x) * k; off.y += (off.ty - off.y) * k; applyOffset()
  }
  if (mk.visible) mk.children[1].scale.setScalar(1 + .15 * Math.sin(now / 220))
  R.render(S, cam); raf = requestAnimationFrame(loop)
}
raf = requestAnimationFrame(loop)

return {
  select, setMode, setState,
  setOffset(x, y) { off.tx = x; off.ty = y },
  dispose() {
    alive = false; cancelAnimationFrame(raf); removeEventListener('resize', resize)
    cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointerup', up)
    cv.removeEventListener('pointermove', move); cv.removeEventListener('wheel', wheel); R.dispose()
  }
}
}

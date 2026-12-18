import { Vector3 } from 'three'

export const SEC = 12, SEATS = 12, ROWS = 14, L = 'ABCDEFGHIJKL'
export const MAX_CART = 6

export const rowPos = g => {
  const u = g >= ROWS ? 1 : 0
  return { rx: 60 + g * .95 + u * 3, rz: 42 + g * .95 + u * 3, y: .6 + g * .78 + u * 1.6 }
}
export const ell = (rx, rz, th, y) => new Vector3(rx * Math.cos(th), y, rz * Math.sin(th))

// sec: 0..23 (0-11 سفلي، 12-23 علوي) | row: 1..14 | seat: 1..12
export const seatInfo = (sec, row, seat) => {
  const k = sec % SEC, tier = sec < SEC ? 0 : 1, g = tier * ROWS + row - 1, j = seat - 1
  const th = (k + (j + .5) / SEATS) * 2 * Math.PI / SEC, a = rowPos(g)
  return { k, tier, g, j, th, p: ell(a.rx + .5, a.rz + .5, th, a.y), id: (g * SEC + k) * SEATS + j }
}

// المقاعد المحجوزة مسبقاً (ثابتة وغير عشوائية بين الزيارات): ~38% من الملعب
export const isTakenId = id => {
  let h = Math.imul(id + 1, 0x9E3779B1)
  h ^= h >>> 15; h = Math.imul(h, 0x85EBCA6B); h ^= h >>> 13
  return (h >>> 0) / 4294967296 < .38
}

export const sideness = sec => Math.abs(Math.sin(((sec % SEC) + .5) * 2 * Math.PI / SEC))
export const priceOf = (sec, row) => Math.round((sec < SEC ? 110 : 55) * (.7 + .6 * sideness(sec)) * (1.12 - row * .012))
export const sectorName = sec => (sec < SEC ? 'سفلي ' : 'علوي ') + L[sec % SEC]

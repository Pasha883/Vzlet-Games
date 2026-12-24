import {palette} from './art.js'
import {CAMP_ART_KEYS} from './programs.js'

const INK = '#20163f'
const PAPER = '#fff6df'
const GOLD = '#ffdf49'
const KEY_SET = new Set(CAMP_ART_KEYS)

export const isProgramArt = key => KEY_SET.has(key)

function skyBands(rect, bands) {
  let y = 0
  for (const [h, col] of bands) {
    rect(0, y, 192, h, col)
    y += h
  }
}

function ditherBand(rect, y, h, colA, colB) {
  for (let py = y; py < y + h; py++) {
    for (let px = py % 2; px < 192; px += 2) {
      rect(px, py, 1, 1, py % 2 === 0 ? colA : colB)
    }
  }
}

function pineTree(poly, rect, x, y, h, trunkCol, darkCol, litCol) {
  rect(x - 1, y - 4, 3, 5, trunkCol)
  poly([[x, y - h], [x - Math.round(h * .4), y - 3], [x + Math.round(h * .4), y - 3]], darkCol)
  poly([[x, y - h], [x - Math.round(h * .28), y - 5], [x + Math.round(h * .1), y - 5]], litCol)
}

function thickLine(rect, x, y, u, v, col, w = 1) {
  const off = Math.floor(w / 2)
  const l = Math.max(Math.abs(u - x), Math.abs(v - y), 1)
  for (let i = 0; i <= l; i++) {
    const px = Math.round(x + (u - x) * i / l)
    const py = Math.round(y + (v - y) * i / l)
    rect(px - off, py - off, w, w, col)
  }
}

function pixelHeart(rect, cx, cy, fill, hi) {
  const rows = [
    '..OO...OO..',
    '.OHHO.OHHO.',
    'OHHHHOHHHHO',
    'OHHHHFHHHHO',
    'OHFFFFFFFHO',
    '.OFFFFFFFO.',
    '..OFFFFFO..',
    '...OFFFO...',
    '....OFO....',
    '.....O.....'
  ]
  const ox = cx - 5
  const oy = cy - 4
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y]
    for (let x = 0; x < row.length; x++) {
      const ch = row[x]
      if (ch === '.') continue
      const col = ch === 'O' ? INK : ch === 'H' ? hi : fill
      rect(ox + x, oy + y, 1, 1, col)
    }
  }
}

function drawTiltRing(rect, cx, cy, rx, ry, cosT, sinT, col, w = 2, side = 'all', steps = 160) {
  const off = Math.floor(w / 2)
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2
    const sa = Math.sin(a)
    if (side === 'back' && sa >= 0) continue
    if (side === 'front' && sa < 0) continue
    const lx = Math.cos(a) * rx
    const ly = sa * ry
    const px = Math.round(cx + lx * cosT - ly * sinT)
    const py = Math.round(cy + lx * sinT + ly * cosT)
    rect(px - off, py - off, w, w, col)
  }
}

function drawArc(rect, cx, cy, rx, ry, a0, a1, col, w = 2, steps = 48) {
  const off = Math.floor(w / 2)
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (a1 - a0) * (i / steps)
    const px = Math.round(cx + Math.cos(a) * rx)
    const py = Math.round(cy + Math.sin(a) * ry)
    rect(px - off, py - off, w, w, col)
  }
}

function drawHexOutline(rect, cx, cy, r, col) {
  const pts = []
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    pts.push([Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r)])
  }
  for (let i = 0; i < 6; i++) {
    const [x1, y1] = pts[i]
    const [x2, y2] = pts[(i + 1) % 6]
    thickLine(rect, x1, y1, x2, y2, col, 1)
  }
}

// === SERIES A: Точные науки и космос ===

function drawMath(t, f) {
  const {rect, oval, poly, star} = t
  const c = {
    s0: '#161142', s1: '#231b61', s2: '#332882', s3: '#4a3aa6',
    grid: '#2e2475', desk: '#2c1f63', deskHi: '#624ec2',
    gold: GOLD, amber: '#f29530', bronze: '#b85a32',
    cyan: '#52e8de', teal: '#209c9c', white: PAPER
  }
  skyBands(rect, [[20, c.s0], [18, c.s1], [18, c.s2], [24, c.s3]])
  ditherBand(rect, 19, 2, c.s1, c.s0)
  for (let x = 16; x < 192; x += 24) rect(x, 0, 1, 58, c.grid)
  for (let y = 14; y < 58; y += 16) rect(0, y, 192, 1, c.grid)
  // Distant geometric mountains
  poly([[0, 58], [28, 43], [58, 54], [96, 39], [134, 53], [164, 41], [192, 52], [192, 58]], c.s2)
  // Drafting desk
  rect(0, 58, 192, 22, c.desk)
  rect(0, 58, 192, 2, INK)
  rect(0, 60, 192, 2, c.deskHi)
  // Set-square triangle resting cleanly ON the desk (y=58)
  poly([[20, 59], [52, 59], [20, 29]], INK)
  poly([[22, 57], [48, 57], [22, 33]], c.teal)
  for (let rx = 25; rx <= 44; rx += 4) rect(rx, 55, 1, 2, c.white)
  for (let ry = 38; ry <= 54; ry += 4) rect(22, ry, 2, 1, c.white)
  poly([[26, 52], [37, 52], [26, 42]], INK)
  poly([[27, 51], [35, 51], [27, 44]], c.s3)
  // Compass divider right-mid, grounded on desk (y=58)
  thickLine(rect, 144, 24, 134, 59, INK, 4)
  thickLine(rect, 144, 24, 154, 59, INK, 4)
  thickLine(rect, 144, 24, 134, 59, c.cyan, 2)
  thickLine(rect, 144, 24, 154, 59, c.white, 2)
  oval(144, 22, 4, 4, INK)
  oval(144, 22, 2, 2, c.gold)
  // Hero isometric hexagonal crystal (center x=96, y=36) — 6 non-overlapping facets
  const top = [96, 14], ul = [76, 25], ur = [116, 25]
  const ll = [76, 47], lr = [116, 47], bot = [96, 58], ctr = [96, 36]
  poly([[96, 12], [118, 24], [118, 48], [96, 60], [74, 48], [74, 24]], INK)
  poly([top, ul, ctr], c.white)
  poly([top, ctr, ur], c.gold)
  poly([ul, ll, ctr], c.amber)
  poly([ur, ctr, lr], c.gold)
  poly([ll, bot, ctr], c.bronze)
  poly([ctr, lr, bot], c.amber)
  // Crisp inner facet creases
  thickLine(rect, 96, 14, 96, 58, INK, 1)
  thickLine(rect, 76, 25, 116, 47, INK, 1)
  thickLine(rect, 116, 25, 76, 47, INK, 1)
  // Inner pulsing cyan core diamond
  const r = [3, 4, 5, 4, 3, 2, 2, 3][f % 8]
  poly([[96, 36 - r - 1], [96 + r + 1, 36], [96, 36 + r + 1], [96 - r - 1, 36]], INK)
  poly([[96, 36 - r], [96 + r, 36], [96, 36 + r], [96 - r, 36]], c.cyan)
  rect(95, 35, 2, 2, c.white)
  // Orbiting coordinate sparkle safely outside crystal silhouette
  const pts = [[67, 20], [82, 10], [110, 10], [125, 20], [125, 48], [112, 56], [80, 56], [67, 48]]
  const [ox, oy] = pts[f % 8]
  star(ox, oy, 2, c.cyan)
  star(166, 16, f % 4 < 2 ? 2 : 1, c.gold)
}

function drawPhysics(t, f) {
  const {rect, oval, box, star} = t
  const c = {
    s0: '#121847', s1: '#1b2b6b', s2: '#23458c', s3: '#2c64a8',
    tower: '#41307d', towerHi: '#6b56b8', bench: '#261b54', benchTop: '#5680c7',
    cyan: '#52f7e8', teal: '#1cb5b8', gold: GOLD, amber: '#f29330',
    pink: '#ff639e', white: PAPER
  }
  skyBands(rect, [[18, c.s0], [18, c.s1], [18, c.s2], [26, c.s3]])
  ditherBand(rect, 17, 2, c.s1, c.s0)
  // Oscilloscope sine wave in distant sky
  for (let x = 8; x < 184; x += 2) {
    const wy = 24 + Math.round(5 * Math.sin(x * .12))
    rect(x, wy, 2, 1, c.s2)
  }
  // Bench drawn FIRST so coils & atom pedestal rest cleanly ON it
  rect(0, 60, 192, 20, c.bench)
  rect(0, 60, 192, 2, INK)
  rect(0, 62, 192, 2, c.benchTop)
  // Midground induction coils left & right resting on y=62
  for (const cx of [36, 156]) {
    box(cx - 9, 53, 18, 10, c.tower, INK, 2)
    rect(cx - 7, 55, 14, 2, c.towerHi)
    rect(cx - 4, 28, 8, 26, INK)
    rect(cx - 3, 29, 6, 24, c.towerHi)
    for (let ry = 32; ry < 51; ry += 4) rect(cx - 3, ry, 6, 1, c.cyan)
    oval(cx, 26, 8, 4, INK)
    oval(cx, 26, 6, 2, c.cyan)
    rect(cx - 3, 25, 3, 1, c.white)
  }

  // Hero Atom pedestal resting cleanly on bench
  box(82, 55, 28, 8, c.tower, INK, 2)
  rect(86, 57, 20, 2, c.cyan)

  // Smooth tilted orbital rings split back/front around nucleus
  const cosT = 0.906, sinT = 0.423 // ~25 deg
  const rx = 25, ry = 9, cx = 96, cy = 36
  // Back halves (behind nucleus)
  drawTiltRing(rect, cx, cy, rx, ry, cosT, sinT, INK, 4, 'back', 160)
  drawTiltRing(rect, cx, cy, rx, ry, cosT, -sinT, INK, 4, 'back', 160)
  drawTiltRing(rect, cx, cy, rx, ry, cosT, sinT, c.cyan, 2, 'back', 160)
  drawTiltRing(rect, cx, cy, rx, ry, cosT, -sinT, c.pink, 2, 'back', 160)

  // Central glowing nucleus
  oval(cx, cy, 9, 9, INK)
  oval(cx, cy, 7, 7, c.amber)
  oval(cx - 1, cy - 1, 5, 5, c.gold)
  oval(cx - 2, cy - 2, 2, 2, c.white)

  // Front halves (in front of nucleus)
  drawTiltRing(rect, cx, cy, rx, ry, cosT, sinT, INK, 4, 'front', 160)
  drawTiltRing(rect, cx, cy, rx, ry, cosT, -sinT, INK, 4, 'front', 160)
  drawTiltRing(rect, cx, cy, rx, ry, cosT, sinT, c.cyan, 2, 'front', 160)
  drawTiltRing(rect, cx, cy, rx, ry, cosT, -sinT, c.pink, 2, 'front', 160)

  // Orbiting electrons matching exact ring coordinates across 8 frames
  const a1 = (f / 8) * Math.PI * 2
  const a2 = ((f + 4) / 8) * Math.PI * 2
  const e1x = Math.round(cx + Math.cos(a1) * rx * cosT - Math.sin(a1) * ry * sinT)
  const e1y = Math.round(cy + Math.cos(a1) * rx * sinT + Math.sin(a1) * ry * cosT)
  const e2x = Math.round(cx + Math.cos(a2) * rx * cosT + Math.sin(a2) * ry * sinT)
  const e2y = Math.round(cy - Math.cos(a2) * rx * sinT + Math.sin(a2) * ry * cosT)
  oval(e1x, e1y, 3, 3, INK); oval(e1x, e1y, 2, 2, c.gold); rect(e1x - 1, e1y - 1, 1, 1, c.white)
  oval(e2x, e2y, 3, 3, INK); oval(e2x, e2y, 2, 2, c.white); rect(e2x, e2y, 1, 1, c.cyan)
  // Coil sparks
  star(36, 17, f % 2 === 0 ? 2 : 1, c.cyan)
  star(156, 17, f % 2 === 1 ? 2 : 1, c.gold)
}

function drawAstronomy(t, f) {
  const {rect, oval, poly, star} = t
  const c = {
    s0: '#130c3a', s1: '#1e1554', s2: '#2e2073', s3: '#453194',
    h1: '#2b1e63', h2: '#563da8', dome: '#6e52c9', domeHi: '#9a7ef0',
    brass: '#f29530', gold: GOLD, tube: '#d8e3ff', white: PAPER,
    skyGlint: '#7ce8ff', coral: '#ff69a8'
  }
  skyBands(rect, [[18, c.s0], [18, c.s1], [16, c.s2], [28, c.s3]])
  ditherBand(rect, 17, 2, c.s1, c.s0)
  ditherBand(rect, 35, 2, c.s2, c.s1)
  for (const [sx, sy] of [[14, 9], [28, 22], [44, 11], [62, 18], [79, 8], [96, 25], [118, 12], [174, 11], [182, 31], [53, 35], [134, 32]]) {
    rect(sx, sy, 1, 1, c.tube)
  }
  for (const [sx, sy, phase] of [[24, 14, 0], [72, 14, 3], [138, 10, 5], [178, 22, 2]]) {
    const r = ((f + phase) % 8) < 2 ? 2 : 1
    star(sx, sy, r, r > 1 ? c.gold : c.white)
  }
  const mx = 164 - f * 5, my = 7 + f * 2
  if (f >= 1 && f <= 6) {
    thickLine(rect, mx, my, mx + 7, my - 3, c.coral, 2)
    thickLine(rect, mx, my, mx + 3, my - 1, c.white, 1)
    rect(mx, my, 2, 2, c.gold)
  }
  // Ringed Saturn with proper back/front elliptical ring
  const cosS = 0.94, sinS = -0.34
  drawTiltRing(rect, 156, 21, 15, 4, cosS, sinS, INK, 4, 'back', 120)
  drawTiltRing(rect, 156, 21, 15, 4, cosS, sinS, c.gold, 2, 'back', 120)
  oval(156, 21, 9, 9, INK)
  oval(156, 21, 7, 7, c.coral)
  oval(155, 19, 5, 5, c.brass)
  oval(153, 18, 3, 2, c.gold)
  drawTiltRing(rect, 156, 21, 15, 4, cosS, sinS, INK, 4, 'front', 120)
  drawTiltRing(rect, 156, 21, 15, 4, cosS, sinS, c.gold, 2, 'front', 120)

  // Mountain ridges
  poly([[0, 80], [0, 52], [28, 44], [54, 54], [84, 46], [116, 56], [148, 43], [192, 49], [192, 80]], c.h1)
  poly([[0, 80], [0, 62], [36, 56], [74, 62], [118, 57], [156, 53], [192, 59], [192, 80]], c.h2)

  // Unified observatory dome (NO internal horizontal black seam!)
  oval(158, 52, 16, 14, INK)
  rect(142, 52, 32, 15, INK)
  oval(158, 52, 14, 12, c.dome)
  oval(155, 49, 10, 8, c.domeHi)
  rect(144, 51, 28, 14, c.dome)
  rect(144, 51, 9, 14, c.domeHi)
  // Dome shutter slit & window
  rect(155, 41, 4, 11, INK)
  rect(155, 56, 6, 8, INK)
  rect(156, 57, 4, 6, c.gold)
  rect(158, 37, 2, 2, f % 4 < 2 ? c.coral : c.gold)
  poly([[0, 80], [0, 68], [46, 63], [98, 66], [142, 62], [192, 66], [192, 80]], INK)

  // Hero telescope (center x=72..126) with centered tripod
  thickLine(rect, 99, 46, 85, 70, INK, 4)
  thickLine(rect, 99, 46, 113, 70, INK, 4)
  thickLine(rect, 99, 46, 99, 71, INK, 3)
  thickLine(rect, 99, 46, 85, 70, c.brass, 2)
  thickLine(rect, 99, 46, 113, 70, c.brass, 2)
  thickLine(rect, 99, 46, 99, 71, c.gold, 1)
  oval(99, 46, 5, 5, INK)
  oval(99, 46, 3, 3, c.gold)
  // Tapered optical tube
  poly([[75, 51], [115, 22], [126, 35], [84, 60]], INK)
  poly([[77, 51], [115, 24], [124, 34], [84, 58]], c.tube)
  poly([[77, 51], [115, 24], [119, 28], [81, 55]], c.white)
  // Brass mounting bands
  poly([[89, 43], [93, 40], [99, 47], [95, 50]], c.brass)
  poly([[105, 31], [109, 28], [116, 36], [112, 39]], c.brass)
  // Aligned eyepiece cup
  poly([[71, 54], [78, 49], [83, 55], [76, 60]], INK)
  poly([[73, 54], [78, 51], [81, 55], [76, 58]], c.gold)
  // Angled objective dew-shield & glowing cyan lens
  poly([[114, 21], [120, 19], [129, 31], [123, 37]], INK)
  poly([[116, 22], [120, 21], [127, 31], [123, 35]], c.brass)
  poly([[118, 23], [121, 22], [126, 30], [123, 32]], c.skyGlint)
  rect(119, 24, 2, 3, c.white)
  const gl = [0, 1, 2, 3, 2, 1, 0, 0][f % 8]
  if (gl > 0) star(125, 22, gl, c.white)
}

function drawInformatics(t, f) {
  const {rect, box, star} = t
  const c = {
    s0: '#140f3b', s1: '#1f1859', s2: '#2d2478', s3: '#3c3194',
    pcb: '#1b666b', trace: '#2db59e', mint: '#4cf5c6',
    caseCol: '#c2c8f5', caseSh: '#7d84bf', white: PAPER,
    gold: GOLD, coral: '#ff5e8e'
  }
  skyBands(rect, [[20, c.s0], [18, c.s1], [18, c.s2], [24, c.s3]])
  // Subtle circuit traces in sky
  for (let i = 0; i < 6; i++) {
    const x = 14 + i * 30
    rect(x, 12 + (i % 2) * 8, 16, 1, c.s2)
    rect(x + 16, 12 + (i % 2) * 8, 1, 18, c.s2)
    rect(x + 15, 30 + (i % 2) * 8, 3, 3, c.trace)
  }
  // Midground PCB floor with continuous horizontal bus trace
  rect(0, 56, 192, 24, c.pcb)
  rect(0, 56, 192, 2, INK)
  rect(0, 64, 192, 2, c.trace)
  rect(0, 72, 192, 1, c.trace)
  for (let x = 12; x < 188; x += 24) {
    rect(x, 64, 2, 9, c.trace)
    rect(x - 1, 72, 4, 3, c.mint)
  }
  // Animated data pulses riding directly along the PCB bus (y=64)
  const px1 = 10 + f * 20
  const px2 = 176 - f * 20
  rect(px1, 63, 7, 4, c.gold)
  rect(px2, 63, 7, 4, c.mint)

  // Hero retro computer shifted left (x=62..112) with clear gap before microchip
  // Monitor housing
  box(65, 14, 44, 32, c.caseCol, INK, 2)
  rect(103, 16, 4, 28, c.caseSh)
  rect(67, 42, 40, 2, c.caseSh)
  // Monitor neck/stand
  rect(81, 45, 12, 6, INK)
  rect(83, 46, 8, 4, c.caseSh)
  // Screen bezel
  box(70, 18, 34, 22, '#131d40', INK, 2)
  // Code bars on terminal screen
  rect(74, 22, 12, 2, c.mint)
  rect(74, 26, 20, 2, c.trace)
  rect(74, 30, 9, 2, c.gold)
  rect(85, 30, 11, 2, c.coral)
  rect(74, 34, 15, 2, c.mint)
  // Blinking terminal cursor & progress bar (8 frames)
  if (f % 4 < 2) rect(91, 34, 3, 3, c.white)
  rect(74, 37, 4 + (f % 8) * 3, 1, c.gold)
  // Keyboard base grounded on PCB
  box(62, 50, 50, 11, c.caseCol, INK, 2)
  rect(64, 57, 46, 2, c.caseSh)
  for (let kx = 67; kx < 107; kx += 5) {
    rect(kx, 53, 3, 2, c.s2)
    rect(kx + 1, 55, 3, 1, c.s2)
  }
  // Gold microchip standing cleanly right of monitor (x=118..136, clear 9px gap!)
  box(118, 33, 18, 25, c.pcb, INK, 1)
  for (let py = 37; py <= 52; py += 5) rect(117, py, 20, 2, c.gold)
  box(121, 34, 12, 22, c.s1, INK, 2)
  rect(124, 38, 6, 14, c.mint)
  rect(125, 40, 2, 10, c.white)
  star(57, 20, f % 8 < 3 ? 2 : 1, c.mint)
}

// === SERIES B: Технологии и лаборатория ===

function drawRobotics(t, f) {
  const {rect, oval, poly, box, star} = t
  const c = {
    s0: '#1f1447', s1: '#352270', s2: '#503294', s3: '#6f42b8',
    wall: '#402c78', gear: '#f29b30', gold: GOLD,
    coral: '#ff6647', red: '#cf3838', steel: '#b8c9f0', steelSh: '#7382ba',
    visor: '#52f7e4', white: PAPER
  }
  skyBands(rect, [[18, c.s0], [18, c.s1], [18, c.s2], [26, c.s3]])
  // Blueprint schematic lines & distant workshop roof
  poly([[0, 58], [0, 44], [34, 44], [48, 34], [62, 44], [192, 44], [192, 58]], c.wall)
  box(16, 12, 34, 22, c.s1, INK, 1)
  rect(18, 14, 30, 18, c.s2)
  rect(26, 14, 1, 18, c.s1); rect(36, 14, 1, 18, c.s1)
  rect(18, 22, 30, 1, c.s1)
  thickLine(rect, 21, 27, 32, 19, c.visor, 1)
  thickLine(rect, 32, 19, 44, 24, c.visor, 1)
  // Bench
  rect(0, 58, 192, 22, '#2d1e5c')
  rect(0, 58, 192, 2, INK)
  rect(0, 60, 192, 2, c.steelSh)

  // Rotating brass gear cleanly right of robot (x=126, y=42, clear gap on all 8 frames!)
  const gx0 = 126, gy0 = 42
  const rot = f % 8
  for (let i = 0; i < 8; i++) {
    const a = (i / 8 + rot / 32) * Math.PI * 2
    const tx = gx0 + Math.round(Math.cos(a) * 10)
    const ty = gy0 + Math.round(Math.sin(a) * 10)
    rect(tx - 3, ty - 3, 6, 6, INK)
  }
  oval(gx0, gy0, 10, 10, INK)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8 + rot / 32) * Math.PI * 2
    const tx = gx0 + Math.round(Math.cos(a) * 10)
    const ty = gy0 + Math.round(Math.sin(a) * 10)
    rect(tx - 2, ty - 2, 4, 4, c.gear)
  }
  oval(gx0, gy0, 8, 8, c.gold)
  oval(gx0, gy0, 4, 4, INK)
  oval(gx0, gy0, 2, 2, c.steelSh)

  // Hero Robot shifted left (center x=88, arms x=64..112)
  rect(87, 10, 2, 10, INK)
  oval(88, 9, 3, 3, INK)
  oval(88, 9, 2, 2, f % 4 < 2 ? c.visor : c.gold)
  // Head
  box(72, 18, 32, 19, c.steel, INK, 2)
  rect(74, 33, 28, 2, c.steelSh)
  // Visor screen
  box(76, 22, 24, 10, INK, INK, 1)
  const scanX = [79, 82, 86, 90, 93, 90, 86, 82][f % 8]
  rect(78, 25, 4, 4, c.visor)
  rect(94, 25, 4, 4, c.visor)
  rect(scanX, 26, 3, 2, c.white)
  // Neck joint
  rect(83, 36, 10, 4, INK)
  rect(85, 37, 6, 2, c.steelSh)
  // Torso
  box(70, 39, 36, 21, c.coral, INK, 2)
  rect(72, 55, 32, 3, c.red)
  box(79, 43, 18, 10, c.s1, INK, 1)
  rect(81, 46, 5, 4, c.gold)
  rect(88, 46, 7, 2, c.visor)
  // Arms
  box(63, 41, 8, 14, c.steel, INK, 2)
  box(105, 41, 8, 14, c.steel, INK, 2)
  // Treads grounded on bench
  box(68, 59, 40, 8, c.s0, INK, 2)
  for (let wx = 72; wx < 105; wx += 8) oval(wx, 63, 3, 3, c.steelSh)
  star(132, 20, f % 4 === 0 ? 2 : 1, c.gold)
}

function drawGamedev(t, f) {
  const {rect, oval, box, star} = t
  const c = {
    s0: '#190d42', s1: '#32166e', s2: '#66249c', s3: '#b83c94',
    grid: '#d966b5', pad: '#e3e6ff', padSh: '#9298d4',
    pink: '#ff427d', cyan: '#45ecff', gold: GOLD, amber: '#f08b28', white: PAPER
  }
  skyBands(rect, [[18, c.s0], [18, c.s1], [18, c.s2], [26, c.s3]])
  // Synthwave perspective grid floor
  rect(0, 56, 192, 24, c.s0)
  rect(0, 56, 192, 2, c.cyan)
  for (let y = 60; y < 80; y += 5) rect(0, y, 192, 1, c.s2)
  for (let x = 16; x < 180; x += 24) rect(x, 58, 1, 22, c.s2)
  // Floating pixel question/item blocks
  box(26, 36, 20, 12, c.gold, INK, 2)
  rect(28, 38, 16, 2, c.white)
  rect(34, 41, 4, 4, c.amber)
  box(146, 32, 20, 12, c.cyan, INK, 2)
  rect(148, 34, 16, 2, c.white)
  rect(154, 37, 4, 4, c.s1)

  // Hero Pixel Gamepad — sculpted symmetric silhouette (x=66..126)
  // Outer outline
  oval(78, 49, 12, 12, INK)
  oval(114, 49, 12, 12, INK)
  rect(74, 28, 44, 26, INK)
  oval(76, 38, 11, 10, INK)
  oval(116, 38, 11, 10, INK)
  // Inner shell fill
  oval(78, 49, 10, 10, c.padSh)
  oval(114, 49, 10, 10, c.padSh)
  oval(78, 47, 10, 10, c.pad)
  oval(114, 47, 10, 10, c.pad)
  rect(74, 30, 44, 20, c.pad)
  rect(76, 50, 40, 2, c.padSh)
  oval(76, 38, 9, 8, c.pad)
  oval(116, 38, 9, 8, c.pad)
  rect(75, 30, 42, 2, c.white)
  // D-pad left
  rect(72, 37, 12, 6, INK)
  rect(75, 34, 6, 12, INK)
  rect(73, 38, 10, 4, c.s1)
  rect(76, 35, 4, 10, c.s1)
  // Center start/select
  rect(91, 41, 4, 2, c.padSh)
  rect(97, 41, 4, 2, c.padSh)
  // Action buttons well-spaced on right (NO collision with bottom shadow!)
  oval(114, 34, 3, 3, INK); oval(114, 34, 2, 2, f % 4 < 2 ? c.gold : c.amber)
  oval(120, 40, 3, 3, INK); oval(120, 40, 2, 2, f % 4 >= 2 ? c.pink : c.s2)
  oval(108, 40, 3, 3, INK); oval(108, 40, 2, 2, c.cyan)
  oval(114, 45, 3, 3, INK); oval(114, 45, 2, 2, c.gold)

  // Spinning golden coin floating above gamepad
  const w = [6, 4, 2, 4, 6, 4, 2, 4][f % 8]
  const bob = [0, -1, -2, -1, 0, 1, 2, 1][f % 8]
  oval(96, 15 + bob, w + 1, 7, INK)
  oval(96, 15 + bob, w, 5, c.gold)
  if (w >= 4) rect(95, 12 + bob, 2, 6, c.white)
  // Crisp symmetric pixel heart left of coin
  pixelHeart(rect, 69, 17, c.pink, c.white)
  star(126, 17, f % 4 === 0 ? 2 : 1, c.white)
}

function drawChemistry(t, f) {
  const {rect, oval, poly, box, star} = t
  const c = {
    s0: '#161645', s1: '#202666', s2: '#294085', s3: '#345c9e',
    shelf: '#6642a8', bench: '#2d1c5e', benchTop: '#8e66cf',
    glass: '#b8f2ff', white: PAPER, liqA: '#42f59b', liqB: '#18b87d',
    pink: '#ff63a8', amber: '#ffb547', gold: GOLD
  }
  skyBands(rect, [[20, c.s0], [18, c.s1], [16, c.s2], [26, c.s3]])
  ditherBand(rect, 19, 2, c.s1, c.s0)
  // Subtle hexagonal molecular rings in background sky
  drawHexOutline(rect, 76, 16, 7, c.s2)
  drawHexOutline(rect, 120, 12, 6, c.s2)
  drawHexOutline(rect, 40, 44, 6, c.s2)
  drawHexOutline(rect, 156, 44, 7, c.s2)
  // Left & right shelves
  rect(14, 24, 46, 3, INK); rect(15, 25, 44, 2, c.shelf)
  for (const [bx, col] of [[18, c.pink], [30, c.amber], [42, c.liqA]]) {
    box(bx, 12, 9, 13, c.glass, INK, 1); rect(bx + 2, 17, 5, 6, col); rect(bx + 2, 9, 5, 3, INK)
  }
  rect(140, 22, 40, 3, INK); rect(141, 23, 38, 2, c.shelf)
  box(147, 9, 10, 14, c.glass, INK, 1); rect(149, 14, 6, 7, c.amber)
  box(162, 13, 8, 10, c.glass, INK, 1); rect(164, 17, 4, 4, c.liqB)

  // Lab bench
  rect(0, 58, 192, 22, c.bench)
  rect(0, 58, 192, 2, INK)
  rect(0, 60, 192, 2, c.benchTop)

  // Retort stand cleanly to the RIGHT of the round flask (pole at x=128, base x=106..134)
  rect(127, 16, 4, 46, INK); rect(128, 17, 2, 44, c.benchTop)
  rect(106, 61, 28, 4, INK); rect(107, 62, 26, 2, c.shelf)
  // Horizontal clamp arm holding round flask neck
  rect(116, 30, 13, 4, INK); rect(117, 31, 11, 2, c.benchTop)

  // Connecting bent distillation tube (centered strokes)
  thickLine(rect, 86, 20, 99, 11, INK, 4)
  thickLine(rect, 99, 11, 113, 24, INK, 4)
  thickLine(rect, 86, 20, 99, 11, c.glass, 2)
  thickLine(rect, 99, 11, 113, 24, c.glass, 2)

  // Main Erlenmeyer flask (center x=86)
  poly([[80, 22], [92, 22], [92, 34], [105, 58], [103, 64], [69, 64], [67, 58], [80, 34]], INK)
  poly([[82, 24], [90, 24], [90, 35], [102, 58], [101, 62], [71, 62], [70, 58], [82, 35]], c.glass)
  poly([[76, 46], [96, 46], [102, 58], [101, 62], [71, 62], [70, 58]], c.liqB)
  poly([[76, 46], [94, 46], [98, 56], [86, 60], [70, 58]], c.liqA)
  rect(77, 46, 18, 2, c.white)
  thickLine(rect, 82, 37, 74, 54, c.white, 1)
  // Stopper cap
  rect(79, 19, 14, 4, INK)
  rect(81, 20, 10, 2, c.shelf)

  // Secondary round-bottom flask (center x=113, y=47) with clipped liquid!
  oval(113, 47, 12, 12, INK); rect(108, 24, 10, 14, INK)
  oval(113, 47, 10, 10, c.glass); rect(110, 25, 6, 13, c.glass)
  rect(107, 23, 12, 4, INK); rect(109, 24, 8, 2, c.shelf)
  for (let dy = 0; dy <= 10; dy++) {
    const half = Math.floor(Math.sqrt(Math.max(0, 9.6 * 9.6 - dy * dy)))
    if (half <= 0) continue
    const col = dy < 3 ? c.amber : c.pink
    rect(113 - half, 47 + dy, half * 2 + 1, 1, col)
  }
  rect(104, 46, 18, 1, c.white)
  rect(108, 41, 2, 5, c.white)

  // Animated rising bubbles + gentle steam
  const b1 = 60 - ((f * 3) % 24)
  const b2 = 60 - (((f + 3) * 3) % 24)
  const b3 = 55 - (((f + 5) * 2) % 14)
  if (b1 > 34) { oval(83, b1, 2, 2, c.white); rect(83, b1, 1, 1, c.liqA) }
  if (b2 > 36) { oval(90, b2, 2, 2, c.gold); rect(90, b2, 1, 1, c.white) }
  if (b3 > 42) { rect(113, b3, 2, 2, c.white) }
  const puff = f % 8
  if (puff < 6) oval(99 + (puff % 2), 8 - Math.floor(puff / 2), 2, 1, puff < 3 ? c.liqA : c.glass)
  star(64, 34, f % 4 === 0 ? 2 : 1, c.gold)
}

function drawBiology(t, f) {
  const {rect, oval, poly, box, star} = t
  const c = {
    s0: '#172b52', s1: '#214873', s2: '#2e728c', s3: '#45a1a6',
    leafDark: '#236e5c', leafMid: '#37b576', leafHi: '#8cf28a',
    brass: '#f29530', gold: GOLD, body: '#e6ecff', bodySh: '#94a7d6',
    white: PAPER, teal: '#4ce8d8'
  }
  skyBands(rect, [[18, c.s0], [18, c.s1], [18, c.s2], [26, c.s3]])
  // Conservatory greenhouse arches
  for (let ax = 12; ax < 185; ax += 36) {
    oval(ax + 16, 26, 16, 16, c.s1)
    rect(ax, 26, 32, 34, c.s1)
    oval(ax + 16, 27, 13, 13, c.s2)
    rect(ax + 3, 27, 26, 32, c.s2)
  }
  for (const [lx, ly] of [[24, 58], [40, 56], [156, 56], [172, 59]]) {
    oval(lx, ly - 10, 10, 12, c.leafDark)
    oval(lx - 2, ly - 13, 7, 8, c.leafMid)
  }
  // Bench
  rect(0, 60, 192, 20, c.leafDark)
  rect(0, 60, 192, 2, INK)
  rect(0, 62, 192, 2, c.leafMid)

  // Hero Microscope (aligned cleanly: base x=72..106, C-arm connected to stage & optical tube)
  // Horseshoe brass base
  box(72, 56, 34, 8, c.brass, INK, 2)
  rect(74, 57, 30, 2, c.gold)
  // Smooth C-arm rising from base
  poly([[96, 26], [104, 26], [107, 37], [104, 57], [96, 57], [99, 37], [95, 31], [89, 31], [89, 26]], INK)
  poly([[97, 28], [102, 28], [105, 37], [102, 55], [98, 55], [101, 37], [96, 29], [90, 29], [90, 28]], c.body)
  // Horizontal arm bracket to stage
  rect(88, 43, 12, 4, INK)
  rect(89, 44, 10, 2, c.bodySh)
  // Focus knob on C-arm
  oval(102, 34, 4, 4, INK)
  oval(102, 34, 2, 2, c.gold)
  // Vertical aligned optical tube above specimen slide
  box(80, 14, 11, 22, c.body, INK, 2)
  rect(87, 16, 2, 18, c.bodySh)
  // Brass eyepiece cap & objective turret
  box(79, 10, 13, 5, c.gold, INK, 1)
  box(81, 34, 9, 5, c.brass, INK, 1)
  rect(84, 38, 3, 2, INK)
  // Specimen stage & glowing teal glass slide
  rect(73, 43, 25, 4, INK)
  rect(74, 44, 23, 2, c.bodySh)
  rect(78, 41, 15, 2, c.teal)
  // Mirror lamp directly below specimen slide (animated glow)
  const glow = f % 4 < 2 ? c.gold : c.teal
  rect(84, 47, 3, 4, glow)
  oval(85, 52, 4, 3, INK)
  oval(85, 52, 2, 2, glow)

  // Botanical sprout with curved stem rising cleanly from bench (x=114..132)
  thickLine(rect, 116, 60, 119, 48, INK, 4)
  thickLine(rect, 116, 60, 119, 48, c.leafDark, 2)
  poly([[116, 49], [118, 36], [129, 28], [134, 38], [126, 49], [118, 52]], INK)
  poly([[118, 48], [120, 37], [128, 30], [132, 38], [125, 47], [119, 50]], c.leafMid)
  poly([[118, 48], [120, 37], [128, 30], [124, 42]], c.leafHi)
  thickLine(rect, 118, 49, 128, 33, c.leafDark, 1)
  // Rising pollen/spore motes
  const m1 = 44 - f * 3
  const m2 = 38 - ((f + 4) % 8) * 3
  rect(128 + (f % 2), m1, 2, 2, c.leafHi)
  rect(112 - (f % 2), m2, 2, 2, c.gold)
  star(72, 22, f % 4 === 0 ? 2 : 1, c.white)
}

// === SERIES C: Человек, природа и Земля ===

function drawMedicine(t, f) {
  const {rect, oval, box, star} = t
  const c = {
    s0: '#14204d', s1: '#1d3673', s2: '#295799', s3: '#3b7ec2',
    panel: '#cad8ff', panelSh: '#8ca1de', screen: '#121b42',
    teal: '#4ef5d6', mint: '#21b8a8', coral: '#ff527e', pink: '#ff9ec2',
    white: PAPER, gold: GOLD
  }
  skyBands(rect, [[18, c.s0], [18, c.s1], [18, c.s2], [26, c.s3]])
  // Clinic bench
  rect(0, 58, 192, 22, '#223b75')
  rect(0, 58, 192, 2, INK)
  rect(0, 60, 192, 2, c.panelSh)
  // Midground first-aid kit & vial
  box(26, 44, 14, 15, c.panel, INK, 2)
  rect(31, 47, 4, 8, c.coral); rect(29, 49, 8, 4, c.coral)
  box(152, 46, 12, 13, c.teal, INK, 2)
  rect(155, 48, 6, 4, c.white)

  // Hero ECG Monitor (x=66..106)
  box(66, 22, 40, 34, c.panel, INK, 2)
  rect(68, 52, 36, 2, c.panelSh)
  box(70, 26, 32, 22, c.screen, INK, 2)
  // Crisp ECG waveform + pulse dot riding exact line segments
  thickLine(rect, 72, 38, 80, 38, c.mint, 1)
  thickLine(rect, 80, 38, 83, 30, c.mint, 1)
  thickLine(rect, 83, 30, 87, 44, c.mint, 1)
  thickLine(rect, 87, 44, 90, 38, c.mint, 1)
  thickLine(rect, 90, 38, 100, 38, c.mint, 1)
  const scanPts = [[73, 38], [77, 38], [81, 35], [83, 30], [87, 44], [90, 38], [95, 38], [99, 38]]
  const [px, py] = scanPts[f % 8]
  rect(px - 1, py - 1, 3, 3, c.teal)
  rect(px, py, 1, 1, c.white)
  // Monitor stand & blinking status LED
  rect(81, 56, 10, 5, INK); rect(83, 56, 6, 4, c.panelSh)
  rect(71, 50, 3, 2, f % 4 < 2 ? c.coral : c.gold)

  // Crisp pulsing pixel heart right of monitor (x=121, y=31)
  const beat = (f === 2 || f === 3) ? -1 : 0
  pixelHeart(rect, 121, 31 + beat, c.coral, c.pink)
  // Clean two-tone pill capsule resting on the clinic desk (x=112..130, y=50..59)
  oval(115, 55, 5, 5, INK)
  oval(127, 55, 5, 5, INK)
  rect(115, 50, 12, 11, INK)
  oval(115, 55, 3, 3, c.coral)
  rect(115, 52, 6, 7, c.coral)
  oval(127, 55, 3, 3, c.white)
  rect(121, 52, 6, 7, c.white)
  rect(115, 53, 5, 1, c.pink)
  rect(122, 53, 5, 1, c.teal)
  rect(121, 52, 1, 7, INK)
  star(60, 18, f % 8 < 2 ? 2 : 1, c.white)
}

function drawEcology(t, f) {
  const {rect, oval, poly, star} = t
  const c = {
    s0: '#214f94', s1: '#357ec2', s2: '#5bb4d9', s3: '#94e0e0',
    hill1: '#236958', hill2: '#339463', grass: '#59c969', leafHi: '#a6f56c',
    bark: '#6e4038', water: '#47b8eb', white: PAPER, gold: GOLD
  }
  skyBands(rect, [[16, c.s0], [16, c.s1], [16, c.s2], [32, c.s3]])
  oval(54, 20, 9, 9, c.gold)
  oval(52, 18, 6, 6, c.white)
  for (const [cx, cy] of [[140, 17], [162, 23]]) {
    oval(cx, cy, 10, 5, c.white)
    oval(cx - 6, cy + 2, 6, 4, c.white)
    oval(cx + 6, cy + 2, 6, 4, c.white)
  }
  poly([[0, 80], [0, 52], [38, 42], [86, 52], [134, 41], [192, 50], [192, 80]], c.hill1)
  for (const [tx, th] of [[24, 22], [38, 18], [156, 20], [170, 24]]) {
    pineTree(poly, rect, tx, 56, th, c.bark, c.hill1, c.hill2)
  }
  poly([[0, 80], [0, 58], [62, 55], [120, 59], [192, 54], [192, 80]], c.hill2)
  poly([[0, 80], [0, 65], [70, 61], [130, 64], [192, 62], [192, 80]], c.grass)
  poly([[20, 80], [66, 64], [94, 65], [54, 80]], c.water)
  rect(56 + (f % 4) * 3, 70, 8, 1, c.white)

  // Lush multi-lobed oak tree (x=83)
  poly([[78, 64], [81, 47], [87, 47], [90, 64]], INK)
  poly([[80, 63], [82, 48], [86, 48], [88, 63]], c.bark)
  // Unified canopy outline
  oval(84, 34, 12, 11, INK)
  oval(74, 40, 10, 9, INK)
  oval(94, 40, 10, 9, INK)
  oval(84, 41, 13, 8, INK)
  // Canopy mid + sunlit highlights
  oval(84, 34, 10, 9, c.hill2)
  oval(74, 40, 8, 7, c.hill2)
  oval(94, 40, 8, 7, c.hill2)
  oval(84, 41, 11, 6, c.hill2)
  oval(82, 32, 8, 6, c.grass)
  oval(74, 38, 6, 5, c.grass)
  oval(91, 38, 6, 5, c.grass)
  oval(79, 29, 5, 4, c.leafHi)
  oval(72, 36, 3, 2, c.leafHi)

  // Tapered white wind turbine on concrete pad (center x=120, hub y=26)
  rect(114, 60, 12, 4, INK); rect(116, 61, 8, 2, c.white)
  poly([[117, 61], [118, 26], [122, 26], [123, 61]], INK)
  poly([[119, 60], [119, 27], [121, 27], [121, 60]], c.white)
  // Centered 3 rotating blades — 15 deg per frame = seamless 8-frame loop!
  const baseA = (f / 8) * (Math.PI * 2 / 3)
  for (let b = 0; b < 3; b++) {
    const a = baseA + b * (Math.PI * 2 / 3)
    const bx = 120 + Math.round(Math.cos(a) * 15)
    const by = 26 + Math.round(Math.sin(a) * 15)
    thickLine(rect, 120, 26, bx, by, INK, 3)
    thickLine(rect, 120, 26, bx, by, c.white, 1)
  }
  oval(120, 26, 3, 3, INK); oval(120, 26, 2, 2, c.gold)
  // Drifting sunlit leaf mote clear of both silhouettes
  rect(100 + f * 2, 48 + (f % 3), 2, 2, c.leafHi)
}

function drawGeography(t, f) {
  const {rect, oval, poly, star} = t
  const c = {
    s0: '#242166', s1: '#4a3894', s2: '#99549c', s3: '#eb8f73',
    sea: '#2760a8', seaHi: '#45a6e0', land: '#47b875', landHi: '#8ce67e',
    brass: '#d97834', gold: GOLD, wood: '#6e3b38', white: PAPER
  }
  skyBands(rect, [[16, c.s0], [16, c.s1], [16, c.s2], [32, c.s3]])
  poly([[0, 56], [28, 36], [56, 50], [92, 34], [128, 52], [164, 38], [192, 48], [192, 56]], c.s1)
  poly([[0, 56], [28, 36], [38, 44], [24, 56]], c.s3)
  poly([[164, 38], [174, 48], [156, 50]], c.s2)
  rect(0, 54, 192, 26, c.sea)
  rect(0, 54, 192, 2, c.seaHi)
  for (let i = 0; i < 6; i++) {
    const wx = (14 + i * 32 + f * 2) % 184
    rect(wx, 60 + (i % 3) * 5, 10, 1, c.white)
  }

  // Hero Globe shifted left (x=88, y=36) with TRUE C-shaped brass meridian arc!
  const gx = 88, gy = 36
  // Wooden base & stem
  rect(78, 61, 20, 5, INK); rect(80, 62, 16, 3, c.wood)
  rect(86, 54, 4, 8, INK); rect(87, 55, 2, 6, c.brass)
  // Globe sphere
  oval(gx, gy, 15, 15, INK)
  oval(gx, gy, 13, 13, c.sea)
  oval(gx - 3, gy - 3, 9, 9, c.seaHi)
  // Continents
  poly([[79, 31], [87, 27], [93, 33], [88, 39], [80, 37]], c.land)
  poly([[81, 30], [86, 28], [89, 32], [82, 34]], c.landHi)
  poly([[91, 38], [98, 36], [99, 44], [93, 46]], c.land)
  rect(79, 27, 3, 2, c.white)
  // C-shaped brass meridian arc on right/bottom side with polar pins
  drawArc(rect, gx, gy, 18, 18, -1.15, 1.95, INK, 4, 56)
  drawArc(rect, gx, gy, 18, 18, -1.15, 1.95, c.brass, 2, 56)
  // Polar axis pins connecting globe to C-arc
  thickLine(rect, 94, 21, 96, 18, INK, 3)
  thickLine(rect, 81, 51, 79, 54, INK, 3)
  thickLine(rect, 94, 21, 96, 18, c.gold, 1)
  thickLine(rect, 81, 51, 79, 54, c.gold, 1)

  // Brass compass cleanly separated to the right (x=123, y=50, clear 10px gap!)
  const cx = 123, cy = 50
  oval(cx, cy, 9, 9, INK)
  oval(cx, cy, 7, 7, c.gold)
  oval(cx, cy, 5, 5, c.white)
  const tilt = [0, 1, 2, 1, 0, -1, -2, -1][f % 8]
  thickLine(rect, cx, cy, cx + tilt, cy - 5, '#d63356', 2)
  thickLine(rect, cx, cy, cx - tilt, cy + 5, c.s0, 2)
  rect(cx - 1, cy - 1, 2, 2, c.gold)
  star(64, 22, f % 4 === 0 ? 2 : 1, c.white)
}

// === SERIES D: Слово, история и общество ===

function drawLiterature(t, f) {
  const {rect, oval, poly, box, star} = t
  const c = {
    s0: '#211347', s1: '#3a206b', s2: '#5c2f87',
    wood: '#5e2c44', woodHi: '#9c4e56', cover: '#c93860',
    page: PAPER, pageSh: '#e6c89c', inkLine: '#704982',
    gold: GOLD, amber: '#ff9238', white: '#ffffff'
  }
  skyBands(rect, [[26, c.s0], [26, c.s1], [28, c.s2]])
  // Complete bookshelves (all 3 rows filled!)
  for (const sx of [6, 142]) {
    box(sx, 8, 44, 52, c.wood, INK, 2)
    for (const ry of [24, 41]) rect(sx + 2, ry, 40, 2, INK)
    for (let i = 0; i < 6; i++) {
      box(sx + 4 + i * 6, 11, 5, 13, [c.cover, c.gold, c.amber, c.woodHi][i % 4], INK, 1)
      box(sx + 4 + i * 6, 27, 5, 14, [c.amber, c.s2, c.cover, c.gold][i % 4], INK, 1)
      box(sx + 4 + i * 6, 44, 5, 13, [c.gold, c.woodHi, c.s2, c.cover][i % 4], INK, 1)
    }
  }
  // Wooden desk
  rect(0, 58, 192, 22, c.wood)
  rect(0, 58, 192, 2, INK)
  rect(0, 60, 192, 2, c.woodHi)

  // 1) Candle in brass holder on LEFT (x=59..69, completely clear of book!)
  box(58, 55, 12, 4, c.gold, INK, 1)
  box(61, 38, 6, 18, c.page, INK, 1)
  rect(62, 39, 2, 16, c.white)
  rect(63, 34, 2, 4, INK)
  const fx = [0, 1, 0, -1, 0, 1, 0, -1][f % 8]
  const fh = [4, 5, 6, 5, 4, 5, 4, 5][f % 8]
  oval(64 + fx, 33 - Math.floor(fh / 2), 3, Math.floor(fh / 2) + 1, c.amber)
  rect(63 + fx, 29, 2, 3, c.gold)

  // 2) Open Book CENTERED (x=74..116, completely clear on both sides!)
  poly([[73, 41], [95, 46], [117, 41], [117, 60], [95, 64], [73, 60]], INK)
  poly([[75, 43], [95, 48], [115, 43], [115, 58], [95, 62], [75, 58]], c.cover)
  poly([[76, 37], [94, 42], [94, 58], [76, 54]], INK)
  poly([[77, 38], [93, 43], [93, 56], [77, 52]], c.page)
  poly([[96, 42], [114, 37], [114, 54], [96, 58]], INK)
  poly([[97, 43], [113, 38], [113, 52], [97, 56]], c.pageSh)
  poly([[97, 43], [112, 39], [112, 50], [97, 54]], c.page)
  for (let i = 0; i < 3; i++) {
    thickLine(rect, 80, 43 + i * 4, 90, 46 + i * 4, c.inkLine, 1)
    thickLine(rect, 100, 46 + i * 4, 110, 43 + i * 4, c.inkLine, 1)
  }
  rect(94, 44, 2, 20, c.gold)

  // 3) Inkwell & arched feather quill on RIGHT (x=120..135, completely clear of book!)
  box(121, 49, 10, 10, c.s0, INK, 2)
  rect(123, 47, 6, 3, INK); rect(124, 48, 4, 1, c.gold)
  thickLine(rect, 126, 48, 134, 21, INK, 4)
  thickLine(rect, 126, 48, 134, 21, c.white, 2)
  poly([[128, 32], [134, 20], [137, 25], [131, 36]], INK)
  poly([[129, 32], [134, 22], [136, 25], [131, 34]], c.gold)
  star(132, 14, f % 4 === 0 ? 2 : 1, c.gold)
}

function drawLanguages(t, f) {
  const {rect, poly, star} = t
  const c = {
    s0: '#271a66', s1: '#4c3299', s2: '#8b4ebd', s3: '#eb87a8',
    roof: '#352473', win: '#ffdf49',
    coral: '#ff5e82', coralHi: '#ffa6b8', aqua: '#49ebd6', aquaHi: '#b3fff4',
    white: PAPER, gold: GOLD
  }
  skyBands(rect, [[18, c.s0], [18, c.s1], [18, c.s2], [26, c.s3]])
  for (let bx = 0; bx < 192; bx += 20) {
    const bh = 22 + ((bx * 7) % 16)
    rect(bx, 64 - bh, 18, bh + 16, c.roof)
    rect(bx + 4, 68 - bh, 3, 4, c.win)
    rect(bx + 11, 74 - bh, 3, 4, c.win)
  }
  rect(0, 62, 192, 18, c.s0)
  rect(0, 62, 192, 2, c.s2)

  // Back speech bubble (Aqua, right: x=94..132, y=27..49) — SEAMLESS tail, NO black seam!
  rect(94, 27, 38, 22, INK)
  poly([[112, 47], [123, 47], [128, 56]], INK)
  rect(96, 29, 34, 18, c.aqua)
  rect(96, 29, 34, 3, c.aquaHi)
  poly([[114, 46], [121, 46], [125, 53]], c.aqua)

  // Front speech bubble (Coral, left: x=62..98, y=15..37) — SEAMLESS tail, clear of aqua dots!
  rect(62, 15, 36, 22, INK)
  poly([[71, 35], [82, 35], [69, 45]], INK)
  rect(64, 17, 32, 18, c.coral)
  rect(64, 17, 32, 3, c.coralHi)
  poly([[73, 34], [80, 34], [71, 42]], c.coral)

  // Animated typing dots cleanly centered inside BOTH bubbles (0 border collisions!)
  for (let i = 0; i < 3; i++) {
    const dyA = ((f + i * 2) % 8 < 3) ? -2 : 0
    rect(70 + i * 8, 25 + dyA, 4, 4, c.white)
    const dyB = ((f + i * 2 + 4) % 8 < 3) ? -2 : 0
    rect(103 + i * 8, 37 + dyB, 4, 4, INK)
  }
  star(57, 19, f % 4 === 0 ? 2 : 1, c.gold)
  star(136, 20, f % 4 === 2 ? 2 : 1, c.white)
}

function drawHistory(t, f) {
  const {rect, oval, poly, box, star} = t
  const c = {
    s0: '#241445', s1: '#4d2569', s2: '#8f4375', s3: '#de836b',
    marble: PAPER, marSh: '#bfa4bf', marDk: '#694978',
    gold: GOLD, terra: '#e07238', bronze: '#9e3e2f', flame: '#ff9638'
  }
  skyBands(rect, [[16, c.s0], [16, c.s1], [18, c.s2], [30, c.s3]])
  // Floor drawn FIRST so columns & pedestals rest cleanly ON it
  rect(0, 58, 192, 22, c.marDk)
  rect(0, 58, 192, 2, INK)
  rect(0, 60, 192, 2, c.marble)
  // Temple colonnade with subtle architrave
  for (const cx of [26, 46, 146, 166]) {
    box(cx - 5, 25, 10, 32, c.marSh, INK, 1)
    rect(cx - 3, 27, 2, 28, c.marble)
    box(cx - 7, 22, 14, 4, c.marble, INK, 1)
    box(cx - 7, 56, 14, 4, c.marble, INK, 1)
  }
  box(16, 18, 40, 5, c.marble, INK, 1)
  box(136, 18, 40, 5, c.marble, INK, 1)

  // Hero: Greek Amphora on pedestal (x=92) + Brazier torch (x=122)
  box(78, 52, 28, 11, c.marSh, INK, 2)
  box(76, 49, 32, 4, c.marble, INK, 1)
  // True hollow curved handles (sky bands show straight through!)
  drawArc(rect, 81, 31, 6, 7, Math.PI * 0.5, Math.PI * 1.5, INK, 4, 32)
  drawArc(rect, 103, 31, 6, 7, -Math.PI * 0.5, Math.PI * 0.5, INK, 4, 32)
  drawArc(rect, 81, 31, 6, 7, Math.PI * 0.5, Math.PI * 1.5, c.terra, 2, 32)
  drawArc(rect, 103, 31, 6, 7, -Math.PI * 0.5, Math.PI * 0.5, c.terra, 2, 32)
  // Unified amphora silhouette
  oval(92, 36, 12, 13, INK)
  rect(87, 18, 10, 10, INK)
  rect(85, 16, 14, 4, INK)
  oval(92, 36, 10, 11, c.terra)
  oval(89, 34, 6, 8, c.gold)
  rect(89, 19, 6, 10, c.terra)
  rect(86, 17, 12, 2, c.gold)
  // Greek meander band
  rect(82, 35, 20, 4, INK)
  for (let gx = 83; gx < 101; gx += 4) rect(gx, 36, 2, 2, c.gold)

  // Brazier torch with flared base grounded on floor
  rect(120, 41, 4, 17, INK); rect(121, 42, 2, 16, c.marSh)
  box(116, 56, 12, 4, c.marSh, INK, 1)
  poly([[115, 36], [129, 36], [126, 42], [118, 42]], INK)
  poly([[117, 37], [127, 37], [125, 41], [119, 41]], c.bronze)
  // Outlined flickering flame rising from bowl (distinct on every frame including 7->0)
  const fy = [0, -1, -2, -1, 0, -1, -2, -1][f % 8]
  const fx = [0, 1, 0, -1, 1, 0, -1, -1][f % 8]
  oval(122 + fx, 31 + fy, 5, 6, INK)
  oval(122 + fx, 31 + fy, 3, 5, c.flame)
  oval(122 + fx, 32 + fy, 2, 3, c.gold)
  star(92, 12, f % 4 === 0 ? 2 : 1, c.marble)
}

function drawSocial(t, f) {
  const {rect, oval, poly, box, star} = t
  const c = {
    s0: '#18164a', s1: '#282675', s2: '#3f3d9e', s3: '#605ec7',
    curtain: '#9e2e62', curDk: '#5e1a44', marble: '#c8c4f5',
    gold: GOLD, amber: '#e89028', bronze: '#9e4c28', aqua: '#60f2e3', white: PAPER
  }
  skyBands(rect, [[18, c.s0], [18, c.s1], [18, c.s2], [26, c.s3]])
  // Court hall arches (including subtle center arch framing scales)
  for (const ax of [18, 82, 146]) {
    oval(ax + 14, 24, 14, 14, c.s1); rect(ax, 24, 28, 36, c.s1)
    oval(ax + 14, 25, 11, 11, c.s3); rect(ax + 3, 25, 22, 34, c.s3)
  }
  rect(0, 58, 192, 22, c.curDk)
  rect(0, 58, 192, 2, INK)
  rect(0, 60, 192, 2, c.marble)

  // Hero: Golden Scales of Justice (center x=96)
  box(82, 56, 28, 8, c.amber, INK, 2)
  rect(94, 16, 4, 41, INK)
  rect(95, 17, 2, 39, c.gold)
  oval(96, 16, 4, 4, INK); oval(96, 16, 2, 2, c.white)
  // Animated gentle balance tilt with centered thickLine beam
  const dy = [0, 1, 2, 1, 0, -1, -2, -1][f % 8]
  const lx = 73, ly = 24 + dy
  const rx = 119, ry = 24 - dy
  thickLine(rect, lx, ly, rx, ry, INK, 4)
  thickLine(rect, lx, ly, rx, ry, c.gold, 2)
  // Contrasting light gold chains + outlined curved scale pans
  for (const [px, py, pcol] of [[lx, ly, c.gold], [rx, ry, c.amber]]) {
    thickLine(rect, px, py + 1, px - 8, py + 17, INK, 2)
    thickLine(rect, px, py + 1, px + 8, py + 17, INK, 2)
    thickLine(rect, px, py + 1, px - 8, py + 17, c.marble, 1)
    thickLine(rect, px, py + 1, px + 8, py + 17, c.marble, 1)
    poly([[px - 11, py + 17], [px + 11, py + 17], [px + 7, py + 23], [px - 7, py + 23]], INK)
    poly([[px - 9, py + 18], [px + 9, py + 18], [px + 6, py + 21], [px - 6, py + 21]], pcol)
    rect(px - 6, py + 18, 5, 1, c.white)
  }
  // Glint locked strictly onto the tilting crossbar!
  const gx = 77 + f * 5
  const gy = Math.round(ly + (ry - ly) * ((gx - lx) / (rx - lx)))
  rect(gx, gy - 1, 3, 2, c.white)
  star(64, 22, f % 4 === 0 ? 2 : 1, c.aqua)
}

function drawEconomics(t, f) {
  const {rect, oval, poly, box, star} = t
  const c = {
    s0: '#141c4d', s1: '#203378', s2: '#2d53a3', s3: '#4479cc',
    city: '#1d275e', win: '#ffdf49',
    mint: '#45eb9a', teal: '#1ca87a', gold: GOLD, amber: '#eb8d28',
    white: PAPER, coral: '#ff5c8a'
  }
  skyBands(rect, [[18, c.s0], [18, c.s1], [18, c.s2], [26, c.s3]])
  for (const [bx, bw, bh] of [[8, 16, 36], [26, 14, 44], [148, 18, 42], [168, 16, 32]]) {
    rect(bx, 60 - bh, bw, bh, c.city)
    for (let wy = 64 - bh; wy < 56; wy += 6) {
      rect(bx + 3, wy, 3, 3, (wy + bx) % 4 ? c.win : c.s3)
      rect(bx + bw - 6, wy, 3, 3, c.s3)
    }
  }
  rect(0, 60, 192, 20, '#222b66')
  rect(0, 60, 192, 2, INK)
  rect(0, 62, 192, 2, c.s3)

  // Hero: 3 rising bars cleanly left-center (x=64..104)
  for (const [bx, bh, col] of [[64, 16, c.teal], [78, 24, c.mint], [92, 33, c.gold]]) {
    box(bx, 61 - bh, 12, bh, col, INK, 2)
    rect(bx + 2, 63 - bh, 3, bh - 4, c.white)
  }
  // Diagonal rising arrow clearly ABOVE the bars (ZERO slashing!)
  thickLine(rect, 66, 39, 102, 16, INK, 5)
  thickLine(rect, 66, 39, 102, 16, c.coral, 3)
  poly([[95, 13], [107, 13], [104, 24]], INK)
  poly([[97, 15], [105, 15], [103, 21]], c.gold)
  // Stacked gold coins cleanly separated on right (x=112..132)
  for (let i = 0; i < 4; i++) {
    const cy = 58 - i * 5
    oval(122, cy, 10, 4, INK)
    oval(122, cy, 8, 3, i % 2 ? c.amber : c.gold)
    rect(117, cy - 1, 4, 1, c.white)
  }
  const sy = 58 - (f % 4) * 5
  rect(118, sy - 1, 7, 2, c.white)
  star(109, 13, f % 4 < 2 ? 2 : 1, c.white)
}

// === SERIES E: Сцена, медиа и творчество ===

function drawOratory(t, f) {
  const {rect, oval, poly, box, star} = t
  const c = {
    s0: '#1f1045', s1: '#411b6e', s2: '#75298a', s3: '#b8356b',
    beam: '#9c4fc4', wood: '#7d3b46', woodHi: '#c46458',
    gold: GOLD, silver: '#d1dcff', aqua: '#5ef2e4', white: PAPER
  }
  skyBands(rect, [[20, c.s0], [20, c.s1], [20, c.s2], [20, c.s3]])
  // Subtle dithered spotlight cones so sky bands stay coherent
  for (let py = 0; py < 60; py += 2) {
    const span = Math.round(8 + py * 0.35)
    const cx1 = 28 + Math.round(py * 1.15)
    const cx2 = 164 - Math.round(py * 1.15)
    for (let px = cx1 - span; px <= cx1 + span; px += 2) rect(px, py, 1, 1, c.beam)
    for (let px = cx2 - span; px <= cx2 + span; px += 2) rect(px, py, 1, 1, c.beam)
  }
  rect(0, 60, 192, 20, '#361b59')
  rect(0, 60, 192, 2, INK)
  rect(0, 62, 192, 2, c.s3)

  // Hero: Debate Podium (center x=96)
  box(77, 36, 39, 28, c.wood, INK, 2)
  rect(73, 32, 49, 6, INK); rect(75, 33, 45, 4, c.woodHi)
  box(88, 42, 16, 12, c.s1, INK, 1)
  star(96, 48, 3, c.gold)
  // Vintage studio microphone + U-cradle
  rect(95, 25, 2, 8, INK)
  drawArc(rect, 96, 20, 6, 5, 0, Math.PI, INK, 3, 24)
  drawArc(rect, 96, 20, 6, 5, 0, Math.PI, c.silver, 1, 24)
  oval(96, 18, 5, 6, INK)
  oval(96, 18, 3, 4, c.silver)
  rect(94, 16, 4, 1, INK); rect(94, 19, 4, 1, INK)
  // Pinched-waist hourglass on right corner of podium (x=116, clear of max soundwave arc!)
  poly([[112, 21], [120, 21], [117, 27], [120, 33], [112, 33], [115, 27]], INK)
  poly([[113, 22], [119, 22], [116, 26]], c.aqua)
  poly([[113, 32], [119, 32], [116, 28]], c.gold)
  rect(111, 20, 10, 2, INK); rect(112, 20, 8, 1, c.gold)
  rect(111, 32, 10, 2, INK); rect(112, 32, 8, 1, c.gold)
  if (f % 2 === 0) rect(116, 27, 1, 2, c.white)
  // Curved soundwave arcs pulsing cleanly around microphone (max x=108, 3px clear of hourglass!)
  const r = [7, 9, 10, 12, 7, 9, 10, 12][f % 8]
  const col = f % 8 < 4 ? c.aqua : c.gold
  drawArc(rect, 96, 18, r, Math.round(r * 0.6), Math.PI * 0.72, Math.PI * 1.28, col, 2, 18)
  drawArc(rect, 96, 18, r, Math.round(r * 0.6), -Math.PI * 0.28, Math.PI * 0.28, col, 2, 18)
  star(68, 24, f % 4 === 0 ? 2 : 1, c.white)
}

function drawMedia(t, f) {
  const {rect, oval, poly, box, star} = t
  const c = {
    s0: '#1a1045', s1: '#351970', s2: '#682494', s3: '#9e38a8',
    body: '#3e3a78', bodyHi: '#6b67b3', lens: '#45edf5', lensDk: '#1e8cb8',
    coral: '#ff426b', gold: GOLD, white: PAPER
  }
  skyBands(rect, [[18, c.s0], [18, c.s1], [18, c.s2], [26, c.s3]])
  // Studio softboxes left & right
  for (const lx of [22, 146]) {
    thickLine(rect, lx + 12, 34, lx + 12, 62, INK, 3)
    box(lx, 18, 24, 16, c.white, INK, 2)
    rect(lx + 4, 22, 16, 8, c.gold)
  }
  rect(0, 60, 192, 20, '#261754')
  rect(0, 60, 192, 2, INK)
  rect(0, 62, 192, 2, c.bodyHi)

  // Hero: Coherent side-profile cinema camera pointing RIGHT (x=68..129)
  // Tripod legs (centered thickLine)
  thickLine(rect, 92, 50, 77, 72, INK, 4)
  thickLine(rect, 92, 50, 107, 72, INK, 4)
  thickLine(rect, 92, 50, 77, 72, c.bodyHi, 2)
  thickLine(rect, 92, 50, 107, 72, c.bodyHi, 2)
  // Two rotating film reels on top
  const reelAng = (f / 8) * Math.PI * 2
  for (const [rx, ry, rr] of [[82, 20, 8], [100, 19, 9]]) {
    oval(rx, ry, rr, rr, INK)
    oval(rx, ry, rr - 2, rr - 2, c.bodyHi)
    for (let s = 0; s < 3; s++) {
      const a = reelAng + (s * Math.PI * 2) / 3
      const hx = rx + Math.round(Math.cos(a) * (rr - 4))
      const hy = ry + Math.round(Math.sin(a) * (rr - 4))
      rect(hx - 1, hy - 1, 2, 2, INK)
    }
    oval(rx, ry, 2, 2, INK)
  }
  // Viewfinder eyepiece on back left
  box(66, 33, 9, 9, c.bodyHi, INK, 2)
  rect(66, 34, 2, 7, INK)
  // Camera main body
  box(74, 27, 36, 24, c.body, INK, 2)
  rect(76, 29, 32, 3, c.bodyHi)
  // Side panel vents & blinking REC LED
  for (let vx = 80; vx <= 94; vx += 4) rect(vx, 42, 2, 5, INK)
  oval(81, 35, 3, 3, INK)
  oval(81, 35, 2, 2, f % 4 < 2 ? c.coral : '#782244')
  rect(88, 34, 14, 3, c.gold)
  // Front cinema lens barrel + flared matte box pointing RIGHT
  box(109, 32, 10, 14, c.bodyHi, INK, 2)
  poly([[118, 31], [129, 27], [129, 51], [118, 47]], INK)
  poly([[120, 32], [127, 29], [127, 49], [120, 46]], c.lensDk)
  rect(124, 31, 3, 16, c.lens)
  // Crisp contained glint sliding inside lens glass
  const gy = 32 + (f % 4) * 3
  rect(125, gy, 2, 3, c.white)
  star(122, 20, f % 8 < 2 ? 2 : 1, c.white)
}

function drawWatercolor(t, f) {
  const {rect, oval, poly, box, star} = t
  const c = {
    s0: '#292166', s1: '#59409e', s2: '#b366a3', s3: '#f5b887',
    wood: '#7a454d', woodHi: '#c4795c', canvas: PAPER,
    coral: '#ff4f79', gold: GOLD, mint: '#45de96', sky: '#4da3ff'
  }
  skyBands(rect, [[16, c.s0], [16, c.s1], [16, c.s2], [32, c.s3]])
  // Complete 4-pane sunlit atelier window
  box(16, 8, 40, 42, c.s1, INK, 2)
  rect(19, 11, 15, 16, c.s3); rect(38, 11, 15, 16, c.s3)
  rect(19, 30, 15, 16, c.s3); rect(38, 30, 15, 16, c.s3)
  box(13, 49, 46, 4, c.woodHi, INK, 1)
  // Floor
  rect(0, 60, 192, 20, c.wood)
  rect(0, 60, 192, 2, INK)
  rect(0, 62, 192, 2, c.woodHi)

  // Hero Easel cleanly on right-center (x=88..128) — UNOBSTRUCTED sunset painting!
  thickLine(rect, 108, 12, 93, 70, INK, 4)
  thickLine(rect, 108, 12, 123, 70, INK, 4)
  thickLine(rect, 108, 12, 108, 66, INK, 3)
  thickLine(rect, 108, 12, 93, 70, c.woodHi, 2)
  thickLine(rect, 108, 12, 123, 70, c.woodHi, 2)
  thickLine(rect, 108, 12, 108, 66, c.wood, 1)
  // Framed canvas
  box(90, 16, 36, 32, c.canvas, INK, 2)
  rect(93, 19, 30, 10, c.sky)
  rect(93, 29, 30, 8, c.coral)
  oval(108, 31, 4, 4, c.gold)
  poly([[93, 44], [93, 36], [104, 32], [116, 38], [123, 35], [123, 44]], c.s1)
  // Wooden easel shelf
  box(87, 47, 42, 4, c.woodHi, INK, 1)

  // Wooden palette cleanly separated to the LEFT (zero overlap with dabs OR easel!)
  oval(69, 47, 12, 10, INK)
  oval(69, 47, 10, 8, c.woodHi)
  oval(74, 50, 2, 2, INK)
  const dabs = [[63, 44, c.coral], [67, 41, c.gold], [73, 42, c.mint], [63, 50, c.sky]]
  for (const [i, [dx, dy, col]] of dabs.entries()) {
    oval(dx, dy, 2, 2, col)
    if (f % 4 === i) rect(dx - 1, dy - 1, 2, 1, c.canvas)
  }
  // Centered-line paintbrush standing cleanly in the gap between palette & easel!
  thickLine(rect, 78, 60, 86, 36, INK, 4)
  thickLine(rect, 78, 60, 86, 36, c.gold, 2)
  rect(84, 33, 4, 4, c.coral)
  // Sunbeam dust motes drifting across studio
  rect(60 + f * 3, 20 + (f % 3) * 4, 2, 2, c.canvas)
  star(132, 22, f % 4 === 0 ? 2 : 1, c.gold)
}

function drawCeramics(t, f) {
  const {rect, oval, star} = t
  const c = {
    s0: '#271442', s1: '#542459', s2: '#8f3c5c', s3: '#c45b4f',
    shelf: '#6e3446', table: '#40204f', wheel: '#9ea8d4',
    clay: '#ff8a5c', clayDk: '#c94c3e', glaze: '#4ae8d2', glazeDk: '#209e9c',
    gold: GOLD, white: PAPER
  }
  skyBands(rect, [[18, c.s0], [18, c.s1], [18, c.s2], [26, c.s3]])
  // Shelves with recognizable necked pottery silhouettes
  rect(14, 26, 44, 3, INK); rect(15, 27, 42, 2, c.shelf)
  oval(26, 20, 5, 5, INK); rect(24, 13, 4, 4, INK); oval(26, 20, 4, 4, c.clay); rect(25, 14, 2, 3, c.clay)
  oval(44, 21, 6, 4, INK); rect(41, 15, 6, 4, INK); oval(44, 21, 5, 3, c.glaze); rect(42, 16, 4, 3, c.glaze)
  rect(142, 26, 38, 3, INK); rect(143, 27, 36, 2, c.shelf)
  oval(156, 20, 5, 5, INK); rect(154, 13, 4, 4, INK); oval(156, 20, 4, 4, c.gold); rect(155, 14, 2, 3, c.gold)
  // Bench
  rect(0, 60, 192, 20, c.table)
  rect(0, 60, 192, 2, INK)
  rect(0, 62, 192, 2, c.s2)

  // Hero: Potter's wheel with cosine-perspective rim marks
  rect(91, 57, 10, 10, INK); rect(93, 58, 6, 8, c.wheel)
  oval(96, 55, 22, 5, INK)
  oval(96, 55, 20, 4, c.wheel)
  const a1 = (f / 8) * Math.PI * 2
  for (let i = 0; i < 4; i++) {
    const a = a1 + i * (Math.PI / 2)
    if (Math.sin(a) >= -0.1) {
      const tx = 96 + Math.round(Math.cos(a) * 16)
      rect(tx - 1, 56, 3, 1, i % 2 === 0 ? c.white : INK)
    }
  }

  // Unified vase outer silhouette FIRST (NO internal black neck seams poking into shoulders!)
  oval(96, 40, 14, 14, INK)
  rect(89, 21, 14, 12, INK)
  oval(96, 21, 10, 4, INK)
  // Seamless inner clay fill
  oval(96, 40, 12, 12, c.clayDk)
  oval(94, 39, 10, 10, c.clay)
  rect(91, 22, 10, 11, c.clay)
  oval(96, 21, 8, 2, c.gold)
  // Contoured turquoise glaze band with natural stepped drips
  oval(96, 35, 11, 5, c.glazeDk)
  oval(95, 34, 9, 4, c.glaze)
  rect(89, 36, 2, 4, c.glaze)
  rect(95, 37, 2, 5, c.glaze)
  rect(101, 36, 2, 3, c.glazeDk)
  rect(88, 33, 4, 2, c.white)
  star(90, 29, f % 4 === 0 ? 2 : 1, c.white)
  star(114, 25, f % 4 === 2 ? 2 : 1, c.gold)
}

function drawSymphony(t, f) {
  const {rect, oval, poly, star} = t
  const c = {
    s0: '#181047', s1: '#2b1b6e', s2: '#462994', s3: '#6839b8',
    curtain: '#b52862', curDark: '#7a194b', stage: '#4d2b73', stageTop: '#9c67c9',
    gold: GOLD, brass: '#f08b2e', bronze: '#b8502c', white: PAPER,
    pink: '#ff6ba8', aqua: '#5ef2de'
  }
  skyBands(rect, [[20, c.s0], [18, c.s1], [18, c.s2], [24, c.s3]])
  // Subtle low-contrast indigo hall arches so gold French horn & white stand POP cleanly!
  for (const ax of [58, 88, 118]) {
    oval(ax + 12, 24, 12, 12, c.s1)
    rect(ax, 24, 24, 34, c.s1)
    oval(ax + 12, 25, 9, 9, c.s2)
    rect(ax + 3, 25, 18, 33, c.s2)
  }
  // Stage curtains
  poly([[0, 0], [34, 0], [24, 34], [28, 60], [0, 60]], c.curDark)
  poly([[0, 0], [24, 0], [16, 32], [18, 60], [0, 60]], c.curtain)
  poly([[192, 0], [158, 0], [168, 34], [164, 60], [192, 60]], c.curDark)
  poly([[192, 0], [168, 0], [176, 32], [174, 60], [192, 60]], c.curtain)
  // Stage floor
  rect(0, 58, 192, 22, c.stage)
  rect(0, 58, 192, 2, INK)
  rect(0, 60, 192, 2, c.stageTop)
  star(44, 14, 2, c.gold); star(148, 14, 2, c.gold)

  // Music stand cleanly left-center (x=62..86) with grounded feet
  rect(73, 41, 3, 24, INK); rect(74, 42, 1, 22, c.brass)
  poly([[65, 66], [74, 62], [84, 66], [84, 68], [65, 68]], INK)
  poly([[63, 29], [85, 26], [87, 41], [65, 44]], INK)
  poly([[65, 31], [83, 28], [85, 39], [67, 42]], c.white)
  thickLine(rect, 69, 33, 81, 31, c.stage, 1)
  thickLine(rect, 69, 36, 81, 34, c.stage, 1)
  thickLine(rect, 69, 39, 78, 37, c.stage, 1)

  // Golden French Horn cleanly right-center (x=92..134, clear gap from stand!)
  oval(108, 43, 16, 16, INK)
  oval(108, 43, 13, 13, c.brass)
  oval(107, 42, 11, 11, c.gold)
  oval(108, 43, 7, 7, INK)
  oval(108, 43, 5, 5, c.s2)
  // Valve cluster
  rect(101, 38, 14, 4, INK); rect(102, 39, 12, 2, c.gold)
  rect(104, 34, 2, 15, c.brass); rect(109, 34, 2, 15, c.brass)
  // Gracefully flared bell
  poly([[112, 46], [129, 35], [133, 56], [112, 55]], INK)
  poly([[114, 47], [127, 38], [130, 54], [114, 53]], c.brass)
  poly([[114, 47], [126, 39], [127, 49], [114, 49]], c.gold)
  oval(130, 46, 4, 9, INK); oval(130, 46, 2, 7, c.bronze)
  rect(126, 40, 2, 4, c.white)

  // Floating eighth notes
  const dy1 = [0, -1, -2, -1, 0, 1, 2, 1][f % 8]
  const dy2 = [0, 1, 2, 1, 0, -1, -2, -1][f % 8]
  const drawNote = (nx, ny, col) => {
    oval(nx, ny, 4, 3, INK); oval(nx, ny, 2, 2, col)
    rect(nx + 1, ny - 10, 3, 10, INK); rect(nx + 2, ny - 9, 1, 9, col)
    rect(nx + 2, ny - 10, 6, 3, INK); rect(nx + 3, ny - 9, 4, 1, col)
  }
  drawNote(54, 24 + dy1, c.aqua)
  drawNote(137, 25 + dy2, c.pink)
  if (f % 4 === 0 || f % 4 === 1) star(121, 29, f % 4 === 0 ? 2 : 1, c.white)
}

// === SERIES F: Спорт, стратегия и проектная мастерская ===

function drawChess(t, f) {
  const {rect, oval, poly, box, star} = t
  const c = {
    s0: '#18184d', s1: '#262b75', s2: '#39469e', s3: '#5368c4',
    darkSq: '#3b2873', lightSq: '#f5e4bc', boardRim: '#8f5038',
    ivory: PAPER, ivorySh: '#d4b88c', darkPc: '#4f3b96', darkHi: '#856ee0',
    gold: GOLD, coral: '#ff5e78'
  }
  skyBands(rect, [[16, c.s0], [16, c.s1], [14, c.s2], [34, c.s3]])
  for (const wx of [22, 64, 146]) {
    oval(wx + 8, 22, 8, 8, c.s1); rect(wx, 22, 16, 28, c.s1)
    oval(wx + 8, 23, 6, 6, c.s3); rect(wx + 2, 23, 12, 25, c.s3)
  }
  // Smooth radial perspective chessboard converging cleanly to vanishing point (96, 18)
  rect(0, 50, 192, 30, INK)
  rect(0, 51, 192, 3, c.boardRim)
  const vpY = 18
  for (let row = 0; row < 4; row++) {
    const y0 = 54 + row * 6
    const y1 = y0 + 6
    const s0 = (y0 - vpY) / 36
    const s1 = (y1 - vpY) / 36
    for (let col = -7; col < 7; col++) {
      const x0a = Math.round(96 + col * 16 * s0)
      const x0b = Math.round(96 + (col + 1) * 16 * s0)
      const x1a = Math.round(96 + col * 16 * s1)
      const x1b = Math.round(96 + (col + 1) * 16 * s1)
      poly([[x0a, y0], [x0b, y0], [x1b, y1], [x1a, y1]], (row + col) % 2 === 0 ? c.lightSq : c.darkSq)
    }
  }
  // Chess clock cleanly separated on right (x=124..146) — thin 1px hands, NO googly eyes!
  box(124, 38, 22, 17, c.boardRim, INK, 2)
  for (const [cx, isLeft] of [[130, true], [140, false]]) {
    oval(cx, 47, 4, 4, INK)
    oval(cx, 47, 3, 3, c.ivory)
    rect(cx, 44, 1, 1, c.darkPc) // 12 o'clock tick
    if (isLeft) {
      const hands = [[0, -2], [2, -1], [2, 0], [2, 1], [0, 2], [-2, 1], [-2, 0], [-2, -1]]
      const [hx, hy] = hands[f % 8]
      thickLine(rect, cx, 47, cx + hx, 47 + hy, INK, 1)
    } else {
      thickLine(rect, cx, 47, cx, 45, INK, 1)
    }
  }
  const leftDown = f < 4
  rect(127, leftDown ? 37 : 35, 5, 2, c.gold)
  rect(138, leftDown ? 35 : 37, 5, 2, c.coral)

  // Ivory King (x=78, base x=66..90)
  rect(76, 11, 5, 11, INK); rect(73, 14, 11, 5, INK)
  rect(77, 12, 3, 9, c.gold); rect(74, 15, 9, 3, c.gold)
  poly([[68, 22], [88, 22], [85, 32], [82, 36], [86, 52], [90, 57], [90, 62], [66, 62], [66, 57], [70, 52], [74, 36], [71, 32]], INK)
  poly([[70, 24], [86, 24], [83, 31], [80, 36], [84, 52], [88, 57], [88, 60], [68, 60], [68, 57], [72, 52], [76, 36], [73, 31]], c.ivorySh)
  poly([[70, 24], [81, 24], [79, 31], [77, 36], [80, 52], [82, 57], [82, 60], [68, 60], [68, 57], [72, 52], [76, 36], [73, 31]], c.ivory)
  rect(71, 33, 14, 2, c.gold)

  // Unmistakable sculpted HORSE Knight (x=96..118, clear 6px gap from King base x=90!)
  // Outer outline: pointed ears, arched mane right, jutting horse muzzle left, flared base
  poly([
    [104, 19], [108, 17], [110, 22], [115, 29], [117, 42], [112, 50],
    [117, 57], [117, 62], [95, 62], [95, 57], [101, 50], [103, 39],
    [97, 37], [94, 34], [95, 30], [102, 23]
  ], INK)
  // Dark knight body fill
  poly([
    [105, 21], [108, 20], [109, 24], [113, 30], [115, 42], [110, 50],
    [115, 57], [115, 60], [97, 60], [97, 57], [103, 50], [105, 38],
    [98, 35], [96, 33], [97, 31], [104, 24]
  ], c.darkPc)
  // Lit cheek, snout & mane highlights
  poly([[104, 24], [108, 24], [107, 32], [103, 35], [97, 33], [97, 31]], c.darkHi)
  poly([[110, 25], [113, 30], [114, 39], [112, 39], [111, 30]], c.darkHi)
  rect(103, 27, 2, 2, c.gold) // horse eye
  rect(98, 32, 1, 1, INK)     // nostril
  rect(98, 55, 16, 2, c.darkHi)

  const glint = [0, 1, 2, 1, 0, 1, 0, 0][f % 8]
  if (glint > 0) star(78, 16, glint, c.ivory)
  star(60, 25, f % 2 === 0 ? 2 : 1, c.gold)
}

function drawAthletics(t, f) {
  const {rect, oval, poly, box, star} = t
  const c = {
    s0: '#192a73', s1: '#2458ad', s2: '#3996d4', s3: '#6cd1e8',
    track: '#d9534f', trackLit: '#ff8a63', stand: '#3b2c78',
    gold: GOLD, amber: '#f08729', mint: '#4cf2c3', white: PAPER
  }
  skyBands(rect, [[16, c.s0], [16, c.s1], [16, c.s2], [32, c.s3]])
  // Stadium floodlight towers with centered poles
  for (const fx of [26, 162]) {
    thickLine(rect, fx + 5, 22, fx + 5, 58, INK, 3)
    box(fx - 2, 14, 14, 9, c.stand, INK, 2)
    rect(fx + 1, 16, 3, 2, f % 2 === 0 ? c.gold : c.white)
    rect(fx + 6, 16, 3, 2, f % 2 === 1 ? c.gold : c.white)
  }
  // Running track lanes
  rect(0, 56, 192, 24, c.track)
  rect(0, 56, 192, 2, INK)
  rect(0, 62, 192, 1, c.white)
  rect(0, 69, 192, 1, c.trackLit)
  rect(0, 75, 192, 1, c.white)

  // Hero: Golden Champion Cup (x=90) with TRUE hollow handles (no sky-band mismatch!)
  drawArc(rect, 78, 30, 6, 8, Math.PI * 0.45, Math.PI * 1.55, INK, 4, 32)
  drawArc(rect, 102, 30, 6, 8, -Math.PI * 0.55, Math.PI * 0.55, INK, 4, 32)
  drawArc(rect, 78, 30, 6, 8, Math.PI * 0.45, Math.PI * 1.55, c.gold, 2, 32)
  drawArc(rect, 102, 30, 6, 8, -Math.PI * 0.55, Math.PI * 0.55, c.gold, 2, 32)
  box(79, 55, 22, 8, c.stand, INK, 2)
  rect(86, 46, 8, 10, INK); rect(88, 47, 4, 8, c.amber)
  poly([[77, 22], [103, 22], [100, 42], [93, 48], [87, 48], [80, 42]], INK)
  poly([[79, 24], [101, 24], [98, 41], [92, 46], [88, 46], [82, 41]], c.amber)
  poly([[79, 24], [95, 24], [93, 40], [88, 44], [82, 40]], c.gold)
  rect(75, 19, 30, 5, INK); rect(77, 20, 26, 3, c.gold)
  rect(81, 20, 8, 2, c.white)

  // Sleek metallic Olympic Torch (x=120) grounded on track with proper flared bowl
  box(115, 57, 10, 4, c.stand, INK, 1)
  poly([[117, 36], [123, 36], [122, 57], [118, 57]], INK)
  poly([[118, 37], [122, 37], [121, 56], [119, 56]], c.white)
  rect(118, 42, 4, 2, c.gold)
  rect(118, 48, 4, 2, c.gold)
  poly([[113, 31], [127, 31], [124, 37], [116, 37]], INK)
  poly([[115, 32], [125, 32], [123, 36], [117, 36]], c.gold)
  // Outlined animated Olympic flame rising cleanly from torch bowl
  const fy = [0, -1, -2, -1, 0, -2, -1, 0][f % 8]
  const fx = [0, 1, 0, -1, 0, 1, -1, 0][f % 8]
  oval(120 + fx, 24 + fy, 6, 7, INK)
  oval(120 + fx, 25 + fy, 4, 6, c.amber)
  oval(120 + fx, 26 + fy, 3, 4, c.gold)
  rect(119 + fx, 25 + fy, 2, 3, c.white)
  star(90, 14, f % 4 === 0 ? 2 : 1, c.white)
}

function drawProjectLab(t, f) {
  const {rect, oval, poly, box, star} = t
  const c = {
    s0: '#161347', s1: '#252375', s2: '#393da3', s3: '#216e99',
    grid: '#3458a8', board: '#1c4d7a', cyan: '#52f7e2',
    desk: '#322066', deskTop: '#7a59c4',
    gold: GOLD, amber: '#ff8a38', coral: '#ff527e', white: PAPER
  }
  skyBands(rect, [[18, c.s0], [18, c.s1], [18, c.s2], [26, c.s3]])
  for (let x = 16; x < 192; x += 24) rect(x, 0, 1, 60, c.grid)
  for (let y = 14; y < 60; y += 14) rect(0, y, 192, 1, c.grid)
  // Pinned blueprint schematic board left
  box(18, 16, 36, 26, c.board, INK, 2)
  rect(22, 22, 12, 12, c.cyan); rect(24, 24, 8, 8, c.board)
  thickLine(rect, 25, 29, 31, 25, c.white, 1)
  thickLine(rect, 37, 23, 49, 23, c.white, 1)
  thickLine(rect, 37, 27, 47, 27, c.gold, 1)
  thickLine(rect, 37, 31, 45, 31, c.cyan, 1)
  // Workbench
  rect(0, 60, 192, 20, c.desk)
  rect(0, 60, 192, 2, INK)
  rect(0, 62, 192, 2, c.deskTop)

  // Hero 1: Idea Lightbulb grounded on desktop socket (x=83, bottom y=61)
  box(76, 56, 14, 6, c.amber, INK, 1)
  box(78, 46, 10, 11, c.deskTop, INK, 1)
  rect(79, 49, 8, 1, INK); rect(79, 53, 8, 1, INK)
  oval(83, 33, 13, 13, INK)
  oval(83, 33, 11, 11, c.amber)
  oval(82, 32, 9, 9, c.gold)
  // Pulsing filament + clean specular INSIDE yellow bulb interior
  const fil = f % 4 < 2 ? c.white : c.cyan
  thickLine(rect, 79, 35, 83, 28, fil, 1)
  thickLine(rect, 83, 28, 87, 35, fil, 1)
  rect(77, 26, 2, 4, c.white)
  // Radial idea rays pulsing outside the glass (zero collision!)
  const rayCol = f % 4 < 2 ? c.gold : c.cyan
  const rayLen = f % 2 === 0 ? 3 : 2
  rect(83, 15 - rayLen, 1, rayLen, rayCol)
  rect(66 - rayLen, 32, rayLen, 1, rayCol)
  rect(69, 20, 2, 2, f % 4 === 0 ? c.white : rayCol)
  rect(96, 20, 2, 2, f % 4 === 2 ? c.white : rayCol)

  // Hero 2: Prototype Rocket standing firmly on grounded launch pad (x=116)
  box(106, 56, 20, 6, c.cyan, INK, 1)
  rect(111, 52, 10, 4, INK)
  rect(113, 52, 6, 3, f % 2 === 0 ? c.gold : c.amber) // tiny test-burn glow
  // Swept left & right fins attached cleanly to rocket body
  poly([[109, 40], [103, 51], [103, 54], [111, 50]], INK)
  poly([[109, 43], [105, 51], [110, 49]], c.coral)
  poly([[123, 40], [129, 51], [129, 54], [121, 50]], INK)
  poly([[123, 43], [127, 51], [122, 49]], c.coral)
  // Rocket fuselage + nosecone
  poly([[116, 17], [123, 29], [123, 52], [109, 52], [109, 29]], INK)
  poly([[116, 19], [121, 30], [121, 50], [111, 50], [111, 30]], c.white)
  poly([[116, 19], [120, 27], [112, 27]], c.coral)
  rect(112, 27, 8, 1, INK)
  // Outlined round cyan porthole
  oval(116, 36, 4, 4, INK)
  oval(116, 36, 2, 2, c.cyan)
  rect(115, 35, 1, 1, c.white)
  // Outer spark safely clear of bulb & rocket
  star(132, 22 + (f % 4), f % 2 === 0 ? 2 : 1, c.gold)
}

const RENDERERS = {
  math: drawMath,
  physics: drawPhysics,
  astronomy: drawAstronomy,
  informatics: drawInformatics,
  robotics: drawRobotics,
  gamedev: drawGamedev,
  chemistry: drawChemistry,
  biology: drawBiology,
  medicine: drawMedicine,
  ecology: drawEcology,
  geography: drawGeography,
  literature: drawLiterature,
  languages: drawLanguages,
  history: drawHistory,
  social: drawSocial,
  economics: drawEconomics,
  oratory: drawOratory,
  media: drawMedia,
  watercolor: drawWatercolor,
  ceramics: drawCeramics,
  symphony: drawSymphony,
  chess: drawChess,
  athletics: drawAthletics,
  'project-lab': drawProjectLab
}

export function drawProgramArt(canvas, key, frame = 0) {
  const fn = RENDERERS[key] || drawProjectLab
  const t = palette(canvas)
  t.g.imageSmoothingEnabled = false
  fn(t, ((frame % 8) + 8) % 8)
}

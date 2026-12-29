import * as THREE from 'three'

// Blocky avatar. Every face is a small pixel canvas, two pixels per block unit.
const U = 0.0575, PX = U / 2
const C = {
  skin: [152, 102, 74], shade: [131, 85, 60], hair: [30, 25, 22], shirt: [240, 235, 224], fold: [217, 210, 195],
  trouser: [52, 50, 47], shoe: [184, 60, 20], sole: [236, 230, 217], beard: [58, 36, 26], lip: [134, 70, 58],
}
let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

function painter(w, h) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d')
  return {
    c, w, h,
    px(x, y, pw, ph, col, vary = 0.07) {
      for (let i = x; i < x + pw; i++) for (let j = y; j < y + ph; j++) {
        const k = 1 + (rnd() - 0.5) * 2 * vary
        g.fillStyle = `rgb(${col.map((v) => Math.min(255, v * k) | 0)})`
        g.fillRect(i, j, 1, 1)
      }
    },
  }
}

function block(parent, [w, h, d], paint, pos = [0, 0, 0], rough = 0.88) {
  const n = (v) => Math.max(1, Math.round(v / PX))
  const dims = { right: [d, h], left: [d, h], top: [w, d], bottom: [w, d], front: [w, h], back: [w, h] }
  const mats = Object.entries(dims).map(([side, [a, b]]) => {
    const p = painter(n(a), n(b))
    if (Array.isArray(paint)) p.px(0, 0, p.w, p.h, paint)
    else paint(p, side)
    const map = new THREE.CanvasTexture(p.c)
    map.colorSpace = THREE.SRGBColorSpace
    map.magFilter = THREE.NearestFilter
    return new THREE.MeshStandardMaterial({ map, roughness: rough })
  })
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats)
  m.position.set(...pos)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
const group = (parent, pos = [0, 0, 0]) => {
  const g = new THREE.Group()
  g.position.set(...pos)
  parent.add(g)
  return g
}
const plain = (parent, size, color, pos, o = {}) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o }))
  m.position.set(...pos)
  m.castShadow = true
  parent.add(m)
  return m
}

function screenTexture() {
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 660 }), g = c.getContext('2d')
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  const draw = () => {
    g.fillStyle = '#B83C14'
    g.fillRect(0, 0, 1024, 660)
    g.fillStyle = '#F3EFE6'
    g.font = '800 132px "Archivo Variable", Arial, sans-serif'
    g.fillText('Dev Dayakar', 70, 210)
    g.fillText('Bonigala', 70, 350)
    g.fillRect(70, 424, 884, 8)
    g.font = '600 70px "Archivo Variable", Arial, sans-serif'
    g.fillText('Backend developer', 70, 540)
    t.needsUpdate = true
  }
  draw()
  document.fonts?.load('800 132px "Archivo Variable"').then(draw).catch(() => {})
  return t
}

export function buildAvatar() {
  const root = new THREE.Group()
  const hips = group(root, [0, 12 * U, 0])
  const torso = group(hips)
  const weave = (p, side) => {
    p.px(0, 0, p.w, p.h, C.shirt, 0.035)
    if (side !== 'top') for (let x = 1; x < p.w; x += 3) p.px(x, 0, 1, p.h, [230, 224, 211], 0.03)
  }

  // shirt: band collar, open neck, placket, chest pocket, woven stripe
  block(torso, [8 * U, 12 * U, 4 * U], (p, side) => {
    weave(p, side)
    p.px(0, p.h - 1, p.w, 1, C.fold)
    if (side === 'front') {
      p.px(5, 0, 6, 1, C.fold)
      p.px(6, 0, 4, 2, C.skin)
      p.px(7, 2, 2, 2, C.shade)
      p.px(7, 4, 1, p.h - 5, C.fold)
      for (const y of [6, 11, 16, 21]) p.px(8, y, 1, 1, [150, 140, 122], 0)
      p.px(10, 6, 4, 5, [226, 219, 204])
      p.px(10, 6, 4, 1, C.fold)
      p.px(2, 15, 3, 1, C.fold)
      p.px(11, 18, 3, 1, C.fold)
    }
    if (side === 'top') p.px(4, 1, 8, 6, C.skin)
  }, [0, 6 * U, 0])

  // head
  const head = group(torso, [0, 12 * U, 0])
  block(head, [8 * U, 8 * U, 8 * U], (p, side) => {
    p.px(0, 0, 16, 16, C.skin, 0.045)
    if (side === 'top' || side === 'back') p.px(0, 0, 16, side === 'back' ? 14 : 16, C.hair, 0.2)
    if (side === 'front') {
      p.px(0, 0, 16, 3, C.hair, 0.2)
      p.px(0, 3, 2, 2, C.hair, 0.2)
      p.px(14, 3, 2, 3, C.hair, 0.2)
      p.px(10, 3, 4, 1, C.hair, 0.2)
      p.px(2, 5, 4, 1, C.hair)
      p.px(10, 5, 4, 1, C.hair)
      p.px(7, 8, 2, 2, [163, 111, 81])
      p.px(6, 10, 4, 1, C.shade)
      p.px(5, 11, 6, 1, C.beard, 0.15)
      p.px(4, 12, 1, 1, C.beard, 0.15)
      p.px(11, 12, 1, 1, C.beard, 0.15)
      p.px(6, 12, 4, 1, C.lip)
      p.px(6, 14, 4, 2, C.beard, 0.15)
      p.px(5, 15, 1, 1, C.shade)
      p.px(10, 15, 1, 1, C.shade)
      p.px(0, 13, 1, 3, C.shade)
      p.px(15, 13, 1, 3, C.shade)
    }
    if (side === 'left' || side === 'right') {
      // canvas x runs front to back on +x and back to front on -x
      p.px(0, 0, 16, 5, C.hair, 0.2)
      p.px(side === 'right' ? 9 : 0, 5, 7, 7, C.hair, 0.2)
      p.px(side === 'right' ? 6 : 8, 5, 2, 4, C.hair, 0.2)
    }
  }, [0, 4 * U, 0], 0.75)
  for (const s of [-1, 1]) block(head, [0.6 * U, 2 * U, 1.4 * U], C.skin, [s * 4.25 * U, 3.7 * U, 0])
  plain(head, [0.012, 0.012, 0.012], 0xefe9da, [4.6 * U, 2.8 * U, 0.02], { metalness: 0.9, roughness: 0.2 })

  // hair: voxel tufts, tall in front and swept to one side
  const N = 5, cell = (8.7 * U) / N
  const strands = (p) => p.px(0, 0, p.w, p.h, C.hair, 0.28)
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const front = j / (N - 1), h = U * (1 + 1.5 * front * (0.6 + 0.4 * Math.sin(i * 1.15 + 0.4)) + rnd() * 0.55)
    block(head, [cell * 1.02, h, cell * 1.02], strands,
      [(i - (N - 1) / 2) * cell + 0.3 * U * front, 8 * U + h / 2 - 0.35 * U, (j - (N - 1) / 2) * cell + 0.25 * U * front], 0.55)
  }
  const tuft = (size, pos) => block(head, size.map((v) => v * U), strands, pos.map((v) => v * U), 0.55)
  tuft([2.4, 1.3, 0.8], [2.7, 7.2, 4.2])
  tuft([1.5, 0.9, 0.7], [-2.9, 7.6, 4.2])
  tuft([0.6, 2.6, 6], [4.2, 6.7, -1])
  tuft([0.6, 2.4, 6], [-4.2, 6.8, -1])
  tuft([8.6, 6.4, 0.7], [0, 5, -4.2])

  const eyes = [-1, 1].map((s) => {
    const eye = group(head, [s * 2 * U, 4.5 * U, 4 * U])
    plain(eye, [2 * U, U, 0.006], 0xf6f2ea, [0, 0, 0.001]).castShadow = false
    const iris = plain(eye, [0.95 * U, 0.98 * U, 0.006], 0x24140c, [0, 0, 0.004], { roughness: 0.25 })
    const lid = plain(eye, [2.02 * U, 1.02 * U, 0.008], 0x855539, [0, 0, 0.006])
    lid.geometry.translate(0, -0.51 * U, 0)
    lid.position.y = 0.51 * U
    iris.castShadow = lid.castShadow = false
    return { iris, lid }
  })
  const mouth = plain(head, [1.8 * U, 1.3 * U, 0.008], 0x3a1512, [0, 1.6 * U, 4 * U + 0.002])
  mouth.castShadow = false

  // limbs, with a joint at each elbow and knee
  const w = 3.7 * U
  const arm = (s) => {
    const upper = group(torso, [s * 5.95 * U, 10.6 * U, 0])
    block(upper, [w, 7 * U, w], weave, [0, -2.1 * U, 0])
    const fore = group(upper, [0, -5.2 * U, 0])
    block(fore, [w * 0.97, 4 * U, w * 0.97], (p, side) => {
      weave(p, side)
      if (side !== 'top') p.px(0, p.h - 2, p.w, 2, C.fold)
    }, [0, -1.6 * U, 0])
    block(fore, [w * 0.86, 2 * U, w * 0.86], C.skin, [0, -4.5 * U, 0])
    return { upper, fore }
  }
  const leg = (s) => {
    const upper = group(hips, [s * 2 * U, 0, 0])
    block(upper, [w * 1.03, 6.4 * U, w * 1.03], C.trouser, [0, -2.9 * U, 0])
    const lower = group(upper, [0, -6 * U, 0])
    block(lower, [w, 4.4 * U, w], C.trouser, [0, -1.9 * U, 0])
    const foot = group(lower, [0, -4.4 * U, 0])
    block(foot, [w * 1.06, 1.1 * U, 5 * U], C.shoe, [0, -0.35 * U, 0.6 * U], 0.55)
    block(foot, [w * 1.1, 0.7 * U, 5.2 * U], C.sole, [0, -1.25 * U, 0.6 * U])
    return { upper, lower, foot }
  }
  const L = arm(1), R = arm(-1), LL = leg(1), RL = leg(-1)

  // feather duster in the right hand, shown only while cleaning
  const duster = group(R.fore, [0, -4.8 * U, 0])
  plain(duster, [0.026, 0.24, 0.026], 0xb83c14, [0, -0.1, 0])
  for (let i = 0; i < 7; i++) {
    block(duster, [0.075, 0.075, 0.075], (p) => p.px(0, 0, p.w, p.h, [226, 217, 199], 0.12),
      [Math.cos(i * 2.4) * 0.04, -0.2 - (i % 3) * 0.035, Math.sin(i * 2.4) * 0.04])
  }
  const tip = group(duster, [0, -0.23, 0])

  // laptop: hinge at the chest, screen faces the viewer
  const laptop = group(torso), W = 0.58, D = 0.35
  const alu = { metalness: 0.75, roughness: 0.32 }
  plain(laptop, [W, 0.02, D], 0x8e8b86, [0, 0, D / 2], alu)
  plain(laptop, [W * 0.86, 0.004, D * 0.46], 0x24221f, [0, 0.012, D * 0.36])
  const lid = group(laptop, [0, 0.014, 0])
  plain(lid, [W, 0.014, D], 0x8e8b86, [0, 0.008, D / 2], alu)
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.95, D * 0.93), new THREE.MeshBasicMaterial({ map: screenTexture(), toneMapped: false }))
  scr.position.set(0, 0, D / 2)
  scr.rotation.x = Math.PI / 2
  lid.add(scr)

  return { root, hips, torso, head, eyes, mouth, L, R, LL, RL, laptop, lid, duster, tip, U }
}

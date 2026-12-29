import * as THREE from 'three'

const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o })

// Aggregate and stains, used for both colour and relief.
function asphalt() {
  const S = 512, c = canvasOf(S, S), g = c.getContext('2d')
  g.fillStyle = '#b4afa6'
  g.fillRect(0, 0, S, S)
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * S, y = Math.random() * S, r = 30 + Math.random() * 80
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r)
      q.addColorStop(0, i % 2 ? 'rgba(80,76,70,.06)' : 'rgba(235,232,224,.07)')
      q.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = q
      g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2)
    }
  }
  for (let i = 0; i < 15000; i++) {
    const v = 95 + Math.random() * 140
    g.fillStyle = `rgba(${v},${v * 0.97},${v * 0.92},.55)`
    g.fillRect(Math.random() * S, Math.random() * S, 1 + Math.random() * 2, 1 + Math.random() * 2)
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  return t
}

export function buildStreet(scene) {
  const W = 60, D = 34, map = asphalt()
  map.colorSpace = THREE.SRGBColorSpace
  map.repeat.set(W / 2, D / 2)
  const bump = map.clone()
  bump.colorSpace = THREE.NoColorSpace
  // the far edge dissolves into the page colour
  const f = canvasOf(4, 256), g = f.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 256)
  q.addColorStop(0.25, '#000')
  q.addColorStop(0.72, '#fff')
  g.fillStyle = q
  g.fillRect(0, 0, 4, 256)
  const road = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({
    map, bumpMap: bump, bumpScale: 2.2, roughness: 0.93, alphaMap: new THREE.CanvasTexture(f), transparent: true,
  }))
  road.rotation.x = -Math.PI / 2
  road.position.z = 5 - D / 2
  road.receiveShadow = true
  road.renderOrder = -2
  scene.add(road)

  const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.3, 0.1), std(0xf6f1e6, { roughness: 0.8, transparent: true, opacity: 0.85 }), 16)
  const o = new THREE.Object3D()
  for (let i = 0; i < 16; i++) {
    o.position.set(-18 + i * 2.4, 0.006, -2.2)
    o.rotation.x = -Math.PI / 2
    o.updateMatrix()
    dash.setMatrixAt(i, o.matrix)
  }
  dash.receiveShadow = true
  dash.renderOrder = -1
  scene.add(dash)

  // the lamp-lined road from the photos, fading with distance
  for (let i = 0; i < 9; i++) {
    const far = { transparent: true, opacity: Math.max(0.06, 1 - i * 0.12) }
    const post = std(0x77716a, { metalness: 0.6, roughness: 0.42, ...far })
    const glass = new THREE.MeshBasicMaterial({ color: 0xfffaf0, ...far })
    const l = new THREE.Group()
    l.position.set(6.1 - i * 0.28, 0, -5.5 - i * 2.6)
    scene.add(l)
    const add = (geo, m, x, y, rz = 0) => {
      const k = new THREE.Mesh(geo, m)
      k.position.set(x, y, 0)
      k.rotation.z = rz
      l.add(k)
    }
    add(new THREE.CylinderGeometry(0.035, 0.06, 4.1, 12), post, 0, 2.05)
    for (const s of [-1, 1]) {
      add(new THREE.CylinderGeometry(0.024, 0.024, 0.8, 8), post, s * 0.35, 4.2, -s * 1.2)
      add(new THREE.BoxGeometry(0.42, 0.07, 0.16), post, s * 0.86, 4.36)
      add(new THREE.BoxGeometry(0.36, 0.04, 0.13), glass, s * 0.86, 4.31)
    }
  }
}

// A diagonal band of light. Sliding the texture offset moves it across the pane.
function glintTexture() {
  const c = canvasOf(512, 256), g = c.getContext('2d')
  g.setTransform(1, 0, -0.45, 1, 58, 0)
  const q = g.createLinearGradient(150, 0, 400, 0)
  q.addColorStop(0, 'rgba(255,255,255,0)')
  q.addColorStop(0.2, 'rgba(255,255,255,.55)')
  q.addColorStop(0.45, 'rgba(255,255,255,.95)')
  q.addColorStop(0.55, 'rgba(255,255,255,.1)')
  q.addColorStop(0.7, 'rgba(255,255,255,.6)')
  q.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = q
  g.fillRect(150, 0, 250, 256)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function glintPlane(w, h) {
  const map = glintTexture()
  map.repeat.x = 0.6
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }))
  // k runs 0 to 1 as the light crosses the pane from left to right
  m.userData.sweep = (k) => {
    map.offset.x = 0.98 - k * 1.55
    m.visible = k > 0 && k < 1
  }
  m.userData.sweep(0)
  return m
}

// Two glass panes on one track. They stack at the right when open.
export function createDoors(scene) {
  const g = new THREE.Group(), PW = 1, H = 2.5
  scene.add(g)
  const metal = std(0x8d8981, { metalness: 0.7, roughness: 0.32 })
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x9fa9a6, transparent: true, opacity: 0.24, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false })
  const bar = (p, w, h, x, y, d = 0.05) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), metal)
    m.position.set(x, y, 0)
    m.castShadow = true
    p.add(m)
  }
  const panes = [0, 1].map((i) => {
    const p = new THREE.Group()
    p.position.z = i * 0.07
    g.add(p)
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(PW, H), glass)
    sheet.position.y = H / 2
    p.add(sheet)
    for (const s of [-1, 1]) bar(p, 0.024, H, s * (PW / 2 - 0.012), H / 2, 0.035)
    bar(p, PW, 0.04, 0, 0.025, 0.035)
    bar(p, PW, 0.024, 0, H - 0.012, 0.035)
    bar(p, 0.02, 0.42, -PW / 2 + 0.08, 1.05, 0.08)
    const glint = glintPlane(PW - 0.07, H - 0.08)
    glint.position.set(0, H / 2, 0.012)
    p.add(glint)
    return { p, glint }
  })
  let left = 0
  return {
    group: g,
    place(x) { left = x },
    // k: 1 closed, 0 open
    set(k) {
      panes.forEach(({ p, glint }, i) => {
        p.position.x = left + PW * (i + 0.5) + (1 - k) * PW * (2 - i) * 0.98
        glint.userData.sweep(Math.min(1, Math.max(0, k * 1.35 - i * 0.18)))
      })
    },
  }
}

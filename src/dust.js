import * as THREE from 'three'
import { glintPlane } from './set.js'

const FONT = '"Archivo Variable", Arial, sans-serif'
const TW = 384, TH = 512
export const BOARD = { w: 0.62, h: 0.83, y: 1.32, z: -0.8 }

const tex = (canvas) => {
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })

function face(kind) {
  const c = canvasOf(TW * 2, TH * 2), g = c.getContext('2d'), t = tex(c)
  const draw = () => {
    g.setTransform(2, 0, 0, 2, 0, 0)
    g.fillStyle = '#FBF9F4'
    g.fillRect(0, 0, TW, TH)
    g.fillStyle = '#B83C14'
    g.fillRect(0, 0, TW, 92)
    g.fillStyle = '#FBF9F4'
    g.font = `800 54px ${FONT}`
    g.fillText(kind, 28, 65)
    g.fillStyle = '#1C1B19'
    if (kind === 'Resume') {
      g.font = `700 30px ${FONT}`
      g.fillText('Dev Dayakar Bonigala', 28, 144)
      g.font = `500 24px ${FONT}`
      ;['Backend developer', 'Python, FastAPI', 'PostgreSQL, Redis', 'AWS serverless'].forEach((l, i) => g.fillText(l, 28, 196 + i * 40))
      g.fillStyle = '#BDB39F'
      ;[320, 270, 300, 210].forEach((w, i) => g.fillRect(28, 356 + i * 32, w, 10))
    } else {
      g.font = `700 36px ${FONT}`
      ;['ADRISHTA', 'TrustMint', 'SmartMask', 'BillBridge', 'ANUCET Portal'].forEach((l, i) => {
        g.fillStyle = '#1C1B19'
        g.fillText(l, 28, 158 + i * 76)
        g.fillStyle = '#BDB39F'
        g.fillRect(28, 178 + i * 76, 328, 3)
      })
    }
    t.needsUpdate = true
  }
  draw()
  document.fonts?.load(`800 54px "Archivo Variable"`).then(draw).catch(() => {})
  return t
}

export function createBoards(scene, clean) {
  const post = new THREE.MeshStandardMaterial({ color: 0x3a3835, roughness: 0.34, metalness: 0.8 })
  return ['Resume', 'Projects'].map((kind) => {
    const g = new THREE.Group()
    g.position.z = BOARD.z
    scene.add(g)
    const add = (geo, m, x, y, z) => {
      const o = new THREE.Mesh(geo, m)
      o.position.set(x, y, z)
      o.castShadow = true
      g.add(o)
      return o
    }
    add(new THREE.BoxGeometry(BOARD.w + 0.05, BOARD.h + 0.05, 0.035), post, 0, BOARD.y, -0.022)
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.035, 0.95, 0.035), post, s * 0.24, 0.475, -0.022)
    const plane = new THREE.PlaneGeometry(BOARD.w, BOARD.h)
    add(plane, new THREE.MeshBasicMaterial({ map: face(kind), toneMapped: false }), 0, BOARD.y, 0).castShadow = false

    // Dust is painted into its own canvas, so the duster can erase it exactly where it touches.
    const c = canvasOf(TW / 2, TH / 2), d = c.getContext('2d'), map = tex(c)
    add(plane, new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }), 0, BOARD.y, 0.003).castShadow = false
    const glint = glintPlane(BOARD.w, BOARD.h)
    glint.position.set(0, BOARD.y, 0.006)
    g.add(glint)
    let sweep = 1
    const speck = (n) => {
      d.globalCompositeOperation = 'source-over'
      for (let i = 0; i < n; i++) {
        const v = 135 + Math.random() * 45, r = 2 + Math.random() ** 3 * 13
        d.fillStyle = `rgba(${v},${v * 0.92},${v * 0.79},${0.12 + Math.random() * 0.2})`
        d.beginPath()
        d.arc(Math.random() * c.width, c.height * (1 - Math.random() ** 1.15), r, 0, 7)
        d.fill()
      }
      map.needsUpdate = true
    }
    const b = {
      group: g, level: clean ? 0 : 1, wait: 0,
      grow(dt) {
        if (b.level >= 1) return
        b.level = Math.min(1, b.level + dt / 22)
        b.wait += dt
        if (b.wait > 0.2) { b.wait = 0; speck(11) }
      },
      wipe(p) {
        const x = ((p.x - g.position.x) / BOARD.w + 0.5) * c.width, y = (0.5 - (p.y - BOARD.y) / BOARD.h) * c.height
        d.globalCompositeOperation = 'destination-out'
        const r = 44, grad = d.createRadialGradient(x, y, r * 0.35, x, y, r)
        grad.addColorStop(0, 'rgba(0,0,0,.9)')
        grad.addColorStop(1, 'rgba(0,0,0,0)')
        d.fillStyle = grad
        d.fillRect(x - r, y - r, r * 2, r * 2)
        map.needsUpdate = true
      },
      fade() { // thins whatever the strokes missed
        d.globalCompositeOperation = 'destination-out'
        d.fillStyle = 'rgba(0,0,0,.05)'
        d.fillRect(0, 0, c.width, c.height)
        map.needsUpdate = true
      },
      reset() { d.clearRect(0, 0, c.width, c.height); map.needsUpdate = true; b.level = 0; sweep = 0 },
      shine(dt) { sweep = Math.min(1, sweep + dt / 1.1); glint.userData.sweep(sweep) },
    }
    if (!clean) speck(1100)
    return b
  })
}

export function createPuffs(scene, max = 150) {
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xa99c84, transparent: true, opacity: 0.62, depthWrite: false }), max)
  m.frustumCulled = false
  scene.add(m)
  const parts = Array.from({ length: max }, () => ({ life: 0, span: 1, r: 0, p: new THREE.Vector3(), v: new THREE.Vector3() }))
  const o = new THREE.Object3D()
  let next = 0
  const api = {
    emit(pos, vel, n, spread = 0.4, r = 0.03) {
      for (let i = 0; i < n; i++) {
        const q = parts[next++ % max], j = () => (Math.random() - 0.5) * spread
        q.p.copy(pos)
        q.v.set(vel.x + j(), vel.y + j(), vel.z + j())
        q.span = q.life = 0.7 + Math.random() * 0.9
        q.r = r * (0.4 + Math.random())
      }
    },
    step(dt) {
      parts.forEach((q, i) => {
        q.life = Math.max(0, q.life - dt)
        q.v.multiplyScalar(Math.exp(-2.2 * dt))
        q.v.y -= 0.22 * dt
        q.p.addScaledVector(q.v, dt)
        const t = q.life / q.span
        o.position.copy(q.p)
        o.scale.setScalar(q.life ? q.r * Math.min(1, t * 1.8) * (1.5 - t * 0.5) : 0)
        o.updateMatrix()
        m.setMatrixAt(i, o.matrix)
      })
      m.instanceMatrix.needsUpdate = true
    },
  }
  api.step(0) // start with every puff hidden
  return api
}

export function createAchoo(scene) {
  const c = canvasOf(512, 200), g = c.getContext('2d')
  g.fillStyle = '#1C1B19'
  g.font = `800 130px ${FONT}`
  g.textAlign = 'center'
  g.fillText('Achoo!', 256, 140)
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(c), transparent: true, depthTest: false, fog: false }))
  s.visible = false
  scene.add(s)
  return s
}

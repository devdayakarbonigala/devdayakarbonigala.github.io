import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { buildAvatar } from './avatar3d.js'
import { BOARD, createAchoo, createBoards, createPuffs } from './dust.js'
import { buildStreet, createDoors } from './set.js'

const { clamp, damp, lerp, smoothstep } = THREE.MathUtils

export function createScene(canvas, { still = false, onState = () => {} } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  const scene = new THREE.Scene()
  // neutral tone mapping keeps the brand colours; image-based light gives metal and glass something to reflect
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.shadowMap.type = THREE.PCFShadowMap
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.5
  pmrem.dispose()
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60)
  scene.add(new THREE.HemisphereLight(0xeef2f5, 0xb0a695, 0.8))
  const sun = new THREE.DirectionalLight(0xfff2e0, 2.9)
  sun.position.set(-3, 6, 5)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 4
  Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.015
  scene.add(sun, sun.target)
  buildStreet(scene)
  const a = buildAvatar()
  scene.add(a.root)

  const boards = createBoards(scene, still), puffs = createPuffs(scene), achoo = createAchoo(scene)
  const doors = createDoors(scene)
  const tipPos = new THREE.Vector3(), mouth = new THREE.Vector3(), vel = new THREE.Vector3()

  const s = {
    job: null, door: still ? 0 : 1, doorV: 0, clean: 0, back: 0, snap: 0, goal: null,
    x: 0, z: 0, vx: 0, yaw: 0, phase: 0, run: 0, open: 0, wantOpen: 0, headYaw: 0, headPitch: 0,
    auto: true, step: 0, stepT: 0, lastInput: -99, moving: false, time: 0, scroll: 0, blink: 2, state: '',
  }
  const ptr = new THREE.Vector2(0.5, 0)
  let range = [0, 1], size = { w: 1, h: 1 }, wide = true

  // x on the ground plane for a horizontal screen fraction
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3()
  const worldX = (ndcX) => {
    ray.setFromCamera({ x: ndcX, y: 0 }, camera)
    ray.ray.intersectPlane(plane, hit)
    return hit.x
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    size = { w, h }
    wide = w > 860
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.position.set(0, 1.35, wide ? 6.6 : 6.1)
    camera.lookAt(0, wide ? 1.22 : 1.1, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    range = wide ? [worldX(0.2), worldX(0.82)] : [worldX(-0.55), worldX(0.55)]
    boards[0].group.position.x = range[0] + 0.62
    boards[1].group.position.x = range[1] + (wide ? 0.12 : 0.08)
    doors.group.position.z = 0.95
    doors.place(wide ? worldX(0.17) : worldX(1) * 0.84 - 1.96)
    s.x = clamp(s.x || range[0], range[0], range[1])
    if (still) frame(0)
  }

  // self-running loop: dust a board, sneeze, show the laptop, repeat
  const script = [
    { board: 0 }, { at: 0.5, open: 0, t: 1.4 }, { at: 0.5, open: 1, t: 3.6 }, { at: 0.5, open: 0, t: 0.6 },
    { at: 0.5, door: 1, t: 2.4 }, { at: 0.5, door: 0, t: 1.4 },
    { board: 1 }, { at: 0.3, open: 0, t: 1.8 }, { at: 0.3, open: 1, t: 3.6 }, { at: 0.95, open: 0, t: 2.4 },
  ]
  const CLEAN = 3.4, SNEEZE = 2.3
  const stand = (i) => boards[i].group.position.x - 0.6
  const nextStep = () => { s.step = (s.step + 1) % script.length; s.stepT = 0 }

  // the dusty board under the pointer, if any
  function pointedBoard() {
    for (let i = 0; i < 2; i++) {
      const g = boards[i].group.position
      const p = new THREE.Vector3(g.x - BOARD.w / 2, BOARD.y + BOARD.h / 2, g.z).project(camera)
      const q = new THREE.Vector3(g.x + BOARD.w / 2, BOARD.y - BOARD.h / 2, g.z).project(camera)
      if (boards[i].level > 0.4 && ptr.x > p.x && ptr.x < q.x && ptr.y < p.y && ptr.y > q.y) return i
    }
    return null
  }

  function runJob(dt) {
    const j = s.job
    j.t += dt
    if (j.kind === 'clean') {
      const b = boards[j.i]
      if (s.clean > 0.6) {
        // wipe the point the viewer sees behind the duster
        a.tip.getWorldPosition(tipPos)
        const k = (BOARD.z - camera.position.z) / (tipPos.z - camera.position.z)
        tipPos.sub(camera.position).multiplyScalar(k).add(camera.position)
        b.wipe(tipPos)
        b.fade.t = (b.fade.t || 0) + dt
        if (b.fade.t > 0.1) { b.fade.t = 0; b.fade() }
        j.puff = (j.puff || 0) + dt
        if (j.puff > 0.07) {
          j.puff = 0
          tipPos.z = BOARD.z + 0.12
          puffs.emit(tipPos, vel.set(0.1, 0.25, 0.5), 3, 0.9, 0.03)
        }
      }
      if (j.t > CLEAN) { b.reset(); s.job = { kind: 'sneeze', t: 0 } }
    } else {
      if (j.t > 1.15 && !j.fired) {
        j.fired = true
        s.snap = 1
        a.head.localToWorld(mouth.set(0, 0.1, 0.26))
        a.head.getWorldDirection(vel).multiplyScalar(2.4)
        vel.y -= 0.3
        puffs.emit(mouth, vel, 46, 1.1, 0.024)
        achoo.position.set(mouth.x, mouth.y + 0.66, mouth.z)
      }
      if (j.t > SNEEZE) s.job = null
    }
  }

  function frame(dt) {
    s.time += dt
    s.auto = s.time - s.lastInput > 7
    let targetX, targetZ = 0, wantOpen
    const headNdc = new THREE.Vector3(s.x, 1.55, s.z).project(camera)
    if (still) {
      targetX = s.x = lerp(range[0], range[1], 0.5)
      wantOpen = s.open = 1
      ptr.set(headNdc.x, headNdc.y)
    } else if (s.auto) {
      s.stepT += dt
      let c = script[s.step]
      if (c.board !== undefined) {
        if (s.goal === null && !s.job) {
          // done with this board, or not dusty yet
          if (boards[c.board].level > 0.4 && !s.cleaned) { s.goal = c.board; s.cleaned = true }
          else { s.cleaned = false; nextStep() }
        }
      } else if (s.stepT > c.t) nextStep()
      c = script[s.step]
      targetX = c.at === undefined ? s.x : lerp(range[0], range[1], c.at)
      wantOpen = c.open || 0
      ptr.x = damp(ptr.x, headNdc.x + Math.sin(s.time * 0.9) * 0.35, 3, dt)
      ptr.y = damp(ptr.y, headNdc.y + Math.sin(s.time * 0.6) * 0.2, 3, dt)
    } else {
      targetX = clamp(worldX(ptr.x), range[0], range[1])
      targetZ = clamp(-ptr.y * 0.9, -0.7, 0.45)
      const overX = Math.abs(ptr.x - headNdc.x) * size.w * 0.5 < size.h * 0.2
      wantOpen = overX && ptr.y < headNdc.y + 0.3 && Math.abs(targetX - s.x) < 0.3 ? 1 : 0
    }

    if (!still) {
      if (!s.job) {
        if (!s.auto) s.goal = pointedBoard()
        if (s.goal !== null) {
          targetX = stand(s.goal)
          targetZ = -0.62
          wantOpen = 0
          if (Math.abs(targetX - s.x) < 0.08 && s.run < 0.15 && s.open < 0.1) {
            s.job = { kind: 'clean', i: s.goal, t: 0 }
            s.goal = null
          }
        }
      }
      if (s.job) {
        wantOpen = 0
        targetZ = s.job.kind === 'clean' ? -0.62 : -0.3
        targetX = s.job.kind === 'clean' ? stand(s.job.i) + 0.16 * clamp(s.job.t / CLEAN, 0, 1) : s.x
        runJob(dt)
      }
      boards.forEach((b, i) => s.job?.i !== i && b.grow(dt))
      puffs.step(dt)
      // doors open on arrival, close and reopen in the loop, and close again as the page scrolls
      const shut = s.time < 1.1 || (s.auto && !s.job && script[s.step].door === 1)
      const goal = Math.max(shut ? 1 : 0, clamp((s.scroll - 0.08) * 2.2, 0, 1))
      s.doorV = damp(s.doorV, clamp((goal - s.door) * 2.6, -1.3, 1.3), 7, dt)
      s.door = clamp(s.door + s.doorV * dt, 0, 1)
    }
    doors.set(s.door)
    boards.forEach((b) => b.shine(dt))
    const cleaning = s.job?.kind === 'clean', sneezing = s.job?.kind === 'sneeze'
    s.clean = damp(s.clean, cleaning ? 1 : 0, 8, dt)
    s.back = damp(s.back, sneezing && s.job.t < 1.15 ? 1 : 0, sneezing && s.job.t < 1.15 ? 3 : 22, dt)
    s.snap = damp(s.snap, 0, 2.6, dt)
    achoo.visible = sneezing && s.job.t > 1.15
    if (achoo.visible) {
      const k = Math.min(1, (s.job.t - 1.15) * 9)
      achoo.scale.set(0.95 * k, 0.37 * k, 1)
    }

    const dx = targetX - s.x
    if (cleaning) s.x = damp(s.x, targetX, 3, dt)
    if (!cleaning && Math.abs(dx) > (s.moving ? 0.05 : s.goal !== null ? 0.07 : 0.32)) s.moving = true
    else s.moving = false
    if (s.moving) wantOpen = 0
    s.wantOpen = wantOpen
    s.open = still ? 1 : damp(s.open, wantOpen, wantOpen ? 5 : 10, dt)
    const free = s.open < 0.12
    const vTarget = s.moving && free ? Math.sign(dx) * Math.min(2.7, 0.7 + Math.abs(dx) * 2.6) : 0
    s.vx = damp(s.vx, vTarget, 7, dt)
    s.x = clamp(s.x + s.vx * dt, range[0] - 0.1, range[1] + 0.02)
    s.z = damp(s.z, targetZ, s.open > 0.3 ? 0 : 1.6, dt)
    s.run = damp(s.run, clamp(Math.abs(s.vx) / 1.8, 0, 1), 9, dt)
    s.phase += dt * (3 + Math.abs(s.vx) * 3.6) * (s.run > 0.02 ? 1 : 0)
    s.yaw = damp(s.yaw, cleaning ? 1.62 : sneezing ? 0.55 : s.run > 0.15 ? Math.sign(s.vx) * 1.05 : clamp((ptr.x - headNdc.x) * 0.35, -0.3, 0.3) * (1 - s.open), 8, dt)

    pose(dt, headNdc)
    sun.position.set(s.x - 3, 6, s.z + 5)
    sun.target.position.set(s.x, 0.7, s.z)
    camera.position.x = damp(camera.position.x, (s.auto ? 0 : ptr.x * 0.12), 2, dt)
    camera.position.y = 1.35 + s.scroll * 1.1
    renderer.render(scene, camera)

    const st = cleaning ? 'clean' : sneezing ? 'sneeze' : s.open > 0.5 ? 'open' : s.run > 0.3 ? 'run' : 'idle'
    if (st !== s.state) onState((s.state = st))
  }

  function pose(dt, headNdc) {
    const r = s.run, o = smoothstep(s.open, 0, 1), p = s.phase, breathe = Math.sin(s.time * 1.9)
    const ct = s.time, sin = Math.sin(p), cos = Math.cos(p)
    a.root.position.set(s.x, 0, s.z)
    a.root.rotation.y = s.yaw
    a.hips.position.y = 12 * a.U - 0.03 * r + Math.abs(cos) * 0.07 * r
    a.torso.rotation.set(0.2 * r - 0.02 * o + 0.1 * s.clean - 0.2 * s.back + 0.55 * s.snap, sin * 0.16 * r, 0)
    a.torso.scale.y = 1 + breathe * 0.006 * (1 - r)

    const legPose = (leg, k) => {
      const swing = Math.sin(p + k)
      leg.upper.rotation.set((-swing * 0.85 - 0.15) * r, 0, 0)
      leg.lower.rotation.x = (0.25 + 1.15 * Math.max(0, Math.cos(p + k))) * r
      leg.foot.rotation.x = 0.25 * swing * r
    }
    legPose(a.LL, 0)
    legPose(a.RL, Math.PI)

    // right arm swings freely; left arm keeps the closed laptop tucked in
    const mixA = (run, idle, opened) => lerp(lerp(idle, run, r), opened, o)
    a.R.upper.rotation.set(mixA(-sin * 0.95, 0.03 + breathe * 0.012, -0.15), 0, mixA(-0.04, -0.03, 0))
    a.R.fore.rotation.set(mixA(-1.2, -0.06, -1.15), 0, 0)
    // duster strokes, then a hand up for the sneeze
    const c = s.clean, n = Math.max(s.back * 0.75, s.snap)
    a.R.upper.rotation.x = lerp(lerp(a.R.upper.rotation.x, -1.5 + Math.sin(ct * 8.5) * 0.4, c), -1.15, n)
    a.R.upper.rotation.z = lerp(a.R.upper.rotation.z, 0.42, n)
    a.R.fore.rotation.x = lerp(lerp(a.R.fore.rotation.x, -0.35 + Math.sin(ct * 3.1) * 0.3, c), -1.85, n)
    a.duster.visible = c > 0.05
    a.duster.scale.setScalar(Math.max(0.01, c))
    a.L.upper.rotation.set(mixA(0.1 + sin * 0.1, 0.05, -0.15), 0, mixA(0.16, 0.15, 0))
    a.L.fore.rotation.set(mixA(-0.45, -0.22, -1.15), 0, mixA(-0.05, -0.04, 0))

    // closed: on edge under the left arm. open: level, in both hands
    a.laptop.position.set(lerp(0.262, 0, o), lerp(0.22, 0.36, o), lerp(-0.13, 0.29, o))
    a.laptop.rotation.set(lerp(0, 0.06, o), 0, lerp(Math.PI / 2, 0, o))
    a.laptop.scale.setScalar(lerp(0.72, 1, o))
    a.lid.rotation.x = -1.62 * smoothstep(s.open, 0.35, 1)

    // head and eyes track the pointer in world terms, minus whatever the body already turned
    const busy = s.job ? 0 : 1
    const gy = !busy ? s.yaw * 0.85 : clamp((ptr.x - headNdc.x) * 1.5, -1.15, 1.15), gp = !busy ? 0 : clamp(-(ptr.y - headNdc.y) * 0.75, -0.45, 0.5)
    s.headYaw = damp(s.headYaw, clamp(gy - s.yaw * 0.85, -1.05, 1.05), 9, dt)
    s.headPitch = damp(s.headPitch, gp, 9, dt)
    a.head.rotation.set(s.headPitch * 0.8 - 0.16 * r - 0.42 * s.back + 0.4 * s.snap, s.headYaw * 0.85, -s.headYaw * 0.06)
    a.mouth.scale.y = Math.max(0.001, clamp(s.back * 0.6 + s.snap * 1.6, 0, 1))
    a.mouth.visible = a.mouth.scale.y > 0.05
    s.blink -= dt
    if (s.blink < -0.14) s.blink = 1.8 + Math.random() * 3
    const shut = Math.max(s.blink < 0 ? Math.sin((-s.blink / 0.14) * Math.PI) : 0, clamp(s.back * 1.3, 0, 1), clamp(s.snap * 2, 0, 1))
    for (const e of a.eyes) {
      e.iris.position.x = clamp(s.headYaw * 0.03, -0.024, 0.024)
      e.lid.scale.y = 0.16 + 0.84 * shut
    }
  }

  const onMove = (e) => {
    const b = canvas.getBoundingClientRect()
    if (e.clientY > b.bottom || e.clientY < b.top) return
    ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, -(((e.clientY - b.top) / b.height) * 2 - 1))
    s.lastInput = s.time
  }
  let raf = 0, last = 0, visible = true, paused = false
  const loop = (t) => {
    raf = requestAnimationFrame(loop)
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016)
    last = t
    frame(dt)
  }
  const sync = () => {
    cancelAnimationFrame(raf)
    raf = 0
    if (!still && visible && !paused && !document.hidden) {
      last = performance.now()
      raf = requestAnimationFrame(loop)
    }
  }
  const ro = new ResizeObserver(resize)
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync() })
  resize()
  ro.observe(canvas)
  io.observe(canvas)
  document.addEventListener('visibilitychange', sync)
  if (!still) {
    addEventListener('pointermove', onMove, { passive: true })
    addEventListener('pointerdown', onMove, { passive: true })
  }
  document.fonts?.ready.then(() => still && setTimeout(() => frame(0), 200))
  frame(0.016)
  sync()

  return {
    setPaused(v) { paused = v; sync() },
    setScroll(v) { s.scroll = v },
    dispose() {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', sync)
      removeEventListener('pointermove', onMove)
      removeEventListener('pointerdown', onMove)
      scene.traverse((m) => { m.geometry?.dispose(); [m.material].flat().forEach((k) => k?.dispose()) })
      renderer.dispose()
    },
  }
}

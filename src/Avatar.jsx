import { useEffect, useRef, useState } from 'react'

const LABEL = { run: 'Running', idle: 'Looking around', open: 'Laptop open', clean: 'Dusting', sneeze: 'Sneezing' }

export default function Avatar({ reduced }) {
  const canvas = useRef(null)
  const api = useRef(null)
  const [status, setStatus] = useState('loading')
  const [state, setState] = useState('idle')
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    let dead = false
    // Three.js is a separate chunk, so the text paints before it arrives.
    import('./scene.js')
      .then(({ createScene }) => {
        if (dead) return
        api.current = createScene(canvas.current, { still: reduced, onState: setState })
        setStatus('ready')
      })
      .catch(() => !dead && setStatus('failed'))
    const onScroll = () => api.current?.setScroll(Math.min(1, scrollY / innerHeight))
    addEventListener('scroll', onScroll, { passive: true })
    return () => {
      dead = true
      removeEventListener('scroll', onScroll)
      api.current?.dispose()
      api.current = null
    }
  }, [reduced])

  const toggle = () => {
    api.current?.setPaused(!paused)
    setPaused(!paused)
  }

  return (
    <div className="stage" data-status={status}>
      <canvas ref={canvas} role="img" aria-label="Animated 3D avatar of Dev Dayakar. He runs to follow the cursor opens a laptop showing his name when the cursor reaches him, and dusts the Resume and Projects boards until he sneezes." />
      {status === 'loading' && <div className="skeleton" aria-hidden="true"><i /><i /></div>}
      {status === 'failed' && <img className="fallback" src="./avatar.webp" width="1360" height="1480" alt="3D avatar of Dev Dayakar holding an open laptop" />}
      {status === 'ready' && !reduced && (
        <button className="pause" onClick={toggle} aria-pressed={paused}>
          {paused ? 'Resume avatar' : 'Pause avatar'} <span aria-hidden="true">{paused ? 'Paused' : LABEL[state]}</span>
        </button>
      )}
    </div>
  )
}

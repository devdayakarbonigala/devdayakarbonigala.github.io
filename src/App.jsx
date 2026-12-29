import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Avatar from './Avatar.jsx'
import { EMAIL, GITHUB, LINKEDIN, maskRows, sites, skills, timeline } from './data.js'

gsap.registerPlugin(ScrollTrigger)
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

const Ext = ({ href, children, ...p }) => <a href={href} target="_blank" rel="noreferrer" {...p}>{children}</a>

function CopyEmail() {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setDone(true)
      setTimeout(() => setDone(false), 2000)
    } catch {
      location.href = `mailto:${EMAIL}`
    }
  }
  return <button className="btn ghost" onClick={copy}><span aria-live="polite">{done ? 'Email copied' : 'Copy email'}</span></button>
}

function MaskDemo() {
  const [role, setRole] = useState('support')
  return (
    <div className="demo">
      <div className="seg" role="group" aria-label="View the row as">
        {Object.keys(maskRows).map((r) => (
          <button key={r} aria-pressed={r === role} onClick={() => setRole(r)}>{r}</button>
        ))}
      </div>
      <dl key={role} className="row" aria-live="polite">
        {maskRows[role].map(([k, v], i) => (
          <div key={k} style={{ '--i': i }}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
      <p className="small">Switch roles to see the masking rules. Sample data.</p>
    </div>
  )
}

function OneTimeDemo() {
  const [n, setN] = useState(0)
  const msg = ['Not checked yet', 'valid', 'already_used'][Math.min(n, 2)]
  return (
    <div className="demo ticket">
      <p className="ticket-type">Event pass</p>
      <p className="verdict" aria-live="polite" key={Math.min(n, 2)}>{msg}</p>
      <div className="btns">
        <button className="btn" onClick={() => setN(n + 1)}>Verify pass</button>
        <button className="btn ghost" onClick={() => setN(0)} disabled={!n}>Issue a new one</button>
      </div>
      <p className="small">Verify it twice. A simulation of the one-time rule.</p>
    </div>
  )
}

const STRIPS = [[-46, -60, -9], [38, -34, 7], [-30, 18, 5], [48, 40, -8], [-52, 66, 10], [26, 92, -5]]

function useMotion(root) {
  useEffect(() => {
    if (reduced) return
    const ctx = gsap.context(() => {
      // staggered reveal
      const cards = gsap.utils.toArray('.project')
      gsap.set(cards, { opacity: 0, y: 48 })
      ScrollTrigger.batch(cards, {
        start: 'top 88%', once: true,
        onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08 }),
      })
      // scroll-linked: the exam paper assembles
      gsap.from('.strip', {
        xPercent: (i) => STRIPS[i][0], y: (i) => STRIPS[i][1], rotation: (i) => STRIPS[i][2], ease: 'none',
        scrollTrigger: { trigger: '.paper', start: 'top 92%', end: 'top 35%', scrub: 0.6 },
      })
      // scroll-linked: glass doors slide off the paper while the shine crosses them
      gsap.timeline({ scrollTrigger: { trigger: '.paper', start: 'top 80%', end: 'top 22%', scrub: 0.5 } })
        .fromTo('.pane', { backgroundPosition: '130% 0' }, { backgroundPosition: '-60% 0', ease: 'none', duration: 1 }, 0)
        .fromTo('.pane.left', { xPercent: 0 }, { xPercent: -101, ease: 'power1.inOut', duration: 0.8 }, 0.2)
        .fromTo('.pane.right', { xPercent: 0 }, { xPercent: 101, ease: 'power1.inOut', duration: 0.8 }, 0.2)
      // scroll-linked: the throughput figure counts up
      const el = root.current.querySelector('.count'), n = { v: 0 }
      gsap.to(n, {
        v: 1626, ease: 'none', onUpdate: () => (el.textContent = Math.round(n.v).toLocaleString('en-US')),
        scrollTrigger: { trigger: '.lead', start: 'top 80%', end: 'top 20%', scrub: 0.6 },
      })
      // scroll-linked: the timeline draws
      gsap.from('.rail i', { scaleY: 0, ease: 'none', scrollTrigger: { trigger: '.rail', start: 'top 75%', end: 'bottom 60%', scrub: 0.4 } })
      gsap.utils.toArray('.rail li').forEach((li) => ScrollTrigger.create({ trigger: li, start: 'top 72%', toggleClass: { targets: li, className: 'on' }, end: 'max' }))
    }, root)
    document.fonts?.ready.then(() => ScrollTrigger.refresh())
    return () => ctx.revert()
  }, [root])
}

function Contact() {
  const send = (e) => {
    e.preventDefault()
    const f = new FormData(e.target)
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Hello from ${f.get('name')}`)}&body=${encodeURIComponent(f.get('message'))}`
  }
  return (
    <section id="contact" className="contact">
      <div className="grid">
        <div className="c5">
          <h2>Hiring for backend or applied AI?</h2>
          <p>I graduate in April 2027. Write to me about roles, internships or client work.</p>
          <div className="btns"><CopyEmail /><Ext className="btn ghost" href={LINKEDIN}>LinkedIn</Ext><Ext className="btn ghost" href={GITHUB}>GitHub</Ext></div>
        </div>
        <form className="c6 from7" onSubmit={send}>
          <label htmlFor="name">Your name</label>
          <input id="name" name="name" autoComplete="name" required />
          <label htmlFor="message">Message</label>
          <textarea id="message" name="message" rows="4" required />
          <button className="btn solid">Write the email</button>
          <p className="small">This opens your own email app. Nothing is sent to or stored by this site.</p>
        </form>
      </div>
    </section>
  )
}

export default function App() {
  const root = useRef(null)
  useMotion(root)
  return (
    <div ref={root}>
      <a className="skip" href="#work">Skip to work</a>
      <header className="nav">
        <a href="#top" className="brand">Dev Dayakar</a>
        <nav aria-label="Main"><a href="#work">Work</a><a href="#experience">Experience</a><a href="#contact">Contact</a></nav>
      </header>
      <main>
        <section id="top" className="hero">
          <Avatar reduced={reduced} />
          <div className="grid hero-text">
            <div className="c7">
              <h1>Dev Dayakar Bonigala</h1>
              <p className="lede">Backend developer working in Python, FastAPI and PostgreSQL. I founded DVOLT Advanced Systems, where I build ADRISHTA, a just-in-time exam platform.</p>
              <div className="btns"><a className="btn solid" href="#work">See the work</a><CopyEmail /></div>
            </div>
          </div>
        </section>

        <section id="work" className="work">
          <div className="grid"><h2 className="c12">Work</h2></div>
          <div className="grid">
            <article className="project lead c8">
              <div className="lead-text">
                <h3>ADRISHTA</h3>
                <p>An exam platform that composes each candidate's paper only when they log in.</p>
                <p className="stack">Python, FastAPI, PostgreSQL</p>
                <Ext className="link" href="https://app.adrishta.in/">Open the candidate portal</Ext>
              </div>
              <div className="paper" aria-hidden="true">
                <p>Paper, composed at login</p>
                {STRIPS.map((_, i) => <div className="strip" key={i}><b>{i + 1}</b><span><i style={{ width: `${[92, 74, 86, 64, 90, 70][i]}%` }} /><i style={{ width: `${[58, 40, 66, 34, 48, 52][i]}%` }} /></span></div>)}
                <span className="pane left" /><span className="pane right" />
              </div>
            </article>
            <aside className="project facts c4" aria-label="ADRISHTA load test">
              <p className="big"><span className="count">1,626</span></p>
              <p>papers composed per second</p>
              <dl><div><dt>p99 latency</dt><dd>136 ms</dd></div><div><dt>Requests succeeded</dt><dd>99,481 of 100,000</dd></div></dl>
              <p className="small">Measured in a local stress test.</p>
            </aside>

            <article className="project c5">
              <h3>TrustMint</h3>
              <p>Issues one-time documents that are signed with HMAC and verified by QR, with an audit trail. I led the team and built the engine.</p>
              <OneTimeDemo />
              <p className="stack">AWS Lambda, API Gateway, DynamoDB, SAM</p>
              <Ext className="link" href={`${GITHUB}/trustmint`}>View the code</Ext>
            </article>
            <article className="project c7">
              <h3>SmartMask</h3>
              <p>Masks sensitive database columns at query time, by role, on PostgreSQL and SQLite. It flagged all 36 sensitive columns in a 120-column set our team labelled. Built with Team METIS.</p>
              <MaskDemo />
              <p className="stack">Python, FastAPI, PostgreSQL, SQLite</p>
              <Ext className="link" href={`${GITHUB}/smartmask`}>View the code</Ext>
            </article>

            <article className="project plain c7">
              <h3>BillBridge</h3>
              <p>A pipeline that extracts structured data from bills. This is my final year project and it is still in progress. Exactly-once processing, rate limits and an audit log are planned.</p>
            </article>
            <article className="project plain c5">
              <h3>ANUCET Academic Portal</h3>
              <p>A Flutter app for attendance and marks, with separate views for the head of department, faculty and students.</p>
              <Ext className="link" href={`${GITHUB}/ANUCET-College-Management-System`}>View the code</Ext>
            </article>
          </div>
          <div className="grid sites">
            <h3 className="c4">Websites</h3>
            <ul className="c8">{sites.map(([n, u, d]) => <li key={n}><Ext className="link" href={u}>{n}</Ext><span>{d}</span></li>)}</ul>
          </div>
        </section>

        <section id="experience" className="experience">
          <div className="grid">
            <div className="c4 side">
              <h2>Experience</h2>
              <dl className="skills">{skills.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </div>
            <ol className="c7 from6 rail">
              <i aria-hidden="true" />
              {timeline.map((t) => <li key={t.what} className={reduced ? 'on' : ''}><time>{t.when}</time><div><h3>{t.what}</h3><p>{t.detail}</p></div></li>)}
            </ol>
          </div>
        </section>
        <Contact />
      </main>
      <footer><div className="grid"><p className="c6">Dev Dayakar Bonigala, Guntur, India</p><p className="c6 end"><a href="./privacy.html">Privacy</a><a href="./terms.html">Terms</a></p></div></footer>
    </div>
  )
}

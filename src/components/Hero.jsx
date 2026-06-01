import React, { useEffect, useRef } from 'react'
import Logo from './Logo.jsx'

export default function Hero({ onStart, onDemo }) {
  const titleRef = useRef(null)
  const subRef = useRef(null)
  const logoRef = useRef(null)

  // Mouse-tilt parallax on the floating logo
  useEffect(() => {
    const onMove = (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2
      const y = (e.clientY / window.innerHeight - 0.5) * 2
      if (logoRef.current) {
        logoRef.current.style.transform = `translate3d(${x * 12}px, ${y * 8}px, 0) rotate(${x * 3}deg)`
      }
      if (titleRef.current) {
        titleRef.current.style.transform = `translate3d(${x * -6}px, ${y * -4}px, 0)`
      }
      if (subRef.current) {
        subRef.current.style.transform = `translate3d(${x * -3}px, ${y * -2}px, 0)`
      }
    }
    window.addEventListener('mousemove', onMove, { passive: true })
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  return (
    <section className="hero">
      <div className="hero-badge fade-in" style={{ animationDelay: '0.1s' }}>
        <span className="hero-badge-dot" />
        Real-time environmental health monitoring
      </div>

      <div className="hero-logo-float" ref={logoRef}>
        <Logo size={120} animate />
      </div>

      <h1 className="hero-title fade-in" style={{ animationDelay: '0.3s' }} ref={titleRef}>
        In 1911, miners carried <span className="hero-canary">canaries</span> into coal mines.
        <br />
        Today, you don't know <em>what you're breathing.</em>
      </h1>

      <p className="hero-sub fade-in" style={{ animationDelay: '0.5s' }} ref={subRef}>
        Canary turns your browser into an environmental health sensor — measuring the air you
        breathe, the noise damaging your hearing, and the light straining your eyes. One score.
        Ten seconds. No sign-up.
      </p>

      <div className="hero-cta fade-in" style={{ animationDelay: '0.7s' }}>
        <button className="btn-primary" onClick={onStart}>
          Begin 10-second Scan
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </button>
        <button className="btn-ghost" onClick={onDemo}>
          View Demo
        </button>
      </div>

      <div className="hero-stats fade-in" style={{ animationDelay: '0.9s' }}>
        <div className="hero-stat">
          <div className="hero-stat-num">1.1B</div>
          <div className="hero-stat-label">teens at risk of hearing loss <span className="src">— WHO</span></div>
        </div>
        <div className="hero-stat-divider" />
        <div className="hero-stat">
          <div className="hero-stat-num">4.2M</div>
          <div className="hero-stat-label">annual deaths from air pollution <span className="src">— WHO</span></div>
        </div>
        <div className="hero-stat-divider" />
        <div className="hero-stat">
          <div className="hero-stat-num">40%</div>
          <div className="hero-stat-label">rise in eye disease in 20 years <span className="src">— Lancet</span></div>
        </div>
      </div>
    </section>
  )
}

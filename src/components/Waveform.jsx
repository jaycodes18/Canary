import React, { useEffect, useRef } from 'react'

// Lightweight live waveform — uses the live `db` value to drive 32 bars.
// Each bar holds its previous value briefly for a smooth, animated feel.
export default function Waveform({ db, tone = 'good' }) {
  const barsRef = useRef([])
  const containerRef = useRef(null)
  const historyRef = useRef(new Array(32).fill(0))
  const rafRef = useRef(null)
  const latestDbRef = useRef(db)

  useEffect(() => {
    latestDbRef.current = db
  }, [db])

  useEffect(() => {
    const animate = () => {
      const value = latestDbRef.current || 0
      const intensity = Math.min(1, Math.max(0, (value - 25) / 75))
      historyRef.current.shift()
      // Vary new bar height with intensity plus a bit of randomness
      const peak = intensity * 0.9 + Math.random() * intensity * 0.5
      historyRef.current.push(Math.min(1, peak))
      const bars = barsRef.current
      for (let i = 0; i < bars.length; i++) {
        const h = historyRef.current[i] || 0
        if (bars[i]) {
          bars[i].style.transform = `scaleY(${Math.max(0.04, h)})`
        }
      }
      rafRef.current = requestAnimationFrame(animate)
    }
    rafRef.current = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(rafRef.current)
  }, [])

  const color = `var(--${tone === 'neutral' ? 'text-faint' : tone})`

  return (
    <div className="waveform" ref={containerRef}>
      {Array.from({ length: 32 }).map((_, i) => (
        <div
          key={i}
          className="waveform-bar"
          ref={(el) => (barsRef.current[i] = el)}
          style={{ background: color }}
        />
      ))}
    </div>
  )
}

import React, { useEffect, useRef } from 'react'

// Subtle, GPU-accelerated parallax: three large gradient orbs drift with the
// mouse and with scroll. The orbs sit on a fixed layer behind all content.
export default function ParallaxBackground() {
  const layer1 = useRef(null)
  const layer2 = useRef(null)
  const layer3 = useRef(null)
  const grid = useRef(null)
  const mouseRef = useRef({ x: 0, y: 0 })
  const scrollRef = useRef(0)
  const rafRef = useRef(null)

  useEffect(() => {
    const onMouse = (e) => {
      mouseRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2
      mouseRef.current.y = (e.clientY / window.innerHeight - 0.5) * 2
    }
    const onScroll = () => {
      scrollRef.current = window.scrollY
    }

    const animate = () => {
      const { x, y } = mouseRef.current
      const s = scrollRef.current
      if (layer1.current) {
        layer1.current.style.transform = `translate3d(${x * 30}px, ${y * 30 - s * 0.15}px, 0)`
      }
      if (layer2.current) {
        layer2.current.style.transform = `translate3d(${x * -50}px, ${y * -50 - s * 0.25}px, 0)`
      }
      if (layer3.current) {
        layer3.current.style.transform = `translate3d(${x * 20}px, ${y * 20 - s * 0.35}px, 0)`
      }
      if (grid.current) {
        grid.current.style.transform = `translate3d(0, ${-s * 0.12}px, 0)`
      }
      rafRef.current = requestAnimationFrame(animate)
    }

    window.addEventListener('mousemove', onMouse, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    rafRef.current = requestAnimationFrame(animate)

    return () => {
      window.removeEventListener('mousemove', onMouse)
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(rafRef.current)
    }
  }, [])

  return (
    <div className="parallax-bg" aria-hidden>
      <div className="parallax-grid" ref={grid} />
      <div className="parallax-orb orb-amber" ref={layer1} />
      <div className="parallax-orb orb-indigo" ref={layer2} />
      <div className="parallax-orb orb-coral" ref={layer3} />
      <div className="parallax-noise" />
    </div>
  )
}

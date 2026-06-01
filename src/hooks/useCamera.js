import { useEffect, useRef, useState } from 'react'

// Reads frames from the webcam and computes average luminance using the
// Rec. 709 formula. The raw 0-255 value is mapped to an approximate lux
// estimate using a piecewise curve calibrated against common indoor scenes.

function luminanceToLux(luma) {
  if (luma < 10) return 5
  if (luma < 30) return 30 + (luma - 10) * 4
  if (luma < 80) return 110 + (luma - 30) * 3
  if (luma < 140) return 260 + (luma - 80) * 8
  if (luma < 200) return 740 + (luma - 140) * 12
  return 1460 + (luma - 200) * 20
}

export function useCamera({ enabled, demo }) {
  const [luma, setLuma] = useState(0)
  const [lux, setLux] = useState(0)
  const [avgLux, setAvgLux] = useState(0)
  const [variance, setVariance] = useState(0)
  const [error, setError] = useState(null)
  const [ready, setReady] = useState(false)
  const [stream, setStream] = useState(null)

  const streamRef = useRef(null)
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const rafRef = useRef(null)
  const samplesRef = useRef({ sum: 0, count: 0 })
  const smoothRef = useRef(0)

  // ----- DEMO -----
  useEffect(() => {
    if (!demo) return
    let cancelled = false
    const start = performance.now()
    samplesRef.current = { sum: 0, count: 0 }
    smoothRef.current = 0
    const tick = () => {
      if (cancelled) return
      const t = (performance.now() - start) / 1000
      const base = 95 + Math.sin(t * 0.4) * 12
      const jitter = (Math.random() - 0.5) * 4
      const value = Math.max(20, Math.min(220, base + jitter))
      smoothRef.current = smoothRef.current * 0.7 + value * 0.3
      setLuma(smoothRef.current)
      const lx = luminanceToLux(smoothRef.current)
      setLux(lx)
      samplesRef.current.sum += lx
      samplesRef.current.count += 1
      setAvgLux(samplesRef.current.sum / samplesRef.current.count)
      setVariance(40 + Math.sin(t * 0.5) * 8)
      rafRef.current = requestAnimationFrame(tick)
    }
    setReady(true)
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      cancelled = true
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [demo])

  // ----- REAL -----
  useEffect(() => {
    if (!enabled || demo) return
    let cancelled = false
    samplesRef.current = { sum: 0, count: 0 }
    smoothRef.current = 0

    async function start() {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { width: 480, height: 360, facingMode: 'user' },
        })
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = s
        setStream(s)

        const video = document.createElement('video')
        video.srcObject = s
        video.playsInline = true
        video.muted = true
        await video.play()
        videoRef.current = video

        const canvas = document.createElement('canvas')
        canvas.width = 80
        canvas.height = 60
        canvasRef.current = canvas
        const ctx = canvas.getContext('2d', { willReadFrequently: true })

        let frame = 0
        const loop = () => {
          if (cancelled) return
          frame++
          if (frame % 8 === 0) {
            try {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
              const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
              let total = 0
              const lumas = []
              for (let i = 0; i < data.length; i += 4) {
                const l = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
                total += l
                lumas.push(l)
              }
              const avg = total / lumas.length
              let varSum = 0
              for (const l of lumas) varSum += (l - avg) * (l - avg)
              const stddev = Math.sqrt(varSum / lumas.length)
              smoothRef.current = smoothRef.current * 0.6 + avg * 0.4
              setLuma(smoothRef.current)
              const lx = luminanceToLux(smoothRef.current)
              setLux(lx)
              samplesRef.current.sum += lx
              samplesRef.current.count += 1
              setAvgLux(samplesRef.current.sum / samplesRef.current.count)
              setVariance(stddev)
            } catch (_) {
              /* ignore single-frame failures */
            }
          }
          rafRef.current = requestAnimationFrame(loop)
        }
        setReady(true)
        rafRef.current = requestAnimationFrame(loop)
      } catch (err) {
        setError(err?.message || 'Camera access denied')
      }
    }

    start()

    return () => {
      cancelled = true
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
        streamRef.current = null
      }
      setStream(null)
      setReady(false)
    }
  }, [enabled, demo])

  return { luma, lux, avgLux, variance, error, ready, stream }
}

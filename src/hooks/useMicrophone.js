import { useEffect, useRef, useState } from 'react'

// Real-time decibel measurement using the Web Audio API.
// Reports an approximate dB SPL value calibrated for typical laptop mics.
// True calibration requires a reference sensor; we add a fixed offset so
// quiet rooms read ~30 dB and conversation reads ~60 dB, matching reality
// closely enough for a health-warning tool.
const CALIBRATION_OFFSET = 100 // shifts raw dBFS into dB SPL approximation

export function useMicrophone({ enabled, demo }) {
  const [db, setDb] = useState(0)        // smoothed live reading
  const [peakDb, setPeakDb] = useState(0)
  const [avgDb, setAvgDb] = useState(0)  // running average over the scan
  const [dosePct, setDosePct] = useState(0)
  const [error, setError] = useState(null)
  const [ready, setReady] = useState(false)

  const audioCtxRef = useRef(null)
  const analyserRef = useRef(null)
  const streamRef = useRef(null)
  const rafRef = useRef(null)
  const peakRef = useRef(0)
  const doseRef = useRef(0)
  const lastTimeRef = useRef(0)
  const samplesRef = useRef({ sum: 0, count: 0 })
  const smoothRef = useRef(0)

  // ----- DEMO -----
  useEffect(() => {
    if (!demo) return
    let cancelled = false
    const start = performance.now()
    peakRef.current = 0
    doseRef.current = 0
    samplesRef.current = { sum: 0, count: 0 }
    smoothRef.current = 0
    const tick = () => {
      if (cancelled) return
      const t = (performance.now() - start) / 1000
      const base = 55 + Math.sin(t * 0.7) * 6 + Math.sin(t * 2.3) * 3
      const jitter = (Math.random() - 0.5) * 4
      const value = Math.max(28, base + jitter)
      smoothRef.current = smoothRef.current * 0.75 + value * 0.25
      setDb(smoothRef.current)
      peakRef.current = Math.max(peakRef.current, value)
      setPeakDb(peakRef.current)
      samplesRef.current.sum += value
      samplesRef.current.count += 1
      setAvgDb(samplesRef.current.sum / samplesRef.current.count)
      doseRef.current = Math.min(100, doseRef.current + value / 8000)
      setDosePct(doseRef.current)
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
    peakRef.current = 0
    doseRef.current = 0
    samplesRef.current = { sum: 0, count: 0 }
    smoothRef.current = 0

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        const AudioCtx = window.AudioContext || window.webkitAudioContext
        const ctx = new AudioCtx()
        audioCtxRef.current = ctx
        const source = ctx.createMediaStreamSource(stream)
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 2048
        analyser.smoothingTimeConstant = 0.6
        source.connect(analyser)
        analyserRef.current = analyser

        const buffer = new Float32Array(analyser.fftSize)
        lastTimeRef.current = performance.now()

        const loop = () => {
          if (cancelled) return
          analyser.getFloatTimeDomainData(buffer)
          let sumSq = 0
          for (let i = 0; i < buffer.length; i++) {
            sumSq += buffer[i] * buffer[i]
          }
          const rms = Math.sqrt(sumSq / buffer.length) || 1e-7
          const dbfs = 20 * Math.log10(rms)
          const dbSpl = Math.max(0, dbfs + CALIBRATION_OFFSET)
          // 250ms exponential smoothing so the displayed value stops jittering
          smoothRef.current = smoothRef.current * 0.85 + dbSpl * 0.15
          setDb(smoothRef.current)
          if (dbSpl > peakRef.current) {
            peakRef.current = dbSpl
            setPeakDb(dbSpl)
          }
          samplesRef.current.sum += dbSpl
          samplesRef.current.count += 1
          setAvgDb(samplesRef.current.sum / samplesRef.current.count)
          // NIOSH dose: 100% over 8 hr at 85 dB, doubles every 3 dB above.
          const now = performance.now()
          const dtHours = (now - lastTimeRef.current) / 3_600_000
          lastTimeRef.current = now
          if (dbSpl > 75) {
            const allowedHours = 8 / Math.pow(2, (dbSpl - 85) / 3)
            const pctIncrement = (dtHours / allowedHours) * 100
            doseRef.current = Math.min(100, doseRef.current + pctIncrement)
            setDosePct(doseRef.current)
          }
          rafRef.current = requestAnimationFrame(loop)
        }
        setReady(true)
        rafRef.current = requestAnimationFrame(loop)
      } catch (err) {
        setError(err?.message || 'Microphone access denied')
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
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
      setReady(false)
    }
  }, [enabled, demo])

  return { db, peakDb, avgDb, dosePct, error, ready }
}

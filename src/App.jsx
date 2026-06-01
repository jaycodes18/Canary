import React, { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import Hero from './components/Hero.jsx'
import SensorCard from './components/SensorCard.jsx'
import ScoreRing from './components/ScoreRing.jsx'
import Waveform from './components/Waveform.jsx'
import Logo from './components/Logo.jsx'
import ParallaxBackground from './components/ParallaxBackground.jsx'
import ScanProgress from './components/ScanProgress.jsx'
import { useMicrophone } from './hooks/useMicrophone.js'
import { useCamera } from './hooks/useCamera.js'
import { useAirQuality } from './hooks/useAirQuality.js'
import {
  scoreHearing,
  hearingStatus,
  hearingAdvice,
  scoreAir,
  airStatus,
  airAdvice,
  scoreLight,
  lightStatus,
  lightAdvice,
  combineScore,
  overallStatus,
} from './lib/scoring.js'

const SCAN_DURATION_MS = 10_000

const EarIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 9a6 6 0 0 1 12 0c0 3-1.5 4-3 5.5s-1.5 3.5-3 3.5a3 3 0 0 1-3-3" />
    <path d="M9 9a3 3 0 0 1 6 0" />
  </svg>
)
const LungIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 4v10" />
    <path d="M5 14c0 4 2 6 4 6s3-2 3-6V8c-2 0-7 1-7 6Z" />
    <path d="M19 14c0 4-2 6-4 6s-3-2-3-6V8c2 0 7 1 7 6Z" />
  </svg>
)
const EyeIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
)

export default function App() {
  // States: 'hero' | 'scanning' | 'results'
  const [phase, setPhase] = useState('hero')
  const [demo, setDemo] = useState(false)
  const [sensorsOn, setSensorsOn] = useState(false)
  const [scanStart, setScanStart] = useState(0)
  const [scanProgress, setScanProgress] = useState(0)
  const [snapshot, setSnapshot] = useState(null) // captured final results
  const scanTimerRef = useRef(null)

  const mic = useMicrophone({ enabled: sensorsOn, demo })
  const cam = useCamera({ enabled: sensorsOn, demo })
  const air = useAirQuality({ enabled: sensorsOn, demo })

  const beginScan = (isDemo) => {
    setDemo(isDemo)
    setSnapshot(null)
    setPhase('scanning')
    setSensorsOn(true)
    setScanStart(performance.now())
    setScanProgress(0)
    setTimeout(() => {
      document.getElementById('scan-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 80)
  }

  const reset = () => {
    if (scanTimerRef.current) cancelAnimationFrame(scanTimerRef.current)
    setSensorsOn(false)
    setDemo(false)
    setPhase('hero')
    setSnapshot(null)
    setScanProgress(0)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Drive scan progress
  useEffect(() => {
    if (phase !== 'scanning') return
    const tick = () => {
      const elapsed = performance.now() - scanStart
      const pct = Math.min(1, elapsed / SCAN_DURATION_MS)
      setScanProgress(pct)
      if (pct < 1) {
        scanTimerRef.current = requestAnimationFrame(tick)
      } else {
        // Capture snapshot from current sensor values
        setSnapshot({
          hearing: {
            db: mic.avgDb || mic.db,
            peakDb: mic.peakDb,
            dosePct: mic.dosePct,
          },
          air: air.data ? { ...air.data, city: air.city } : null,
          light: {
            luma: cam.luma,
            lux: cam.avgLux || cam.lux,
            variance: cam.variance,
          },
        })
        setPhase('results')
        setSensorsOn(false)
        setTimeout(() => {
          document.getElementById('results-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 100)
      }
    }
    scanTimerRef.current = requestAnimationFrame(tick)
    return () => {
      if (scanTimerRef.current) cancelAnimationFrame(scanTimerRef.current)
    }
    // we intentionally exclude sensor values; snapshot reads latest via closure-free direct refs in the final tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, scanStart])

  // ----- Derive display values -----
  // During scan: use live readings. After scan: use snapshot.
  const displayDb = phase === 'results' && snapshot ? snapshot.hearing.db : mic.db
  const displayPeakDb = phase === 'results' && snapshot ? snapshot.hearing.peakDb : mic.peakDb
  const displayDose = phase === 'results' && snapshot ? snapshot.hearing.dosePct : mic.dosePct
  const displayLux = phase === 'results' && snapshot ? snapshot.light.lux : cam.lux
  const displayLuma = phase === 'results' && snapshot ? snapshot.light.luma : cam.luma
  const displayVar = phase === 'results' && snapshot ? snapshot.light.variance : cam.variance
  const displayAirData = phase === 'results' && snapshot?.air ? snapshot.air : air.data
  const displayCity = phase === 'results' && snapshot?.air?.city ? snapshot.air.city : air.city

  const hearingScore = scoreHearing({
    db: (phase === 'results' || mic.ready) ? displayDb : null,
    dosePct: displayDose,
  })
  const hStatus = (phase === 'results' || mic.ready) ? hearingStatus(displayDb) : null
  const hAdvice = (phase === 'results' || mic.ready) ? hearingAdvice(displayDb, displayDose) : ''

  const airScore = scoreAir(displayAirData?.aqi)
  const aStatus = displayAirData ? airStatus(displayAirData.aqi) : null
  const aAdvice = displayAirData ? airAdvice(displayAirData.aqi, displayAirData.pm25) : ''

  const lightScore = scoreLight((phase === 'results' || cam.ready) ? displayLux : null)
  const lStatus = (phase === 'results' || cam.ready) ? lightStatus(displayLux) : null
  const lAdvice = (phase === 'results' || cam.ready) ? lightAdvice(displayLux) : ''

  const overall = combineScore({ hearing: hearingScore, air: airScore, light: lightScore })
  const oStatus = overallStatus(overall)

  const timestamp = useMemo(() => {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }, [phase])

  const remainingSec = (1 - scanProgress) * (SCAN_DURATION_MS / 1000)

  return (
    <div className="app">
      <ParallaxBackground />

      <header className="topbar">
        <div className="brand">
          <Logo size={28} />
          <div className="brand-name">Canary</div>
        </div>
        <nav className="topnav">
          <a href="#how">How it works</a>
          <a href="#science">The science</a>
          <a href="#story">Why Canary</a>
        </nav>
        <div className="topbar-actions">
          {phase === 'scanning' && (
            <span className="live-indicator">
              <span className="live-dot" /> SCANNING
            </span>
          )}
          {phase === 'results' && (
            <button className="btn-secondary-sm" onClick={reset}>
              ← New scan
            </button>
          )}
        </div>
      </header>

      {phase === 'hero' && (
        <Hero
          onStart={() => beginScan(false)}
          onDemo={() => beginScan(true)}
        />
      )}

      {phase === 'scanning' && (
        <main id="scan-section" className="scan-screen">
          <div className="scan-eyebrow">
            {demo ? 'Demo Mode' : 'Live Scan'}
          </div>
          <h2 className="scan-title">
            {demo
              ? <>Simulating your environment...</>
              : <>Reading your <span className="hero-canary">air, sound, and light</span></>}
          </h2>

          <ScanProgress
            progress={scanProgress}
            remainingSec={remainingSec}
            stream={cam.stream}
            micDb={mic.db}
            cameraLux={cam.lux}
            airAqi={air.data?.aqi ?? '...'}
            micReady={mic.ready}
            cameraReady={cam.ready || demo}
            airReady={Boolean(air.data)}
          />

          <div className="scan-footnote">
            Your audio, video, and location never leave this device.
          </div>
        </main>
      )}

      {phase === 'results' && (
        <main id="results-section" className="dashboard fade-in-up">
          <section className="overall">
            <div className="overall-left">
              <div className="overall-eyebrow">
                {demo ? 'Demo scan complete' : 'Scan complete'} · {timestamp}
              </div>
              <h2 className="overall-title">Your Canary Score</h2>
              <p className="overall-sub">
                A composite of your hearing exposure, air quality, and lighting safety —
                averaged over a 10-second sample from your device's sensors.
              </p>
              <div className={`overall-pill tone-${oStatus.tone}`}>
                <span className="overall-pill-dot" />
                {oStatus.label}
              </div>
              {overall != null && overall < 65 && (
                <div className="overall-action">
                  <strong>Recommended action: </strong>
                  {hearingScore != null && hearingScore < 60
                    ? 'Reduce noise exposure or wear hearing protection.'
                    : airScore != null && airScore < 60
                    ? 'Limit outdoor exposure and close windows.'
                    : lightScore != null && lightScore < 60
                    ? 'Adjust your room lighting to reduce eye strain.'
                    : 'Address the flagged sensor below.'}
                </div>
              )}
              <div className="overall-controls">
                <button className="btn-primary-sm" onClick={() => beginScan(demo)}>
                  Scan again
                </button>
                <button className="btn-secondary" onClick={reset}>
                  Back to start
                </button>
              </div>
            </div>
            <div className="overall-right">
              <ScoreRing
                score={overall}
                size={280}
                label={overall != null ? oStatus.label : 'Awaiting data'}
                sublabel="Canary Score"
                tone={oStatus.tone}
              />
            </div>
          </section>

          <section className="sensors">
            <SensorCard
              icon={<EarIcon />}
              title="Hearing"
              subtitle="Real-time decibel exposure"
              score={hearingScore}
              status={hStatus}
              primary={displayDb != null ? displayDb.toFixed(0) : '—'}
              primaryUnit="dB"
              error={mic.error}
              details={[
                { label: 'Peak', value: `${displayPeakDb.toFixed(0)} dB` },
                { label: 'Daily dose', value: `${Math.round(displayDose)}%` },
                { label: 'WHO safe', value: '≤ 70 dB' },
              ]}
              advice={hAdvice}
            />

            <SensorCard
              icon={<LungIcon />}
              title="Lungs"
              subtitle={displayCity ? `Air quality · ${displayCity}` : 'Air quality at your location'}
              score={airScore}
              status={aStatus}
              primary={displayAirData ? displayAirData.aqi : '—'}
              primaryUnit="AQI"
              error={air.error}
              details={
                displayAirData
                  ? [
                      { label: 'PM2.5', value: `${displayAirData.pm25.toFixed(1)} µg/m³` },
                      { label: 'PM10', value: `${displayAirData.pm10.toFixed(1)} µg/m³` },
                      { label: 'Ozone', value: `${displayAirData.ozone.toFixed(0)} µg/m³` },
                      { label: 'NO₂', value: `${displayAirData.no2.toFixed(1)} µg/m³` },
                    ]
                  : null
              }
              advice={aAdvice}
            />

            <SensorCard
              icon={<EyeIcon />}
              title="Eyes"
              subtitle="Ambient lighting analysis"
              score={lightScore}
              status={lStatus}
              primary={Math.round(displayLux)}
              primaryUnit="lux"
              error={cam.error}
              details={[
                { label: 'Brightness', value: `${displayLuma.toFixed(0)} / 255` },
                { label: 'Contrast', value: `${displayVar.toFixed(0)}` },
                { label: 'Ideal', value: '300 – 750 lux' },
              ]}
              advice={lAdvice}
            />
          </section>

          <section className="explain" id="how">
            <h3 className="explain-title">How Canary scores your environment</h3>
            <div className="explain-grid">
              <div className="explain-item">
                <div className="explain-eyebrow">Hearing</div>
                <p>
                  Your microphone measures real-time sound pressure. We compute RMS over the
                  waveform, convert to dB SPL, and accumulate a NIOSH-style daily noise dose —
                  the same exposure model used by occupational safety regulators.
                </p>
              </div>
              <div className="explain-item">
                <div className="explain-eyebrow">Lungs</div>
                <p>
                  Your location feeds the Open-Meteo air-quality network, which aggregates
                  CAMS atmospheric reanalysis. We pull live PM2.5, PM10, ozone, and NO₂ and
                  map them to US EPA AQI bands.
                </p>
              </div>
              <div className="explain-item">
                <div className="explain-eyebrow">Eyes</div>
                <p>
                  Camera frames are downsampled and converted to luminance with the Rec. 709
                  formula. We map mean brightness to an approximate lux level and compare to
                  the IES recommended range for screen-based work.
                </p>
              </div>
            </div>
          </section>

          <section className="explain" id="science">
            <h3 className="explain-title">Why it matters</h3>
            <div className="explain-grid">
              <div className="explain-item">
                <div className="explain-eyebrow">Noise</div>
                <p>
                  Above 85 dB, hearing damage accumulates within hours. WHO estimates 1.1
                  billion young people are at risk of permanent hearing loss from recreational
                  noise alone.
                </p>
              </div>
              <div className="explain-item">
                <div className="explain-eyebrow">Air</div>
                <p>
                  Fine particulate matter (PM2.5) penetrates deep into lung tissue and the
                  bloodstream. Long-term exposure is linked to 4.2M premature deaths per year.
                </p>
              </div>
              <div className="explain-item">
                <div className="explain-eyebrow">Light</div>
                <p>
                  Working in under 150 lux causes measurable eye strain and accelerates
                  myopia progression — a major driver of the 40% rise in eye disease since
                  2000.
                </p>
              </div>
            </div>
          </section>
        </main>
      )}

      <section className="story" id="story">
        <div className="story-inner">
          <div className="story-eyebrow">Why Canary</div>
          <h2 className="story-title">
            We track what we put <em>in</em> our bodies. <br />
            Canary tracks what's <em>around</em> them.
          </h2>
          <p className="story-body">
            Sleep apps. Calorie counters. Step counters. Heart-rate monitors. We obsessively
            measure inputs we already control — and ignore the air, sound, and light that
            silently shape our health every second. The data has always existed. Canary is
            the first tool that puts it in one place, personalized to you, the moment you
            ask.
          </p>
          <p className="story-body">
            The canary in the coal mine didn't need an app or a subscription. It just worked.
            Canary does the same: open it, and in ten seconds you know more about your
            environment's impact on your health than you've known your entire life.
          </p>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <Logo size={20} />
            <span>Canary</span>
          </div>
          <div className="footer-meta">
            Built for HackJPS 2026. Air data via Open-Meteo. No data leaves your device.
          </div>
        </div>
      </footer>
    </div>
  )
}

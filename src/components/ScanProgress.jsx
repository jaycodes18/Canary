import React, { useEffect, useRef } from 'react'

// Centerpiece during the 10-second scan: countdown ring, live webcam preview
// in the middle, and a strip of live mini-readings beneath.
export default function ScanProgress({
  progress = 0,           // 0..1
  remainingSec,
  stream,                 // MediaStream from useCamera (optional)
  micDb,
  cameraLux,
  airAqi,
  micReady,
  cameraReady,
  airReady,
}) {
  const videoRef = useRef(null)

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream
      const p = videoRef.current.play()
      if (p && typeof p.catch === 'function') p.catch(() => {})
    }
  }, [stream])

  const size = 380
  const stroke = 8
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - progress * circumference

  return (
    <div className="scan-progress">
      <div className="scan-ring-wrap" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="scan-ring">
          <defs>
            <linearGradient id="scanGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="var(--canary)" />
              <stop offset="50%" stopColor="var(--canary)" />
              <stop offset="100%" stopColor="var(--accent-coral)" />
            </linearGradient>
            <filter id="scanGlow">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.04)"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="url(#scanGrad)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            style={{ transition: 'stroke-dashoffset 0.2s linear' }}
            filter="url(#scanGlow)"
          />
        </svg>

        <div className="scan-camera">
          {stream ? (
            <video ref={videoRef} muted playsInline className="scan-camera-video" />
          ) : (
            <div className="scan-camera-placeholder">
              <div className="scan-camera-pulse" />
            </div>
          )}
          <div className="scan-camera-overlay">
            <div className="scan-scanline" />
            <div className="scan-corner tl" />
            <div className="scan-corner tr" />
            <div className="scan-corner bl" />
            <div className="scan-corner br" />
          </div>
        </div>

        <div className="scan-countdown">
          <div className="scan-countdown-num">
            {Math.max(0, Math.ceil(remainingSec))}
          </div>
          <div className="scan-countdown-label">seconds</div>
        </div>
      </div>

      <div className="scan-status-text">
        <span className="scan-pulse-dot" />
        Scanning your environment
      </div>

      <div className="scan-live-readouts">
        <LiveStat label="Sound" value={micReady ? `${micDb.toFixed(0)} dB` : '—'} active={micReady} />
        <LiveStat label="Air" value={airReady ? `${airAqi} AQI` : '...'} active={airReady} />
        <LiveStat label="Light" value={cameraReady ? `${Math.round(cameraLux)} lux` : '—'} active={cameraReady} />
      </div>
    </div>
  )
}

function LiveStat({ label, value, active }) {
  return (
    <div className={`live-stat ${active ? 'is-active' : ''}`}>
      <div className="live-stat-label">{label}</div>
      <div className="live-stat-value">{value}</div>
    </div>
  )
}

import React from 'react'

export default function ScoreRing({ score, size = 240, label, sublabel, tone = 'good' }) {
  const stroke = 14
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const value = score == null ? 0 : Math.max(0, Math.min(100, score))
  const offset = circumference - (value / 100) * circumference

  const toneColor = {
    good: 'var(--good)',
    warn: 'var(--warn)',
    bad: 'var(--bad)',
    critical: 'var(--critical)',
    neutral: 'var(--text-faint)',
  }[tone]

  return (
    <div className="score-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={toneColor} stopOpacity="1" />
            <stop offset="100%" stopColor={toneColor} stopOpacity="0.5" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="blur" />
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
          stroke="rgba(255,255,255,0.05)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#ringGrad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.22, 1, 0.36, 1)' }}
          filter="url(#glow)"
        />
      </svg>
      <div className="score-ring-inner">
        <div className="score-ring-value">
          {score == null ? '—' : Math.round(score)}
        </div>
        {label && <div className="score-ring-label">{label}</div>}
        {sublabel && <div className="score-ring-sublabel">{sublabel}</div>}
      </div>
    </div>
  )
}

import React from 'react'

export default function SensorCard({
  icon,
  title,
  subtitle,
  score,
  status,
  primary,
  primaryUnit,
  details,
  advice,
  error,
  children,
}) {
  const toneColor = status?.tone ? `var(--${status.tone === 'neutral' ? 'text-faint' : status.tone})` : 'var(--text-faint)'

  return (
    <div className={`sensor-card tone-${status?.tone || 'neutral'}`}>
      <div className="sensor-card-glow" style={{ background: `radial-gradient(circle at 20% 0%, ${toneColor}22, transparent 70%)` }} />

      <div className="sensor-card-header">
        <div className="sensor-icon" style={{ color: toneColor, borderColor: `${toneColor}44` }}>{icon}</div>
        <div className="sensor-titles">
          <div className="sensor-title">{title}</div>
          <div className="sensor-subtitle">{subtitle}</div>
        </div>
        {score != null && (
          <div className="sensor-score" style={{ color: toneColor }}>
            <span className="sensor-score-value">{score}</span>
            <span className="sensor-score-max">/100</span>
          </div>
        )}
      </div>

      {error && (
        <div className="sensor-error">
          <div className="sensor-error-text">{error}</div>
        </div>
      )}

      {!error && (
        <>
          <div className="sensor-primary">
            <span className="sensor-primary-value" style={{ color: toneColor }}>
              {primary}
            </span>
            {primaryUnit && <span className="sensor-primary-unit">{primaryUnit}</span>}
          </div>
          {status && (
            <div className="sensor-status" style={{ color: toneColor }}>
              <span className="sensor-status-dot" style={{ background: toneColor, boxShadow: `0 0 10px ${toneColor}` }} />
              {status.label}
            </div>
          )}
          {children}
          {details && details.length > 0 && (
            <div className="sensor-details">
              {details.map((d) => (
                <div className="sensor-detail" key={d.label}>
                  <span className="sensor-detail-label">{d.label}</span>
                  <span className="sensor-detail-value">{d.value}</span>
                </div>
              ))}
            </div>
          )}
          {advice && <div className="sensor-advice" style={{ borderColor: toneColor }}>{advice}</div>}
        </>
      )}
    </div>
  )
}

// Translate raw sensor readings into 0-100 health subscores and labels.

export function scoreHearing({ db, dosePct }) {
  if (db == null) return null
  // Score curve: <=50 dB -> 100; 50-70 -> 100->85; 70-85 -> 85->60;
  // 85-100 -> 60->25; 100-115 -> 25->0
  let score
  if (db <= 50) score = 100
  else if (db <= 70) score = 100 - ((db - 50) / 20) * 15
  else if (db <= 85) score = 85 - ((db - 70) / 15) * 25
  else if (db <= 100) score = 60 - ((db - 85) / 15) * 35
  else score = Math.max(0, 25 - ((db - 100) / 15) * 25)
  // Penalize accumulated dose
  score -= (dosePct || 0) * 0.2
  score = Math.max(0, Math.min(100, score))
  return Math.round(score)
}

export function hearingStatus(db) {
  if (db <= 50) return { label: 'Quiet', tone: 'good' }
  if (db <= 70) return { label: 'Comfortable', tone: 'good' }
  if (db <= 85) return { label: 'Elevated', tone: 'warn' }
  if (db <= 100) return { label: 'Hazardous', tone: 'bad' }
  return { label: 'Dangerous', tone: 'critical' }
}

export function hearingAdvice(db, dosePct) {
  if (db > 100) return 'Damage can occur in under 15 minutes. Move away or wear hearing protection now.'
  if (db > 85) return 'Above OSHA permissible exposure. Limit time or use earplugs.'
  if (dosePct > 50) return `You've used ${Math.round(dosePct)}% of your daily safe noise dose.`
  if (db > 70) return 'Fine for short periods. Watch for fatigue.'
  return 'Your hearing environment is safe.'
}

// AQI 0-50 good, 51-100 moderate, 101-150 unhealthy SG, 151-200 unhealthy
export function scoreAir(aqi) {
  if (aqi == null) return null
  if (aqi <= 50) return Math.round(100 - (aqi / 50) * 10) // 100 -> 90
  if (aqi <= 100) return Math.round(90 - ((aqi - 50) / 50) * 20) // 90 -> 70
  if (aqi <= 150) return Math.round(70 - ((aqi - 100) / 50) * 25) // 70 -> 45
  if (aqi <= 200) return Math.round(45 - ((aqi - 150) / 50) * 25) // 45 -> 20
  if (aqi <= 300) return Math.round(20 - ((aqi - 200) / 100) * 15) // 20 -> 5
  return 0
}

export function airStatus(aqi) {
  if (aqi == null) return { label: '—', tone: 'good' }
  if (aqi <= 50) return { label: 'Good', tone: 'good' }
  if (aqi <= 100) return { label: 'Moderate', tone: 'warn' }
  if (aqi <= 150) return { label: 'Unhealthy (sensitive)', tone: 'bad' }
  if (aqi <= 200) return { label: 'Unhealthy', tone: 'bad' }
  if (aqi <= 300) return { label: 'Very Unhealthy', tone: 'critical' }
  return { label: 'Hazardous', tone: 'critical' }
}

export function airAdvice(aqi, pm25) {
  if (aqi == null) return ''
  if (aqi > 200) return 'Avoid outdoor activity. Keep windows shut. Run an air purifier if available.'
  if (aqi > 150) return 'Limit prolonged outdoor exertion. Sensitive groups stay inside.'
  if (aqi > 100) return `PM2.5 at ${pm25?.toFixed(1)} µg/m³. Sensitive groups should reduce outdoor activity.`
  if (aqi > 50) return 'Acceptable, but unusually sensitive people may notice symptoms.'
  return 'Air quality is excellent for outdoor activity.'
}

// Recommended lux for general indoor tasks: 300-500 lux
export function scoreLight(lux) {
  if (lux == null) return null
  if (lux < 50) return Math.round((lux / 50) * 30) // very dark
  if (lux < 150) return Math.round(30 + ((lux - 50) / 100) * 30) // dim
  if (lux < 300) return Math.round(60 + ((lux - 150) / 150) * 30) // ok
  if (lux <= 750) return 100 // optimal
  if (lux <= 1500) return Math.round(100 - ((lux - 750) / 750) * 20) // bright
  if (lux <= 3000) return Math.round(80 - ((lux - 1500) / 1500) * 30)
  return 40
}

export function lightStatus(lux) {
  if (lux == null) return { label: '—', tone: 'good' }
  if (lux < 50) return { label: 'Very Dark', tone: 'critical' }
  if (lux < 150) return { label: 'Dim', tone: 'bad' }
  if (lux < 300) return { label: 'Low', tone: 'warn' }
  if (lux <= 750) return { label: 'Optimal', tone: 'good' }
  if (lux <= 1500) return { label: 'Bright', tone: 'good' }
  if (lux <= 3000) return { label: 'Too Bright', tone: 'warn' }
  return { label: 'Glare Risk', tone: 'bad' }
}

export function lightAdvice(lux) {
  if (lux == null) return ''
  if (lux < 50) return 'Eye strain risk is high. Add ambient lighting before continuing screen work.'
  if (lux < 150) return 'Below recommended levels. Increase room lighting to reduce fatigue.'
  if (lux < 300) return 'Acceptable for casual viewing, but too dim for sustained reading or work.'
  if (lux <= 750) return 'Lighting is in the optimal range for office and study tasks.'
  if (lux <= 1500) return 'Bright enough for detailed work.'
  if (lux <= 3000) return 'Likely direct sunlight or glare. Consider diffusing or repositioning.'
  return 'Excessive brightness. Risk of glare and pupil fatigue.'
}

export function combineScore({ hearing, air, light }) {
  const parts = [hearing, air, light].filter((v) => typeof v === 'number')
  if (parts.length === 0) return null
  // Weighted-min: pull the overall score down when any single sensor is bad
  const avg = parts.reduce((a, b) => a + b, 0) / parts.length
  const min = Math.min(...parts)
  return Math.round(avg * 0.6 + min * 0.4)
}

export function overallStatus(score) {
  if (score == null) return { label: 'Awaiting Sensors', tone: 'neutral' }
  if (score >= 85) return { label: 'Safe Environment', tone: 'good' }
  if (score >= 65) return { label: 'Watch Conditions', tone: 'warn' }
  if (score >= 40) return { label: 'Unhealthy Environment', tone: 'bad' }
  return { label: 'Critical — Take Action', tone: 'critical' }
}

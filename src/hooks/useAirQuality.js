import { useEffect, useState } from 'react'

// Uses Open-Meteo's free Air Quality API (no key required).
// Docs: https://open-meteo.com/en/docs/air-quality-api
// Returns current PM2.5, PM10, ozone, NO2, CO and US AQI.

function pm25ToAqi(pm) {
  // EPA breakpoints
  const bands = [
    [0.0, 12.0, 0, 50],
    [12.1, 35.4, 51, 100],
    [35.5, 55.4, 101, 150],
    [55.5, 150.4, 151, 200],
    [150.5, 250.4, 201, 300],
    [250.5, 500.4, 301, 500],
  ]
  for (const [cl, ch, il, ih] of bands) {
    if (pm >= cl && pm <= ch) {
      return Math.round(((ih - il) / (ch - cl)) * (pm - cl) + il)
    }
  }
  return pm > 500 ? 500 : 0
}

export function useAirQuality({ enabled, demo }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [city, setCity] = useState(null)

  useEffect(() => {
    if (!demo) return
    setData({
      aqi: 64,
      pm25: 18.4,
      pm10: 32.1,
      ozone: 48,
      no2: 14.3,
      co: 240,
    })
    setCity('Demo City, Earth')
  }, [demo])

  useEffect(() => {
    if (!enabled || demo) return
    let cancelled = false
    setLoading(true)

    async function fetchFor(lat, lon) {
      try {
        const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=pm2_5,pm10,ozone,nitrogen_dioxide,carbon_monoxide,us_aqi&timezone=auto`
        const res = await fetch(url)
        if (!res.ok) throw new Error('Air quality service unavailable')
        const json = await res.json()
        if (cancelled) return
        const c = json.current || {}
        const pm25 = c.pm2_5 ?? 0
        const aqi = c.us_aqi ?? pm25ToAqi(pm25)
        setData({
          aqi: Math.round(aqi),
          pm25,
          pm10: c.pm10 ?? 0,
          ozone: c.ozone ?? 0,
          no2: c.nitrogen_dioxide ?? 0,
          co: c.carbon_monoxide ?? 0,
        })
        // Best-effort reverse-geocode via Open-Meteo's geocoder
        try {
          const geoUrl = `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${lat}&longitude=${lon}&count=1`
          const geoRes = await fetch(geoUrl)
          if (geoRes.ok) {
            const geoJson = await geoRes.json()
            const r = geoJson?.results?.[0]
            if (r) {
              setCity(`${r.name}${r.admin1 ? ', ' + r.admin1 : ''}`)
            }
          }
        } catch (_) {
          // ignore - city label is non-critical
        }
      } catch (err) {
        if (!cancelled) setError(err.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    if (!navigator.geolocation) {
      setError('Geolocation not supported in this browser')
      setLoading(false)
      return
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => fetchFor(pos.coords.latitude, pos.coords.longitude),
      (err) => {
        if (cancelled) return
        setError(err.message || 'Location permission denied')
        setLoading(false)
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    )

    return () => {
      cancelled = true
    }
  }, [enabled, demo])

  return { data, error, loading, city }
}

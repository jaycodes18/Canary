# Canary

**Your digital early warning system.**

In 1911, miners carried canaries into coal mines to detect invisible toxic gases. Today, the threats are different — but our blindness to them is the same. Canary turns your browser into an environmental health sensor, measuring the air you breathe, the noise damaging your hearing, and the light straining your eyes — all in real time, with one composite **Canary Score**.

Built for **HackJPS 2026**.

---

## What it does

Canary uses the sensors your device already has:

| Sense | Source | Measurement |
| --- | --- | --- |
| **Hearing** | Microphone (Web Audio API) | Live dB SPL + NIOSH daily noise dose |
| **Lungs** | Geolocation + Open-Meteo Air Quality API | US AQI, PM2.5, PM10, ozone, NO₂ |
| **Eyes** | Webcam (MediaDevices API) | Average luminance → lux estimate |

Every reading is mapped to a 0–100 subscore against published health guidelines (WHO, EPA, IES, NIOSH). The three subscores combine into a single overall Canary Score using a weighted average + worst-case pull, so any single dangerous condition drags the overall score down.

---

## Privacy

All sensor processing happens in your browser. **No audio, video, or location data ever leaves your device.** The only network call is to Open-Meteo's public air-quality endpoint, which receives only your latitude/longitude.

---

## Getting started

Requires Node 18+.

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

Use **Begin Scan** to grant microphone, camera, and location permissions for real readings, or **View Demo** to see Canary in action with simulated data — useful when presenting offline or when permissions aren't available.

---

## Tech stack

- **React 18** + **Vite** — fast dev experience and tiny production builds
- **Web Audio API** — real-time RMS → dB SPL conversion with NIOSH dose accumulation
- **MediaDevices API** — webcam frame sampling at ~6 fps, downsampled to 80×60 for luminance
- **Geolocation API** + **Open-Meteo** — live air-quality readings, no API key needed
- **SVG ring + bar visualizations** — zero charting dependencies

---

## File structure

```
src/
  App.jsx                 Main composition
  App.css                 All styling (dark theme + canary yellow)
  components/
    Hero.jsx              Landing pitch
    SensorCard.jsx        Per-sense readout card
    ScoreRing.jsx         Animated SVG score ring
    Waveform.jsx          Live audio bar visualizer
  hooks/
    useMicrophone.js      Mic stream → dB + dose
    useCamera.js          Camera stream → luminance + lux
    useAirQuality.js      Geolocation → Open-Meteo
  lib/
    scoring.js            Health guideline math for all three senses
```

---

## Credits

- WHO noise exposure guidelines
- EPA Air Quality Index methodology
- NIOSH occupational noise dose model
- IES recommended illuminance for office tasks
- [Open-Meteo](https://open-meteo.com/) — free atmospheric data API

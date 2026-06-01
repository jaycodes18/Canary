import React from 'react'

// Side-profile canary — perched, looking right.
// Designed at 64x64 viewBox; scales cleanly to any size.
export default function Logo({ size = 32, animate = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
      className={animate ? 'logo-canary logo-canary-animated' : 'logo-canary'}
      aria-label="Canary logo"
    >
      <defs>
        <linearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE45C" />
          <stop offset="100%" stopColor="#F5C518" />
        </linearGradient>
        <linearGradient id="wingGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E5A800" />
          <stop offset="100%" stopColor="#B88600" />
        </linearGradient>
        <linearGradient id="beakGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FF8A3D" />
          <stop offset="100%" stopColor="#E5651A" />
        </linearGradient>
      </defs>

      {/* tail */}
      <path
        d="M10 36 L 2 30 L 6 38 L 1 42 L 8 44 L 6 50 L 14 46 Z"
        fill="url(#wingGrad)"
      />

      {/* body */}
      <ellipse cx="28" cy="38" rx="20" ry="17" fill="url(#bodyGrad)" />

      {/* wing */}
      <path
        d="M19 34 Q 28 53, 42 48 Q 38 40, 22 33 Z"
        fill="url(#wingGrad)"
      />

      {/* head */}
      <circle cx="44" cy="24" r="13" fill="url(#bodyGrad)" />

      {/* beak */}
      <path d="M56 24 L 63 26 L 56 29 Z" fill="url(#beakGrad)" />

      {/* eye */}
      <circle cx="48" cy="22" r="2.2" fill="#0a0a14" />
      <circle cx="48.6" cy="21.4" r="0.7" fill="#fff" />

      {/* cheek highlight */}
      <circle cx="42" cy="28" r="2" fill="#FFE45C" opacity="0.55" />

      {/* legs */}
      <line x1="26" y1="54" x2="24" y2="60" stroke="#E5651A" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="32" y1="54" x2="30" y2="60" stroke="#E5651A" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M21 60 L 27 60 M 27 60 L 33 60" stroke="#E5651A" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  )
}

// Rich layered festive midnight-indigo courtyard backdrop:
// - Twinkling multi-layer starfield
// - Soft glowing lantern bokeh orbs
// - Slowly rotating sacred rangoli halo
// - Warm marigold toran garland with flickering courtyard diyas
// - Gently drifting marigold petals and peacock feathers

import React from 'react';

const STARS = [
  { top: '6%', left: '8%', size: 2.2, delay: '0s', dur: '3.6s' },
  { top: '11%', left: '22%', size: 1.6, delay: '1.1s', dur: '4.4s' },
  { top: '5%', left: '39%', size: 2.5, delay: '2.1s', dur: '3.9s' },
  { top: '14%', left: '54%', size: 1.8, delay: '0.5s', dur: '5.1s' },
  { top: '8%', left: '68%', size: 2.6, delay: '1.7s', dur: '3.4s' },
  { top: '15%', left: '84%', size: 2, delay: '2.7s', dur: '4.2s' },
  { top: '24%', left: '12%', size: 2, delay: '1.5s', dur: '4.8s' },
  { top: '29%', left: '29%', size: 1.5, delay: '0.3s', dur: '3.7s' },
  { top: '22%', left: '76%', size: 2.4, delay: '2.3s', dur: '4.1s' },
  { top: '31%', left: '91%', size: 1.8, delay: '0.9s', dur: '4.6s' },
  { top: '44%', left: '6%', size: 2, delay: '1.9s', dur: '3.8s' },
  { top: '52%', left: '94%', size: 2.2, delay: '2.9s', dur: '4.3s' },
  { top: '67%', left: '11%', size: 1.7, delay: '0.8s', dur: '5s' },
  { top: '76%', left: '88%', size: 2.1, delay: '2s', dur: '4.1s' },
  { top: '86%', left: '24%', size: 1.8, delay: '1.2s', dur: '3.5s' },
  { top: '84%', left: '72%', size: 2.3, delay: '0.2s', dur: '4.7s' },
];

const BOKEH_ORBS = [
  { top: '12%', left: '10%', size: 150, color: 'rgba(245, 158, 11, 0.24)', opacity: 0.28, dur: '11s', delay: '0s', bx: '24px', by: '-18px' },
  { top: '18%', left: '82%', size: 170, color: 'rgba(234, 88, 12, 0.22)', opacity: 0.25, dur: '13s', delay: '1.5s', bx: '-22px', by: '20px' },
  { top: '64%', left: '6%', size: 190, color: 'rgba(13, 148, 136, 0.22)', opacity: 0.24, dur: '14s', delay: '2.8s', bx: '20px', by: '-26px' },
  { top: '72%', left: '88%', size: 165, color: 'rgba(252, 211, 77, 0.2)', opacity: 0.24, dur: '12s', delay: '0.6s', bx: '-26px', by: '-16px' },
  { top: '42%', left: '48%', size: 220, color: 'rgba(139, 92, 246, 0.16)', opacity: 0.18, dur: '16s', delay: '3.2s', bx: '16px', by: '18px' },
  { top: '34%', left: '19%', size: 78, color: 'rgba(252, 211, 77, 0.34)', opacity: 0.22, dur: '9s', delay: '1s', bx: '14px', by: '-12px' },
  { top: '54%', left: '76%', size: 84, color: 'rgba(45, 212, 191, 0.28)', opacity: 0.2, dur: '10s', delay: '2.2s', bx: '-16px', by: '14px' },
];

const MARIGOLD_PETALS = [
  { left: '4%', delay: '0s', duration: '14s', size: 11, color: '#F59E0B' },
  { left: '14%', delay: '3.8s', duration: '17s', size: 9, color: '#EA580C' },
  { left: '25%', delay: '7.5s', duration: '15s', size: 10, color: '#FCD34D' },
  { left: '38%', delay: '1.8s', duration: '18s', size: 8, color: '#FB923C' },
  { left: '52%', delay: '5.4s', duration: '16s', size: 11, color: '#F59E0B' },
  { left: '66%', delay: '2.4s', duration: '15.5s', size: 9, color: '#EA580C' },
  { left: '79%', delay: '6.2s', duration: '19s', size: 10, color: '#FCD34D' },
  { left: '91%', delay: '0.9s', duration: '16.5s', size: 9, color: '#FB923C' },
];

const FEATHERS = [
  { left: '9%', delay: '2.5s', duration: '23s', size: 22 },
  { left: '46%', delay: '11s', duration: '27s', size: 18 },
  { left: '85%', delay: '8.5s', duration: '25s', size: 24 },
];

export function FestiveBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Subtle temple-courtyard vertical glow beams */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          background:
            'radial-gradient(ellipse 40% 60% at 50% 0%, rgba(252,211,77,0.18), transparent 72%)',
        }}
      />

      {/* Soft glowing lantern bokeh orbs */}
      {BOKEH_ORBS.map((orb, idx) => (
        <span
          key={`orb-${idx}`}
          className="absolute rounded-full"
          style={{
            top: orb.top,
            left: orb.left,
            width: `${orb.size}px`,
            height: `${orb.size}px`,
            background: `radial-gradient(circle, ${orb.color} 0%, transparent 70%)`,
            ['--bo-op' as string]: String(orb.opacity),
            ['--bx' as string]: orb.bx,
            ['--by' as string]: orb.by,
            animation: `bokehDrift ${orb.dur} ease-in-out ${orb.delay} infinite`,
            willChange: 'transform, opacity',
          }}
        />
      ))}

      {/* Twinkling multi-depth starfield */}
      {STARS.map((star, idx) => (
        <span
          key={`star-${idx}`}
          className="absolute rounded-full bg-amber-100"
          style={{
            top: star.top,
            left: star.left,
            width: `${star.size}px`,
            height: `${star.size}px`,
            boxShadow: star.size > 2.2 ? '0 0 8px rgba(253, 224, 71, 0.8)' : 'none',
            animation: `softTwinkle ${star.dur} ease-in-out ${star.delay} infinite`,
            willChange: 'transform, opacity',
          }}
        />
      ))}

      {/* Slowly rotating sacred courtyard rangoli halo */}
      <svg
        viewBox="0 0 600 600"
        className="absolute left-1/2 top-1/2 h-[740px] w-[740px] opacity-[0.075]"
        style={{ animation: 'slowSpin 95s linear infinite', willChange: 'transform' }}
        fill="none"
      >
        <circle cx="300" cy="300" r="272" stroke="#FCD34D" strokeWidth="1" strokeDasharray="3 10" />
        <circle cx="300" cy="300" r="236" stroke="#F59E0B" strokeWidth="1.2" strokeDasharray="8 12" />
        <circle cx="300" cy="300" r="190" stroke="#2DD4BF" strokeWidth="1" />
        <circle cx="300" cy="300" r="142" stroke="#FCD34D" strokeWidth="1.2" />
        {Array.from({ length: 16 }).map((_, i) => (
          <ellipse
            key={i}
            cx="300"
            cy="108"
            rx="15"
            ry="44"
            stroke="#FCD34D"
            strokeWidth="1"
            transform={`rotate(${i * 22.5} 300 300)`}
          />
        ))}
        {Array.from({ length: 8 }).map((_, i) => (
          <path
            key={`d${i}`}
            d="M300 156L318 190L300 224L282 190Z"
            stroke="#2DD4BF"
            strokeWidth="0.9"
            transform={`rotate(${i * 45} 300 300)`}
          />
        ))}
      </svg>

      {/* Top hanging marigold toran garland with glowing diya lights */}
      <svg viewBox="0 0 1440 54" className="w-full h-12 opacity-70" preserveAspectRatio="none">
        <defs>
          <radialGradient id="toranGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FCD34D" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path
          d="M0 4Q120 42 240 6Q360 42 480 6Q600 42 720 6Q840 42 960 6Q1080 42 1200 6Q1320 42 1440 4"
          stroke="#F59E0B"
          strokeWidth="1.8"
          fill="none"
        />
        {[120, 360, 600, 840, 1080, 1320].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="29" r="18" fill="url(#toranGlow)" />
            <circle cx={cx} cy="25" r="4.5" fill="#EA580C" />
            <circle cx={cx - 18} cy="22" r="3.4" fill="#F59E0B" />
            <circle cx={cx + 18} cy="22" r="3.4" fill="#F59E0B" />
            <circle cx={cx - 35} cy="18" r="2.6" fill="#FCD34D" />
            <circle cx={cx + 35} cy="18" r="2.6" fill="#FCD34D" />
            <circle
              cx={cx}
              cy="34"
              r="2.8"
              fill="#FEF3C7"
              style={{
                transformOrigin: `${cx}px 34px`,
                animation: `diyaFlicker ${2.6 + (cx % 3) * 0.4}s ease-in-out infinite`,
              }}
            />
          </g>
        ))}
      </svg>

      {/* Gently drifting marigold petals */}
      {MARIGOLD_PETALS.map((petal, idx) => (
        <span
          key={`petal-${idx}`}
          className="absolute -top-6 rounded-full"
          style={{
            left: petal.left,
            width: `${petal.size}px`,
            height: `${Math.round(petal.size * 0.6)}px`,
            backgroundColor: petal.color,
            boxShadow: `0 0 6px ${petal.color}66`,
            animation: `floatDrift ${petal.duration} linear ${petal.delay} infinite`,
            willChange: 'transform, opacity',
          }}
        />
      ))}

      {/* Iridescent peacock feathers */}
      {FEATHERS.map((f, idx) => (
        <svg
          key={`feather-${idx}`}
          viewBox="0 0 32 48"
          className="absolute -top-12"
          style={{
            left: f.left,
            width: `${f.size}px`,
            height: `${Math.round(f.size * 1.5)}px`,
            filter: 'drop-shadow(0 0 6px rgba(45, 212, 191, 0.35))',
            animation: `floatFeather ${f.duration} linear ${f.delay} infinite`,
            willChange: 'transform, opacity',
          }}
        >
          <path d="M16 44C16 32 16 20 16 6" stroke="#D9A74A" strokeWidth="1.5" strokeLinecap="round" />
          <ellipse cx="16" cy="14" rx="8" ry="11" fill="#0D9488" fillOpacity="0.9" />
          <ellipse cx="16" cy="14" rx="4.5" ry="6.2" fill="#F59E0B" />
          <ellipse cx="16" cy="14" rx="2.4" ry="3.2" fill="#1E3A8A" />
          <circle cx="16.8" cy="13" r="0.9" fill="#5EEAD4" />
        </svg>
      ))}

      {/* Subtle atmospheric edge vignette for high game contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 78% 72% at 50% 50%, transparent 45%, rgba(6, 3, 16, 0.58) 100%)',
        }}
      />
    </div>
  );
}

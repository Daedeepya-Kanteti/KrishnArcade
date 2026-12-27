// Festive midnight-indigo courtyard backdrop with marigold toran, subtle rangoli, and floating petals/feathers.

import React from 'react';

const MARIGOLD_PETALS = [
  { left: '6%', delay: '0s', duration: '14s', size: 11, color: '#F59E0B' },
  { left: '16%', delay: '4s', duration: '17s', size: 9, color: '#EA580C' },
  { left: '28%', delay: '8s', duration: '15s', size: 10, color: '#FCD34D' },
  { left: '44%', delay: '2s', duration: '18s', size: 8, color: '#FB923C' },
  { left: '62%', delay: '6s', duration: '16s', size: 11, color: '#F59E0B' },
  { left: '78%', delay: '1s', duration: '15s', size: 9, color: '#EA580C' },
  { left: '91%', delay: '5s', duration: '19s', size: 10, color: '#FCD34D' },
];

const FEATHERS = [
  { left: '12%', delay: '3s', duration: '24s', size: 22 },
  { left: '84%', delay: '10s', duration: '26s', size: 24 },
];

const STARS = [
  { top: '12%', left: '10%', size: 2, delay: '0s' },
  { top: '18%', left: '34%', size: 2.5, delay: '1.2s' },
  { top: '9%', left: '58%', size: 2, delay: '2.4s' },
  { top: '16%', left: '82%', size: 2.5, delay: '0.6s' },
  { top: '32%', left: '20%', size: 1.8, delay: '1.8s' },
  { top: '28%', left: '72%', size: 2, delay: '3.1s' },
  { top: '55%', left: '8%', size: 2, delay: '0.9s' },
  { top: '62%', left: '93%', size: 2.2, delay: '2.2s' },
];

export function FestiveBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Subtle twinkling stars */}
      {STARS.map((star, idx) => (
        <span
          key={idx}
          className="absolute rounded-full bg-amber-200"
          style={{
            top: star.top,
            left: star.left,
            width: `${star.size}px`,
            height: `${star.size}px`,
            animation: `softTwinkle 4s ease-in-out ${star.delay} infinite`,
          }}
        />
      ))}

      {/* Faint decorative courtyard rangoli halo in upper center */}
      <svg
        viewBox="0 0 600 600"
        className="absolute left-1/2 top-1/2 h-[680px] w-[680px] -translate-x-1/2 -translate-y-1/2 opacity-[0.06]"
        fill="none"
      >
        <circle cx="300" cy="300" r="240" stroke="#FCD34D" strokeWidth="1.2" strokeDasharray="6 10" />
        <circle cx="300" cy="300" r="190" stroke="#2DD4BF" strokeWidth="1" />
        <circle cx="300" cy="300" r="135" stroke="#F59E0B" strokeWidth="1.2" />
        {Array.from({ length: 12 }).map((_, i) => (
          <ellipse
            key={i}
            cx="300"
            cy="115"
            rx="16"
            ry="44"
            stroke="#FCD34D"
            strokeWidth="1.1"
            transform={`rotate(${i * 30} 300 300)`}
          />
        ))}
      </svg>

      {/* Top hanging marigold toran garland silhouette */}
      <svg viewBox="0 0 1440 46" className="w-full h-10 opacity-50" preserveAspectRatio="none">
        <path
          d="M0 4Q120 38 240 6Q360 38 480 6Q600 38 720 6Q840 38 960 6Q1080 38 1200 6Q1320 38 1440 4"
          stroke="#F59E0B"
          strokeWidth="1.6"
          fill="none"
        />
        {[120, 360, 600, 840, 1080, 1320].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="23" r="4.5" fill="#EA580C" />
            <circle cx={cx - 18} cy="21" r="3.2" fill="#F59E0B" />
            <circle cx={cx + 18} cy="21" r="3.2" fill="#F59E0B" />
            <circle cx={cx} cy="31" r="2.6" fill="#FCD34D" />
          </g>
        ))}
      </svg>

      {/* Drifting marigold petals */}
      {MARIGOLD_PETALS.map((petal, idx) => (
        <span
          key={idx}
          className="absolute -top-6 rounded-full"
          style={{
            left: petal.left,
            width: `${petal.size}px`,
            height: `${Math.round(petal.size * 0.6)}px`,
            backgroundColor: petal.color,
            animation: `floatDrift ${petal.duration} linear ${petal.delay} infinite`,
            willChange: 'transform, opacity',
          }}
        />
      ))}

      {/* Drifting peacock feathers */}
      {FEATHERS.map((f, idx) => (
        <svg
          key={idx}
          viewBox="0 0 32 48"
          className="absolute -top-12"
          style={{
            left: f.left,
            width: `${f.size}px`,
            height: `${Math.round(f.size * 1.5)}px`,
            animation: `floatFeather ${f.duration} linear ${f.delay} infinite`,
            willChange: 'transform, opacity',
          }}
        >
          <path d="M16 44C16 32 16 20 16 6" stroke="#D9A74A" strokeWidth="1.5" strokeLinecap="round" />
          <ellipse cx="16" cy="14" rx="8" ry="11" fill="#0D9488" fillOpacity="0.85" />
          <ellipse cx="16" cy="14" rx="4.5" ry="6.2" fill="#F59E0B" />
          <ellipse cx="16" cy="14" rx="2.4" ry="3.2" fill="#1E3A8A" />
        </svg>
      ))}
    </div>
  );
}

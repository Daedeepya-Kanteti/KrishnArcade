// Crisp inline SVG artwork for KrishnArcade — zero external image dependencies.

import React from 'react';

export function PeacockFeatherIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path d="M12 56C20 44 28 32 42 14" stroke="#D9A74A" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M42 12C50 10 56 17 52 26C48 35 37 40 28 38C25 28 31 15 42 12Z"
        fill="#0D9488"
        fillOpacity="0.92"
      />
      <path
        d="M42 16C47 15 51 20 48 26C45 32 38 35 32 33C31 26 35 18 42 16Z"
        fill="#14B8A6"
      />
      <ellipse cx="41" cy="24" rx="7" ry="8.5" transform="rotate(24 41 24)" fill="#F59E0B" />
      <ellipse cx="41" cy="24" rx="4.2" ry="5.2" transform="rotate(24 41 24)" fill="#1E3A8A" />
      <circle cx="42" cy="22.5" r="1.7" fill="#5EEAD4" />
      <path d="M22 42C26 42 29 44 31 46" stroke="#2DD4BF" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
      <path d="M26 35C22 33 19 30 18 26" stroke="#F59E0B" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
      <path d="M49 32C53 33 56 31 58 28" stroke="#2DD4BF" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

export function DiyaIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M24 6C24 6 31 15 31 21C31 25 27.9 28 24 28C20.1 28 17 25 17 21C17 15 24 6 24 6Z"
        fill="#F59E0B"
      />
      <path
        d="M24 12C24 12 28 17.5 28 21.5C28 23.7 26.2 25.5 24 25.5C21.8 25.5 20 23.7 20 21.5C20 17.5 24 12 24 12Z"
        fill="#FEF3C7"
      />
      <path
        d="M8 29C8 29 15 32 24 32C33 32 40 29 40 29C38.5 36.5 32 41 24 41C16 41 9.5 36.5 8 29Z"
        fill="#C2410C"
      />
      <path d="M10 30C15 33 33 33 38 30" stroke="#FCD34D" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function BansuriIcon({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <g transform="rotate(-24 32 32)">
        <rect x="6" y="27" width="52" height="10" rx="5" fill="#D97706" />
        <rect x="6" y="27" width="52" height="4" rx="2" fill="#FCD34D" fillOpacity="0.6" />
        <rect x="13" y="26.5" width="3" height="11" rx="1" fill="#0D9488" />
        <rect x="46" y="26.5" width="3" height="11" rx="1" fill="#EA580C" />
        <circle cx="22" cy="32" r="1.6" fill="#451A03" />
        <circle cx="28" cy="32" r="1.6" fill="#451A03" />
        <circle cx="34" cy="32" r="1.6" fill="#451A03" />
        <circle cx="40" cy="32" r="1.6" fill="#451A03" />
        <path d="M56 32L61 36M56 32L61 29" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function MakhanPotIcon({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Butter overflow */}
      <ellipse cx="32" cy="22" rx="14" ry="6.5" fill="#FFFBEB" />
      <circle cx="26" cy="18" r="5" fill="#FEF3C7" />
      <circle cx="33" cy="15.5" r="5.5" fill="#FFFFFF" />
      <circle cx="39" cy="19" r="4.5" fill="#FEF3C7" />
      {/* Clay pot body */}
      <path
        d="M17 24C12 31 12 45 20 51C24 54 40 54 44 51C52 45 52 31 47 24H17Z"
        fill="#EA580C"
      />
      <path
        d="M17 24C12 31 12 45 20 51C24 54 40 54 44 51C52 45 52 31 47 24H17Z"
        fill="url(#potShade)"
      />
      {/* Rim */}
      <ellipse cx="32" cy="24" rx="16" ry="5" stroke="#FCD34D" strokeWidth="3" fill="none" />
      {/* Decorative gold zigzag */}
      <path
        d="M15.5 36L21 40L26.5 36L32 40L37.5 36L43 40L48.5 36"
        stroke="#FCD34D"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Butter drips */}
      <path
        d="M22 25C22 30 24.5 33 24.5 33C24.5 33 27 30 27 25"
        fill="#FFFBEB"
      />
      <path
        d="M36 25C36 29 38 31 38 31C38 31 40 29 40 25"
        fill="#FFFBEB"
      />
      <defs>
        <linearGradient id="potShade" x1="16" y1="24" x2="48" y2="54" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F59E0B" stopOpacity="0.35" />
          <stop offset="0.55" stopColor="#EA580C" stopOpacity="0" />
          <stop offset="1" stopColor="#7C2D12" stopOpacity="0.55" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function HandiPotIcon({ className = 'w-12 h-12', cracked = false }: { className?: string; cracked?: boolean }) {
  return (
    <svg viewBox="0 0 80 84" fill="none" className={className} aria-hidden="true">
      {/* Hanging ropes */}
      <path d="M40 0V20" stroke="#FCD34D" strokeWidth="3" />
      <path d="M40 16L22 32M40 16L58 32" stroke="#F59E0B" strokeWidth="2.2" />
      {/* Marigold garland */}
      <circle cx="24" cy="31" r="4.2" fill="#FB923C" />
      <circle cx="31" cy="34" r="4" fill="#F59E0B" />
      <circle cx="40" cy="35.5" r="4.2" fill="#EA580C" />
      <circle cx="49" cy="34" r="4" fill="#F59E0B" />
      <circle cx="56" cy="31" r="4.2" fill="#FB923C" />

      {!cracked ? (
        <g>
          <path
            d="M22 34C14 43 15 62 25 69C31 73 49 73 55 69C65 62 66 43 58 34H22Z"
            fill="#C2410C"
          />
          <path
            d="M22 34C16 42 17 59 26 66C32 70 42 70 40 34H22Z"
            fill="#F97316"
            fillOpacity="0.45"
          />
          <ellipse cx="40" cy="34" rx="19" ry="5" fill="#7C2D12" stroke="#FCD34D" strokeWidth="2.6" />
          <path
            d="M20 51L28 57L36 51L44 57L52 51L60 57"
            stroke="#FDE68A"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="43" r="2.2" fill="#FEF3C7" />
          <circle cx="40" cy="43" r="2.2" fill="#FEF3C7" />
          <circle cx="48" cy="43" r="2.2" fill="#FEF3C7" />
          <path d="M27 35C27 40 30 43 30 43C30 43 32.5 39 32.5 35" fill="#FFFBEB" />
          <path d="M46 35C46 39 48.5 41.5 48.5 41.5C48.5 41.5 51 39 51 35" fill="#FFFBEB" />
        </g>
      ) : (
        <g>
          {/* Left broken half */}
          <g transform="translate(-8 5) rotate(-18 28 52)">
            <path d="M22 34C14 43 15 62 25 69C30 72 37 72 39 64L34 52L41 44L35 34H22Z" fill="#C2410C" />
            <path d="M20 51L28 57L34 52" stroke="#FDE68A" strokeWidth="2.5" strokeLinecap="round" />
          </g>
          {/* Right broken half */}
          <g transform="translate(8 6) rotate(20 52 52)">
            <path d="M42 34L45 45L39 54L44 69C50 72 54 70 55 69C65 62 66 43 58 34H42Z" fill="#EA580C" />
            <path d="M44 57L52 51L60 57" stroke="#FDE68A" strokeWidth="2.5" strokeLinecap="round" />
          </g>
          {/* Curd splash core */}
          <circle cx="40" cy="50" r="10" fill="#FFFBEB" fillOpacity="0.9" />
        </g>
      )}
    </svg>
  );
}

export function KrishnaIcon({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Peacock feather in crown */}
      <g transform="translate(30 -1) rotate(12)">
        <path d="M4 18C9 12 13 7 15 3" stroke="#D9A74A" strokeWidth="1.8" strokeLinecap="round" />
        <ellipse cx="14" cy="7" rx="5.5" ry="7" transform="rotate(24 14 7)" fill="#0D9488" />
        <ellipse cx="14" cy="7" rx="3" ry="4" transform="rotate(24 14 7)" fill="#F59E0B" />
        <ellipse cx="14" cy="7" rx="1.6" ry="2.2" transform="rotate(24 14 7)" fill="#1E3A8A" />
      </g>
      {/* Hair curls */}
      <circle cx="21" cy="27" r="6" fill="#0F172A" />
      <circle cx="43" cy="27" r="6" fill="#0F172A" />
      <circle cx="20" cy="34" r="5" fill="#0F172A" />
      <circle cx="44" cy="34" r="5" fill="#0F172A" />
      {/* Golden crown */}
      <path d="M21 21L26 11L32 17L38 11L43 21H21Z" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="1.2" />
      <circle cx="32" cy="18.5" r="2" fill="#2DD4BF" />
      {/* Face */}
      <circle cx="32" cy="31" r="12.5" fill="#38BDF8" />
      <circle cx="32" cy="31" r="12.5" fill="url(#krishnaSkin)" />
      {/* Tilak */}
      <path d="M30 22C30 25 32 26.5 32 26.5C32 26.5 34 25 34 22" stroke="#FEF3C7" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="32" cy="24.2" r="1.1" fill="#EA580C" />
      {/* Joyful eyes */}
      <circle cx="27.5" cy="30.5" r="1.8" fill="#0F172A" />
      <circle cx="36.5" cy="30.5" r="1.8" fill="#0F172A" />
      <circle cx="28.1" cy="29.9" r="0.6" fill="#FFFFFF" />
      <circle cx="37.1" cy="29.9" r="0.6" fill="#FFFFFF" />
      {/* Mischievous smile */}
      <path d="M28 35.5C29.8 38 34.2 38 36 35.5" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" />
      {/* Rosy cheeks */}
      <circle cx="24.5" cy="34" r="2" fill="#FB7185" fillOpacity="0.45" />
      <circle cx="39.5" cy="34" r="2" fill="#FB7185" fillOpacity="0.45" />
      {/* Golden dhoti/shoulders */}
      <path d="M18 56C19 46 25 43 32 43C39 43 45 46 46 56H18Z" fill="#F59E0B" />
      <path d="M25 44C27 49 37 49 39 44" stroke="#FEF3C7" strokeWidth="2" strokeLinecap="round" />
      {/* Tiny flute across */}
      <rect x="20" y="45" width="24" height="3.2" rx="1.6" transform="rotate(-12 32 46.5)" fill="#78350F" />
      <defs>
        <radialGradient id="krishnaSkin" cx="28" cy="27" r="16" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7DD3FC" stopOpacity="0.65" />
          <stop offset="1" stopColor="#0284C7" stopOpacity="0.4" />
        </radialGradient>
      </defs>
    </svg>
  );
}

export function GuardIcon({
  role,
  direction,
  distracted,
  className = 'w-10 h-10',
}: {
  role: 'yashoda' | 'gopi';
  direction: 'N' | 'E' | 'S' | 'W';
  distracted: boolean;
  className?: string;
}) {
  const rotation = { N: 0, E: 90, S: 180, W: -90 }[direction];
  const sariColor = role === 'yashoda' ? '#BE123C' : '#9333EA';
  const trimColor = role === 'yashoda' ? '#FCD34D' : '#5EEAD4';

  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Subtle rotating lantern pointer indicating facing direction */}
      <g transform={`rotate(${rotation} 32 32)`}>
        <path d="M32 4L38 14H26L32 4Z" fill={distracted ? '#2DD4BF' : '#F59E0B'} />
      </g>
      {/* Sari / shoulders */}
      <circle cx="32" cy="34" r="16" fill={sariColor} stroke={trimColor} strokeWidth="2.4" />
      {/* Head / bun */}
      <circle cx="32" cy="31" r="9.5" fill="#FDE68A" />
      <circle cx="32" cy="26" r="8" fill="#1E1B4B" />
      {/* Flower gajra */}
      <circle cx="27" cy="29" r="2.2" fill="#FFFBEB" />
      <circle cx="32" cy="27.5" r="2.2" fill="#FFFBEB" />
      <circle cx="37" cy="29" r="2.2" fill="#FFFBEB" />
      {/* Bindi & eyes */}
      <circle cx="32" cy="33.5" r="1.4" fill="#DC2626" />
      <g transform={`rotate(${rotation} 32 34)`}>
        <circle cx="29" cy="32" r="1" fill="#1E1B4B" />
        <circle cx="35" cy="32" r="1" fill="#1E1B4B" />
      </g>
      {distracted && (
        <g transform="translate(42 6) scale(0.32)">
          <PeacockFeatherIcon className="w-16 h-16" />
        </g>
      )}
    </svg>
  );
}

export function CourtyardPillarIcon({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Ground shadow */}
      <ellipse cx="32" cy="54" rx="22" ry="6" fill="#0B061B" fillOpacity="0.55" />
      {/* Carved sandstone pedestal */}
      <rect x="14" y="46" width="36" height="8" rx="2" fill="#B45309" />
      <rect x="16" y="47" width="32" height="2.5" rx="1" fill="#FDE68A" fillOpacity="0.4" />
      {/* Pillar column */}
      <rect x="20" y="18" width="24" height="28" rx="2" fill="url(#pillarGrad)" />
      {/* Fluted carvings */}
      <line x1="25" y1="21" x2="25" y2="43" stroke="#78350F" strokeWidth="1.5" strokeOpacity="0.45" />
      <line x1="32" y1="21" x2="32" y2="43" stroke="#FEF3C7" strokeWidth="1.4" strokeOpacity="0.28" />
      <line x1="39" y1="21" x2="39" y2="43" stroke="#78350F" strokeWidth="1.5" strokeOpacity="0.45" />
      {/* Top capital */}
      <rect x="13" y="12" width="38" height="7" rx="2.5" fill="#D97706" />
      <rect x="15" y="13.5" width="34" height="2.4" rx="1" fill="#FEF3C7" fillOpacity="0.55" />
      {/* Decorative marigold band */}
      <circle cx="24" cy="22" r="2.2" fill="#EA580C" />
      <circle cx="32" cy="23.5" r="2.2" fill="#F59E0B" />
      <circle cx="40" cy="22" r="2.2" fill="#EA580C" />
      <defs>
        <linearGradient id="pillarGrad" x1="20" y1="18" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F59E0B" />
          <stop offset="0.45" stopColor="#D97706" />
          <stop offset="1" stopColor="#92400E" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function ClayWaterPotIcon({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Ground shadow */}
      <ellipse cx="32" cy="53" rx="21" ry="6" fill="#0B061B" fillOpacity="0.52" />
      {/* Large back terracotta matka */}
      <path d="M18 26C11 33 12 46 21 51C25 53 39 53 43 51C52 46 53 33 46 26H18Z" fill="#C2410C" />
      <path d="M18 26C13 33 14 44 22 49C26 51 33 50 32 26H18Z" fill="#FB923C" fillOpacity="0.35" />
      <ellipse cx="32" cy="25" rx="12" ry="4" fill="#7C2D12" stroke="#FCD34D" strokeWidth="2" />
      <path d="M15.5 39L21 42L26.5 39L32 42L37.5 39L43 42L48.5 39" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" />
      {/* Smaller perched clay pot */}
      <path d="M24 14C20 18 21 25 26 27H38C43 25 44 18 40 14H24Z" fill="#EA580C" />
      <ellipse cx="32" cy="14" rx="7.5" ry="2.8" fill="#7C2D12" stroke="#FDE68A" strokeWidth="1.6" />
      {/* Water shimmer leaf */}
      <circle cx="32" cy="20" r="1.4" fill="#FEF3C7" />
      <circle cx="27" cy="20" r="1.2" fill="#FEF3C7" />
      <circle cx="37" cy="20" r="1.2" fill="#FEF3C7" />
    </svg>
  );
}

// Bespoke inline SVG illustrations for the 3 Hub game cards.

export function MakhanCardArt() {
  return (
    <svg viewBox="0 0 320 180" fill="none" className="w-full h-full" aria-hidden="true">
      <rect width="320" height="180" fill="url(#mkBg)" />
      {/* Courtyard tiles perspective */}
      <g opacity="0.28" stroke="#FCD34D" strokeWidth="1">
        <path d="M40 160L100 100H220L280 160H40Z" fill="#2B1D54" fillOpacity="0.8" />
        <line x1="140" y1="100" x2="120" y2="160" />
        <line x1="180" y1="100" x2="200" y2="160" />
        <line x1="70" y1="130" x2="250" y2="130" />
      </g>
      {/* Red/amber vision cone sweep */}
      <path d="M235 66L115 110L155 152L235 66Z" fill="url(#coneGlow)" />
      {/* Glowing Makhan Pot */}
      <circle cx="195" cy="70" r="38" fill="#F59E0B" fillOpacity="0.16" />
      <g transform="translate(155 30) scale(1.25)">
        <MakhanPotIcon className="w-16 h-16" />
      </g>
      {/* Little Krishna sneaking on left */}
      <g transform="translate(52 72) scale(1.15)">
        <KrishnaIcon className="w-16 h-16" />
      </g>
      {/* Footstep trail */}
      <circle cx="118" cy="128" r="3" fill="#FCD34D" opacity="0.5" />
      <circle cx="134" cy="118" r="3" fill="#FCD34D" opacity="0.7" />
      <circle cx="150" cy="108" r="3.2" fill="#FCD34D" opacity="0.9" />
      <defs>
        <linearGradient id="mkBg" x1="0" y1="0" x2="320" y2="180" gradientUnits="userSpaceOnUse">
          <stop stopColor="#26174F" />
          <stop offset="1" stopColor="#140D2E" />
        </linearGradient>
        <linearGradient id="coneGlow" x1="235" y1="66" x2="130" y2="140" gradientUnits="userSpaceOnUse">
          <stop stopColor="#EA580C" stopOpacity="0.48" />
          <stop offset="1" stopColor="#EA580C" stopOpacity="0.04" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function BansuriCardArt() {
  return (
    <svg viewBox="0 0 320 180" fill="none" className="w-full h-full" aria-hidden="true">
      <rect width="320" height="180" fill="url(#bnBg)" />
      <circle cx="160" cy="90" r="68" stroke="#FCD34D" strokeOpacity="0.18" strokeDasharray="4 6" />
      <circle cx="160" cy="90" r="52" stroke="#2DD4BF" strokeOpacity="0.22" />
      {/* 5 lotus petals */}
      {[0, 72, 144, 216, 288].map((angle, i) => {
        const fills = ['#F59E0B', '#0D9488', '#EA580C', '#DB2777', '#6366F1'];
        return (
          <g key={angle} transform={`rotate(${angle} 160 90)`}>
            <path
              d="M160 22C177 44 176 66 160 76C144 66 143 44 160 22Z"
              fill={fills[i]}
              fillOpacity="0.82"
              stroke="#FDF6E3"
              strokeOpacity="0.5"
              strokeWidth="1.2"
            />
          </g>
        );
      })}
      {/* Center glowing core */}
      <circle cx="160" cy="90" r="24" fill="#1E1442" stroke="#F59E0B" strokeWidth="2" />
      <g transform="translate(136 66)">
        <BansuriIcon className="w-12 h-12" />
      </g>
      <defs>
        <linearGradient id="bnBg" x1="0" y1="0" x2="320" y2="180" gradientUnits="userSpaceOnUse">
          <stop stopColor="#122B3B" />
          <stop offset="1" stopColor="#1A1138" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function DahiHandiCardArt() {
  return (
    <svg viewBox="0 0 320 180" fill="none" className="w-full h-full" aria-hidden="true">
      <rect width="320" height="180" fill="url(#dhBg)" />
      {/* Glow behind handi */}
      <circle cx="160" cy="52" r="40" fill="#F59E0B" fillOpacity="0.2" />
      {/* Hanging Handi */}
      <g transform="translate(132 0) scale(0.7)">
        <HandiPotIcon className="w-20 h-20" />
      </g>
      {/* Marigold side arcs */}
      <path d="M0 18Q80 46 160 12Q240 46 320 18" stroke="#F59E0B" strokeWidth="2.5" strokeDasharray="6 6" opacity="0.55" />
      {/* Pyramid tiers */}
      <rect x="96" y="138" width="128" height="20" rx="6" fill="#EA580C" />
      <rect x="112" y="114" width="96" height="20" rx="6" fill="#0D9488" />
      <rect x="130" y="90" width="60" height="20" rx="6" fill="#F59E0B" />
      {/* Govinda head accents */}
      {[114, 136, 160, 184, 206].map((x) => (
        <circle key={`b${x}`} cx={x} cy="148" r="4.5" fill="#FDE68A" />
      ))}
      {[130, 150, 170, 190].map((x) => (
        <circle key={`m${x}`} cx={x} cy="124" r="4.5" fill="#FDE68A" />
      ))}
      {[146, 160, 174].map((x) => (
        <circle key={`t${x}`} cx={x} cy="100" r="4.5" fill="#FDE68A" />
      ))}
      <defs>
        <linearGradient id="dhBg" x1="0" y1="0" x2="320" y2="180" gradientUnits="userSpaceOnUse">
          <stop stopColor="#351833" />
          <stop offset="1" stopColor="#160F33" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function GokulDashCardArt() {
  return (
    <svg viewBox="0 0 320 180" fill="none" className="w-full h-full" aria-hidden="true">
      <rect width="320" height="180" fill="url(#gdBg)" />
      {/* Full moon glow */}
      <circle cx="160" cy="40" r="24" fill="#FEF3C7" fillOpacity="0.2" />
      <circle cx="160" cy="40" r="14" fill="#FFF8DC" fillOpacity="0.92" />
      {/* 3-lane perspective road */}
      <path d="M126 76H194L296 180H24L126 76Z" fill="#3B234A" />
      <path d="M126 76H194L296 180H24L126 76Z" stroke="#FCD34D" strokeOpacity="0.35" strokeWidth="1.5" />
      {/* Lane dividers */}
      <line x1="148" y1="78" x2="112" y2="180" stroke="#FDE68A" strokeOpacity="0.55" strokeWidth="2" strokeDasharray="8 8" />
      <line x1="172" y1="78" x2="208" y2="180" stroke="#FDE68A" strokeOpacity="0.55" strokeWidth="2" strokeDasharray="8 8" />
      {/* Floating golden Makhan pots down lane */}
      <g transform="translate(144 82) scale(0.45)">
        <MakhanPotIcon className="w-16 h-16" />
      </g>
      <g transform="translate(206 108) scale(0.62)">
        <MakhanPotIcon className="w-16 h-16" />
      </g>
      {/* Subtle speed streaks */}
      <line x1="64" y1="108" x2="96" y2="86" stroke="#2DD4BF" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
      <line x1="256" y1="112" x2="224" y2="88" stroke="#FCD34D" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
      {/* Peacock Shield aura ring around dashing Krishna */}
      <ellipse cx="160" cy="136" rx="34" ry="26" stroke="#2DD4BF" strokeWidth="2.2" strokeOpacity="0.65" />
      <ellipse cx="160" cy="136" rx="28" ry="20" fill="#2DD4BF" fillOpacity="0.12" />
      <g transform="translate(128 102) scale(1.0)">
        <KrishnaIcon className="w-16 h-16" />
      </g>
      <defs>
        <linearGradient id="gdBg" x1="0" y1="0" x2="320" y2="180" gradientUnits="userSpaceOnUse">
          <stop stopColor="#122147" />
          <stop offset="0.55" stopColor="#1E1442" />
          <stop offset="1" stopColor="#110924" />
        </linearGradient>
      </defs>
    </svg>
  );
}

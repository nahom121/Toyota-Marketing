// A small illustrated snowman on roller skates, built as inline SVG shapes
// (no external art asset available) for the Christmas theme. Swap this out
// for real commissioned artwork later if/when one is supplied — nothing
// else references its internals, just the component.
export default function XmasSnowman({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 130" className={className} aria-hidden="true">
      {/* Skates */}
      <g>
        <ellipse cx="38" cy="118" rx="12" ry="5" fill="#8B3039" />
        <circle cx="30" cy="123" r="3" fill="#CDA66D" />
        <circle cx="46" cy="123" r="3" fill="#CDA66D" />
        <ellipse cx="64" cy="118" rx="12" ry="5" fill="#8B3039" />
        <circle cx="56" cy="123" r="3" fill="#CDA66D" />
        <circle cx="72" cy="123" r="3" fill="#CDA66D" />
      </g>

      {/* Bottom snowball */}
      <circle cx="50" cy="100" r="26" fill="#F3EAD6" stroke="#E3D6BC" strokeWidth="1.5" />
      {/* Middle snowball */}
      <circle cx="50" cy="63" r="19" fill="#F3EAD6" stroke="#E3D6BC" strokeWidth="1.5" />
      {/* Head */}
      <circle cx="50" cy="32" r="14" fill="#F3EAD6" stroke="#E3D6BC" strokeWidth="1.5" />

      {/* Scarf */}
      <path d="M36,42 Q50,50 64,42 L64,47 Q50,55 36,47 Z" fill="#8B3039" />
      <path d="M58,45 L63,62 L54,59 Z" fill="#8B3039" />

      {/* Arms (twig) */}
      <path d="M31,65 L12,55 M12,55 L18,52 M12,55 L16,60" stroke="#856044" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M69,65 L88,58 M88,58 L83,54 M88,58 L84,64" stroke="#856044" strokeWidth="2.5" fill="none" strokeLinecap="round" />

      {/* Face */}
      <circle cx="44" cy="30" r="1.6" fill="#1C1C1C" />
      <circle cx="56" cy="30" r="1.6" fill="#1C1C1C" />
      <path d="M50,33 L59,36 L50,38 Z" fill="#CDA66D" />
      <circle cx="44" cy="40" r="1.1" fill="#1C1C1C" />
      <circle cx="50" cy="42" r="1.1" fill="#1C1C1C" />
      <circle cx="56" cy="40" r="1.1" fill="#1C1C1C" />

      {/* Buttons */}
      <circle cx="50" cy="58" r="1.6" fill="#203D30" />
      <circle cx="50" cy="68" r="1.6" fill="#203D30" />
      <circle cx="50" cy="95" r="1.6" fill="#203D30" />

      {/* Santa hat */}
      <path d="M38,20 Q46,2 62,10 Q56,14 54,20 Z" fill="#8B3039" />
      <circle cx="62" cy="10" r="3.5" fill="#F3EAD6" />
      <rect x="36" y="18" width="20" height="5" rx="2.5" fill="#F3EAD6" />
    </svg>
  );
}

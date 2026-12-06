// A horizontal pine garland with bows, used as a festive section divider in
// place of a plain line so transitions between sections don't read as bare
// cream space. Pure SVG/CSS — no image assets needed.
const WIDTH = 1200;
const HEIGHT = 34;
const scallopY = (t: number) => 8 + 10 * Math.abs(Math.sin(t * Math.PI * 8));
const PATH = Array.from({ length: 97 }, (_, i) => {
  const t = i / 96;
  const x = t * WIDTH;
  const y = scallopY(t);
  return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
}).join(" ");
const CLUSTERS = Array.from({ length: 29 }, (_, i) => {
  const t = i / 28;
  return { x: t * WIDTH, y: scallopY(t) };
});
const BOW_POSITIONS = [0.16, 0.5, 0.84];

export default function XmasGarlandDivider({ className = "" }: { className?: string }) {
  return (
    <div className={`w-full overflow-hidden pointer-events-none ${className}`} aria-hidden="true">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="w-full h-6">
        <path d={PATH} fill="none" stroke="#1F4430" strokeWidth="6" strokeLinecap="round" opacity="0.85" />
        {CLUSTERS.map((c, i) => (
          <circle key={i} cx={c.x} cy={c.y} r={i % 2 === 0 ? 5 : 3.5} fill={i % 3 === 0 ? "#2D5A3D" : "#1F4430"} />
        ))}
        {BOW_POSITIONS.map((t, i) => {
          const x = t * WIDTH;
          const y = scallopY(t);
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <path d="M0,0 L-13,-8 Q-16,0 -13,8 Z" fill="#8B3039" />
              <path d="M0,0 L13,-8 Q16,0 13,8 Z" fill="#8B3039" />
              <circle cx="0" cy="0" r="3.5" fill="#6B2028" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

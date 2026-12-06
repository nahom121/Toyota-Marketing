"use client";

import { Snowflake } from "lucide-react";

// A light dusting of falling snow for reuse across sections, so the
// Christmas theme reads as one consistent touch site-wide rather than a
// one-off hero effect. Kept sparse and slow so it never competes with copy.
const FLAKES = [
  { left: "4%", size: 9, duration: 13, delay: 0, opacity: 0.35 },
  { left: "16%", size: 7, duration: 10, delay: 4, opacity: 0.25 },
  { left: "34%", size: 11, duration: 15, delay: 2, opacity: 0.3 },
  { left: "58%", size: 8, duration: 11, delay: 6, opacity: 0.25 },
  { left: "74%", size: 12, duration: 14, delay: 1, opacity: 0.3 },
  { left: "89%", size: 9, duration: 12, delay: 5, opacity: 0.3 },
  { left: "96%", size: 10, duration: 13.5, delay: 3, opacity: 0.25 },
];

export default function FestiveSnow({ className = "text-charcoal/25" }: { className?: string }) {
  return (
    <div className={`absolute inset-0 pointer-events-none overflow-hidden ${className}`} aria-hidden="true">
      {FLAKES.map((f, i) => (
        <Snowflake
          key={i}
          className="snowflake"
          style={{
            left: f.left,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

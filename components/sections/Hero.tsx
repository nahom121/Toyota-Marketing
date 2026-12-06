"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ChevronDown, Snowflake, Sparkle, TreePine } from "lucide-react";
import { FORCE_SOLD_OUT } from "@/lib/slots";

// Kept mostly to the outer thirds of the section so the snow drifts past
// the photo and section edges rather than falling through the headline.
const SNOWFLAKES = [
  { left: "3%", size: 12, duration: 11, delay: 0, opacity: 0.5 },
  { left: "9%", size: 8, duration: 9, delay: 3.5, opacity: 0.35 },
  { left: "15%", size: 15, duration: 14, delay: 1.5, opacity: 0.55 },
  { left: "24%", size: 6, duration: 8.5, delay: 5.5, opacity: 0.3 },
  { left: "40%", size: 7, duration: 10, delay: 6, opacity: 0.25 },
  { left: "50%", size: 10, duration: 12.5, delay: 2.8, opacity: 0.35 },
  { left: "58%", size: 9, duration: 9.5, delay: 2, opacity: 0.35 },
  { left: "66%", size: 16, duration: 13, delay: 4.5, opacity: 0.5 },
  { left: "78%", size: 10, duration: 10.5, delay: 0.5, opacity: 0.4 },
  { left: "85%", size: 13, duration: 12, delay: 5, opacity: 0.5 },
  { left: "92%", size: 8, duration: 9, delay: 2.5, opacity: 0.3 },
  { left: "97%", size: 17, duration: 14.5, delay: 7, opacity: 0.55 },
];

// Small fixed twinkle accents (not falling) scattered near the edges of the
// text and photo so the sparkle reads as ambient dust, not clutter on top
// of the headline.
const SPARKLES = [
  { left: "2%", top: "18%", size: 14, delay: 0 },
  { left: "22%", top: "32%", size: 9, delay: 1.3 },
  { left: "41%", top: "16%", size: 10, delay: 0.8 },
  { left: "46%", top: "62%", size: 12, delay: 1.6 },
  { left: "63%", top: "16%", size: 11, delay: 0.4 },
  { left: "80%", top: "70%", size: 10, delay: 2.1 },
  { left: "96%", top: "46%", size: 13, delay: 1.1 },
];

// Lights strung along a wire at the very top of the page, with bulbs
// dangling down at varying lengths — like lights hung along the top of a
// storefront window, rather than pinned to the photo itself.
const WIRE_WIDTH = 1000;
const WIRE_VIEW_HEIGHT = 60;
const wireY = (t: number) => 4 + 2 * Math.sin(t * Math.PI * 5);
const WIRE_PATH = Array.from({ length: 81 }, (_, i) => {
  const t = i / 80;
  const x = t * WIRE_WIDTH;
  const y = wireY(t);
  return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
}).join(" ");
const DROP_LENGTHS = [8, 15, 7, 17, 9, 14, 6, 16, 8, 14, 7, 17, 9, 13, 6, 15, 8];
const HANGING_LIGHTS = DROP_LENGTHS.map((drop, i) => {
  const t = i / (DROP_LENGTHS.length - 1);
  const x = t * WIRE_WIDTH;
  const y0 = wireY(t);
  return { x, y0, y1: y0 + drop };
});
const BULB_COLORS = ["#8B5E3C", "#2D5A3D", "#D4A86A"];

function useCountdown(targetDate: Date) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const calc = () => {
      const diff = targetDate.getTime() - Date.now();
      if (diff <= 0) return setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };
    calc();
    const id = setInterval(calc, 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  return timeLeft;
}

export default function Hero() {
  const eventDate = new Date("2026-12-13T10:00:00");
  const { days, hours, minutes, seconds } = useCountdown(eventDate);

  const scrollTo = (href: string) => {
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="hero"
      className="relative min-h-screen flex flex-col overflow-hidden bg-charcoal"
    >
      {/* Ambient glow */}
      <div className="absolute -top-40 -right-32 w-[34rem] h-[34rem] bg-crimson/25 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute top-1/2 -left-32 w-96 h-96 bg-forest/20 rounded-full blur-[110px] pointer-events-none" />

      {/* Dot texture */}
      <div
        className="absolute inset-0 opacity-[0.06] pointer-events-none"
        style={{ backgroundImage: "radial-gradient(circle, #fff 1px, transparent 1px)", backgroundSize: "28px 28px" }}
      />

      {/* Falling snow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {SNOWFLAKES.map((f, i) => (
          <Snowflake
            key={i}
            className="snowflake text-white"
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

      {/* Ambient sparkle */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {SPARKLES.map((s, i) => (
          <Sparkle
            key={i}
            className="twinkle-light absolute text-sand"
            style={{ left: s.left, top: s.top, width: s.size, height: s.size, animationDelay: `${s.delay}s` }}
          />
        ))}
      </div>

      {/* Tree line */}
      <div className="absolute bottom-0 left-0 right-0 hidden lg:flex items-end justify-between px-10 pb-1 pointer-events-none opacity-[0.14]">
        {[18, 26, 16, 22, 30, 17, 24].map((size, i) => (
          <TreePine key={i} className="text-forest" style={{ width: size, height: size }} />
        ))}
      </div>

      {/* Lights strung along the very top of the page */}
      <div className="absolute left-0 right-0 top-[88px] sm:top-[96px] lg:top-[112px] h-8 sm:h-9 lg:h-10 pointer-events-none">
        <svg viewBox={`0 0 ${WIRE_WIDTH} ${WIRE_VIEW_HEIGHT}`} preserveAspectRatio="none" className="w-full h-full overflow-visible">
          <path d={WIRE_PATH} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
          {HANGING_LIGHTS.map((b, i) => (
            <g key={i}>
              <line x1={b.x} y1={b.y0} x2={b.x} y2={b.y1} stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
              <circle
                cx={b.x}
                cy={b.y1}
                r="5"
                fill={BULB_COLORS[i % BULB_COLORS.length]}
                className="twinkle-light"
                style={{ animationDelay: `${i * 0.22}s`, filter: `drop-shadow(0 0 5px ${BULB_COLORS[i % BULB_COLORS.length]})` }}
              />
            </g>
          ))}
        </svg>
      </div>

      <div className="relative z-10 flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-28 lg:pt-32 pb-12 grid lg:grid-cols-2 gap-10 lg:gap-12 items-center">

        {/* Left: Text */}
        <div className="order-2 lg:order-1">

          {/* Eyebrow */}
          <div className="hero-badge label-tag-dark mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-sand" />
            Houston · Pop-Up Workshop
          </div>

          {/* Headline */}
          <div className="hero-headline">
            <h1 className="font-display text-white leading-[1.0] tracking-tight mb-2">
              <span className="block text-5xl sm:text-6xl lg:text-7xl">Built by a</span>
              <span className="block text-5xl sm:text-6xl lg:text-7xl">champion.</span>
              <span className="block text-5xl sm:text-6xl lg:text-7xl mt-2">
                Open to{" "}
                <span className="font-script text-sand" style={{ fontSize: "1.1em" }}>
                  everyone.
                </span>
              </span>
            </h1>
          </div>

          {/* Subhead */}
          <p className="hero-sub text-white/70 text-lg leading-relaxed mt-6 mb-8 max-w-lg">
            Every style. Every story. Every level. This is one floor where{" "}
            <span className="text-white font-medium">everybody belongs</span>{" "}
            and nobody gets left behind. Close out 2026 with us, then start your{" "}
            <span className="text-sand font-medium">skate journey in January</span>.
          </p>

          {/* CTAs */}
          <div className="hero-ctas flex flex-col sm:flex-row gap-4 mb-12">
            <button onClick={() => scrollTo("#tickets")} className="btn-primary text-base px-8 py-4 font-black">
              {FORCE_SOLD_OUT ? "New Classes Coming Soon" : "Register Now · Last Workshop of the Year"}
            </button>
          </div>

          {/* Countdown */}
          {FORCE_SOLD_OUT ? (
            <div className="hero-countdown">
              <div className="inline-flex items-center gap-2 bg-white/8 rounded-xl px-4 py-3 border border-white/10">
                <span className="text-white/40 text-xs uppercase tracking-widest">Next pop-up</span>
                <span className="font-display text-lg text-white">Coming Soon</span>
              </div>
            </div>
          ) : (
            <div className="hero-countdown">
              <p className="text-white/40 text-xs uppercase tracking-widest mb-3">Next pop-up starts in</p>
              <div className="grid grid-cols-4 gap-3 max-w-xs">
                {[
                  { value: days, label: "Days" },
                  { value: hours, label: "Hrs" },
                  { value: minutes, label: "Min" },
                  { value: seconds, label: "Sec" },
                ].map(({ value, label }) => (
                  <div key={label} className="bg-white/8 rounded-xl p-3 text-center border border-white/10">
                    <div className="font-display text-2xl text-white leading-none">
                      {String(value).padStart(2, "0")}
                    </div>
                    <div className="text-white/40 text-[10px] uppercase tracking-wider mt-1">{label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Photo */}
        <div className="hero-image relative order-1 lg:order-2 max-w-xs mx-auto w-full lg:max-w-none">
          <div className="absolute -inset-8 bg-crimson/20 rounded-[2.5rem] blur-3xl pointer-events-none" />

          <div className="absolute -inset-3 border-2 border-crimson/40 rounded-3xl" />

          <div className="relative rounded-2xl overflow-hidden bg-sand/20 aspect-[3/4] shadow-crimson-glow-lg">
            <Image
              src="/michaela-skate.webp"
              alt="Michaela skating, Houston Skate Project"
              fill
              className="object-cover object-top"
              priority
              unoptimized
            />
          </div>

          <div className="float-up absolute -top-4 -left-4 bg-sand text-charcoal rounded-2xl px-4 py-3 shadow-warm-lg">
            <div className="font-display text-2xl leading-none">7+</div>
            <div className="text-xs font-bold uppercase tracking-wide leading-none mt-0.5">Yrs Experience</div>
          </div>

          <div className="float-down absolute -bottom-4 -right-4 bg-charcoal text-white rounded-2xl px-4 py-3 shadow-warm-lg border border-white/10">
            <div className="font-script text-xl text-sand leading-none">All levels</div>
            <div className="text-[10px] font-bold uppercase tracking-wide leading-none mt-1 text-white/70">welcome</div>
          </div>
        </div>
      </div>

      {/* Scroll cue */}
      <button
        onClick={() => scrollTo("#about")}
        className="hero-scroll relative z-10 mx-auto mb-8 flex flex-col items-center gap-2 text-white/40 hover:text-white/70 transition-colors"
      >
        <span className="text-[10px] uppercase tracking-widest">Scroll</span>
        <ChevronDown className="w-5 h-5 bounce-slow" />
      </button>
    </section>
  );
}

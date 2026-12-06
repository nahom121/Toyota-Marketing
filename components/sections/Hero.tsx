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
  { left: "40%", size: 7, duration: 10, delay: 6, opacity: 0.25 },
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
  { left: "41%", top: "8%", size: 10, delay: 0.8 },
  { left: "46%", top: "62%", size: 12, delay: 1.6 },
  { left: "63%", top: "4%", size: 11, delay: 0.4 },
  { left: "96%", top: "46%", size: 13, delay: 1.1 },
];

// A gentle sine-wave garland path for the string lights, sampled finely so
// the curve reads smoothly; bulbs sit at evenly spaced points along it.
const GARLAND_WIDTH = 300;
const GARLAND_HEIGHT = 34;
const garlandY = (t: number) => 10 + Math.sin(t * Math.PI * 2.5) * 11 + 11;
const GARLAND_PATH = Array.from({ length: 49 }, (_, i) => {
  const t = i / 48;
  const x = t * GARLAND_WIDTH;
  const y = garlandY(t);
  return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
}).join(" ");
const GARLAND_BULBS = Array.from({ length: 11 }, (_, i) => {
  const t = i / 10;
  return { x: t * GARLAND_WIDTH, y: garlandY(t) };
});
const BULB_COLORS = ["#8B5E3C", "#2D5A3D", "#D4A86A"];

// A spiky "seal" badge outline (alternating outer/inner radius points), used
// for the register-now call-out so it reads like a festive sticker on the
// photo rather than a straight banner across the page.
const STAR_POINTS = 12;
const STAR_PATH = Array.from({ length: STAR_POINTS * 2 }, (_, i) => {
  const r = i % 2 === 0 ? 56 : 45;
  const angle = (Math.PI * i) / STAR_POINTS - Math.PI / 2;
  const x = 60 + r * Math.cos(angle);
  const y = 60 + r * Math.sin(angle);
  return `${x.toFixed(1)},${y.toFixed(1)}`;
}).join(" ");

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

      {/* Ambient sparkle */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden hidden sm:block">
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

      <div className="relative z-10 flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-28 lg:pt-32 pb-12 grid lg:grid-cols-2 gap-10 lg:gap-12 items-center">

        {/* Left: Text */}
        <div className="order-2 lg:order-1">

          {/* Eyebrow */}
          <div className="hero-badge label-tag-dark mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-sand" />
            🎄 Last Pop-Up of 2026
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
          <p className="hero-sub text-white/70 text-lg leading-relaxed mt-6 mb-5 max-w-lg">
            Every style. Every story. Every level. This is one floor where{" "}
            <span className="text-white font-medium">everybody belongs</span>{" "}
            and nobody gets left behind.
          </p>

          {/* Festive callout */}
          <div className="hero-sub inline-flex items-center gap-2 bg-forest/20 border border-forest/40 rounded-full px-4 py-2 mb-8">
            <Snowflake className="w-4 h-4 text-sand shrink-0" />
            <span className="text-sand text-sm font-bold uppercase tracking-wide">
              Close out 2026 with us — then start your skate journey in January
            </span>
          </div>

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
              <p className="text-white/40 text-xs uppercase tracking-widest mb-3">Last pop-up of 2026 starts in</p>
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

          {/* Garland string lights */}
          <div className="absolute -top-8 left-2 right-2 pointer-events-none">
            <svg viewBox={`0 0 ${GARLAND_WIDTH} ${GARLAND_HEIGHT}`} preserveAspectRatio="none" className="w-full h-9 overflow-visible">
              <path d={GARLAND_PATH} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" />
              {GARLAND_BULBS.map((b, i) => (
                <circle
                  key={i}
                  cx={b.x}
                  cy={b.y}
                  r="3.2"
                  fill={BULB_COLORS[i % BULB_COLORS.length]}
                  className="twinkle-light"
                  style={{ animationDelay: `${i * 0.25}s`, filter: `drop-shadow(0 0 4px ${BULB_COLORS[i % BULB_COLORS.length]})` }}
                />
              ))}
            </svg>
          </div>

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

          {/* Register-now seal badge */}
          {!FORCE_SOLD_OUT && (
            <button
              onClick={() => scrollTo("#tickets")}
              className="badge-pulse absolute -top-6 -right-2 lg:-top-11 lg:-right-10 w-20 h-20 lg:w-28 lg:h-28 drop-shadow-xl cursor-pointer"
              aria-label="Register now — last workshop of the year, December 13th"
            >
              <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full">
                <polygon points={STAR_PATH} fill="#8B5E3C" stroke="#D4A86A" strokeWidth="2" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 lg:px-5">
                <span className="text-sand text-[6px] lg:text-[8px] font-bold uppercase tracking-wider leading-none">Register Now</span>
                <span className="font-display text-white text-[10px] lg:text-[13px] leading-tight mt-1">Last Workshop<br />of the Year</span>
                <span className="text-sand text-[6px] lg:text-[8px] font-bold uppercase tracking-wider leading-none mt-1">Dec 13</span>
              </div>
            </button>
          )}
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

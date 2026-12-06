"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ChevronDown, Snowflake } from "lucide-react";
import { FORCE_SOLD_OUT } from "@/lib/slots";

const SNOWFLAKES = [
  { left: "6%", size: 14, duration: 11, delay: 0 },
  { left: "18%", size: 9, duration: 9, delay: 2 },
  { left: "32%", size: 16, duration: 13, delay: 1 },
  { left: "47%", size: 10, duration: 10, delay: 4.5 },
  { left: "61%", size: 18, duration: 14, delay: 3 },
  { left: "74%", size: 11, duration: 9.5, delay: 6 },
  { left: "88%", size: 13, duration: 12, delay: 2.5 },
  { left: "95%", size: 15, duration: 12.5, delay: 5 },
];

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
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
            }}
          />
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

          {/* String lights */}
          <div className="absolute -top-6 left-3 right-3 flex justify-between px-1 pointer-events-none">
            {Array.from({ length: 9 }).map((_, i) => (
              <span
                key={i}
                className={`twinkle-light w-2 h-2 rounded-full shadow-[0_0_8px_2px_rgba(212,168,106,0.7)] ${
                  i % 2 === 0 ? "bg-crimson" : "bg-forest"
                }`}
                style={{ animationDelay: `${i * 0.2}s` }}
              />
            ))}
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

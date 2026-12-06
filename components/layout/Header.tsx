"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, ChevronRight } from "lucide-react";

const navLinks = [
  { label: "About", href: "#about" },
  { label: "Tickets", href: "#tickets" },
  { label: "FAQ", href: "#faq" },
  { label: "Contact Us", href: "#contact" },
];

// Two strands dangling from the bottom edge of the "EST. 2026" bar, pinned
// to the very top of the page (not the hero section) since the bar itself
// is fixed. The second strand uses a different phase/amplitude so the two
// wires naturally cross rather than running parallel.
const WIRE_WIDTH = 1000;
const WIRE_VIEW_HEIGHT = 26;
const makeStrand = (ampl: number, freq: number, phase: number, drops: number[]) => {
  const y = (t: number) => 2 + ampl * Math.sin(t * Math.PI * freq + phase);
  const path = Array.from({ length: 81 }, (_, i) => {
    const t = i / 80;
    return `${i === 0 ? "M" : "L"}${(t * WIRE_WIDTH).toFixed(1)},${y(t).toFixed(1)}`;
  }).join(" ");
  const bulbs = drops.map((drop, i) => {
    const t = i / (drops.length - 1);
    const y0 = y(t);
    return { x: t * WIRE_WIDTH, y0, y1: y0 + drop };
  });
  return { path, bulbs };
};
const STRAND_A = makeStrand(1.5, 6, 0, [7, 13, 6, 15, 8, 12, 5, 14, 7, 12, 6, 15, 8, 11, 5, 13, 7]);
const STRAND_B = makeStrand(2.2, 4.5, 1.2, [10, 6, 14, 8, 16, 7, 11, 5, 15, 9, 13, 6, 10]);
const BULB_COLORS = ["#8B3039", "#203D30", "#CDA66D"];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollTo = (href: string) => {
    setMobileOpen(false);
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      {/* Top bar */}
      <div className="fixed top-0 left-0 right-0 z-50 bg-charcoal text-white text-center py-1.5">
        <span className="text-[11px] uppercase tracking-[0.2em] font-medium text-white/70">
          EST.{" "}<span className="text-sand font-bold">2026</span>
        </span>
      </div>

      {/* Two crossing strands of lights dangling from the bottom of the top bar */}
      <div className="fixed top-[30px] left-0 right-0 z-[60] h-7 pointer-events-none">
        <svg viewBox={`0 0 ${WIRE_WIDTH} ${WIRE_VIEW_HEIGHT}`} preserveAspectRatio="none" className="w-full h-full overflow-visible">
          {[STRAND_A, STRAND_B].map((strand, s) => (
            <g key={s}>
              <path d={strand.path} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
              {strand.bulbs.map((b, i) => {
                const color = BULB_COLORS[(i + s) % BULB_COLORS.length];
                return (
                  <g key={i}>
                    <line x1={b.x} y1={b.y0} x2={b.x} y2={b.y1} stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                    <circle
                      cx={b.x}
                      cy={b.y1}
                      r="4.2"
                      fill={color}
                      className="twinkle-light"
                      style={{ animationDelay: `${(i + s * 2) * 0.22}s`, filter: `drop-shadow(0 0 4px ${color})` }}
                    />
                  </g>
                );
              })}
            </g>
          ))}
        </svg>
      </div>

      <header
        className={`fixed top-[30px] left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? "bg-cream/95 backdrop-blur-md shadow-warm border-b border-charcoal/10"
            : "bg-transparent"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-20">
            {/* Logo */}
            <button onClick={() => scrollTo("#hero")} className="flex items-center gap-2.5 group">
              <div className="text-charcoal font-bold text-sm leading-none">Houston Skate Project</div>
            </button>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => (
                <button
                  key={link.href}
                  onClick={() => scrollTo(link.href)}
                  className="px-4 py-2 text-sm text-ink-secondary hover:text-charcoal font-medium transition-colors rounded-lg hover:bg-charcoal/5"
                >
                  {link.label}
                </button>
              ))}
            </nav>

            <div className="hidden md:block">
              <button onClick={() => scrollTo("#tickets")} className="btn-primary text-sm px-6 py-2.5">
                Get Tickets · $25
              </button>
            </div>

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-lg bg-charcoal/5 text-charcoal"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 md:hidden"
          >
            <div className="absolute inset-0 bg-charcoal/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="absolute right-0 top-0 bottom-0 w-4/5 max-w-sm bg-cream border-l border-charcoal/10 p-8 pt-24 flex flex-col gap-2"
            >
              {navLinks.map((link, i) => (
                <motion.button
                  key={link.href}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => scrollTo(link.href)}
                  className="flex items-center justify-between py-4 px-3 text-charcoal font-semibold border-b border-charcoal/10 hover:text-crimson transition-colors text-left"
                >
                  {link.label}
                  <ChevronRight className="w-4 h-4 text-ink-muted" />
                </motion.button>
              ))}
              <div className="mt-8">
                <button onClick={() => scrollTo("#tickets")} className="btn-primary w-full text-center">
                  Get Tickets · $25
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

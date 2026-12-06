import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sand: {
          DEFAULT: "#D4A86A",
          light: "#E8C99A",
          dark: "#B88A4A",
        },
        cream: {
          DEFAULT: "#F5EDD9",
          light: "#FAF7F0",
          dark: "#EDE0C8",
        },
        charcoal: {
          DEFAULT: "#1C1C1C",
          soft: "#2A2A2A",
          muted: "#4A4A4A",
        },
        crimson: {
          DEFAULT: "#8B5E3C",
          dark: "#6B4528",
          light: "#A67448",
        },
        forest: "#2D5A3D",
        // Seasonal palette (Christmas theme) — namespaced under "xmas" so
        // it's easy to find and strip out in January without touching the
        // core brand colors above.
        xmas: {
          holly: "#203D30",
          cranberry: "#8B3039",
          gold: "#CDA66D",
          ivory: "#F3EAD6",
          brown: "#856044",
        },
        ink: {
          primary: "#1C1C1C",
          secondary: "#4A4A4A",
          muted: "#8A8A8A",
          light: "#C0B8A8",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        script: ["var(--font-script)", "cursive"],
      },
      boxShadow: {
        "crimson-glow": "0 0 30px rgba(139,94,60,0.40)",
        "crimson-glow-lg": "0 0 60px rgba(139,94,60,0.30)",
        "sand-glow": "0 0 40px rgba(212,168,106,0.3)",
        warm: "0 4px 24px rgba(0,0,0,0.12), 0 1px 4px rgba(0,0,0,0.08)",
        "warm-lg": "0 12px 48px rgba(0,0,0,0.16), 0 4px 12px rgba(0,0,0,0.1)",
      },
      backgroundImage: {
        "cream-texture": "linear-gradient(135deg, #F5EDD9 0%, #EDE0C8 100%)",
        "sand-gradient": "linear-gradient(135deg, #D4A86A 0%, #B88A4A 100%)",
      },
    },
  },
  plugins: [],
};

export default config;

import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#111827",
        muted: "#667085",
        line: "#DDE3EA",
        canvas: "#F7F9FC",
        brand: {
          50: "#EAF8F0",
          100: "#D3F0DF",
          200: "#A8E4C0",
          300: "#6DD49A",
          400: "#38B56D",
          500: "#1B7F4A",
          600: "#14683C",
          700: "#105530",
          800: "#0D4326",
          900: "#0C3B23"
        },
        saffron: {
          50: "#FFF7E8",
          100: "#FFEDC6",
          300: "#F5B544",
          500: "#D97706",
          700: "#A35A04"
        },
        lagoon: {
          50: "#EAF5FF",
          100: "#D4E9FF",
          300: "#7AB8FF",
          500: "#2563EB",
          700: "#1A4BC0"
        },
        coral: {
          50: "#FFF0ED",
          100: "#FFD9D2",
          300: "#F5918A",
          500: "#E5484D",
          700: "#BE3236"
        }
      },
      animation: {
        marquee: "marquee 30s linear infinite",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
      },
      boxShadow: {
        soft: "0 18px 50px rgba(17, 24, 39, 0.08)",
        line: "0 0 0 1px rgba(221, 227, 234, 0.9)"
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"]
      }
    }
  },
  plugins: []
};

export default config;

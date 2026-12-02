import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1rem" },
    extend: {
      colors: {
        background: "#F8F9FA",
        surface: "#FFFFFF",
        ink: { DEFAULT: "#172033", soft: "#3A4559" },
        muted: { DEFAULT: "#788397", bg: "#F1F3F6" },
        line: "#E7EAF0",
        lime: { DEFAULT: "#B7F36B", soft: "#EEFBDD", strong: "#8FD43C", ink: "#2F4A0C" },
        danger: { DEFAULT: "#D64545", soft: "#FCECEC" },
        warn: { DEFAULT: "#C98A14", soft: "#FDF4E1" },
        info: { DEFAULT: "#3D6FD9", soft: "#EAF0FC" },
      },
      fontFamily: { sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"] },
      borderRadius: { lg: "10px", md: "8px", sm: "6px" },
      boxShadow: {
        card: "0 1px 2px rgba(23,32,51,0.04), 0 1px 1px rgba(23,32,51,0.02)",
        pop: "0 8px 24px rgba(23,32,51,0.08), 0 2px 6px rgba(23,32,51,0.04)",
      },
      keyframes: {
        shimmer: { "100%": { transform: "translateX(100%)" } },
      },
      animation: { shimmer: "shimmer 1.6s infinite" },
    },
  },
  plugins: [animate],
} satisfies Config;

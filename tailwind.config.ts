import type { Config } from "tailwindcss";

/** Académie Al-Bayan — design tokens « Manuscrit Contemporain » */
const config: Config = {
  content: ["./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Fond « Céladon » : page vert très pâle, cartes et surfaces presque blanches teintées de vert
        page: "#E9F0EB",
        parchment: { DEFAULT: "#F7FAF8", 100: "#DFEAE3", 200: "#CFDFD5" },
        emerald: { DEFAULT: "#0D4A3E", 700: "#0A3C32", 800: "#08302A", 900: "#062520", 300: "#5E8C81" },
        // Accent « Argent » (remplace l'or ; le nom de jeton « gold » est conservé pour ne pas toucher aux composants)
        gold: { DEFAULT: "#A7B4AF", 300: "#CBD5D1", 600: "#55635E" },   // 600 : texte argenté lisible (contraste AA ≥ 4,5:1 sur céladon)
        ink: { DEFAULT: "#1E201D", 600: "#4A4C47", 400: "#5E605A" },    // 400 : texte secondaire (AA ≥ 4,5:1 sur céladon)
      },
      fontFamily: {
        display: ["var(--f-display)"],
        sans: ["var(--f-sans)"],
        amiri: ["var(--font-amiri)", "Amiri", "serif"],
      },
      boxShadow: { leaf: "0 1px 0 rgba(120,138,132,.25), 0 18px 40px -24px rgba(13,74,62,.35)" },
      keyframes: {
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8px)" } },
        fadeUp: { from: { opacity: "0", transform: "translateY(14px)" }, to: { opacity: "1", transform: "none" } },
        spinSlow: { to: { transform: "rotate(360deg)" } },
        draw: { to: { strokeDashoffset: "0" } },
        shimmer: { "0%": { backgroundPosition: "0 0" }, "100%": { backgroundPosition: "112px 112px" } },
      },
      animation: {
        float: "float 7s ease-in-out infinite",
        "float-late": "float 8s ease-in-out 1.5s infinite",
        fadeUp: "fadeUp .7s cubic-bezier(.2,.7,.2,1) both",
        spinSlow: "spinSlow 90s linear infinite",
        shimmer: "shimmer 30s linear infinite",
      },
    },
  },
  plugins: [],
};
export default config;

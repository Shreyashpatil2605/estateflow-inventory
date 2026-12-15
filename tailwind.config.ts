import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Plus Jakarta Sans",
          "Manrope",
          "Inter",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
      colors: {
        canvas: "#08090B",
        sidebar: "#0D0E11",
        surface: "#121419",
        accent: {
          DEFAULT: "#527BFF",
          hover: "#4169F0",
        },
        brand: {
          50: "#eef2ff",
          100: "#e0e7ff",
          200: "#c7d2fe",
          300: "#a5b4fc",
          400: "#818cf8",
          500: "#527BFF",
          600: "#527BFF",
          700: "#4169F0",
          800: "#2e4ec7",
          900: "#0D0E11",
        },
      },
    },
  },
  plugins: [],
};

export default config;

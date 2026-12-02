import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        earth: {
          50: "#faf7f2",
          100: "#f3ece0",
          200: "#e5d5bc",
          300: "#d4b88e",
          400: "#c29860",
          500: "#b17f42",
          600: "#946335",
          700: "#784d2d",
          800: "#634029",
          900: "#523624",
        },
      },
    },
  },
  plugins: [],
};

export default config;

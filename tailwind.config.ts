import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-display)", "Arial", "sans-serif"],
        sans: ["var(--font-body)", "Arial", "sans-serif"]
      },
      colors: {
        ink: "#171914",
        paper: "#f4f0e7",
        lime: "#d7f36a",
        muted: "#77796f"
      },
      boxShadow: {
        card: "0 18px 55px rgba(26, 29, 20, .10)"
      }
    }
  },
  plugins: []
};

export default config;

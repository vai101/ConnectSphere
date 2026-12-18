/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: { 50: '#eff4ff', 100: '#dbe6ff', 200: '#bfd0ff', 300: '#98b3ff', 400: '#7393f5', 500: '#5275e8', 600: '#405ed0', 700: '#344ca9', 800: '#293979', 900: '#202d58' },
        aqua: { 50: '#ecfdfa', 100: '#ccfbf1', 200: '#99f6e4', 300: '#5eead4', 400: '#2dd4bf', 500: '#19b9a5', 600: '#109b8a', 700: '#0f766e' },
        coral: { 50: '#fff1ed', 100: '#ffe1d7', 200: '#fec5b4', 300: '#fba48d', 500: '#f47d62', 600: '#df624b' },
        canvas: '#f4f7fc',
      },
      boxShadow: {
        card: '0 12px 35px rgba(31, 53, 96, 0.07)',
        float: '0 18px 55px rgba(31, 53, 96, 0.14)',
      },
    },
  },
  plugins: [],
}

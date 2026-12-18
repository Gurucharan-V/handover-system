/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        clinical: {
          red: '#dc2626',
          amber: '#f59e0b',
          green: '#16a34a',
          blue: '#2563eb',
          gray: '#6b7280',
        }
      },
      fontSize: {
        'tap-target': ['1.125rem', { lineHeight: '1.75rem' }],
      }
    },
  },
  plugins: [],
}
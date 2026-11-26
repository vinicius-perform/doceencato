/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        rose: {
          DEFAULT: '#A66D85',
          dark: '#92536E',
          light: '#C494A9',
          faint: '#F7EFF3'
        },
        creme: {
          DEFAULT: '#FAF6F2',
          dark: '#F0E7DD',
          light: '#FDFCFA'
        },
        lavanda: {
          DEFAULT: '#9277AF',
          dark: '#7A5F96',
          light: '#B29DC9',
          faint: '#F4EFF9'
        },
        verde: {
          DEFAULT: '#43866B',
          dark: '#356D56',
          light: '#65A58B',
          faint: '#EAF3EF'
        },
        grafite: {
          DEFAULT: '#303036',
          dark: '#1E1E22',
          light: '#585863',
          muted: '#8A8A96'
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
        serif: ['Playfair Display', 'serif']
      },
      boxShadow: {
        'soft': '0 2px 15px -3px rgba(48, 48, 54, 0.05), 0 4px 6px -2px rgba(48, 48, 54, 0.02)',
        'card': '0 4px 20px -2px rgba(166, 109, 133, 0.08), 0 2px 6px -1px rgba(48, 48, 54, 0.04)',
        'dropdown': '0 10px 25px -5px rgba(48, 48, 54, 0.1), 0 8px 10px -6px rgba(48, 48, 54, 0.05)'
      }
    },
  },
  plugins: [],
}

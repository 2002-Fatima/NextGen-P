/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eef7ff',
          100: '#d9edff',
          200: '#bce0ff',
          300: '#8accff',
          400: '#51b3ff',
          500: '#2891ff',
          600: '#1a75ff',
          700: '#1259e6',
          800: '#1447ba',
          900: '#163c93',
        },
        accent: {
          50: '#fff1f3',
          100: '#ffe4e8',
          200: '#ffccd4',
          300: '#ffa3b3',
          400: '#ff6a84',
          500: '#f83b5c',
          600: '#e51d43',
          700: '#c11134',
          800: '#a11130',
          900: '#89122f',
        },
        dark: {
          50: '#f6f7f9',
          100: '#eceef2',
          200: '#d5dae3',
          300: '#b0b9cb',
          400: '#8492ae',
          500: '#657595',
          600: '#525e7a',
          700: '#434c63',
          800: '#394154',
          900: '#333947',
        }
      },
      fontFamily: {
        sans: ['Outfit', 'system-ui', 'sans-serif'],
        heading: ['Cabinet Grotesk', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      boxShadow: {
        'soft': '0 2px 15px -3px rgba(0, 0, 0, 0.07), 0 10px 20px -2px rgba(0, 0, 0, 0.04)',
        'elegant': '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
      },
    },
  },
  plugins: [require('@tailwindcss/forms')],
};

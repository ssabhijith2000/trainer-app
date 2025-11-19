/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      boxShadow: {
        handset: '0 20px 70px rgba(0,0,0,0.55)',
      },
      backgroundImage: {
        'hero-gym':
          'linear-gradient(135deg, rgba(9,9,11,0.7), rgba(24,24,27,0.85)), url("https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80")',
      },
    },
  },
  plugins: [],
}


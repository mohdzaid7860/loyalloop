/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          indigo: '#5145CD',
          'indigo-dark': '#4338CA',
          'indigo-light': '#EEF2FF',
          violet: '#8B5CF6',
          cyan: '#06B6D4',
          emerald: '#10B981',
          navy: '#172033',
          surface: '#F8FAFC'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(23, 32, 51, 0.06), 0 2px 6px -1px rgba(23, 32, 51, 0.03)',
        card: '0 10px 30px -5px rgba(23, 32, 51, 0.08), 0 4px 12px -2px rgba(81, 69, 205, 0.04)',
        glow: '0 10px 30px -6px rgba(81, 69, 205, 0.35)',
        'glow-emerald': '0 10px 28px -6px rgba(16, 185, 129, 0.45)'
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem'
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' }
        },
        scanline: {
          '0%': { top: '8%', opacity: '0.2' },
          '15%': { opacity: '1' },
          '85%': { opacity: '1' },
          '100%': { top: '90%', opacity: '0.2' }
        },
        'stamp-pop': {
          '0%': { transform: 'scale(0.6)', opacity: '0' },
          '60%': { transform: 'scale(1.15)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' }
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' }
        },
        'confetti-bounce': {
          '0%, 100%': { transform: 'translateY(0) scale(1)' },
          '50%': { transform: 'translateY(-4px) scale(1.03)' }
        }
      },
      animation: {
        float: 'float 5s ease-in-out infinite',
        scanline: 'scanline 2.4s ease-in-out infinite',
        'stamp-pop': 'stamp-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
        shimmer: 'shimmer 1.8s linear infinite',
        'confetti-bounce': 'confetti-bounce 2.2s ease-in-out infinite'
      }
    }
  },
  plugins: []
};

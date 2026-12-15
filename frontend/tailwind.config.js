/** Google-inspired tokens. Every radius is 0: square corners everywhere. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    borderRadius: { none: '0', sm: '0', DEFAULT: '0', md: '0', lg: '0', xl: '0', '2xl': '0', '3xl': '0', full: '0' },
    extend: {
      fontFamily: { sans: ['Roboto', 'Arial', 'sans-serif'] },
      colors: {
        primary: { DEFAULT: '#1a73e8', dark: '#1765cc', soft: '#e8f0fe' },
        ink: '#202124',
        muted: '#5f6368',
        line: '#dadce0',
        surface: '#f8f9fa',
        danger: '#d93025',
        success: '#188038',
        warn: '#e37400',
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(60,64,67,.3), 0 1px 3px 1px rgba(60,64,67,.15)',
      },
    },
  },
  plugins: [],
}

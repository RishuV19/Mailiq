/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Outfit', 'system-ui', 'sans-serif'],
            },
            colors: {
                brand: {
                    50:  '#eef2ff',
                    100: '#e0e7ff',
                    200: '#c7d2fe',
                    300: '#a5b4fc',
                    400: '#818cf8',
                    500: '#6366f1',
                    600: '#4f46e5',
                    700: '#4338ca',
                    800: '#3730a3',
                    900: '#312e81',
                },
            },
            animation: {
                'fade-in'    : 'fadeIn 0.3s ease-out',
                'slide-right': 'slideRight 0.3s cubic-bezier(0.16,1,0.3,1)',
                'slide-up'   : 'slideUp 0.3s cubic-bezier(0.16,1,0.3,1)',
                'blob'       : 'blob 15s infinite',
                'blob-delay' : 'blob 18s infinite 3s',
                'blob-slow'  : 'blob 22s infinite 6s',
            },
            keyframes: {
                fadeIn    : { '0%': { opacity:0 }, '100%': { opacity:1 } },
                slideRight: { '0%': { opacity:0, transform:'translateX(16px)' }, '100%': { opacity:1, transform:'translateX(0)' } },
                slideUp   : { '0%': { opacity:0, transform:'translateY(12px)' }, '100%': { opacity:1, transform:'translateY(0)' } },
                blob      : {
                    '0%,100%': { transform:'translate(0,0) scale(1)' },
                    '33%'    : { transform:'translate(30px,-20px) scale(1.05)' },
                    '66%'    : { transform:'translate(-20px,30px) scale(0.95)' },
                },
            },
        },
    },
    plugins: [],
};

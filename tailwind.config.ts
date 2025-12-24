import type { Config } from "tailwindcss";

/**
 * Tailwind CSS Configuration
 * 
 * This configuration centralizes all theme colors for the mini app.
 * To change the app's color scheme, simply update the 'primary' color value below.
 * 
 * Example theme changes:
 * - Blue theme: primary: "#3182CE"
 * - Green theme: primary: "#059669" 
 * - Red theme: primary: "#DC2626"
 * - Orange theme: primary: "#EA580C"
 */
export default {
    darkMode: ["class"],
    content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
  	extend: {
  		colors: {
  			background: '#050510',
  			foreground: '#F0F4F8',
            primary: {
                DEFAULT: '#00F0FF',
                glow: 'rgba(0, 240, 255, 0.5)',
                dark: '#00C0CC'
            },
            secondary: {
                DEFAULT: '#7000FF',
                glow: 'rgba(112, 0, 255, 0.5)',
                dark: '#5800CC'
            },
            accent: {
                DEFAULT: '#00FF94',
                glow: 'rgba(0, 255, 148, 0.5)'
            },
            glass: {
                border: 'rgba(255, 255, 255, 0.1)',
                bg: 'rgba(255, 255, 255, 0.03)',
                highlight: 'rgba(255, 255, 255, 0.05)'
            }
  		},
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		},
        animation: {
            'float': 'float 6s ease-in-out infinite',
            'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
            'spin-slow': 'spin 12s linear infinite',
        },
        keyframes: {
            float: {
                '0%, 100%': { transform: 'translateY(0)' },
                '50%': { transform: 'translateY(-20px)' },
            }
        }
  	}
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;

import type { Config } from "tailwindcss"

const config: Config = {
  // Light only: `dark:` classes never apply (no .dark class is ever set).
  darkMode: ["class"],
  // hover: styles only on devices that can hover, so taps on phones do not leave sticky hover states.
  future: {
    hoverOnlyWhenSupported: true,
  },
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
    "*.{js,ts,jsx,tsx,mdx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        // Electric Yellow as a fill. See DESIGN.md: never text, icon or ring colour on light backgrounds.
        action: {
          DEFAULT: "hsl(var(--action))",
          foreground: "hsl(var(--action-foreground))",
        },
        // Deprecated alias of `action` for app/about, app/services and admin until the redesigns merge.
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
          hover: "hsl(var(--secondary-hover))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // New Bright Designs Color Palette
        brand: {
          sky: "#45D4FF",
          // Sky as text on white/cream (4.2:1, large text only). Plain sky is for midnight backgrounds.
          "sky-deep": "#0784B5",
          midnight: "#1A244D", 
          electric: "#FFD230",
          turf: "#0C3825",
          lampshade: "#F2E9D0",
          metal: "#474747",
          charcoal: "#242323",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
      fontFamily: {
        primary: ["var(--font-poppins)", "Georgia", "serif"],
        secondary: ["var(--font-poppins)", '"Helvetica Neue"', "Helvetica", "Arial", "sans-serif"],
        sans: ["var(--font-poppins)", '"Helvetica Neue"', "Helvetica", "Arial", "sans-serif"],
        display: ["var(--font-poppins)", "Impact", "sans-serif"],
        heading: ["var(--font-poppins)", "sans-serif"],
      },
      letterSpacing: {
        'march': '0.1em',
        'fanfare': '0.15em',
      },
      transitionDuration: {
        "2000": "2000ms",
        "3000": "3000ms",
      },
      boxShadow: {
        button: "0 2px 4px 0 rgba(0, 0, 0, 0.1)",
        "button-hover": "0 4px 8px 0 rgba(0, 0, 0, 0.15)",
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    require("@tailwindcss/typography"),
    require("@tailwindcss/forms"),
    require("@tailwindcss/container-queries"),
  ],
} satisfies Config

export default config

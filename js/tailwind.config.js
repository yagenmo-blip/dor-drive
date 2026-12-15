/* Tailwind CDN theme config — "Asphalt & Signal" (light) palette.
 *
 * The markup still uses the original class names (obsidian / limePulse / electricCyan / slate / white).
 * They are remapped here, so the whole app changes from one place:
 *   obsidian-*      → light surfaces (paper, white card, inset, lines)
 *   limePulse-*     → teal   = dad's 0% loan + primary actions
 *   electricCyan-*  → orange = car finance company loan
 *   slate-*         → warm greys, inverted (low numbers = dark text, high numbers = light lines)
 *   white           → ink (text that was white on dark is now dark on light)
 *   signal-*        → road-sign yellow accent
 *   ink-*           → the dark header / dark cards
 */
tailwind.config = {
  theme: {
    extend: {
      fontFamily: {
        sans: ['Heebo', 'Assistant', 'sans-serif'],
        display: ['Rubik', 'Heebo', 'sans-serif'],
      },
      colors: {
        white: '#17212B',
        paper: '#F5F3EE',
        ink: {
          950: '#111921',
          900: '#17212B',
          800: '#222E3B',
          700: '#3A4654',
          300: '#B8BEC6',
        },
        signal: {
          400: '#FFC933',
          500: '#F5B700',
          900: '#3A3200',
        },
        obsidian: {
          950: '#F5F3EE',
          900: '#FFFFFF',
          800: '#EFECE5',
          700: '#E6E2D9',
        },
        limePulse: {
          300: '#115E59',
          400: '#115E59',
          500: '#0F766E',
          600: '#115E59',
        },
        electricCyan: {
          300: '#9A3412',
          400: '#9A3412',
          500: '#C2410C',
          600: '#9A3412',
        },
        slate: {
          50: '#17212B',
          100: '#1F2933',
          200: '#2A333E',
          300: '#3F4752',
          400: '#535C68',
          500: '#5B6470',
          600: '#A9B0B8',
          700: '#E6E2D9',
          800: '#E6E2D9',
          900: '#EFECE5',
          950: '#F5F3EE',
        },
        amber: {
          200: '#92400E',
          300: '#92400E',
          400: '#92400E',
          500: '#B45309',
        },
        rose: {
          300: '#BE123C',
          400: '#BE123C',
          500: '#E11D48',
          600: '#BE123C',
        },
        orange: {
          300: '#7C2D12',
          400: '#7C2D12',
          500: '#9A3412',
        },
        indigo: {
          300: '#17212B',
          400: '#17212B',
          500: '#17212B',
        },
      }
    }
  }
};

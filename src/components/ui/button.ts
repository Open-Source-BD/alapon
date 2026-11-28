import { cva, type VariantProps } from 'class-variance-authority'

// Shared button recipes. Every button in Alapon is a pill or a circle — squared
// buttons are off-system (see DESIGN.md).
const focusRing =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas'

export const button = cva(
  `inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`,
  {
    variants: {
      variant: {
        // The decisive action on a screen (Join, Send). One per view.
        primary:
          'bg-primary text-white hover:bg-primary-deep active:bg-primary-deep disabled:bg-cloud-deep disabled:text-steel disabled:opacity-100',
        // Neutral strong action (Rejoin, Copy link).
        ink: 'bg-ink text-white hover:bg-charcoal active:bg-charcoal',
        // Outlined ghost, paired with a primary.
        secondary: 'border-2 border-ink bg-transparent text-ink hover:bg-cloud',
        // Quiet tertiary.
        ghost: 'border-2 border-ink/12 bg-transparent text-ink hover:bg-cloud',
        critical: 'bg-critical text-white hover:bg-critical-deep active:bg-critical-deep',
      },
      size: {
        sm: 'h-9 px-4 text-sm',
        md: 'h-11 px-6 text-sm',
        lg: 'h-12 px-8 text-base',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  }
)

export const iconButton = cva(
  `relative inline-flex items-center justify-center rounded-full transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`,
  {
    variants: {
      tone: {
        // On light chrome: white circle on cloud background.
        light: 'bg-canvas text-ink hover:bg-cloud-deep',
        // On cloud/canvas where a filled circle reads better.
        cloud: 'bg-cloud text-ink hover:bg-cloud-deep',
        // Toggled on (layout, chat open, blur on).
        active: 'bg-ink text-white hover:bg-charcoal',
        // Attention state (mic muted, camera off, recording).
        critical: 'bg-critical text-white hover:bg-critical-deep',
        warning: 'bg-warning text-ink hover:bg-warning/90',
        // Over video: translucent dark glass.
        overlay: 'bg-ink/55 text-white ring-1 ring-inset ring-white/20 backdrop-blur hover:bg-ink/75',
        // Plain icon, no fill (panel close, message actions).
        plain: 'bg-transparent text-charcoal hover:bg-cloud hover:text-ink',
      },
      size: {
        sm: 'h-8 w-8',
        md: 'h-10 w-10',
        lg: 'h-12 w-12',
      },
    },
    defaultVariants: { tone: 'light', size: 'lg' },
  }
)

export type ButtonVariants = VariantProps<typeof button>
export type IconButtonVariants = VariantProps<typeof iconButton>

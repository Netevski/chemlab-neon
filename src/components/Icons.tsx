import type { ReactNode, SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function Svg({ size = 24, children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  )
}

export function AtomMark({ size = 26, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <ellipse cx="12" cy="12" rx="9.5" ry="4" />
      <ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(60 12 12)" />
      <ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(120 12 12)" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
    </Svg>
  )
}

export function FlaskIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path d="M9 3h6" />
      <path d="M10 3v6.2L4.8 18a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3L14 9.2V3" />
      <path d="M7.6 14h8.8" />
    </Svg>
  )
}

export function MoleculeIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <circle cx="6" cy="6" r="2.2" />
      <circle cx="18" cy="8.5" r="2.2" />
      <circle cx="9" cy="18" r="2.2" />
      <path d="M8 7.4l7.8 1M7.4 17.1l1.4-8.9M10.9 16.9l5.3-6.7" />
    </Svg>
  )
}

export function CartIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path d="M3 3h2l2.4 11.2a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 2-1.6L21 7H6" />
      <circle cx="10" cy="20" r="1.2" />
      <circle cx="18" cy="20" r="1.2" />
    </Svg>
  )
}

export function QuizIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.9v.2h5v-.2c0-.8.4-1.5 1-1.9A6 6 0 0 0 12 3z" />
    </Svg>
  )
}

export function SoundOnIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path d="M4 9v6h3l5 4V5L7 9H4z" />
      <path d="M16 8.5a5 5 0 0 1 0 7" />
      <path d="M18.6 6a8.5 8.5 0 0 1 0 12" />
    </Svg>
  )
}

export function SoundOffIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path d="M4 9v6h3l5 4V5L7 9H4z" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </Svg>
  )
}

export function LockIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </Svg>
  )
}

export function CheckIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path d="M4.5 12.5l5 5L19.5 7" />
    </Svg>
  )
}

export function FireIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path d="M12 22c4 0 7-2.8 7-6.6 0-3.4-2.5-5.5-4.4-8.4-.6 2-1.7 3.2-3 3.8.3-2.7-.9-5.3-2.5-6.8.2 3.4-2 5.2-3 7.7-.5 1.2-.8 2.5-.8 3.7C5.3 19.2 8 22 12 22z" />
    </Svg>
  )
}

export function CatalystIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path d="M12 3l1.9 4.4L18 9l-4.1 1.6L12 15l-1.9-4.4L6 9l4.1-1.6L12 3z" />
      <path d="M18.5 15l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8.8-1.9z" />
    </Svg>
  )
}

export function SnowIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10" />
      <path d="M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5" />
    </Svg>
  )
}

export function ArrowRightIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Svg>
  )
}

export function SparkIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z" />
    </Svg>
  )
}

export function CloseIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Svg>
  )
}

export function ClipboardIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h4" />
    </Svg>
  )
}

export function BookIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5v-13z" />
      <path d="M4 17.5h16M8 7h8" />
    </Svg>
  )
}

export function GearIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1" />
    </Svg>
  )
}

export function TimerIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2.5 1.5M9 2h6" />
    </Svg>
  )
}

export function ArrowLeftIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </Svg>
  )
}

export function GaugeIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path d="M4 18a8 8 0 1 1 16 0" />
      <path d="M12 14l4-4M6 18h12" />
      <circle cx="12" cy="14" r="1.4" fill="currentColor" stroke="none" />
    </Svg>
  )
}

export function UvIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1" />
    </Svg>
  )
}

export function PlusIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  )
}

export function MinusIcon({ size = 24, ...props }: IconProps) {
  return (
    <Svg size={size} {...props}>
      <path d="M5 12h14" />
    </Svg>
  )
}


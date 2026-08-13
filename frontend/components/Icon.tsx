/**
 * Inline SVG icon set.
 *
 * Replaces the emoji that used to sit in the UI: emoji render differently on
 * every OS, can't take a brand colour, and sit awkwardly against the rounded
 * display type. These are stroked at 2px with round caps/joins to match the
 * chunky look of the rest of the system, and inherit `currentColor` so they
 * work on cream, white and red backgrounds alike.
 */

type IconProps = {
  size?: number;
  className?: string;
  /** Decorative by default; pass a label to expose it to screen readers. */
  label?: string;
};

function svgProps({ size = 18, className, label }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    focusable: false,
    ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }),
    style: { flexShrink: 0, display: 'block' },
  };
}

/** Solid brand droplet — the LifeLink mark. */
export function IconDroplet({ size = 18, className, label }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      focusable="false"
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      style={{ flexShrink: 0, display: 'block' }}
    >
      <path
        d="M12 2.6c0 0 6.8 7.1 6.8 11.5a6.8 6.8 0 1 1-13.6 0C5.2 9.7 12 2.6 12 2.6Z"
        fill="currentColor"
      />
      <ellipse cx="9.5" cy="12" rx="1.5" ry="2.3" fill="#fff" opacity="0.38" transform="rotate(-18 9.5 12)" />
    </svg>
  );
}

/** Hospital — building with a cross. */
export function IconHospital(props: IconProps) {
  return (
    <svg {...svgProps(props)}>
      <path d="M4 21V8.9a1 1 0 0 1 .5-.87l7-4.03a1 1 0 0 1 1 0l7 4.03a1 1 0 0 1 .5.87V21" />
      <path d="M2.6 21h18.8" />
      <path d="M12 9.4v5.2M9.4 12h5.2" />
    </svg>
  );
}

/** Rest period — clock. */
export function IconClock(props: IconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.2V12l3.1 1.9" />
    </svg>
  );
}

/** Admin — shield. */
export function IconShield(props: IconProps) {
  return (
    <svg {...svgProps(props)}>
      <path d="M12 3.1 19 5.7v5.4c0 4.3-2.9 7.8-7 9.4-4.1-1.6-7-5.1-7-9.4V5.7l7-2.6Z" />
      <path d="m9.2 11.9 2 2 3.6-3.7" />
    </svg>
  );
}

/** Phone. */
export function IconPhone(props: IconProps) {
  return (
    <svg {...svgProps(props)}>
      <path d="M7.1 3.6h3.1l1.5 3.8-2 1.4a11.4 11.4 0 0 0 5.1 5.1l1.4-2 3.8 1.5v3.1a1.7 1.7 0 0 1-1.9 1.7C10.6 17.7 6.3 13.4 5.4 5.5A1.7 1.7 0 0 1 7.1 3.6Z" />
    </svg>
  );
}

/** Download. */
export function IconDownload(props: IconProps) {
  return (
    <svg {...svgProps(props)}>
      <path d="M12 3.8v10.4" />
      <path d="m7.8 10 4.2 4.2L16.2 10" />
      <path d="M4.8 19.4h14.4" />
    </svg>
  );
}

/** Empty / all-clear state. */
export function IconCheckCircle(props: IconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="12" cy="12" r="8.6" />
      <path d="m8.4 12.2 2.4 2.4 4.8-5" />
    </svg>
  );
}

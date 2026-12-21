import type { SVGProps } from "react";

/*
 * The site's icons, drawn on a 24px grid unless noted. Each is decoration (aria-hidden) and draws
 * in the current text colour, so the page around it sets its colour; how it is stroked or filled
 * is either drawn here or left to the stylesheet of the place that uses it. Props pass through to
 * the <svg>, for a class, a size or another attribute. They are React components, so Astro pages
 * render them too.
 */
type IconProps = SVGProps<SVGSVGElement>;

/** A database: the reader's backend in "How it works". Stroked by how-it-works.css. */
export function DatabaseIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...props}>
      <ellipse cx="12" cy="6" rx="8" ry="3" />
      <path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6" />
      <path d="M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />
    </svg>
  );
}

/** A plug: the adapter in "How it works". Stroked by how-it-works.css. */
export function PlugIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...props}>
      <path d="M9 3v5M15 3v5" />
      <path d="M6 8h12v3a6 6 0 0 1-12 0z" />
      <path d="M12 17v4" />
    </svg>
  );
}

/** A speech bubble: the library in "How it works". Stroked by how-it-works.css. */
export function CommentIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...props}>
      <path d="M4 5h16v11H11l-4 4v-4H4z" />
      <path d="M8 9h8M8 12h5" />
    </svg>
  );
}

/** A question mark in a circle: the drawn help button in the features strip. */
export function HelpIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0" />
      <path d="M9.6 9.4a2.5 2.5 0 1 1 3.5 2.4c-.7.3-1.1.9-1.1 1.7v.2" />
      <path d="M12 16.7h.01" />
    </svg>
  );
}

/** An arrow back, for the features strip. Stroked by peek.css. */
export function ChevronLeftIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="m15 5-7 7 7 7" />
    </svg>
  );
}

/** An arrow down, for the demo's control disclosure. Stroked by demo.css. */
export function ChevronDownIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="m5 9 7 7 7-7" />
    </svg>
  );
}

/** An arrow on, for the features strip. Stroked by peek.css. */
export function ChevronRightIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="m9 5 7 7-7 7" />
    </svg>
  );
}

/** Two sheets: copy, on the install command. Stroked by call-to-action.css. */
export function CopyIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </svg>
  );
}

/** A tick: copied, on the install command. Stroked by call-to-action.css. */
export function CheckIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

/** A plain person: the picture of a viewer who has none, such as the demo's guest. */
export function PersonIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <circle cx="12" cy="9.5" r="4.6" fill="currentColor" />
      <path d="M2.5 24c0-5.2 4.2-8.2 9.5-8.2s9.5 3 9.5 8.2Z" fill="currentColor" />
    </svg>
  );
}

import type { IconProps } from "./IconProps";

/** A globe, for a profile whose provider the host gives no logo. */
export default function IconGlobe({ size = 24, ...props }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      {...props}
    >
      <circle cx="10" cy="10" r="9" />
      <path d="M1 10h18" />
      <ellipse cx="10" cy="10" rx="4" ry="9" />
    </svg>
  );
}

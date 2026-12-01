import type { IconProps } from "./IconProps";

/** A small face, its eyes grouped so that they can blink apart from the mouth. */
export default function IconSmile({
  size = 32,
  eyesClassName,
  ...props
}: IconProps & { eyesClassName?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      {...props}
    >
      <g className={eyesClassName} fill="currentColor" stroke="none">
        <circle cx="12" cy="13.5" r="1.9" />
        <circle cx="20" cy="13.5" r="1.9" />
      </g>
      <path d="M11.5 19.5q4.5 4.5 9 0" />
    </svg>
  );
}

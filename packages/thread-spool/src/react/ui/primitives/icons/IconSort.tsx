import type { IconProps } from "./IconProps";

export default function SortIcon({ size = 24, ...props }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M3 9l4 -4l4 4" />
      <path d="M7 5v14" />
      <path d="M21 15l-4 4l-4 -4" />
      <path d="M17 19v-14" />
    </svg>
  );
}

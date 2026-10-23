import type { IconProps } from "./IconProps";

export default function ArrowRightIcon({
  size = 24,
  ...props
}: IconProps) {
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
      <path d="M0 0h24v24H0z" fill="none" stroke="none" />
      <path d="M5 12h14" />
      <path d="M13 18l6-6" />
      <path d="M13 6l6 6" />
    </svg>
  );
}

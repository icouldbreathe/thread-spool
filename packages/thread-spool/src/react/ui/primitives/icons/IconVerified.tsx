import type { IconProps } from "./IconProps";

/** A check in a disc, filling its box as solidly as a logo does. */
export default function IconVerified({ size = 24, ...props }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="currentColor"
      {...props}
    >
      <path
        fillRule="evenodd"
        d="M10 0a10 10 0 1 1 0 20a10 10 0 0 1 0-20zM13.8 6.2a1 1 0 0 1 1.4 1.4l-5.7 5.7a1 1 0 0 1-1.4 0l-2.9-2.9a1 1 0 0 1 1.4-1.4l2.2 2.2z"
        clipRule="evenodd"
      />
    </svg>
  );
}

import type { IconProps } from "./IconProps";

/** Head and shoulders, filled so it still reads at the smallest avatar size. */
export default function IconPerson({ size = 24, ...props }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      {...props}
    >
      <circle cx="12" cy="9.5" r="4.6" />
      <path d="M2.5 24c0-5.2 4.2-8.2 9.5-8.2s9.5 3 9.5 8.2Z" />
    </svg>
  );
}

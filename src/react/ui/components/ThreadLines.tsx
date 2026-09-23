import { memo } from "react";
import { COMMENT_LAYOUT } from "../utils/layout";

// Common SVG props for the solid line style
const svgProps = {
  className:
    "absolute stroke-neutral-200 dark:stroke-neutral-800 thread-line [.thread-group:has(.thread-line:hover)_&]:stroke-accent cursor-pointer pointer-events-auto",
  style: {
    left: COMMENT_LAYOUT.LINE_OFFSET,
  },
  width: "16", // w-4
  fill: "none",
  strokeWidth: "2",
  "aria-hidden": "true",
  overflow: "visible",
  preserveAspectRatio: "none",
} as const;

const hitAreaProps = {
  stroke: "transparent",
  strokeWidth: "16",
  fill: "none",
  "aria-label": "Toggle replies",
  title: "Toggle replies",
} as const;

export const ParentThreadLine = memo(
  ({ onClick }: { onClick?: () => void }) => (
    <svg
      {...svgProps}
      onClick={onClick}
      className={svgProps.className}
      style={{ ...svgProps.style, top: 0, height: "calc(100% + 1px)" }}
    >
      <line x1="0" y1="8" x2="0" y2="100%" {...hitAreaProps} />
      <line x1="0" y1="8" x2="0" y2="100%" />
    </svg>
  )
);

export const ReplyThreadBranch = memo(
  ({ isLast, onClick }: { isLast: boolean; onClick?: () => void }) => {
    // Avatar center is at roughly 32px from top of the li (mt-4 + 32/2)
    const branchY = 32;
    // Curve radius for the branch
    const radius = 12;

    return (
      <svg
        {...svgProps}
        onClick={onClick}
        style={{
          ...svgProps.style,
          height: isLast ? branchY + 1 : "calc(100% + 1px)",
          top: 0,
        }}
      >
        {/* Hit Area */}
        {isLast ? (
          <path d={`M 1 0 V ${branchY - radius}`} {...hitAreaProps} />
        ) : (
          <line x1="0" y1="0" x2="0" y2="100%" {...hitAreaProps} />
        )}
        <path
          d={`M 1 ${branchY - radius} Q 1 ${branchY} ${1 + radius} ${branchY} H 16`}
          {...hitAreaProps}
        />

        {/* Visible Lines */}
        {isLast ? (
          <path d={`M 0 0 V ${branchY - radius}`} />
        ) : (
          <line x1="0" y1="0" x2="0" y2="100%" />
        )}

        {/* Curved Branch */}
        <path
          d={`M 0 ${branchY - radius} Q 0 ${branchY} ${1 + radius} ${branchY} H 16`}
          fill="none"
        />
      </svg>
    );
  }
);

export const ThreadConnector = memo(({ onClick }: { onClick?: () => void }) => (
  <svg
    {...svgProps}
    onClick={onClick}
    style={{
      ...svgProps.style,
      top: 0,
      bottom: 0,
      height: "calc(100% + 1px)",
    }}
  >
    <line x1="0" y1="0" x2="0" y2="100%" {...hitAreaProps} />
    <line x1="0" y1="0" x2="0" y2="100%" />
  </svg>
));

export const CollapsedThreadBranch = memo(
  ({ onClick }: { onClick?: () => void }) => (
    <svg {...svgProps} height="12" onClick={onClick}>
      <path d="M 0 0 Q 0 12 13 12 H 16" {...hitAreaProps} />
      <path d="M 0 0 Q 0 12 13 12 H 16" fill="none" />
    </svg>
  )
);

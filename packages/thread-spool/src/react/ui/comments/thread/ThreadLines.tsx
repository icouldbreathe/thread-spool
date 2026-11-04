import styles from "./thread.module.css";
import { joinClasses } from "../../utils/classNames";
import { memo } from "react";
import { COMMENT_LAYOUT as L } from "../../utils/layout";

// Common SVG props for the solid line style. CSS owns static positioning.
const svgProps = {
  className: styles.line,
  width: L.CONTENT_INDENT,
  fill: "none",
  strokeWidth: L.STROKE,
  "aria-hidden": true,
  overflow: "visible",
  preserveAspectRatio: "none",
} as const;
const hitAreaProps = { stroke: "transparent", strokeWidth: L.HIT_STROKE, fill: "none" } as const;

export const ParentThreadLine = memo(({ onClick }: { onClick?: () => void }) => (
  <svg {...svgProps} className={joinClasses(styles.line, styles.parent)} onClick={onClick}>
    <line x1="0" y1={L.LINE_POSITION} x2="0" y2="100%" {...hitAreaProps} />
    <line x1="0" y1={L.LINE_POSITION} x2="0" y2="100%" />
  </svg>
));

export const ReplyThreadBranch = memo(
  ({ isLast, onClick }: { isLast: boolean; onClick?: () => void }) => {
    const branchY = L.BRANCH_Y;
    const curve = `M 0 ${branchY - L.RADIUS} Q 0 ${branchY} ${L.RADIUS} ${branchY} H ${L.CONTENT_INDENT}`;
    const stem = isLast ? `M 0 0 V ${branchY - L.RADIUS}` : undefined;
    return (
      <svg {...svgProps} onClick={onClick}>
        {/* Hit area follows the same geometry as the visible branch. */}
        {stem ? (
          <path d={stem} {...hitAreaProps} />
        ) : (
          <line x1="0" y1="0" x2="0" y2="100%" {...hitAreaProps} />
        )}
        <path d={curve} {...hitAreaProps} />
        {stem ? <path d={stem} /> : <line x1="0" y1="0" x2="0" y2="100%" />}
        <path d={curve} />
      </svg>
    );
  },
);

export const CollapsedThreadBranch = memo(({ onClick }: { onClick?: () => void }) => {
  const curve = `M 0 0 Q 0 ${L.COLLAPSED_Y} ${L.RADIUS} ${L.COLLAPSED_Y} H ${L.COLLAPSED_REACH}`;
  return (
    <svg
      {...svgProps}
      className={joinClasses(styles.line, styles.collapsedBranch)}
      onClick={onClick}
    >
      <path d={curve} {...hitAreaProps} />
      <path d={curve} />
    </svg>
  );
});

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { joinClasses } from "../../utils/classNames";
import styles from "./card.module.css";

/**
 * A body must stand this much taller than its lines to collapse, so that what the
 * button reveals is worth a button and not a line or two.
 */
const COLLAPSE_TOLERANCE = 1.25;

interface Props {
  /** The lines kept in view while collapsed. */
  lines: number;
  /** Whether the whole body is shown. Once shown, it stays so. */
  expanded: boolean;
  onExpand: () => void;
  children: ReactNode;
}

/**
 * A comment body cut short, with a fade and a button to show the rest, when it runs
 * well past its lines. The height decides, not the length: a body is as tall as what
 * it renders. Nothing is cut until the browser has measured it, so a server render, or
 * a visitor without scripts, has the whole text.
 */
export function CollapsibleBody({ lines, expanded, onExpand, children }: Props) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const bodyId = useId();
  const [tall, setTall] = useState(false);
  const collapsed = tall && !expanded;

  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body || expanded) return;
    const measure = () => {
      // The line height the body's own text sets, so a line here is a line there.
      const lineHeight = parseFloat(getComputedStyle(body).lineHeight);
      setTall(lineHeight > 0 && body.scrollHeight > lines * lineHeight * COLLAPSE_TOLERANCE);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    // What is inside, not the body: cut short, the body keeps one height whatever grows
    // within it, such as a picture that loads, a font that arrives or a wider column.
    const observer = new ResizeObserver(measure);
    for (const child of body.children) observer.observe(child);
    return () => observer.disconnect();
  }, [lines, expanded]);

  const expand = () => {
    // The button is about to leave, so focus moves to the text it revealed.
    bodyRef.current?.focus({ preventScroll: true });
    onExpand();
  };

  return (
    <>
      <div
        id={bodyId}
        ref={bodyRef}
        className={joinClasses(styles.body, collapsed ? styles.bodyCollapsed : undefined)}
        style={collapsed ? { maxBlockSize: `${lines}lh` } : undefined}
        data-collapsed={collapsed || undefined}
        // Focusable by script only, to hold focus when the button goes.
        tabIndex={-1}
        // A link or button reached inside the cut part would sit out of sight.
        onFocus={(event) => {
          if (collapsed && event.target !== event.currentTarget) onExpand();
        }}
      >
        {children}
      </div>
      {collapsed && (
        <button
          type="button"
          className={styles.expand}
          aria-expanded="false"
          aria-controls={bodyId}
          onClick={expand}
        >
          Show more
        </button>
      )}
    </>
  );
}

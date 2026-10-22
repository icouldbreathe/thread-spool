import styles from "./primitives.module.css";
import { memo, useEffect, useState, useRef, Activity } from "react";
import { UI_MOTION, type PrivateStyle } from "../utils/motion";
import { joinClasses } from "../utils/classNames";

interface SlideExpandProps {
  children: React.ReactNode;
  isOpen: boolean;
  className?: string;
  unmountOnExit?: boolean;
  transitionDuration?: number;
}

function SlideExpand({
  children,
  isOpen,
  className = "",
  unmountOnExit = false,
  transitionDuration = UI_MOTION.collapse,
}: SlideExpandProps) {
  const [shouldRender, setShouldRender] = useState(isOpen || !unmountOnExit);
  const [isExpanded, setIsExpanded] = useState(isOpen);
  const rafRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      if (!shouldRender) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setShouldRender(true);
      } else {
        // Double RAF to ensure the browser paints the "closed" state before switching to "open"
        if (rafRef.current) cancelAnimationFrame(rafRef.current);

        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = requestAnimationFrame(() => {
            setIsExpanded(true);
          });
        });
      }
    } else {
      // If closing, check if focus is inside and blur if so to prevent accessibility errors
      if (
        containerRef.current &&
        containerRef.current.contains(document.activeElement)
      ) {
        (document.activeElement as HTMLElement).blur();
      }

      setIsExpanded(false);
      const timer = setTimeout(
        () => setShouldRender(false),
        transitionDuration
      );
      return () => clearTimeout(timer);
    }

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isOpen, unmountOnExit, shouldRender, transitionDuration]);

  if (unmountOnExit && !shouldRender) return null;

  return (
    <Activity mode={shouldRender ? "visible" : "hidden"}>
      <div
        ref={containerRef}
        className={joinClasses(styles.expand, className)}
        data-expanded={isExpanded}
        style={{ "--_thread-spool-collapse-duration": `${transitionDuration}ms` } as PrivateStyle}
        aria-hidden={!isExpanded}
        inert={!isExpanded ? true : undefined}
      >
        <div className={styles.content}>{children}</div>
      </div>
    </Activity>
  );
}

export default memo(SlideExpand);

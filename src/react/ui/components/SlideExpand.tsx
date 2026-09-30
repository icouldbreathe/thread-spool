import { memo, useEffect, useState, useRef, Activity } from "react";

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
  transitionDuration = 300,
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
        className={`grid transition-[grid-template-rows,opacity] duration-${transitionDuration} ease-out motion-reduce:transition-none ${
          isExpanded
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0"
        } ${className}`}
        aria-hidden={!isExpanded}
        inert={!isExpanded ? true : undefined}
      >
        <div className="row-start-1 row-end-1 overflow-hidden">{children}</div>
      </div>
    </Activity>
  );
}

export default memo(SlideExpand);

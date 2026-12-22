import { useLayoutEffect, useState, type RefObject } from "react";

/**
 * Measured, not counted, so long comments and opened replies count too. False until measured, as on
 * the server. Measures again whenever `content` changes.
 */
export function useTallerThanViewport(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  content: unknown,
) {
  const [tall, setTall] = useState(false);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!active || !element) {
      setTall(false);
      return;
    }

    const measure = () => setTall(element.getBoundingClientRect().height > window.innerHeight);
    measure();
    window.addEventListener("resize", measure);

    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(element);

    return () => {
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [ref, active, content]);

  return tall;
}

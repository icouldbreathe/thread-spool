import { useLayoutEffect, useState, type RefObject } from "react";

/**
 * Whether the element is taller than the window, which is when the controls above
 * it are out of reach from its end. Measured, not counted, so long comments,
 * opened replies and the page size all count; false until measured, as on the
 * server. It follows the element's size and the window's, and measures again
 * whenever `content` changes, which is the page the element draws.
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

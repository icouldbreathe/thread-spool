import { useEffect, useState, type RefObject } from "react";

/**
 * True during a press that began with focus in the form. Closing the form before the press ends
 * would move the click's target.
 */
export function useHeldOpen(formRef: RefObject<HTMLFormElement | null>, enabled: boolean) {
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    const hold = (event: MouseEvent) => {
      if (event.button === 0 && formRef.current?.matches(":focus-within")) setHeld(true);
    };

    // Not `pointerdown`: a touch ends before it moves the focus.
    document.addEventListener("mousedown", hold, true);
    return () => document.removeEventListener("mousedown", hold, true);
  }, [formRef, enabled]);

  useEffect(() => {
    if (!held) return;

    const listeners = new AbortController();
    const { signal } = listeners;
    let timer: ReturnType<typeof setTimeout> | undefined;

    // The click follows `mouseup` in the same task.
    const release = () => {
      timer ??= setTimeout(() => setHeld(false));
    };
    const releaseIfMissed = (event: MouseEvent) => {
      if (event.buttons === 0) release();
    };

    document.addEventListener("mouseup", release, { signal });
    document.addEventListener("mousemove", releaseIfMissed, { signal });
    // A drag ends with this instead of `mouseup`.
    document.addEventListener("pointercancel", release, { signal });
    window.addEventListener("blur", release, { signal });

    return () => {
      listeners.abort();
      clearTimeout(timer);
    };
  }, [held]);

  return held;
}

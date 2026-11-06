import styles from "./primitives.module.css";
import { useEffect, useState } from "react";

type LoadingIndicatorProps = {
  spinner?: keyof typeof SPINNERS;
  label?: string;
};

export default function LoadingIndicator({ spinner = "dots", label = "" }: LoadingIndicatorProps) {
  const [frameIndex, setFrameIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setFrameIndex((i) => (i + 1) % SPINNERS[spinner].frames.length);
    }, SPINNERS[spinner].interval);

    return () => clearInterval(id);
  }, [spinner]);

  return (
    <span className={styles.loadingIndicator} aria-label="Loading">
      <span className={styles.animated}>{SPINNERS[spinner].frames[frameIndex]}</span>
      <span className={styles.static}>…</span> {label}
    </span>
  );
}

const SPINNERS = {
  dots: {
    interval: 80,
    frames: ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"],
  },
};

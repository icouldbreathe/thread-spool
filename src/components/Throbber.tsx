import { useEffect, useState } from "react";

type ThrobberProps = {
  spinner?: keyof typeof SPINNERS;
  label?: string;
};

export default function Throbber({
  spinner = "dots",
  label = "",
}: ThrobberProps) {
  const [frameIndex, setFrameIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setFrameIndex(i => (i + 1) % SPINNERS[spinner].frames.length);
    }, SPINNERS[spinner].interval);

    return () => clearInterval(id);
  }, [spinner]);

  return (
    <span className="font-mono font-bold whitespace-pre" aria-label="Loading">
      {SPINNERS[spinner].frames[frameIndex]} {label}
    </span>
  );
}

const SPINNERS = {
  dots: {
    interval: 80,
    frames: ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"],
  },
};

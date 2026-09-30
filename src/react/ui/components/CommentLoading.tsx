import { useEffect, useState, memo } from "react";

interface Props {
  loading: boolean;
  count?: number;
  immediate?: boolean;
  type?: "skeleton" | "text";
}

function CommentLoading({
  loading,
  count = 1,
  immediate = false,
  type = "skeleton",
}: Props) {
  const [show, setShow] = useState(immediate);

  useEffect(() => {
    if (immediate) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShow(true);
      return;
    }

    if (!loading) {
      setShow(false);
      return;
    }

    const timer = setTimeout(() => setShow(true), 500);
    return () => clearTimeout(timer);
  }, [loading, immediate]);

  if (!show) return null;

  if (type === "text") {
    return (
      <div
        className={`transition-opacity duration-200 ${
          loading ? "opacity-50" : "opacity-100"
        }`}
      >
        <div className="my-4 h-24 w-full animate-pulse rounded border-dashed border-border">
          <div className="flex h-full items-center justify-center">
            <p className="text-center">Loading comments..</p>
          </div>
        </div>
      </div>
    );
  }

  if (type === "skeleton") {
    return (
      <ul
        className={`transition-opacity duration-200 ${
          loading ? "opacity-50" : "opacity-100"
        }`}
      >
        {[...Array(count)].map((_, i) => (
          <li key={i}>
            <div className="mt-4">
              <div className="mb-1 flex items-center gap-x-2">
                <div className="size-7 animate-pulse rounded-full bg-border text-foreground/60"></div>
                <div className="flex items-center font-semibold">
                  <div className="h-4 w-32 animate-pulse rounded bg-border"></div>
                </div>
              </div>

              <div className="ml-9">
                <div className="h-8 w-1/2 animate-pulse rounded bg-border text-sm"></div>
                <div className="mt-1 flex gap-x-4 text-xs text-foreground/60">
                  <span className="h-4 w-44 animate-pulse rounded bg-border"></span>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    );
  }
}

export default memo(CommentLoading);

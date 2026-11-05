import { lazy, Suspense } from "react";

const Devtools = import.meta.env.DEV
  ? lazy(() =>
      import("@tanstack/react-query-devtools").then((module) => ({
        default: module.ReactQueryDevtools,
      })),
    )
  : null;

export function QueryDevtools({ right }: { right: boolean }) {
  return Devtools ? (
    <Suspense fallback={null}>
      <Devtools initialIsOpen={false} buttonPosition={right ? "bottom-right" : "bottom-left"} />
    </Suspense>
  ) : null;
}

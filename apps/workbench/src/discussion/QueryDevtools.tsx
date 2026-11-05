import { lazy, Suspense } from "react";

export type DevtoolsPanelPosition = "bottom" | "left" | "right";

const Devtools = import.meta.env.DEV
  ? lazy(() =>
      import("@tanstack/react-query-devtools").then((module) => ({
        default: module.ReactQueryDevtools,
      })),
    )
  : null;

export function QueryDevtools({
  panelPosition = "bottom",
}: {
  panelPosition?: DevtoolsPanelPosition;
}) {
  return Devtools ? (
    <Suspense fallback={null}>
      <Devtools initialIsOpen={false} buttonPosition="relative" position={panelPosition} />
    </Suspense>
  ) : null;
}

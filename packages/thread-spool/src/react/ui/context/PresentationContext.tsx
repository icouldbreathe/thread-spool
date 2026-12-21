import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { ThreadSpoolClassNames, ThreadSpoolComponents } from "../types";

interface Presentation {
  classNames: ThreadSpoolClassNames;
  components: ThreadSpoolComponents;
}

const defaults: Presentation = { classNames: {}, components: {} };
/** Shared empties, so a provider rendered without overrides keeps one value. */
const emptyClassNames: ThreadSpoolClassNames = {};
const emptyComponents: ThreadSpoolComponents = {};
const PresentationContext = createContext<Presentation>(defaults);

export function PresentationProvider({
  children,
  classNames = emptyClassNames,
  components = emptyComponents,
}: {
  children: ReactNode;
  classNames?: ThreadSpoolClassNames;
  components?: ThreadSpoolComponents;
}) {
  // Every thread node reads this context, so a fresh value per render would re-render all of them.
  const value = useMemo(() => ({ classNames, components }), [classNames, components]);
  return <PresentationContext.Provider value={value}>{children}</PresentationContext.Provider>;
}

export function usePresentation(): Presentation {
  return useContext(PresentationContext);
}

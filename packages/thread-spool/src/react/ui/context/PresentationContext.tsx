import { createContext, useContext, type ReactNode } from "react";
import type { ThreadSpoolClassNames, ThreadSpoolComponents } from "../types";

interface Presentation {
  classNames: ThreadSpoolClassNames;
  components: ThreadSpoolComponents;
}

const defaults: Presentation = { classNames: {}, components: {} };
const PresentationContext = createContext<Presentation>(defaults);

export function PresentationProvider({
  children,
  classNames = {},
  components = {},
}: {
  children: ReactNode;
  classNames?: ThreadSpoolClassNames;
  components?: ThreadSpoolComponents;
}) {
  return (
    <PresentationContext.Provider value={{ classNames, components }}>
      {children}
    </PresentationContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- Context and its presentation consumer are colocated.
export function usePresentation(): Presentation {
  return useContext(PresentationContext);
}

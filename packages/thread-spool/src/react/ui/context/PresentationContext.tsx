import {
  createContext,
  useContext,
  useRef,
  useState,
  useCallback,
  type ReactNode,
  type RefObject,
} from "react";
import type { ThreadSpoolClassNames, ThreadSpoolComponents } from "../types";

interface Presentation {
  classNames: ThreadSpoolClassNames;
  components: ThreadSpoolComponents;
  rootRef: RefObject<HTMLElement | null>;
  rootElement: HTMLElement | null;
  setRoot: (element: HTMLElement | null) => void;
}

const PresentationContext = createContext<Presentation | null>(null);

export function PresentationProvider({
  children,
  classNames = {},
  components = {},
}: {
  children: ReactNode;
  classNames?: ThreadSpoolClassNames;
  components?: ThreadSpoolComponents;
}) {
  const rootRef = useRef<HTMLElement | null>(null);
  const [rootElement, setRootElement] = useState<HTMLElement | null>(null);
  const setRoot = useCallback((element: HTMLElement | null) => {
    rootRef.current = element;
    setRootElement(element);
  }, []);
  return (
    <PresentationContext.Provider value={{ classNames, components, rootRef, rootElement, setRoot }}>
      {children}
    </PresentationContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- Context and its presentation consumer are colocated.
export function usePresentation(): Presentation {
  const presentation = useContext(PresentationContext);
  const rootRef = useRef<HTMLElement | null>(null);
  const setRoot = useCallback((element: HTMLElement | null) => {
    rootRef.current = element;
  }, []);
  return presentation ?? { classNames: {}, components: {}, rootRef, rootElement: null, setRoot };
}

import type { HTMLAttributes, ReactNode, RefObject } from "react";
import { LineHit } from "./LineHit";

export type LineDraw = "stem" | "stem elbow" | "elbow";

interface Props extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  as: "li" | "div";
  /** Null when this row draws nothing. */
  draw: LineDraw | null;
  /** The owning list's action. */
  action?: RefObject<(() => void) | null>;
  children: ReactNode;
}

/** `data-thread-draw` is the whole contract that the stylesheet matches on. */
export function LineRow(props: Props) {
  const { as: Element, draw, action, children, ...attributes } = props;

  return (
    <Element data-thread-draw={draw ?? undefined} {...attributes}>
      {draw && <LineHit action={action} />}
      {children}
    </Element>
  );
}

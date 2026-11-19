import type { HTMLAttributes, ReactNode, RefObject } from "react";
import { LineHit } from "./LineHit";

/** The parts of a drawing a row owns. React decides: CSS cannot see this structure. */
export type LineDraw = "stem" | "stem elbow" | "elbow";

interface Props extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  as: "li" | "div";
  /** Null when this row draws nothing. */
  draw: LineDraw | null;
  /** The owning list's action. */
  action?: RefObject<(() => void) | null>;
  children: ReactNode;
}

/**
 * One row of a replies list: the element, its corridor, and the strokes it draws.
 * `data-thread-draw` is the whole contract the stylesheet matches on.
 */
export function LineRow(props: Props) {
  const { as: Element, draw, action, children, ...attributes } = props;

  return (
    <Element data-thread-draw={draw ?? undefined} {...attributes}>
      {draw && <LineHit action={action} />}
      {children}
    </Element>
  );
}

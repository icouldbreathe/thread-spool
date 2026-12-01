import { useState, type ReactNode } from "react";
import type { CommentView } from "@icouldbreathe/thread-spool";
import { ComponentFixture } from "../ComponentFixture";
import type { ConnectedFormArgs } from "./connectedFormArgs";

type Props = ConnectedFormArgs & {
  /** Names the button that reopens the form once it has closed. */
  name: string;
  children: (view: CommentView, close: () => void) => ReactNode;
};

/**
 * A form that closes itself, as a reply or edit form does, over the small fixture. A
 * button then opens it again, so the story shows the form's own cancel or completion.
 */
export function ConnectedForm({ name, children, ...fixture }: Props) {
  const [open, setOpen] = useState(true);
  return (
    <ComponentFixture {...fixture}>
      {(view) =>
        open ? (
          children(view, () => setOpen(false))
        ) : (
          <button type="button" onClick={() => setOpen(true)}>
            Open {name} form
          </button>
        )
      }
    </ComponentFixture>
  );
}

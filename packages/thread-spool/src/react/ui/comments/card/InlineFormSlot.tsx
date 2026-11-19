import { Fragment, useState, type ReactNode } from "react";
import Collapsible from "../../primitives/Collapsible";

/** One opened inline form: which form, and which opening of it. */
export type InlineFormSelection = { type: "reply" | "edit"; instanceId: number } | null;

type InlineFormInstance = NonNullable<InlineFormSelection>;

interface InlineFormSlotProps {
  selection: InlineFormInstance | null;
  children: (formInstance: InlineFormInstance) => ReactNode;
}

export function InlineFormSlot({ selection, children }: InlineFormSlotProps) {
  const [formInstance, setFormInstance] = useState(selection);
  if (selection !== null && selection !== formInstance) setFormInstance(selection);

  return (
    <Collapsible isOpen={selection !== null} unmountOnExit>
      {/* Retain the outgoing form for its exit, but give each new instance fresh state. */}
      {formInstance && <Fragment key={formInstance.instanceId}>{children(formInstance)}</Fragment>}
    </Collapsible>
  );
}

import { Fragment, useState, type ReactNode } from "react";
import type { ActiveInlineForm } from "../../discussion/DiscussionInteractionContext";
import Collapsible from "../../primitives/Collapsible";

type InlineFormInstance = NonNullable<ActiveInlineForm>;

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

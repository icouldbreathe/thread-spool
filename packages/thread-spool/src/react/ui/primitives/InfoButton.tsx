import styles from "./primitives.module.css";
import {
  FloatingPortal,
  useFloating,
  offset,
  autoUpdate,
  autoPlacement,
  useHover,
  useFocus,
  useClick,
  useRole,
  useDismiss,
  useInteractions,
  shift,
} from "@floating-ui/react";
import { HelpCircleIcon } from "@/react/ui/primitives/icons/IconHelp";
import { memo, useEffect, useState, type ReactNode } from "react";
import { usePresentation } from "../context/PresentationContext";

interface Props {
  children: ReactNode;
}

function InfoButton({ children }: Props) {
  const [open, setOpen] = useState(false);
  const { rootElement } = usePresentation();

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    middleware: [offset(6), autoPlacement(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });

  const hover = useHover(context, { move: false });
  const focus = useFocus(context);
  const click = useClick(context);
  const role = useRole(context, { role: "tooltip" });
  const dismiss = useDismiss(context);

  const { getReferenceProps, getFloatingProps } = useInteractions([
    hover,
    focus,
    click,
    role,
    dismiss,
  ]);

  useEffect(() => {
    if (!open) return;
    const trigger = refs.reference.current;
    if (!(trigger instanceof HTMLElement)) return;
    // A portal is outside the animation wrapper; dismiss it if its trigger closes.
    const observer = new MutationObserver(() => {
      if (trigger.closest('[inert], [aria-hidden="true"]')) setOpen(false);
    });
    let ancestor: HTMLElement | null = trigger;
    while (ancestor) {
      observer.observe(ancestor, { attributes: true, attributeFilter: ["inert", "aria-hidden"] });
      ancestor = ancestor.parentElement;
    }
    return () => observer.disconnect();
  }, [open, refs.reference]);

  return (
    <>
      <button
        {...getReferenceProps({
          ref: refs.setReference,
        })}
        className={styles.iconButton}
        data-open={open}
        type="button"
        aria-label="Information"
        role="button"
      >
        <IconHelpMemo
          aria-label="question mark"
          role="img"
          className={styles.icon}
        />
      </button>

      {open && rootElement && <FloatingPortal root={rootElement}>
          <div
            {...getFloatingProps({
              ref: refs.setFloating,
              style: floatingStyles,
            })}
            className={styles.tooltip}
          >
            {children}
          </div>
      </FloatingPortal>}
    </>
  );
}

export default memo(InfoButton);

const IconHelpMemo = memo(HelpCircleIcon);

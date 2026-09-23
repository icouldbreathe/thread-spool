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
import { HelpCircleIcon } from "@/react/ui/components/icons/IconHelp";
import { memo, useState, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

function InfoButton({ children }: Props) {
  const [open, setOpen] = useState(false);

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

  return (
    <>
      <button
        {...getReferenceProps({
          ref: refs.setReference,
        })}
        className={open ? "text-accent" : "text-foreground hover:text-accent"}
        aria-label="Information"
        role="button"
      >
        <IconHelpMemo
          aria-label="question mark"
          role="img"
          className="size-5"
        />
      </button>

      <FloatingPortal>
        {open && (
          <div
            {...getFloatingProps({
              ref: refs.setFloating,
              style: floatingStyles,
            })}
            className="z-50 inline-block w-max max-w-[min(90vw,24rem)] rounded-md border border-border bg-muted px-3 py-2 text-xs wrap-break-word whitespace-normal text-foreground shadow-lg sm:text-sm"
          >
            {children}
          </div>
        )}
      </FloatingPortal>
    </>
  );
}

export default memo(InfoButton);

const IconHelpMemo = memo(HelpCircleIcon);

import React, { ReactElement, ReactNode, useState } from "react";
import {
  autoUpdate,
  flip,
  FloatingPortal,
  offset,
  safePolygon,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
  useRole,
} from "@floating-ui/react";
import type { Placement } from "@floating-ui/react";

export function Popover(props: {
  content: ReactNode;
  children: ReactElement;
  placement?: Placement;
  trigger?: "click" | "hover";
}) {
  const [open, setOpen] = useState(false);
  const trigger = props.trigger ?? "click";

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement: props.placement ?? "bottom",
    middleware: [offset(8), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });

  const click = useClick(context, { enabled: trigger === "click" });
  const hover = useHover(context, {
    enabled: trigger === "hover",
    move: false,
    handleClose: safePolygon({ requireIntent: false }),
  });
  const focus = useFocus(context);
  const dismiss = useDismiss(context);
  const role = useRole(context, {
    role: trigger === "click" ? "dialog" : "tooltip",
  });

  const { getReferenceProps, getFloatingProps } = useInteractions([
    click,
    hover,
    focus,
    dismiss,
    role,
  ]);

  return (
    <>
      <span
        ref={refs.setReference}
        {...getReferenceProps()}
        style={{ display: "inline-flex" }}
      >
        {props.children}
      </span>
      {open && (
        <FloatingPortal>
          <div
            ref={refs.setFloating}
            style={{
              ...floatingStyles,
              zIndex: 1000,
              maxWidth: 320,
              padding: 8,
              color: "black",
              backgroundColor: "white",
              border: "1px solid black",
              borderRadius: 4,
            }}
            {...getFloatingProps()}
          >
            {props.content}
          </div>
        </FloatingPortal>
      )}
    </>
  );
}

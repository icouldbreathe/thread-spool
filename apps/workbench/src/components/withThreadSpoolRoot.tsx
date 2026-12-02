import type { CSSProperties } from "react";
import type { Decorator } from "@storybook/react-vite";
import { motionStyle, type PrivateStyle } from "@/react/ui/utils/motion";
import { globalPalette, paletteRoot } from "../discussion/palettes";

const frameStyle: PrivateStyle = {
  ...motionStyle,
  padding: "1.5rem",
  maxWidth: "40rem",
  margin: "0 auto",
};

/**
 * Component styles are scoped under the library's public root class. The root
 * also receives the private motion variables from Discussion.
 *
 * A palette chosen in the Palette toolbar is applied on the root itself, where the library
 * sets its tokens, and its host page colour is painted behind the frame. In the story view
 * the page is a fixed layer behind the root, so it fills the canvas whatever the layout
 * parameter adds around the frame; on a docs page, where stories share one document, only
 * the frame is painted.
 */
export const withThreadSpoolRoot: Decorator = (Story, context) => {
  const palette = globalPalette(context.globals);
  if (palette === "none") {
    return (
      <div className="thread-spool-root" style={frameStyle}>
        <Story />
      </div>
    );
  }
  const { properties, className, host } = paletteRoot(palette);
  const style: CSSProperties = { ...frameStyle, ...properties, background: host };
  return (
    <>
      {context.viewMode !== "docs" && (
        <div style={{ position: "fixed", inset: 0, zIndex: -1, background: host }} />
      )}
      <div className={`thread-spool-root ${className}`.trim()} style={style}>
        <Story />
      </div>
    </>
  );
};

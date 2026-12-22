import type { CSSProperties } from "react";
import type { Decorator } from "@storybook/react-vite";
import { globalPalette, paletteRoot } from "../discussion/palettes";

const frameStyle: CSSProperties = {
  padding: "1.5rem",
  maxWidth: "40rem",
  margin: "0 auto",
};

/**
 * Draws a component inside the library's root class, which scopes its styles and tokens. The
 * palette's page colour fills the canvas in the story view, but only the frame on a docs page.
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

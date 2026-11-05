import type { Decorator } from "@storybook/react-vite";
import { layoutStyle } from "../../../../packages/thread-spool/src/react/ui/utils/layout";
import {
  motionStyle,
  type PrivateStyle,
} from "../../../../packages/thread-spool/src/react/ui/utils/motion";

const frameStyle: PrivateStyle = {
  ...layoutStyle,
  ...motionStyle,
  padding: "1.5rem",
  maxWidth: "40rem",
  margin: "0 auto",
};

/**
 * Component styles are scoped under the library's public root class. The root
 * also receives the private layout and motion variables from DiscussionView.
 */
export const withThreadSpoolRoot: Decorator = (Story) => (
  <div className="thread-spool-root" style={frameStyle}>
    <Story />
  </div>
);

import type { ComponentType } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import IconArrowLeft from "@/react/ui/primitives/icons/IconArrowLeft";
import IconArrowRight from "@/react/ui/primitives/icons/IconArrowRight";
import IconHelp from "@/react/ui/primitives/icons/IconHelp";
import type { IconProps } from "@/react/ui/primitives/icons/IconProps";
import IconPerson from "@/react/ui/primitives/icons/IconPerson";
import IconSmile from "@/react/ui/primitives/icons/IconSmile";
import IconSort from "@/react/ui/primitives/icons/IconSort";
import IconVerified from "@/react/ui/primitives/icons/IconVerified";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

const secondary = "var(--thread-spool-secondary)";
const onTile = "color-mix(in srgb, var(--thread-spool-accent) 78%, var(--thread-spool-foreground))";

/** Each icon at the size and colour of the place the library draws it. */
const icons: { name: string; Icon: ComponentType<IconProps>; size: number; color: string }[] = [
  { name: "IconArrowLeft", Icon: IconArrowLeft, size: 14, color: secondary },
  { name: "IconArrowRight", Icon: IconArrowRight, size: 14, color: secondary },
  {
    name: "IconHelp",
    Icon: IconHelp,
    size: 18,
    color: `color-mix(in srgb, ${secondary} 68%, var(--thread-spool-background))`,
  },
  { name: "IconPerson", Icon: IconPerson, size: 32, color: onTile },
  { name: "IconSmile", Icon: IconSmile, size: 32, color: onTile },
  { name: "IconSort", Icon: IconSort, size: 16, color: secondary },
  {
    name: "IconVerified",
    Icon: IconVerified,
    size: 10,
    color: `color-mix(in srgb, ${secondary} 75%, var(--thread-spool-background))`,
  },
];

const meta = {
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
  render: () => (
    <ul style={{ display: "grid", gap: "0.75rem", margin: 0, padding: 0, listStyle: "none" }}>
      {icons.map(({ name, Icon, size, color }) => (
        <li key={name} style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <span style={{ display: "grid", placeItems: "center", inlineSize: 32, color }}>
            <Icon aria-hidden="true" size={size} />
          </span>
          <code>{name}</code>
          <span style={{ color: secondary }}>{size}px</span>
        </li>
      ))}
    </ul>
  ),
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Gallery: Story = {};

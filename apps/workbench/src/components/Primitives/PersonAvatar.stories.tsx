import type { ComponentProps } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { PersonAvatar } from "@/react/ui/primitives/PersonAvatar";
import { fixtureAvatar } from "../../fixture/data";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

/** An avatar fills the box its owner gives it, so the story gives it one as large as `size`. */
function AvatarBox(props: ComponentProps<typeof PersonAvatar>) {
  return (
    <div style={{ inlineSize: props.size, blockSize: props.size }}>
      <PersonAvatar {...props} />
    </div>
  );
}

const meta = {
  component: PersonAvatar,
  tags: ["autodocs"],
  args: { name: "Alice Marlowe", size: 32 },
  argTypes: {
    name: { control: "text" },
    src: { control: "text" },
    defaultSrc: { control: "text" },
    size: { control: { type: "number", min: 8, step: 4 } },
    className: { control: "text" },
    loading: { control: "radio", options: [undefined, "lazy"] },
  },
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
  render: (args) => <AvatarBox {...args} />,
} satisfies Meta<typeof PersonAvatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Picture: Story = {
  args: { src: fixtureAvatar },
};

/** A picture that cannot load gives way to the initial. */
export const FailedPicture: Story = {
  name: "Failed picture",
  args: { src: "data:image/png;base64," },
};

/** One name for each shade a signed-in avatar can take, then a guest. */
export const Shades: Story = {
  render: (args) => {
    const names = [
      "Priya Raman",
      "Ada Lovelace",
      "Lena Fischer",
      "Jonas Wirth",
      "Morgan deVries",
      "Zoe Martin",
    ];
    return (
      <div style={{ display: "grid", gap: "1rem" }}>
        {names.map((name) => (
          <div key={name} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <AvatarBox {...args} name={name} />
            {name}
          </div>
        ))}
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <AvatarBox {...args} name={undefined} />
          Guest
        </div>
      </div>
    );
  },
};

// Example drawings from DiceBear (dicebear.com), unlike anything the library draws.
const guestPicture = "https://api.dicebear.com/9.x/lorelei/svg?seed=Guest&backgroundColor=d1d4f9";
const memberDefault = "https://api.dicebear.com/9.x/shapes/svg?seed=member";

/** A guest's own picture, which only the host can supply. */
export const GuestPicture: Story = {
  name: "Guest picture",
  args: { name: undefined, src: guestPicture },
};

/** The host's default stands in for a picture that is missing or fails. */
export const HostDefaultPicture: Story = {
  name: "Host default picture",
  args: { src: "data:image/png;base64,", defaultSrc: memberDefault },
};

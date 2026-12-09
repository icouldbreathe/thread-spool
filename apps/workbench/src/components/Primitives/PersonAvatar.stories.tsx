import preview from "#.storybook/preview";
import type { ComponentProps } from "react";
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

const meta = preview.meta({
  component: PersonAvatar,
  tags: ["autodocs"],
  args: { name: "Alice Marlowe", accountId: "alice", size: 32 },
  argTypes: {
    name: { control: "text" },
    accountId: { control: "text" },
    src: { control: "text" },
    defaultSrc: { control: "text" },
    size: { control: { type: "number", min: 8, step: 4 } },
    className: { control: "text" },
    loading: { control: "radio", options: [undefined, "lazy"] },
  },
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
  render: (args) => <AvatarBox {...args} />,
});

export const Default = meta.story();

export const Picture = meta.story({
  args: { src: fixtureAvatar },
});

/** A picture that cannot load gives way to the initial. */
export const FailedPicture = meta.story({
  name: "Failed picture",
  args: { src: "data:image/png;base64," },
});

/** One account for each shade a signed-in avatar can take, then a guest. */
export const Shades = meta.story({
  render: (args) => {
    // The account id picks the shade, not the name.
    const accounts = [
      ["f", "Priya Raman"],
      ["a", "Ada Lovelace"],
      ["b", "Lena Fischer"],
      ["c", "Jonas Wirth"],
      ["d", "Morgan deVries"],
      ["e", "Zoe Martin"],
    ] as const;
    return (
      <div style={{ display: "grid", gap: "1rem" }}>
        {accounts.map(([accountId, name]) => (
          <div key={accountId} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <AvatarBox {...args} accountId={accountId} name={name} />
            {name}
          </div>
        ))}
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <AvatarBox {...args} accountId={undefined} name={undefined} />
          Guest
        </div>
      </div>
    );
  },
});

// Example drawings from DiceBear (dicebear.com), unlike anything the library draws.
const guestPicture = "https://api.dicebear.com/9.x/lorelei/svg?seed=Guest&backgroundColor=d1d4f9";
const memberDefault = "https://api.dicebear.com/9.x/shapes/svg?seed=member";

/** A guest's own picture, which only the host can supply. */
export const GuestPicture = meta.story({
  name: "Guest picture",
  args: { name: undefined, src: guestPicture },
});

/** The host's default stands in for a picture that is missing or fails. */
export const HostDefaultPicture = meta.story({
  name: "Host default picture",
  args: { src: "data:image/png;base64,", defaultSrc: memberDefault },
});

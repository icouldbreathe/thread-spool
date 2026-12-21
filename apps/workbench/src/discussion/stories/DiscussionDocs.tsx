import { Controls, Description, Primary, Title } from "@storybook/addon-docs/blocks";

/**
 * The playground, then every setting. Without an `of`, each block reads the CSF file the page is
 * attached to, and Controls the primary story, the first export.
 */
export function DiscussionDocs() {
  return (
    <>
      <Title />
      <Description />
      <Primary />
      <Controls />
    </>
  );
}

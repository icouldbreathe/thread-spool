# Storybook workbench

This private app is a Storybook for library development. It runs the library from source
against an in-memory backend. To test the built package, use [the
consumer](../consumer/README.md).

## How it works

- [.storybook/](.storybook/) has the Storybook configuration.
- [src/components/](src/components/) has stories for components that take only props.
  Each folder is a sidebar group.
- [src/connected/](src/connected/) has stories for components that load data.
- [src/discussion/](src/discussion/) has the full discussion, its controls and its
  stories.
- [src/fixture/](src/fixture/) has the sample data, viewers, delays and failures, on top
  of the [mock adapter](../../packages/mock-adapter/README.md).
- [tests/](tests/) has fixture tests, and browser checks of the built Storybook.

Most controls change the running discussion and keep its data. The data setup controls
rebuild the data and discard anything that you posted. So does **Reset data**.

## How to use

From the repository root, run `pnpm dev`, then open
[127.0.0.1:5173](http://127.0.0.1:5173).

The **Fixture** panel makes requests fail or holds them, and the **Actions** panel logs
them.

To add a story, create a `*.stories.tsx` file in one of the story folders:

- Create the meta with `preview` from `#.storybook/preview`, and each story with
  `meta.story`.
- If the component renders outside a discussion, add the [root
  decorator](src/components/withThreadSpoolRoot.tsx). Without it, the component has no
  styles.

Every story is also a test. It must render, and its play function must pass. For the
commands, see the [development
guide](../../DEVELOPMENT.md#verification-during-development).

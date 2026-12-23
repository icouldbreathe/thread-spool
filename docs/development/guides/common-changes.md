---
title: Common library changes
type: guide
---

# Common library changes

Use this guide for changes that touch several places. Paths are relative to
`packages/thread-spool/`, unless they start with `apps/`, `packages/` or `examples/`.

Before you start, check the [decisions](../decisions/README.md) for the area. A change
that breaks an approved decision needs a new decision first.

## Add a config option

1. Declare the option in
   [src/core/config.ts](../../../packages/thread-spool/src/core/config.ts). In the
   comment, describe the option and state its default.
2. Add the default to
   [src/core/defaults.ts](../../../packages/thread-spool/src/core/defaults.ts). Until
   you add it, type checking fails.
3. If some values are invalid, reject them in
   [ThreadSpoolConfigContext.tsx](../../../packages/thread-spool/src/react/client/context/ThreadSpoolConfigContext.tsx).
   Throw an error. Do not correct the value. Add the invalid values to
   `test/rules/provider-config.test.tsx`.
4. If the option has a new public type, export it from `src/core/types/index.ts` and
   `src/index.ts`.
5. Read the option with `useThreadSpoolConfig()` in the component or hook that needs it.
   Pass it to form views as a prop.
6. Add a playground control. Put the key and a value in
   [settings.ts](../../../apps/workbench/src/discussion/settings.ts). Until you do, type
   checking fails. Then describe the control in
   [shared.tsx](../../../apps/workbench/src/discussion/stories/shared.tsx).
7. Add the option to the [user
   reference](../../../apps/site/src/content/docs/reference/configuration.md).

To check your work, run these commands:

```bash
pnpm test:unit test/rules/provider-config.test.tsx
pnpm check
pnpm check:workbench
```

## Add a comment field

1. Add the field to its schema in
   [src/core/models/](../../../packages/thread-spool/src/core/models/). The TypeScript
   type follows from the schema.
2. If the field has a new public type, export it from `src/core/types/index.ts` and
   `src/index.ts`.
3. Add valid and invalid values to `test/rules/schemas.test.ts`.
4. Show the field. Most fields belong in
   [CommentHeader.tsx](../../../packages/thread-spool/src/react/ui/comments/card/CommentHeader.tsx)
   or
   [CommentFooter.tsx](../../../packages/thread-spool/src/react/ui/comments/card/CommentFooter.tsx).
5. Add the field to sample comments in [the workbench
   datasets](../../../apps/workbench/src/fixture/datasets/). Then add a story that shows
   the field.
6. In the [comment model](../reference/comment-model.md) and the [adapter
   guide](../../../apps/site/src/content/docs/guides/writing-an-adapter.md), describe
   who supplies the field. State whether readers can trust it.

The cache shares comment data between viewers, so a field must not depend on who is
looking. Put permissions in `Viewer` instead.

## Change the adapter contract

1. Change the types in
   [src/core/adapter.ts](../../../packages/thread-spool/src/core/adapter.ts).
2. If a result changes, update its schema and
   [validateAdapter.ts](../../../packages/thread-spool/src/core/validateAdapter.ts).
3. For a read, update
   [queries.ts](../../../packages/thread-spool/src/react/client/queries.ts). For a
   write, update the mutation hooks. If a new read parameter changes the result, add it
   to the query key.
4. Update every adapter in the repository. These files have one:
   - `packages/mock-adapter/src/adapter.ts`
   - `apps/consumer/src/adapter.ts`
   - `examples/supabase/src/adapter.ts`
   - `test/helpers/lifecycle.ts`, which many library tests use
5. Update the public type checks in `apps/consumer/tests/contract.tsx` and
   `apps/consumer/tests/node-next.mts`.
6. Update the [adapter
   guide](../../../apps/site/src/content/docs/guides/writing-an-adapter.md), which hosts
   copy from.

To find an adapter that you missed, check every project's types:

```bash
pnpm typecheck
```

## Change an example palette

The user documentation publishes the example palettes. Other projects copy their values, and
no check compares the copies.

1. Change the palette in
   [palettes.md](../../../apps/site/src/content/docs/styling/palettes.md). The contrast
   check reads it from this page.
2. Copy the values to each place that shows the palette:
   - the landing page demo: `palettes.css` and the swatches in `Demo.tsx`, in
     `apps/site/src/components/demo/`
   - the landing page's feature strip: `apps/site/src/components/peek/peek.css`
   - the workbench: `palettes.ts`, and the page colour in `backgrounds.ts`, in
     `apps/workbench/src/discussion/`
   - the Supabase example: `examples/supabase/src/shell/palettes.css`
3. If you add, rename or remove a palette, also change the lists in `Demo.tsx`, `Peek.tsx`
   and the example's `ThemeControls.tsx`. Then change its story in the workbench's
   `PaletteEntries.stories.tsx`. Until you do, type checking fails.

The feature strip and the example show only some of the palettes.

To check the contrast, run these commands:

```bash
pnpm check:consumer
pnpm --filter @thread-spool/consumer test:browser contrast
```

## Change a component

1. Run `pnpm dev` and find the component in Storybook. The groups in the sidebar follow
   the folders in `src/react/ui/`.
2. Change the component. Get data from a client hook. Do not call the adapter or React
   Query.
3. Add or change a story for each state that you touched. If the component takes only
   props, put the story in `apps/workbench/src/components/`. If it loads data, use
   `apps/workbench/src/connected/`.
4. Add a test for behavior, such as what a button does or where focus goes. The
   [reference pages](../reference/) name the tests for each subject.
5. If you changed the structure of a comment card, make the same change in
   [CardSkeleton.tsx](../../../packages/thread-spool/src/react/ui/comments/card/CardSkeleton.tsx).
   It copies the card's elements by hand.

For CSS, continue with the [styling guide](styling-guide.md). For focus, dismissal and
unfinished input, read the [form
rules](../reference/rendering.md#form-feedback-and-submission) first.

---
title: Styling and customization
type: reference
---

# Styling and customization

This reference describes the complete stylesheet and supported presentation customization.
Use the [styling guide](../guides/styling-guide.md) to author internal CSS and
[rendering](rendering.md#portals-ids-and-accessibility) for portal/ID lifecycle.
[ADR-0007](../decisions/0007-styling-and-customization.md) records the choices.

## Key source modules

- [Stylesheet entry](../../../packages/thread-spool/src/react/ui/styles.css), [layers](../../../packages/thread-spool/src/react/ui/styles/layers.css), [theme](../../../packages/thread-spool/src/react/ui/styles/theme.css) and [baseline](../../../packages/thread-spool/src/react/ui/styles/base.css): scoping, defaults and precedence.
- [Presentation types](../../../packages/thread-spool/src/react/ui/types.ts), [context](../../../packages/thread-spool/src/react/ui/context/PresentationContext.tsx) and [exports](../../../packages/thread-spool/src/index.ts): customization API.
- [Discussion root](../../../packages/thread-spool/src/react/ui/discussion/DiscussionView.tsx), [card](../../../packages/thread-spool/src/react/ui/comments/card/CommentCard.tsx), [reply list](../../../packages/thread-spool/src/react/ui/comments/thread/CommentReplies.tsx), [main form input](../../../packages/thread-spool/src/react/ui/forms/CommentFormInput.tsx), [reply form](../../../packages/thread-spool/src/react/ui/forms/CommentInlineReplyForm.tsx) and [edit form](../../../packages/thread-spool/src/react/ui/forms/CommentEditForm.tsx): hook and class forwarding.
- [Default avatar](../../../packages/thread-spool/src/react/ui/comments/card/DefaultAvatar.tsx), [content](../../../packages/thread-spool/src/react/ui/comments/card/DefaultCommentContent.tsx), [main form](../../../packages/thread-spool/src/react/ui/forms/CommentForm.tsx) and [sign-in prompt](../../../packages/thread-spool/src/react/ui/forms/DefaultSignInPrompt.tsx): replacement ownership.
- [Prose CSS](../../../packages/thread-spool/src/react/ui/comments/card/prose.module.css), [discussion CSS](../../../packages/thread-spool/src/react/ui/discussion/discussion.module.css), [primitives CSS](../../../packages/thread-spool/src/react/ui/primitives/primitives.module.css), [loading CSS](../../../packages/thread-spool/src/react/ui/comments/comments.module.css), [control motion](../../../packages/thread-spool/src/react/ui/styles/motion.css), [motion utilities](../../../packages/thread-spool/src/react/ui/utils/motion.ts) and [navigation](../../../packages/thread-spool/src/react/ui/navigation/CommentNav.tsx): layout/motion.
- [Styling contract checks](../../../packages/thread-spool/test/styling-contract.test.tsx): class forwarding and replacement-component props in both provider modes.
- [Browser checks](../../../apps/workbench/tests/browser/discussion.spec.ts): root theme variables, responsive layout and reduced motion using built exports.

## Stylesheet and cascade

Import `@icouldbreathe/thread-spool/style.css` once in the host. It contains
all default layout, component states, rendered-content typography and motion.
Consumers need no Tailwind, host reset or CSS Modules tooling. Generated module
names and private `--_thread-spool-*` variables are not supported host APIs.

Styles are scoped to `.thread-spool-root`, including each instance's overlays.
Cascade layers are ordered `thread-spool.theme`, `thread-spool.base`,
`thread-spool.components`. Theme supplies defaults, base supplies scoped sizing,
control inheritance and intentional element resets, and components supplies
component/prose/feedback/motion rules. There is no global reset or blanket
`all: unset`. Shared layer declarations make module evaluation order irrelevant
to layer precedence.

Normal unlayered host CSS overrides layered package declarations without
`!important`, regardless of stylesheet load order. Hosts using layers place
their override layer after the package layers. Class string order does not
determine cascade precedence.

## Theme and customization

The six public theme inputs are root-local:

```css
--thread-spool-background
--thread-spool-foreground
--thread-spool-muted
--thread-spool-border
--thread-spool-accent
--thread-spool-error
```

These are theme inputs, not the entire internal design vocabulary. Private
`--_thread-spool-*` variables express semantic roles such as secondary text,
subtle surfaces, focus rings, disabled controls, and thread lines, as well as
shared spacing, type, radius, and motion values. Derived colors and variables are declared on the root so they resolve
separately for each instance. Internal variables and selectors are not
supported host customization APIs.

Stable hooks are `.thread-spool-root`, `.thread-spool-comment`,
`.thread-spool-form`, `.thread-spool-reply`, and `.thread-spool-prose` hooks.
Targeted customization types are:

```ts
type ThreadSpoolClassNames = {
  root?: string;
  comment?: string;
  form?: string;
  reply?: string;
};

type ThreadSpoolComponents = {
  Avatar?: React.ComponentType<AvatarProps>;
  CommentContent?: React.ComponentType<CommentContentProps>;
  SignInPrompt?: React.ComponentType<SignInPromptProps>;
};
```

`classNames` and `components` are props on `ThreadSpool`, available in both its
self-contained and surrounding-provider modes. Their types and
context belong to the presentation layer; they do not extend the React-free
`ThreadSpoolConfig` or client provider. Custom classes supplement package classes.
Overrides receive the relevant data/callback and package class name.

`classNames.form` targets each actual create/edit/reply `<form>`, not a wrapper
or sign-in block; `classNames.reply` targets each reply `<li>`. `Avatar` replaces
the full comment-author avatar branch for guest and authenticated authors,
excluding the signed-in form viewer image, whose data has no comment-author
identity. `CommentContent` owns the body element with the composed prose class;
`SignInPrompt` owns the complete sign-in block. Replacements must forward their
provided class string and preserve relevant callbacks and semantics.

## Overlays and layout

Each instance derives its private theme variables at the root, so differently
themed discussions and their tooltips remain independent. Portal styling uses
the same scope without duplicating theme variables on the body or clipping
overlays inside package-owned animation wrappers. See
[rendering](rendering.md#portals-ids-and-accessibility) for attachment/dismissal.

CSS handles static layout, visual states and container-responsive adaptation.
Inline values carry runtime positioning, measured values and shared behavior
parameters. Avatar/indentation/thread-line geometry shares private values with
JavaScript through [layout utilities](../../../packages/thread-spool/src/react/ui/utils/layout.ts).
Long names and URLs wrap, code blocks scroll locally, and narrow containers do
not depend on a viewport breakpoint or hiding overflow to conceal defects.

Whole-discussion visibility belongs to the host. Reply toggles and form/status
transitions remain library-owned; SlideExpand supplies visual/accessibility and
caller-selected unmounting behavior without an Activity boundary.

## Reduced motion

Reduced motion suppresses collapse/color transitions and skeleton pulse,
shows a static text spinner, and makes pagination scrolling instant. Focus,
cleanup, message dwell and mount/unmount lifecycle paths remain active; see
[rendering lifecycle](rendering.md#portals-ids-and-accessibility).

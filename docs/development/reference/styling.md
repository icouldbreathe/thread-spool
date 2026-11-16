---
title: Styling and customization
type: reference
---

# Styling and customization

This reference describes the complete stylesheet and supported presentation customization.
Use the [styling guide](../guides/styling-guide.md) to author internal CSS and
[rendering](rendering.md#ids-and-accessibility) for ID lifecycle.
[ADR-0007](../decisions/0007-styling-and-customization.md) records the choices.

## Key source modules

- [Stylesheet entry](../../../packages/thread-spool/src/react/ui/styles.css), [layers](../../../packages/thread-spool/src/react/ui/styles/layers.css), [theme](../../../packages/thread-spool/src/react/ui/styles/theme.css) and [baseline](../../../packages/thread-spool/src/react/ui/styles/base.css): scoping, defaults and precedence.
- [Presentation types](../../../packages/thread-spool/src/react/ui/types.ts), [context](../../../packages/thread-spool/src/react/ui/context/PresentationContext.tsx) and [exports](../../../packages/thread-spool/src/index.ts): customization API.
- [Discussion assembly](../../../packages/thread-spool/src/react/ui/discussion/Discussion.tsx), [card](../../../packages/thread-spool/src/react/ui/comments/card/CommentCard.tsx), [reply list](../../../packages/thread-spool/src/react/ui/comments/thread/Replies.tsx), [main form](../../../packages/thread-spool/src/react/ui/forms/CommentForm.tsx), [reply form](../../../packages/thread-spool/src/react/ui/forms/ReplyForm.tsx) and [edit form](../../../packages/thread-spool/src/react/ui/forms/EditForm.tsx): hook and class forwarding.
- [Default avatar](../../../packages/thread-spool/src/react/ui/comments/card/DefaultAvatar.tsx), [content](../../../packages/thread-spool/src/react/ui/comments/card/DefaultCommentContent.tsx), [auth controls](../../../packages/thread-spool/src/react/ui/session/SessionControls.tsx) and [sign-in prompt](../../../packages/thread-spool/src/react/ui/session/DefaultSignInPrompt.tsx): replacement ownership.
- [Theme](../../../packages/thread-spool/src/react/ui/styles/theme.css), [card CSS](../../../packages/thread-spool/src/react/ui/comments/card/card.module.css) and [thread CSS](../../../packages/thread-spool/src/react/ui/comments/thread/thread.module.css): shared grid tracks, avatar slots and CSS-drawn lines.
- [Prose CSS](../../../packages/thread-spool/src/react/ui/comments/card/prose.module.css), [root CSS](../../../packages/thread-spool/src/react/ui/discussion/Discussion.module.css), [session CSS](../../../packages/thread-spool/src/react/ui/session/session.module.css), [primitives CSS](../../../packages/thread-spool/src/react/ui/primitives/primitives.module.css), [loading CSS](../../../packages/thread-spool/src/react/ui/comments/comments.module.css), [control motion](../../../packages/thread-spool/src/react/ui/styles/motion.css), [motion utilities](../../../packages/thread-spool/src/react/ui/utils/motion.ts) and [navigation](../../../packages/thread-spool/src/react/ui/navigation/FeedNavigation.tsx): layout/motion.
- [Styling contract checks](../../../packages/thread-spool/test/styling-contract.test.tsx): class forwarding and replacement-component props in both provider modes.
- [Browser checks](../../../apps/consumer/tests/browser/discussion.spec.ts): root theme variables, responsive layout and reduced motion using built exports.

## Stylesheet and cascade

Import `@icouldbreathe/thread-spool/style.css` once in the host. It contains
all default layout, component states, rendered-content typography and motion.
Consumers need no Tailwind, host reset or CSS Modules tooling. Generated module
names and private `--_thread-spool-*` variables are not supported host APIs.

Styles are scoped to `.thread-spool-root`.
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
excluding the signed-in viewer image in auth controls, whose data has no comment-author
identity. `CommentContent` owns the body element with the composed prose class;
`SignInPrompt` owns the complete sign-in block. Replacements must forward their
provided class string and preserve relevant callbacks and semantics.

## Layout

Each instance derives its private theme variables at the root, so differently
themed discussions remain independent. The thread layout is a nested grid; the UI
has no package-owned overlay.

CSS handles static layout, visual states and container-responsive adaptation.
Static avatar, indentation, row and line geometry lives in the root
[theme](../../../packages/thread-spool/src/react/ui/styles/theme.css); there are
no inline geometry variables shared with JavaScript. Long names and URLs wrap,
code blocks scroll locally, and narrow containers do not depend on a viewport
breakpoint or hiding overflow to conceal defects.

### Thread grid

Every thread item owns the same four column tracks, defined once on the root and
consumed by the item, its card and its replies list:

```
[avatar half] [branch run] [avatar gap] [content]
```

The stem sits on the line between the two avatar halves, so it is the avatar's
centre by construction. The branch runs across the second track and ends one
gap before the content line. The card subgrids those tracks: the avatar slot
spans the first two tracks, and the identity and body start on the content line.
The replies list subgrids the same tracks, so controls and reply cards begin on
the same content line. See [thread CSS](../../../packages/thread-spool/src/react/ui/comments/thread/thread.module.css)
and [card CSS](../../../packages/thread-spool/src/react/ui/comments/card/card.module.css).

Rows are ordinary grid rows with no margins between the card and its list or
between consecutive endpoints, so row heights come from content rather than
spacing constants.

Whole-discussion visibility belongs to the host. Reply toggles and form/status
transitions remain library-owned; Collapsible supplies visual/accessibility and
caller-selected unmounting behavior without an Activity boundary.

## Reduced motion

Reduced motion suppresses collapse/color transitions and skeleton pulse,
shows a static text spinner, and makes pagination scrolling instant. Focus,
cleanup, message dwell and mount/unmount lifecycle paths remain active; see
[rendering lifecycle](rendering.md#ids-and-accessibility).

---
title: Theme tokens, default colour schemes and avatar shades
type: decision
id: ADR-0023
status: approved
date: "2026-12-07"
supersedes:
  - ADR-0020
superseded_by: null
---

# Decision 0023: Theme tokens, default colour schemes and avatar shades

## Status and scope

Approved on 2026-12-07. Carries forward
[ADR-0020](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0020-theme-tokens-colour-schemes-and-author-avatars.md) and changes
what picks the shade of the library's avatar. Private folder organization,
generated class names and CSS processing tools are outside this decision.

## Context

Hosts need discussions that fit their own pages without depending on the library's
internals. Replacing the avatar component reached comments but not the composer,
and a host that only wanted another picture also had to handle missing and failed
ones. Guests could not carry a picture, and their names are unverified.

ADR-0020 picked the shade of the library's avatar by display name. Namesakes
therefore had identical avatars, and renaming an account could change its shade.

## Decision

### Theme inputs

The public theme inputs are root-local and prefixed `--thread-spool-`:

- palette: `background`, `foreground`, `accent` and `error`;
- calculated from the palette, and overridable: `muted`, `border` and
  `secondary` (grey text);
- strength of the calculated quiet colours: `contrast`;
- thread lines: `thread-line`, `thread-line-active`, `thread-line-width` and
  `thread-line-radius`;
- shape and size: `avatar-radius` and `content-width`.

Private semantic and design variables derive from them at each root. A value a
host sets is used as given.

### Light and dark

- The default palette has a light and a dark side with neutral background and text
  colours, chosen by `color-scheme` on the root or an ancestor. A browser without
  `light-dark()` shows the light one.
- A host with its own colours sets the palette inputs, and declares
  `color-scheme: dark` for a dark palette.
- The library ships no other themes or theme stylesheets. Hosts may copy the
  example palettes, which are documentation and development fixtures, not public
  surface.
- Calculated colours need only be serviceable for an arbitrary palette. The host
  overrides what looks wrong; the library adds no rules for particular palettes.

### Contrast

- The default palette, light and dark, reaches at least 4.5:1 for text, grey text,
  accent and error on the page, form and muted surfaces, and for button labels.
  Placeholder and disabled text are exempt.
- Form edges are soft by design. Under `prefers-contrast: more` the default
  palette's form edges reach at least 3:1, and no text loses contrast compared
  with the standard setting.
- Contrast in a host's own palette is the host's responsibility.
- Automated browser checks against the built stylesheet enforce these targets.

### Stylesheet, hooks and presentation

- Presentation owns default layout, component states and content typography, in
  one complete static stylesheet exported as `./style.css`. Consumers need no
  Tailwind, CSS Modules tooling or host reset.
- Styles, overlays and portals stay within their discussion root's theme scope,
  without body-level theme duplication.
- Cascade layers are ordered `thread-spool.theme`, `thread-spool.base`,
  `thread-spool.components`, and every module imports that shared order. Low
  specificity and a scoped baseline let unlayered host CSS override without
  `!important`; layered hosts place their layer after these. Class string order
  grants no precedence.
- The stable class hooks are `thread-spool-root`, `thread-spool-comment`,
  `thread-spool-avatar`, `thread-spool-form`, `thread-spool-reply` and
  `thread-spool-prose`. Other selectors and internal variables are unsupported.
- Hosts may add root, comment, form and reply classes, and replace
  `CommentContent` and `SignInPrompt`, in both provider modes. These types and
  their context belong to presentation. A replacement receives the complete
  composed class string, with callbacks and data preserved.
- Internal styles use CSS Modules, and component states and motion stay with their
  owner. CSS owns static and responsive layout. Runtime positioning may use inline
  values, but geometry has no JavaScript source of truth.
- Accessibility, responsive layouts and reduced-motion support are preserved.

### Thread lines

- CSS draws them: each row states through a private attribute which parts it owns,
  and borders on pseudo-elements draw exactly those, from root theme geometry
  alone.
- The corridor over the gutter, the single action per list and those attributes
  are not hooks.
- There is no feed-wide drawing surface, SVG overlay or measured line geometry
  shared with JavaScript.

### Avatars

- Pictures are data the host supplies: `author.avatarUrl` on authenticated and
  guest authors, and `session.viewer.avatarUrl` in the composer. Keeping the two
  consistent is the host's responsibility. Guests cannot submit a picture.
- A host may set one default picture per kind of person, as
  `defaultAuthenticatedAvatarUrl` and `defaultGuestAvatarUrl`.
- An avatar is the person's own picture, otherwise that default, otherwise the
  library's. A picture that fails to load counts as missing.
- The library's avatar is an authenticated person's initial, in an accent-derived
  shade picked by account `id`, or one silhouette shared by all guests.
- The composer takes the viewer's `id` from the viewer policy, so it asks the host
  for nothing new. Until the policy is known, it uses the accent itself.
- The composer shows no avatar for a guest.
- The library does not identify guests. Telling them apart, and protecting
  whatever identifies them, is the host's responsibility.
- Hosts cannot replace the avatar with a component or function: `Avatar` and
  `AvatarProps` leave the public API.

## Alternatives and consequences

Preset themes would look finished on matching pages, at the cost of colours,
checks and upkeep for few hosts. Calculating every quiet colour well keeps inputs
few but formulas hard to predict, while exposing every internal colour would turn
the internal design into a compatibility surface. A dark or `light dark` scheme
on a light page gets the dark palette, and one palette value applies to both
schemes, so background and foreground are set together. A measured overlay for
thread lines would pay for each change, not render on the server and escape host
CSS. Every public input widens what hosts may depend on.

An avatar component would allow a host's own markup, such as a presence mark or a
framework's image component, but leaves fallbacks to each host; adding one later
breaks nobody, while removing one grows harder. A URL function could give each
person a different stand-in for a failed link, but otherwise repeats what data
does. Telling guests apart in the library would suggest a verified identity. A
shade picked by name needs no account `id`, but cannot differ between namesakes.

Without a component, hosts cannot put markup inside an avatar. A default picture
replaces initials and shades. Distinct guest pictures can read as distinct
people. Accounts share shades, so a shade only hints that two authors differ. The
composer's avatar can change shade once the policy arrives. Without a guest
avatar, the composer's session text starts where a viewer's avatar would.

## Evidence and related decisions

- [Styling reference](../reference/styling.md),
  [styling guide](../guides/styling-guide.md) and
  [integration reference](../reference/integration.md)
- [Theme CSS](../../../packages/thread-spool/src/react/ui/styles/theme.css) and
  [thread CSS](../../../packages/thread-spool/src/react/ui/comments/thread/thread.module.css)
- [Comment model](../../../packages/thread-spool/src/core/models/comment.ts) and
  [session viewer](../../../packages/thread-spool/src/core/session.ts)
- [CSS thread lines](https://github.com/icouldbreathe/thread-spool/issues/46)
- [Content and sanitization authority](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0021-comment-domain-content-and-author-accounts.md):
  guests still have no authenticated identity
- [Package delivery](https://github.com/icouldbreathe/thread-spool/blob/d86c607f76022928f9616b1b5bc756b9645770e9/docs/development/decisions/0008-package-delivery.md)
- [ADR-0016](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0016-css-thread-lines-and-presentation-surface.md): earlier thread
  line reasoning
- Superseded: [ADR-0020](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0020-theme-tokens-colour-schemes-and-author-avatars.md)

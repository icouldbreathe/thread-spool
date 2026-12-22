---
title: Write code comments
type: guide
---

# Write code comments

Use this guide when you add, change or review a comment in the code.

## Add something the code does not say

Write a comment only if it tells the reader something that the name, the type and the
code do not. If you can delete it and lose nothing, delete it.

```ts
// Do not write this. The name says it.
/** Whether the viewer is signed in. */
signedIn: boolean;

// Write this. The name does not say which coordinates.
/** Branch centre line in viewport coordinates. */
function branchY(row: LineRow, lineHalf: number) {
```

Do not open a file, component or rule with a description of what it looks like or where it
sits. Its name, its markup and the page show that.

```css
/* Do not write this. */
/* The landing page's footer: a quiet row of the main links, with a line about the project. */

/* Write this. The styles alone do not give the reason. */
/* Starlight keeps its styles in a layer, so these win without raising specificity. */
```

## Decide whether to keep a comment

Ask what goes wrong if you delete the comment. The answer gives its category:

| Category | If you delete it | Keep it when |
| --- | --- | --- |
| Guard | Someone makes a reasonable-looking edit and breaks something | The code looks wrong, redundant or safe to simplify |
| Contract | A caller uses it wrongly | The name and type do not say it: a default, a unit, what `null` means, or a check to make |
| Workaround | Someone removes odd code that is still needed, or keeps it forever | The cause still exists, and the comment names it |
| Explanation | The reader has to work out difficult code again | You cannot make the code clearer instead |
| Label | A long file is harder to scan | The file is long enough to need it |
| Background | The reader loses some context, but nothing breaks | Rarely. If the documentation lacks it, move it there. Then delete the comment |
| Restatement | Nothing | Never |

If a comment fits two categories, use the first one in the table. Then remove the parts
that belong to the others.

A guard must prevent a mistake that you can name. If you cannot name one, it is
background.

```css
/* Do not write this. It is background. */
/* The edge is a border, which looks lighter than a shadow. */

/* Write this. It stops an edit that would remove the border as unnecessary. */
/* A border, so forced colours keep it. */
```

A comment is public if people who use the library can see it: in the published types, in
a code sample in the user documentation, or in the Supabase example. All other comments
are private. Write a public comment for a reader who does not have the source or this
documentation.

## Comments and documentation

A comment protects the line under it. How a feature works belongs in the
[reference](../reference/).

If the documentation already covers the subject, ask whether a person who edits this line
without reading it would make a mistake. If so, keep a short comment that prevents the
mistake. If not, delete the comment.

```tsx
// Do not write this. The rendering reference describes which form is open.
// Each card owns its form, so a card can hold a draft while another one opens or closes its own.
const [selectedForm, setSelectedForm] = useState<InlineFormSelection>(null);

// Write this, although the reference says it too. `disabled` looks like the obvious choice.
// Not the native attribute, which would drop focus from the button pressed.
aria-disabled={loading || undefined}
```

Do not replace a comment with a link to the documentation. The exception is code that
nobody can change safely without the reference, such as the thread lines. Name the section
once, at the top. [Public types](#public-types) can repeat a requirement or a default
from the user documentation, but not its explanations.

## Props

Most props need no comment. Add one if the prop has:

- a default, or a meaning for `null` or a missing value that you would not guess
- a unit, a limit or a starting number, such as a page counted from 1
- an effect that the name does not show
- an owner or a subject that the name leaves open

```ts
// Do not write this. The name and the type say it.
/** The error message to show. Null shows none. */
errorMsg: string | null;

// Write this. The name suggests that the field stops at the limit.
/** Text past it is kept and marked, and cannot be submitted. */
maxCommentLength: number;
```

Do not add a comment only to fill a description in Storybook. The props table shows the
name and the type without one. No lint rule asks for comments.

## Public types

Hosts read the comments on exported types in their editor, without the source beside
them. Say what the host must do or can expect: a default, a unit, what `null` means, or a
check that the server must make. Put reasons and background in the user documentation. If
the name and type already say everything, write no comment.

```ts
// Do not write this.
/** The discussion the permissions are for: a person may moderate one and not another. */
discussionId: string;

// Write this.
/**
 * Saves an edited comment. Check on the server that it is in the discussion and that the
 * person may edit it.
 */
update(params: UpdateCommentParams): Promise<UpdatedComment>;
```

Put a requirement on the method that must meet it, not on each parameter. Do not refer to
repository files or decision records, because the package does not include them.

## Section labels

A short label that names the next group is useful in a long file, such as a test, a
fixture or a stylesheet. Name the group. Do not retell what the code does.

```ts
// Write this.
// Initial render

// Do not write this.
// Initial render shows comments header and loading/mounted UI
```

## Workarounds

Before you explain a workaround, try to remove the cause. If you cannot, name the tool or
browser and what it does or lacks, so that a reader can tell when the workaround can go.

```tsx
// Do not write this.
// Needed for Storybook.

// Write this.
// The manager bundle compiles JSX to React.createElement, so React must be in scope.
import React from "react";
```

If a lint rule does not suit a whole group of files, turn it off for them in
`eslint.config.js` and give the reason once. For a single line, give the reason after
`--` in the disable comment.

## Keep comments true

- When you change code, read the comments beside it and correct them.
- Describe the code as it is now. Leave out what it replaced, old names and finished
  refactors. Git history has them.
- Do not repeat a value or a file name that is set somewhere else. It becomes wrong when
  the other place changes.
- Put a comment directly above the line that it describes. When you move or insert a
  line, check that each comment is still above the right one.
- Describe a thing in one place. If a Storybook control already has a description, do not
  repeat it on the type.

---
title: Accessibility
description: Keyboard use, focus and what assistive technology hears.
sidebar:
  order: 2
---

:::note
This page is a short summary while the full guide is written. The
[rendering reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/rendering.md#ids-and-accessibility) has the details.
:::

- **Named regions:** the discussion is a section labelled "Comments", and each comment
  is an article named by its author. Its Reply, Edit and Delete buttons are described
  by that name too.
- **Reply threads:** their toggle is a native button whose `aria-expanded` says
  whether the replies are open.
- **Focus stays put:** while more replies load or a retry runs, the button keeps focus.
  When it goes, focus moves to the next button in its row or to the first reply that
  loaded.
- **Nothing hidden behind:** closing a form or message removes it, so nothing stays
  focusable out of sight.
- **Touch, forced colours and reduced motion:** small buttons grow under a coarse
  pointer, shapes keep system-colour outlines in forced colours, and reduced motion
  stills transitions and highlights.

The interface's text is in English.

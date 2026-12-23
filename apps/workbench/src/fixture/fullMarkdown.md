# Heading 1

## Heading 2

### Heading 3

#### Heading 4

##### Heading 5

###### Heading 6

Setext heading 1
================

Setext heading 2
----------------

## Inline text

Plain text with *emphasis*, _emphasis_, **strong**, __strong__, ***both***, ~~strikethrough~~
and `inline code`, or ``code with a ` backtick``. Escapes keep \*literal asterisks\*, and
entities like &copy; &amp; &lt;b&gt; stay readable.

A hard break with two spaces  
and another with a backslash\
then a soft line break
that flows on.

Raw HTML is the host's choice; the mock backend escapes it, so <b>this tag</b> shows as text.

## Links and images

An [inline link](https://example.com), one [with a title](https://example.com "A title"),
a [reference link][ref], an autolink <https://example.com/docs>, and a bare address,
someone@example.com. A very long link that has to wrap rather than widen the
comment: https://example.com/a-long-unbroken-path-a-long-unbroken-path-a-long-unbroken-path-a-long-unbroken-path

![An image fits its column](/birds/robin.svg "A robin")

[ref]: https://example.com/reference "Reference target"

## Quotes

> A quote with **strong** text, `code` and a [link](https://example.com).
> A lazy line continues it.
>
> > A nested quote.
>
> - A list in a quote
> - Another item
>
> ```
> code in a quote
> ```

## Lists

- Bullet
  - Nested bullet
    - Third level
- Another bullet
  1. Nested ordered
  2. Second nested

* A separate list with another marker

7. Ordered, starting at seven
8. Next
   - A bullet in an ordered item

- A loose item

  With a second paragraph.

- Another loose item

  ```js
  const inAList = true;
  ```

## Code

Indented code:

    function indented() {
      return "four spaces";
    }

Fenced code with a language:

```ts
type Comment = { id: string; body: string };

const longLine = "code-scrolls-within-the-comment-code-scrolls-within-the-comment-code-scrolls-within-the-comment";
```

Fenced with tildes and no language:

~~~
plain text,
kept exactly
~~~

## Tables

| Left | Centre | Right |
| :--- | :----: | ----: |
| a    |   b    | 1,024 |
| `c`  | **d**  |     2 |

| Version | React | Node | Status  | Released   | Notes                                                                         |
| ------- | ----- | ---- | ------- | ---------- | ----------------------------------------------------------------------------- |
| 0.1.0   | 19    | 22   | Stable  | 2026-12-01 | First public release, with a note long enough to scroll the table in any font |
| 0.0.9   | 18    | 20   | Retired | 2026-10-14 | A pipe is written as a \| character                                           |

## Thematic breaks

---

***

___

The end.

import "@icouldbreathe/thread-spool/style.css";
import { useEffect, useRef, useState, type RefObject } from "react";
import { ThreadSpool, ThreadSpoolProvider } from "@icouldbreathe/thread-spool";
import type { ThreadSpoolConfig } from "@icouldbreathe/thread-spool";
import { buildTree, createMockAdapter, thread, type ThreadSpec } from "@thread-spool/mock-adapter";
import { alice, hollis, mira, priya, sam, tomasz } from "../demo/people.ts";
import { ChevronLeftIcon, ChevronRightIcon, HelpIcon } from "../icons/Icons.tsx";
import "./peek.css";

/** The demo's guest, under the name the library shows for someone with none. */
const guest = { ...mira, displayName: "Guest" };

const simpleIcon = (slug: string) =>
  `https://cdn.jsdelivr.net/npm/simple-icons@15.22.0/icons/${slug}.svg`;
const config: ThreadSpoolConfig = {
  identityProviders: {
    github: { label: "GitHub", iconUrl: simpleIcon("github") },
    gitlab: { label: "GitLab", iconUrl: simpleIcon("gitlab") },
  },
};

interface Tile {
  title: string;
  text: string;
  /**
   * What the picture starts at, so the form above it is cropped away: the list of comments, the
   * navigation bar (sort and pages), or the top of the discussion. It is measured, so it holds
   * however tall the form is.
   */
  start: "list" | "navigation" | "top";
  /** Starts the picture at the comment holding this text instead, to show the middle of a thread. */
  startAt?: string;
  /** Who is looking: nobody, or the signed-in visitor. */
  /** Settings on top of the shared ones. */
  config?: ThreadSpoolConfig;
  viewer?: typeof priya;
  /** Colours for the library, from an example palette in the styling docs, not the page's. */
  palette?: boolean;
  /**
   * Drawn by hand instead of rendered by the library. The form help is a popover over the whole
   * page, which a cropped picture cannot hold, and it opens only on a form being written in.
   */
  drawn?: boolean;
  /** Opens the first comment's edit form once it has loaded. */
  openEdit?: boolean;
  /**
   * Draws the discussion bigger, in a container of this many rem, which has to stay wide enough
   * for the library's numbered pager. It trades the picture's width for size, so only a picture
   * of something small, such as the bar above the comments, takes it.
   */
  width?: number;
  /** Opens every nested level of replies, which the library otherwise leaves a press away. */
  openReplies?: boolean;
  threads: Record<string, ThreadSpec>;
}

/** The example palettes the "Your colours" tile steps through, as named in the styling docs. */
const palettes = [
  "Tokyo Night",
  "Rosé Pine Dawn",
  "Gruvbox dark",
  "Catppuccin Latte",
  "Nord dark",
  "Nord light",
] as const;
const paletteInterval = 2500;

/** The index of the palette on show. It stays at the first when the visitor wants less motion. */
function usePalette(active: boolean, target: RefObject<HTMLElement | null>) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const el = target.current;
    if (!active || !el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // It runs only while the picture is on screen, the tab is showing and nothing is pointing at it.
    let visible = false;
    let hovered = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const update = () => {
      const run = visible && !hovered && document.visibilityState === "visible";
      if (run && !timer)
        timer = setInterval(() => setIndex((i) => (i + 1) % palettes.length), paletteInterval);
      if (!run && timer) {
        clearInterval(timer);
        timer = undefined;
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    const tile = el.closest("figure") ?? el;
    const enter = () => ((hovered = true), update());
    const leave = () => ((hovered = false), update());
    observer.observe(el);
    tile.addEventListener("pointerenter", enter);
    tile.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      tile.removeEventListener("pointerenter", enter);
      tile.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", update);
      clearInterval(timer);
    };
  }, [active, target]);
  return index;
}

const tiles: Tile[] = [
  {
    title: "Threaded replies",
    text: "Replies nest under what they answer. Readers open more of them when they want to.",
    start: "list",
    startAt: "The tube one.",
    openReplies: true,
    threads: {
      a: thread({
        author: alice,
        ago: "3h",
        body: "Which feeder works best?",
        replies: [
          thread({
            author: priya,
            ago: "2h",
            body: "The tube one.",
            replies: [
              thread({
                author: sam,
                ago: "1h",
                body: "Agreed.",
                replies: [
                  thread({
                    author: hollis,
                    ago: "45m",
                    body: "Add a baffle.",
                    replies: [thread({ author: tomasz, ago: "20m", body: "That fixed it." })],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    },
  },
  {
    title: "Your colours",
    text: "Set four CSS properties, or copy a ready-made palette. Light and dark are covered.",
    start: "top",
    palette: true,
    viewer: priya,
    threads: {
      a: thread({
        author: alice,
        ago: "2h",
        body: "Four **colours** or an [example palette](#).",
        replies: [thread({ author: sam, ago: "1h", body: "Looks great." })],
      }),
    },
  },
  {
    title: "Markdown support",
    text: "Rendered Markdown is styled to fit: quotes, lists, code and tables.",
    start: "list",
    threads: {
      a: thread({
        author: alice,
        ago: "6h",
        body: "> Mostly leaves in the wind.\n\nRaise the threshold, with **three** busy frames:\n\n- `busy_frames >= 3`\n\n```python\nif busy_frames >= 3:\n    save_event()\n```\n\n| Frames | Result |\n| --- | --- |\n| 1 to 2 | Ignored |\n| 3 or more | Saved |",
      }),
    },
  },
  {
    title: "Guests and accounts",
    text: "Guests post under a name. Signed-in authors are marked and link to their profiles.",
    start: "list",
    threads: {
      a: thread({ author: guest, ago: "1h", body: "Where did you buy it?" }),
      b: thread({ author: hollis, ago: "2h", body: "Great setup." }),
      c: thread({ author: alice, ago: "3h", body: "Welcome, everyone!" }),
    },
  },
  {
    title: "Edit and delete",
    text: "Your own comments can be changed or removed. You decide who else can.",
    start: "list",
    viewer: priya,
    openEdit: true,
    threads: {
      a: thread({
        author: priya,
        ago: "20m",
        body: "First evening with the NoIR module: a blue tit at dusk.",
      }),
    },
  },
  {
    title: "Sorting and pages",
    text: "Readers sort the discussion and page through long ones.",
    start: "navigation",
    width: 22.6,
    config: { commentsPerPage: 1 },
    threads: {
      a: thread({ author: priya, ago: "1h", body: "Fresh batteries made the difference." }),
      b: thread({ author: sam, ago: "3h", body: "Mine runs on a solar panel." }),
      c: thread({ author: alice, ago: "6h", body: "Thanks for all the questions." }),
      d: thread({ author: tomasz, ago: "9h", body: "Is a perch worth it?" }),
      e: thread({ author: hollis, ago: "12h", body: "Photos at dawn are best." }),
    },
  },
  {
    title: "Help for writers",
    text: "A “?” button next to the form shows the rules and the formatting you support.",
    start: "top",
    drawn: true,
    threads: {},
  },
];

/**
 * The form's help button with its help open below it. The sizes, spacing and colours copy the
 * library's (its help styles in forms.module.css), since that one cannot be shown cropped.
 */
function DrawnHelp() {
  return (
    <div className="peek-crop peek-drawn">
      <span className="peek-help-button">
        <HelpIcon width="18" height="18" />
      </span>
      <div className="peek-help">
        <div className="peek-help-section">
          <p className="peek-help-title">Discussion rules</p>
          <p className="peek-help-text">Be kind and stay on topic.</p>
        </div>
        <div className="peek-help-section">
          <p className="peek-help-title">Formatting</p>
          <dl className="peek-help-list">
            <dt>Bold</dt>
            <dd>
              <code>**text**</code>
            </dd>
            <dt>Italic</dt>
            <dd>
              <code>_text_</code>
            </dd>
            <dt>Link</dt>
            <dd>
              <code>[text](https://…)</code>
            </dd>
          </dl>
        </div>
      </div>
    </div>
  );
}

function Preview({ tile, index }: { tile: Tile; index: number }) {
  const [adapter] = useState(() =>
    createMockAdapter({
      seed: (id) => buildTree(id, tile.threads, Date.now()),
      viewer: () => (tile.viewer ? { account: tile.viewer } : null),
    }),
  );
  const person = tile.viewer;
  const frame = useRef<HTMLDivElement>(null);
  const palette = usePalette(Boolean(tile.palette), frame);
  const [crop, setCrop] = useState<number | null>(tile.start === "top" ? 0.4 : null);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (tile.drawn || tile.start === "top" || !el) return;
    // The form above the comments differs from tile to tile and loads late, so the crop follows
    // where the thing to start at actually sits.
    const measure = () => {
      const discussion = el.querySelector<HTMLElement>(".thread-spool-root");
      const comment = tile.startAt
        ? [...(discussion?.querySelectorAll<HTMLElement>("li") ?? [])]
            .reverse()
            .find((item) => item.textContent?.includes(tile.startAt!))
        : undefined;
      const target =
        comment ??
        (tile.start === "list"
          ? discussion?.querySelector<HTMLElement>("ul")
          : (discussion?.children[1] as HTMLElement | undefined));
      if (!discussion || !target) return;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      // The margin is on the scaled element and is not scaled with it, so it is in screen rem.
      const offset =
        (target.getBoundingClientRect().top - discussion.getBoundingClientRect().top) / rem;
      // A comment picked out of a thread starts just inside its row, clear of the toggle above it.
      setCrop(Math.max(0, offset + (comment ? 0.8 : 0.25)));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    const mutations = new MutationObserver(measure);
    mutations.observe(el, { childList: true, subtree: true });
    measure();
    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, [tile.drawn, tile.start]);
  useEffect(() => {
    if (!tile.openReplies) return;
    // Each press loads one more level, so keep pressing while there is a button, up to a few levels.
    let presses = 0;
    const timer = setInterval(() => {
      const more = [...(frame.current?.querySelectorAll("button") ?? [])].find((button) =>
        button.textContent?.includes("Load more replies"),
      );
      if (more && presses < 6) {
        presses += 1;
        more.click();
      } else if (!more && presses > 0) {
        clearInterval(timer);
      }
    }, 150);
    return () => clearInterval(timer);
  }, [tile.openReplies]);
  useEffect(() => {
    if (!tile.openEdit) return;
    // The comments load asynchronously, so look for the button until it is there.
    const timer = setInterval(() => {
      const edit = [...(frame.current?.querySelectorAll("button") ?? [])].find(
        (button) => button.textContent?.trim() === "Edit",
      );
      if (edit) {
        clearInterval(timer);
        edit.click();
      }
    }, 100);
    return () => clearInterval(timer);
  }, [tile.openEdit]);
  return (
    <figure className="peek-tile">
      {/* A picture of the library, not a place to use it: nothing in here can be reached. */}
      <div
        className={tile.palette ? "peek-frame peek-palette" : "peek-frame"}
        ref={frame}
        data-palette={tile.palette ? palette : undefined}
        inert
        aria-hidden="true"
      >
        {tile.drawn ? (
          <DrawnHelp />
        ) : (
          <div
            className="peek-crop"
            ref={root}
            data-ready={crop !== null || undefined}
            style={{
              marginBlockStart: `-${crop ?? 0}rem`,
              ...(tile.width
                ? ({
                    "--peek-width": `${tile.width}rem`,
                    "--peek-fit": 16.74 / tile.width,
                  } as object)
                : {}),
            }}
          >
            <ThreadSpoolProvider
              adapter={adapter}
              session={{
                sessionKey: `peek-${index}`,
                user: person
                  ? { displayName: person.displayName, avatarUrl: person.avatarUrl }
                  : null,
              }}
              config={tile.config ? { ...config, ...tile.config } : config}
            >
              <ThreadSpool discussionId={`peek-${index}`} discussionOwnerId={alice.id} />
            </ThreadSpoolProvider>
          </div>
        )}
      </div>
      <figcaption className="peek-caption">
        <strong className="peek-title">
          {tile.title}
          {tile.palette && <small className="peek-palette-name">{palettes[palette]}</small>}
        </strong>
        <span className="peek-text">{tile.text}</span>
      </figcaption>
    </figure>
  );
}

/** A scrollable strip of small, live pictures of the library, each with a short caption. */
export default function Peek() {
  const list = useRef<HTMLUListElement>(null);
  const [more, setMore] = useState({ before: false, after: true });

  function measure() {
    const el = list.current;
    if (!el) return;
    setMore({
      before: el.scrollLeft > 4,
      after: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  }
  useEffect(() => {
    measure();
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, []);

  function page(direction: 1 | -1) {
    const el = list.current;
    if (!el) return;
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior });
  }

  return (
    <section className="peek not-content" aria-label="Features at a glance">
      <ul
        ref={list}
        className="peek-list"
        tabIndex={0}
        aria-label="Features, scroll sideways for more"
        data-before={more.before || undefined}
        data-after={more.after || undefined}
        onScroll={measure}
      >
        {tiles.map((tile, index) => (
          <li className="peek-item" key={tile.title}>
            <Preview tile={tile} index={index} />
          </li>
        ))}
      </ul>
      {more.before && (
        <button type="button" className="peek-arrow peek-before" onClick={() => page(-1)}>
          <span className="sr-only">Earlier features</span>
          <ChevronLeftIcon />
        </button>
      )}
      {more.after && (
        <button type="button" className="peek-arrow peek-after" onClick={() => page(1)}>
          <span className="sr-only">More features</span>
          <ChevronRightIcon />
        </button>
      )}
    </section>
  );
}

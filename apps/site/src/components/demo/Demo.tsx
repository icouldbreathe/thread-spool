import "@icouldbreathe/thread-spool/style.css";
import { useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ThreadSpool, ThreadSpoolProvider } from "@icouldbreathe/thread-spool";
import type { ThreadSpoolConfig } from "@icouldbreathe/thread-spool";
import { createMockAdapter, type MockViewer } from "@thread-spool/mock-adapter";
import { ChevronDownIcon, PersonIcon } from "../icons/Icons.tsx";
import "./demo.css";
import "./palettes.css";
import { alice, priya } from "./people.ts";
import { discussionId, seed } from "./seed.ts";

type Viewer = "guest" | "member" | "moderator";

const viewers: { id: Viewer; label: string; hint: string }[] = [
  { id: "guest", label: "Guest", hint: "Read-only, can sign in" },
  { id: "member", label: "Signed in", hint: "Post, reply, edit your own" },
  { id: "moderator", label: "Moderator", hint: "Edit or delete any comment" },
];

/** The example palettes from the styling docs, with the two colours a swatch shows (`palettes.css` has the rest). */
const palettes = [
  { id: "catppuccin-latte", name: "Catppuccin Latte", background: "#eff1f5", accent: "#7921dd" },
  { id: "catppuccin-mocha", name: "Catppuccin Mocha", background: "#1e1e2e", accent: "#cba6f7" },
  { id: "gruvbox-light", name: "Gruvbox light", background: "#fbf1c7", accent: "#076678" },
  { id: "gruvbox-dark", name: "Gruvbox dark", background: "#282828", accent: "#84a699" },
  { id: "rose-pine-dawn", name: "Rosé Pine Dawn", background: "#faf4ed", accent: "#286983" },
  { id: "rose-pine-moon", name: "Rosé Pine Moon", background: "#232136", accent: "#9ccfd8" },
  { id: "tokyo-day", name: "Tokyo Day", background: "#e1e2e7", accent: "#0058c0" },
  { id: "tokyo-night", name: "Tokyo Night", background: "#1a1b26", accent: "#7aa2f7" },
  { id: "nord-light", name: "Nord light", background: "#eceff4", accent: "#3f608a" },
  { id: "nord-dark", name: "Nord dark", background: "#2e3440", accent: "#88c0d0" },
  { id: "black", name: "Black", background: "#000000", accent: "#8ab4f8" },
] as const;

const account = { guest: null, member: priya, moderator: alice } as const;
const viewerOf = (viewer: Viewer): MockViewer => {
  const person = account[viewer];
  return person ? { account: person, moderator: viewer === "moderator" } : null;
};

const newAdapter = (viewer: { current: Viewer }) =>
  createMockAdapter({ seed, viewer: () => viewerOf(viewer.current) });

const simpleIcon = (slug: string) =>
  `https://cdn.jsdelivr.net/npm/simple-icons@15.22.0/icons/${slug}.svg`;
// Everything else is the library's default configuration, except the writers' help and a
// page size small enough for the seed to span two pages.
const baseConfig: ThreadSpoolConfig = {
  identityProviders: {
    github: { label: "GitHub", iconUrl: simpleIcon("github") },
    gitlab: { label: "GitLab", iconUrl: simpleIcon("gitlab") },
  },
  commentsPerPage: 3,
  // The "?" button in the forms, to show the help in action. The library supplies no wording.
  formHelp: {
    information: {
      title: "Discussion rules",
      body: "Be kind and stay on topic.\n\nThis is a demo: nothing you write is saved.",
    },
    formatting: {
      title: "Formatting",
      formats: [
        { label: "Bold", syntax: "**text**" },
        { label: "Italic", syntax: "*text*" },
        { label: "Code", syntax: "`code`" },
        { label: "Quote", syntax: "> text" },
        { label: "List", syntax: "- item" },
      ],
    },
  },
};

/** A viewer's picture; a guest has none, so it gets a plain person mark. */
function ViewerAvatar({ viewer }: { viewer: Viewer }) {
  const person = account[viewer];
  if (!person) {
    return <PersonIcon className="demo-avatar demo-avatar-guest" />;
  }
  return <img className="demo-avatar" src={person.avatarUrl} alt="" width="28" height="28" />;
}

/** The landing-page demo: a discussion over in-memory data that resets on reload. */
export default function Demo() {
  const [viewer, setViewer] = useState<Viewer>("member");
  const [anonymous, setAnonymous] = useState(false);
  // A new adapter starts again from the seed, so a new one is how the data resets.
  const [round, setRound] = useState(0);
  // The adapter reads the viewer when it is asked, so a switch needs no new adapter.
  const current = useRef(viewer);
  const [adapter, setAdapter] = useState(() => newAdapter(current));
  // "" is the site's own colours; anything else is an example palette's id.
  const [palette, setPalette] = useState("");
  // Narrow screens fold the controls away behind a bar; wide ones always show them.
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const labelId = useId();
  const paletteId = useId();
  const paletteName = palettes.find((entry) => entry.id === palette)?.name ?? "Default";

  function choose(next: Viewer) {
    current.current = next;
    setViewer(next);
  }
  /** Arrow keys move through the swatches, as in a native radio group. */
  function movePalette(event: KeyboardEvent<HTMLButtonElement>, index: number, count: number) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + count) % count;
    const swatches = event.currentTarget.parentElement?.querySelectorAll("button");
    swatches?.[next]?.focus();
    swatches?.[next]?.click();
  }
  /** Starts the demo over: the seed data again, and every control back to how the page opened. */
  function reset() {
    choose("member");
    setAnonymous(false);
    setPalette("");
    setAdapter(newAdapter(current));
    setRound(round + 1);
  }

  const config = useMemo(() => ({ ...baseConfig, allowAnonymous: anonymous }), [anonymous]);

  const person = account[viewer];
  return (
    <section className="demo not-content" aria-label="Live demo">
      <div className="demo-controls" data-open={open}>
        <button
          type="button"
          className="demo-toggle"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen(!open)}
        >
          <span>Demo controls</span>
          <span className="demo-toggle-summary">
            {viewers.find((entry) => entry.id === viewer)?.label} ·{" "}
            {palette ? paletteName : "Default palette"}
          </span>
          <ChevronDownIcon className="demo-toggle-chevron" />
        </button>
        <div className="demo-controls-body" id={bodyId}>
          <div role="radiogroup" aria-labelledby={labelId} className="demo-viewers">
            <span id={labelId} className="demo-label">
              Viewing as
            </span>
            <div className="demo-segments">
              {viewers.map(({ id, label, hint }) => (
                <button
                  key={id}
                  className="demo-segment"
                  type="button"
                  role="radio"
                  aria-checked={viewer === id}
                  onClick={() => choose(id)}
                >
                  <ViewerAvatar viewer={id} />
                  <span className="demo-segment-text">
                    <span>{label}</span>
                    <small className="demo-hint">
                      {id === "guest" && anonymous ? "Can comment with a name" : hint}
                    </small>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="demo-segments demo-option">
            <button
              type="button"
              role="switch"
              className="demo-segment"
              aria-checked={anonymous}
              onClick={() => setAnonymous(!anonymous)}
            >
              <span className="demo-segment-text">
                <span>Anonymous comments</span>
                <small className="demo-hint">Guests can comment with a name</small>
              </span>
              <span className="demo-switch" aria-hidden="true" />
            </button>
          </div>
          <div className="demo-palette" role="radiogroup" aria-labelledby={paletteId}>
            <div className="demo-palette-head">
              <span id={paletteId}>Palette</span>
              <span className="demo-palette-name">{paletteName}</span>
            </div>
            <div className="demo-swatches">
              {[{ id: "", name: "Default" }, ...palettes].map((option, index, all) => (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={palette === option.id}
                  aria-label={option.name}
                  tabIndex={palette === option.id ? 0 : -1}
                  className={option.id ? "demo-swatch" : "demo-swatch demo-swatch-default"}
                  style={
                    "background" in option
                      ? ({
                          background: option.background,
                          "--swatch-accent": option.accent,
                        } as CSSProperties)
                      : undefined
                  }
                  onClick={() => setPalette(option.id)}
                  onKeyDown={(event) => movePalette(event, index, all.length)}
                />
              ))}
            </div>
          </div>
          <button type="button" className="demo-reset" onClick={reset}>
            Reset
          </button>
        </div>
      </div>
      <div className="demo-stage" data-palette={palette || undefined}>
        <ThreadSpoolProvider
          key={round}
          adapter={adapter}
          session={{
            sessionKey: `${viewer}-${round}`,
            user: person ? { displayName: person.displayName, avatarUrl: person.avatarUrl } : null,
            onSignIn: () => choose("member"),
            onSignOut: () => choose("guest"),
          }}
          config={config}
        >
          <ThreadSpool discussionId={discussionId} discussionOwnerId={alice.id} />
        </ThreadSpoolProvider>
      </div>
    </section>
  );
}

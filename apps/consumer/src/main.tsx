import { lazy, Suspense, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ThreadSpool,
  ThreadSpoolProvider,
  type AvatarProps,
  type ThreadSpoolClassNames,
} from "@icouldbreathe/thread-spool";
import "@icouldbreathe/thread-spool/style.css";
import { createFixtureAdapter, fixtureAvatar, type FixtureControls } from "./adapter";
import "./shell.css";

const Devtools = import.meta.env.DEV
  ? lazy(() =>
      import("@tanstack/react-query-devtools").then((module) => ({
        default: module.ReactQueryDevtools,
      })),
    )
  : null;

function HostAvatar({ author, size, className }: AvatarProps) {
  return (
    <span
      className={[className, "consumer-avatar"].filter(Boolean).join(" ")}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${author.displayName}'s custom avatar`}
    >
      {author.displayName.slice(0, 1)}
    </span>
  );
}

const nightClasses: ThreadSpoolClassNames = {
  root: "consumer-night",
  comment: "consumer-comment-override",
  form: "consumer-form-override",
  reply: "consumer-reply-override",
};

function Discussion({ night, width }: { night: boolean; width: string }) {
  const [signedIn, setSignedIn] = useState(!night);
  const [allowAnonymous, setAllowAnonymous] = useState(true);
  const [slow, setSlow] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [omitRootCount, setOmitRootCount] = useState(false);
  const [reset, setReset] = useState(0);

  const [fixture, setFixture] = useState(() => {
    const controls: FixtureControls = {
      delayMs: 40,
      failNextMutation: false,
      failNextRead: false,
      signedIn: !night,
      empty: false,
    };
    return { controls, adapter: createFixtureAdapter(controls) };
  });
  const controls = useRef(fixture.controls);
  const adapter = fixture.adapter;

  function resetAdapter() {
    setFixture({ controls: controls.current, adapter: createFixtureAdapter(controls.current) });
  }

  function changeViewer(value: boolean) {
    controls.current.signedIn = value;
    setSignedIn(value);
  }

  const discussionId = night ? "night-fixture" : "default-fixture";
  const session = {
    adapter,
    sessionKey: `${signedIn ? "alice" : "guest"}-${reset}`,
    viewer: signedIn ? { displayName: "Alice (Author)", avatarUrl: fixtureAvatar } : null,
    onSignIn: () => changeViewer(true),
    onSignOut: () => changeViewer(false),
    config: {
      allowAnonymous,
      commentsPerPage: 2,
      replyPreviewSize: 3,
      replyFetchSize: 15,
      replyRevealIncrement: 5,
      maxCommentLength: 2000,
      maxDisplayNameLength: 50,
    },
  };

  return (
    <article
      className="consumer-panel"
      style={{ maxWidth: width === "fluid" ? undefined : `${width}px` }}
      data-fixture={night ? "night" : "default"}
    >
      <h2 className="consumer-panel-title">
        {night ? "Night theme · provider · Avatar override" : "Default theme · provider"}
      </h2>
      <div className="consumer-controls">
        <button type="button" onClick={() => changeViewer(!signedIn)}>
          {signedIn ? "Use guest viewer" : "Use Alice viewer"}
        </button>
        <label>
          <input
            type="checkbox"
            checked={allowAnonymous}
            onChange={(event) => setAllowAnonymous(event.target.checked)}
          />{" "}
          Guest posting
        </label>
        <label>
          <input
            type="checkbox"
            checked={slow}
            onChange={(event) => {
              controls.current.delayMs = event.target.checked ? 1000 : 40;
              setSlow(event.target.checked);
            }}
          />{" "}
          Slow requests
        </label>
        <label>
          <input
            type="checkbox"
            checked={empty}
            onChange={(event) => {
              controls.current.empty = event.target.checked;
              setEmpty(event.target.checked);
              resetAdapter();
            }}
          />{" "}
          Empty discussion
        </label>
        <label>
          <input
            type="checkbox"
            checked={omitRootCount}
            onChange={(event) => {
              controls.current.omitRootCount = event.target.checked;
              setOmitRootCount(event.target.checked);
              resetAdapter();
            }}
          />{" "}
          Omit root total
        </label>
        <button
          type="button"
          onClick={() => {
            controls.current.failNextMutation = true;
          }}
        >
          Reject next mutation
        </button>
        <button
          type="button"
          onClick={() => {
            controls.current.failNextRead = true;
          }}
        >
          Fail next read
        </button>
        <button
          type="button"
          onClick={() => {
            controls.current.failNextRead = false;
            controls.current.failNextMutation = false;
            resetAdapter();
            setReset((value) => value + 1);
          }}
        >
          Reset fixture
        </button>
      </div>
      <ThreadSpoolProvider key={`${reset}-${empty}-${omitRootCount}`} {...session}>
        <ThreadSpool
          discussionId={discussionId}
          discussionAuthorIdentity={{ provider: "github", id: "alice" }}
          classNames={night ? nightClasses : undefined}
          components={night ? { Avatar: HostAvatar } : undefined}
        />
        {Devtools && (
          <Suspense fallback={null}>
            <Devtools
              initialIsOpen={false}
              buttonPosition={night ? "bottom-right" : "bottom-left"}
            />
          </Suspense>
        )}
      </ThreadSpoolProvider>
    </article>
  );
}

function Consumer() {
  const [width, setWidth] = useState("fluid");
  return (
    <main className="consumer-shell">
      <h1>Isolated package consumer</h1>
      <p>
        Built package and public CSS only. Both discussions have independent session, data and theme
        scopes.
      </p>
      <label className="consumer-width">
        Discussion width{" "}
        <select value={width} onChange={(event) => setWidth(event.target.value)}>
          <option value="fluid">Fluid</option>
          {[320, 390, 640, 768].map((value) => (
            <option key={value} value={value}>
              {value}px
            </option>
          ))}
        </select>
      </label>
      <div className="consumer-instances">
        <Discussion night={false} width={width} />
        <Discussion night width={width} />
      </div>
    </main>
  );
}

const container = document.getElementById("consumer-root");
if (!container) throw new Error("Missing consumer fixture root");
createRoot(container).render(<Consumer />);

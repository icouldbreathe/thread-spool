import { ThreadSpoolProvider, type ThreadSpoolProviderProps } from "./ThreadSpoolProvider";
import { PresentationProvider } from "./ui/context/PresentationContext";
import { Discussion } from "./ui/discussion/Discussion";
import type { ThreadSpoolClassNames, ThreadSpoolComponents } from "./ui/types";
import "./ui/styles.css";

interface DiscussionPresentationProps {
  /**
   * The identifier for the discussion being rendered. Renamed to
   * `discussionId` in strategic refactor 4 alongside the v2 model.
   */
  discussionId: string;
  discussionOwnerId?: string;
  /**
   * Whether the discussion takes no new comments: the comment form is shut and no Reply is
   * offered. Editing and deleting are unaffected. The backend must refuse the writes itself.
   */
  locked?: boolean;
  classNames?: ThreadSpoolClassNames;
  components?: ThreadSpoolComponents;
}

export type ThreadSpoolProps = DiscussionPresentationProps &
  (
    | Omit<ThreadSpoolProviderProps, "children">
    | { adapter?: never; session?: never; config?: never }
  );

/**
 * Renders one discussion's comment thread.
 *
 * Can be rendered directly with `adapter` and optional `session` props (self-contained
 * convenience overload), or within a parent `ThreadSpoolProvider`.
 * See docs/development/reference/integration.md and docs/development/ARCHITECTURE.md.
 */
export default function ThreadSpool(props: ThreadSpoolProps) {
  const { discussionId, discussionOwnerId, locked, adapter, session, config } = props;
  const { classNames, components } = props;

  if (!adapter && (session !== undefined || config !== undefined)) {
    throw new Error(
      "ThreadSpool session and config require an adapter. In surrounding-provider mode, supply them to ThreadSpoolProvider.",
    );
  }

  const view = (
    <PresentationProvider classNames={classNames} components={components}>
      <Discussion
        key={discussionId}
        discussionId={discussionId}
        discussionOwnerId={discussionOwnerId}
        locked={locked}
      />
    </PresentationProvider>
  );

  if (adapter) {
    return (
      <ThreadSpoolProvider adapter={adapter} session={session} config={config}>
        {view}
      </ThreadSpoolProvider>
    );
  }

  return view;
}

import { ThreadSpoolProvider, type ThreadSpoolProviderProps } from "./ThreadSpoolProvider";
import { PresentationProvider } from "./ui/context/PresentationContext";
import { Discussion } from "./ui/discussion/Discussion";
import type { ThreadSpoolClassNames, ThreadSpoolComponents } from "./ui/types";
import "./ui/styles.css";

interface DiscussionPresentationProps {
  /** Your id for the discussion, passed to the adapter. */
  discussionId: string;
  /** The account `id` of the page's owner. Their comments are marked "Author". */
  discussionOwnerId?: string;
  /**
   * Shuts the comment form and hides Reply. Editing and deleting still work. The backend must
   * refuse the writes itself.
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
 * Renders one discussion. Give it an `adapter`, or render it inside a `ThreadSpoolProvider`, which
 * then supplies the adapter, session and configuration.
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

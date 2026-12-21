import { useThreadSpoolSession } from "../../client/context/SessionContext";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolConfigContext";
import { useViewer } from "../../client/hooks/useViewer";
import { SessionControls } from "../session/SessionControls";
import { RootCommentForm } from "./create/RootCommentForm";
import { useDiscussion } from "../../client/context/DiscussionContext";
import styles from "./forms.module.css";

export function Composer() {
  const { user, onSignIn } = useThreadSpoolSession();
  const { locked } = useDiscussion();
  const { allowAnonymous, defaultAuthenticatedAvatarUrl } = useThreadSpoolConfig();

  const showSession = Boolean(user || onSignIn);
  const { data: viewer } = useViewer();

  // The viewer may not comment here, so nobody is said to be commenting.
  const shut = locked || viewer?.permissions.canComment === false;

  return (
    <div className={styles.region}>
      <div className={styles.composerShell}>
        {showSession && (
          <div className={styles.session}>
            {!user && allowAnonymous && !shut && (
              <span className={styles.sessionGuest}>
                <span>
                  <span className={styles.sessionPrefix}>Commenting as a </span>
                  <span className={styles.sessionGuestName}>guest</span>
                </span>
              </span>
            )}
            <SessionControls
              viewerId={(user && viewer?.id) || undefined}
              defaultAvatarUrl={defaultAuthenticatedAvatarUrl}
              locked={shut}
            />
          </div>
        )}
        <RootCommentForm />
      </div>
    </div>
  );
}

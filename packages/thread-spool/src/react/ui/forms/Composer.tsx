import { useThreadSpoolSession } from "../../client/context/SessionContext";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolConfigContext";
import { useViewerCommentPolicy } from "../../client/hooks/useViewerCommentPolicy";
import { SessionControls } from "../session/SessionControls";
import { RootCommentForm } from "./create/RootCommentForm";
import { useDiscussion } from "../../client/context/DiscussionContext";
import styles from "./forms.module.css";

export function Composer() {
  const { viewer, onSignIn } = useThreadSpoolSession();
  const { locked } = useDiscussion();
  const { allowAnonymous, defaultAuthenticatedAvatarUrl } = useThreadSpoolConfig();
  const showSession = Boolean(viewer || onSignIn);
  const { data: policy } = useViewerCommentPolicy({ enabled: viewer !== null });
  return (
    <div className={styles.region}>
      <div className={styles.composerShell}>
        {showSession && (
          <div className={styles.session}>
            {!viewer && allowAnonymous && !locked && (
              <span className={styles.sessionGuest}>
                <span>
                  <span className={styles.sessionPrefix}>Commenting as a </span>
                  <span className={styles.sessionGuestName}>guest</span>
                </span>
              </span>
            )}
            <SessionControls
              // A disabled query still returns what the cards fetched.
              viewerId={(viewer && policy?.viewerId) || undefined}
              defaultAvatarUrl={defaultAuthenticatedAvatarUrl}
              locked={locked}
            />
          </div>
        )}
        <RootCommentForm />
      </div>
    </div>
  );
}

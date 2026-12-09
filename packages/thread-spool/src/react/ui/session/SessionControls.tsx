import { useThreadSpoolSession } from "../../client/context/SessionContext";
import { usePresentation } from "../context/PresentationContext";
import { PersonAvatar } from "../primitives/PersonAvatar";
import { DefaultSignInPrompt } from "./DefaultSignInPrompt";
import styles from "./session.module.css";

export function SessionControls({
  viewerId,
  defaultAvatarUrl,
  locked,
}: {
  /** The viewer's account id, once known, so their avatar matches their comments'. */
  viewerId?: string;
  /** A picture for a signed-in viewer whose own is missing or fails to load. */
  defaultAvatarUrl?: string | null;
  /** The discussion takes no new comments, so a signed-in viewer is not said to be commenting. */
  locked?: boolean;
}) {
  const { viewer, onSignIn, onSignOut } = useThreadSpoolSession();
  const { components } = usePresentation();
  const SignInPrompt = components.SignInPrompt ?? DefaultSignInPrompt;

  if (!viewer) {
    return onSignIn ? <SignInPrompt onSignIn={onSignIn} className={styles.signIn} /> : null;
  }

  return (
    <div className={styles.viewer}>
      <div className={styles.viewerIdentity}>
        <span className={styles.viewerAvatar}>
          <PersonAvatar
            name={viewer.displayName}
            accountId={viewerId}
            src={viewer.avatarUrl}
            defaultSrc={defaultAvatarUrl}
            size={20}
          />
        </span>
        <span>
          <span className={styles.prefix}>{locked ? "Signed in as " : "Commenting as "}</span>
          <b>{viewer.displayName}</b>
        </span>
      </div>
      {onSignOut && (
        <button type="button" onClick={() => onSignOut()}>
          Sign out
        </button>
      )}
    </div>
  );
}

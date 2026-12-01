import { useThreadSpoolSession } from "../../client/context/SessionContext";
import { usePresentation } from "../context/PresentationContext";
import { DefaultSignInPrompt } from "./DefaultSignInPrompt";
import styles from "./session.module.css";

export function SessionControls() {
  const { viewer, onSignIn, onSignOut } = useThreadSpoolSession();
  const { components } = usePresentation();
  const SignInPrompt = components.SignInPrompt ?? DefaultSignInPrompt;

  if (!viewer) {
    return onSignIn ? <SignInPrompt onSignIn={onSignIn} className={styles.signIn} /> : null;
  }

  return (
    <div className={styles.viewer}>
      <div className={styles.viewerIdentity}>
        {viewer.avatarUrl && <img src={viewer.avatarUrl} alt="avatar" width={28} height={28} />}
        <span>
          <span className={styles.prefix}>Commenting as </span>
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

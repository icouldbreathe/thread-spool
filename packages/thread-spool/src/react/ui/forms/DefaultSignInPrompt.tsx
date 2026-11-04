import type { SignInPromptProps } from "../types";

export function DefaultSignInPrompt({ onSignIn, className }: SignInPromptProps) {
  return (
    <div className={className}>
      <button type="button" onClick={() => onSignIn()}>
        Sign in
      </button>
    </div>
  );
}

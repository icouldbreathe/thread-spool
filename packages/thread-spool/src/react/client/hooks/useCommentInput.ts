import { useState, useEffect } from "react";
import {
  validateCommentContent,
  validateDisplayName,
} from "@/core/validation";
import { getErrorMessage, ValidationError } from "@/core/errors";
import { useThreadSpoolConfig } from "../context/ThreadSpoolContext";
import { useThreadSpoolSession } from "../context/SessionContext";
import { readDraft, writeDraft } from "../drafts";

interface UseCommentInputOptions {
  initialInput?: string;
  initialDisplayName?: string;
  /** Persist drafts for this form (the main comment form only). */
  draftEnabled?: boolean;
  /** The discussion drafts are scoped to; required for drafts to persist. */
  discussionId?: string;
}

export function useCommentInput({
  initialInput = "",
  initialDisplayName = "",
  draftEnabled = false,
  discussionId,
}: UseCommentInputOptions = {}) {
  const { viewer } = useThreadSpoolSession();
  const {
    allowAnonymous,
    maxCommentLength,
    maxDisplayNameLength,
    draftsEnabled,
  } = useThreadSpoolConfig();

  const draftsActive = draftEnabled && draftsEnabled && discussionId !== undefined;
  const [input, setInput] = useState(initialInput);
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  // Render-scoped, NOT a ref. The write effect must observe `false` for the
  // whole restore commit; a ref is mutated in place before the write effect
  // runs in that same commit, so it would already read `true` and let the
  // empty pre-restore state clobber the saved draft. As state, the write
  // effect's closure captures the value from its render and stays `false`
  // until the re-render that follows `setHasRestored(true)`.
  const [hasRestored, setHasRestored] = useState(false);

  useEffect(() => {
    if (draftsActive && discussionId) {
      const savedDraft = readDraft(discussionId, draftsActive);
      if (savedDraft) {
        const { input, displayName } = savedDraft;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setInput(input);
        if (!viewer) {
          setDisplayName(displayName);
        }
      }
    }
    setHasRestored(true);
  }, [draftsActive, discussionId, viewer]);

  useEffect(() => {
    if (!draftsActive || !discussionId || !hasRestored) return;
    writeDraft(
      discussionId,
      draftsActive,
      { input, displayName },
      maxCommentLength
    );
  // `hasRestored` is deliberately NOT a dependency. Adding it re-enables the
  // draft-loss bug this guard exists to prevent: when restoring produces no
  // state change (a signed-in viewer with a display-name-only draft, whose
  // `input` is already "" and whose display name is not restored), flipping
  // `hasRestored` alone is enough to re-run this effect, which then calls
  // writeDraft with an empty draft and clears the saved one. There is no
  // subsequent render to rewrite it. Covered by
  // "preserves a display-name-only draft when a signed-in viewer mounts it".
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftsActive, discussionId, input, displayName, maxCommentLength]);

  // Validate only the comment content (useful for edit flows where display name
  // is not relevant).
  function validateContent(): boolean {
    try {
      validateCommentContent(input, maxCommentLength);
      setErrorMsg(null);
      return true;
    } catch (err) {
      if (err instanceof ValidationError) {
        setErrorMsg(getErrorMessage(err));
      } else {
        setErrorMsg("Validation failed. Please check your input.");
      }
      return false;
    }
  }

  // Validate both content and (when appropriate) display name. This is the
  // default validate behavior previously exposed by the hook.
  function validateAll(): boolean {
    try {
      validateCommentContent(input, maxCommentLength);
      if (!viewer && allowAnonymous) {
        validateDisplayName(displayName, maxDisplayNameLength);
      }
      if (!viewer && !allowAnonymous) {
        throw new ValidationError("You must sign in to post a comment");
      }
      setErrorMsg(null);
      return true;
    } catch (err) {
      if (err instanceof ValidationError) {
        setErrorMsg(getErrorMessage(err));
      } else {
        setErrorMsg("Validation failed. Please check your input.");
      }
      return false;
    }
  }

  // Backwards-compatible alias
  const validate = validateAll;

  return {
    input,
    setInput,
    displayName,
    setDisplayName,
    errorMsg,
    setErrorMsg,
    successMsg,
    setSuccessMsg,
    validate,
    validateContent,
    validateAll,
  };
}

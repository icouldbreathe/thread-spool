import { useState } from "react";
import { validateCommentContent, validateDisplayName } from "@/core/validation";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolConfigContext";
import { useThreadSpoolSession } from "../../../client/context/SessionContext";

interface UseCommentInputOptions {
  initialInput?: string;
  /** Shown until the reader types a name of their own, so it can arrive after the form opens. */
  defaultDisplayName?: string;
}

export function useCommentInput({
  initialInput = "",
  defaultDisplayName = "",
}: UseCommentInputOptions = {}) {
  const { user } = useThreadSpoolSession();
  const { allowAnonymous, maxCommentLength, maxDisplayNameLength } = useThreadSpoolConfig();

  const [input, setInput] = useState(initialInput);
  const [typedDisplayName, setDisplayName] = useState<string | null>(null);
  const displayName = typedDisplayName ?? defaultDisplayName;
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Validate only the comment content (useful for edit flows where display name
  // is not relevant).
  function validateContent(): boolean {
    const message = validateCommentContent(input, maxCommentLength);
    setErrorMsg(message ?? null);
    return !message;
  }

  // Validate both content and (when appropriate) display name.
  function validateAll(): boolean {
    const message =
      validateCommentContent(input, maxCommentLength) ??
      (!user && allowAnonymous
        ? validateDisplayName(displayName, maxDisplayNameLength)
        : undefined) ??
      (!user && !allowAnonymous ? "You must sign in to post a comment" : undefined);
    setErrorMsg(message ?? null);
    return !message;
  }

  return {
    input,
    setInput,
    displayName,
    setDisplayName,
    errorMsg,
    setErrorMsg,
    validateContent,
    validateAll,
  };
}

import { useState } from "react";
import { validateCommentContent, validateDisplayName } from "@/core/validation";
import { useThreadSpoolConfig } from "../context/ThreadSpoolContext";
import { useThreadSpoolSession } from "../context/SessionContext";

interface UseCommentInputOptions {
  initialInput?: string;
  initialDisplayName?: string;
}

export function useCommentInput({
  initialInput = "",
  initialDisplayName = "",
}: UseCommentInputOptions = {}) {
  const { viewer } = useThreadSpoolSession();
  const { allowAnonymous, maxCommentLength, maxDisplayNameLength } = useThreadSpoolConfig();

  const [input, setInput] = useState(initialInput);
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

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
      (!viewer && allowAnonymous
        ? validateDisplayName(displayName, maxDisplayNameLength)
        : undefined) ??
      (!viewer && !allowAnonymous ? "You must sign in to post a comment" : undefined);
    setErrorMsg(message ?? null);
    return !message;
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

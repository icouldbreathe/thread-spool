import { useState, useEffect } from "react";
import {
  validateCommentContent,
  validateDisplayName,
} from "@/core/validation";
import { getErrorMessage, ValidationError } from "@/core/errors";
import { useThreadSpoolConfig } from "../context/ThreadSpoolContext";
import { useThreadSpoolSession } from "../context/SessionContext";

interface UseCommentInputOptions {
  initialInput?: string;
  initialDisplayName?: string;
  draftEnabled?: boolean;
}

export function useCommentInput({
  initialInput = "",
  initialDisplayName = "",
  draftEnabled = false,
}: UseCommentInputOptions = {}) {
  const { viewer } = useThreadSpoolSession();
  const { allowAnonymous, maxCommentLength, maxDisplayNameLength } =
    useThreadSpoolConfig();
  const [input, setInput] = useState(initialInput);
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (draftEnabled && typeof window !== "undefined") {
      const savedDraft = localStorage.getItem("commentDraft");
      if (!savedDraft) return;
      const { input, displayName } = JSON.parse(savedDraft);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setInput(input);
      if (viewer) return;
      setDisplayName(displayName);
    }
  }, [draftEnabled, viewer]);

  useEffect(() => {
    if (!draftEnabled || typeof window === "undefined") return;
    const savedAt = new Date().toISOString();
    const data = { input, displayName, savedAt };
    localStorage.setItem("commentDraft", JSON.stringify(data));
  }, [draftEnabled, input, displayName]);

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

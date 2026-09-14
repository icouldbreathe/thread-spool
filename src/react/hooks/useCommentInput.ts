import { useState, useEffect } from "react";
import { useStore } from "@nanostores/react";
import { $user } from "@/stores/authStore";
import {
  validateCommentContent,
  validateDisplayName,
  validateEmail,
} from "@/core/validation";
import { getErrorMessage, ValidationError } from "@/core/errors";
import { useThreadSpoolConfig } from "../context/ThreadSpoolContext";

interface UseCommentInputOptions {
  initialInput?: string;
  initialDisplayName?: string;
  initialEmail?: string;
  draftEnabled?: boolean;
}

export function useCommentInput({
  initialInput = "",
  initialDisplayName = "",
  initialEmail = "",
  draftEnabled = false,
}: UseCommentInputOptions = {}) {
  const user = useStore($user);
  const { allowAnonymous, maxCommentLength, maxDisplayNameLength } =
    useThreadSpoolConfig();
  const [input, setInput] = useState(initialInput);
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [email, setEmail] = useState(initialEmail);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (draftEnabled) {
      const savedDraft = localStorage.getItem("commentDraft");
      if (!savedDraft) return;
      const { input, displayName, email } = JSON.parse(savedDraft);
      setInput(input);
      if (user) return;
      setDisplayName(displayName);
      setEmail(email);
    }
  }, [draftEnabled, user]);

  useEffect(() => {
    if (!draftEnabled || typeof window === "undefined") return;
    const savedAt = new Date().toISOString();
    const data = { input, displayName, email, savedAt };
    localStorage.setItem("commentDraft", JSON.stringify(data));
  }, [draftEnabled, input, displayName, email]);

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
      if (!user && allowAnonymous) {
        validateEmail(email);
        validateDisplayName(displayName, maxDisplayNameLength);
      }
      if (!user && !allowAnonymous) {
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
    email,
    setEmail,
    errorMsg,
    setErrorMsg,
    successMsg,
    setSuccessMsg,
    validate,
    validateContent,
    validateAll,
  };
}

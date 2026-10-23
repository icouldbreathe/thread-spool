/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext } from "react";
import type { useCommentInput } from "../hooks/useCommentInput";
import type { useSubmitComment } from "../hooks/useSubmitComment";
import type { ThreadSpoolViewer } from "@/core/types";

type UseCommentInputReturn = ReturnType<typeof useCommentInput>;
type UseSubmitCommentReturn = ReturnType<typeof useSubmitComment>;

interface CommentFormContextProps
  extends UseCommentInputReturn, UseSubmitCommentReturn {
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  viewer: ThreadSpoolViewer | null;
  onSignOut?: () => void | Promise<void>;
}

const CommentFormContext = createContext<CommentFormContextProps | undefined>(
  undefined
);

export const CommentFormProvider = CommentFormContext.Provider;

export function useCommentForm() {
  const ctx = useContext(CommentFormContext);
  if (!ctx) {
    throw new Error("useCommentForm must be used within a CommentFormProvider");
  }
  return ctx;
}

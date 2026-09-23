import { createContext, useContext } from "react";
import type { useCommentInput } from "../hooks/useCommentInput";
import type { useSubmitComment } from "../hooks/useSubmitComment";
import type { useAuth } from "../hooks/useAuth";
import type { User } from "@supabase/supabase-js";

type UseCommentInputReturn = ReturnType<typeof useCommentInput>;
type UseSubmitCommentReturn = ReturnType<typeof useSubmitComment>;
type UseAuthReturn = ReturnType<typeof useAuth>;

interface CommentFormContextProps
  extends UseCommentInputReturn, UseSubmitCommentReturn, UseAuthReturn {
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  user: User | null;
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

import type { ComponentType } from "react";
import type { Comment } from "@/core/models/comment";

export interface CommentContentProps {
  /** The comment whose body is shown. */
  comment: Comment;
  /** A class for the element holding the body. */
  className?: string;
}

export interface SignInPromptProps {
  onSignIn: () => void | Promise<void>;
  className?: string;
}

export interface ThreadSpoolClassNames {
  root?: string;
  comment?: string;
  form?: string;
  reply?: string;
}

export interface ThreadSpoolComponents {
  CommentContent?: ComponentType<CommentContentProps>;
  SignInPrompt?: ComponentType<SignInPromptProps>;
}

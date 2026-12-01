import type { ComponentType } from "react";
import type { Comment } from "@/core/models/comment";

export interface CommentContentProps {
  comment: Comment;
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

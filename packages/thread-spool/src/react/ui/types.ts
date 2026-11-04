import type { ComponentType } from "react";
import type { Comment, CommentAuthor } from "@/core/models/comment";

export interface AvatarProps {
  author: CommentAuthor;
  size: number;
  className?: string;
}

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
  Avatar?: ComponentType<AvatarProps>;
  CommentContent?: ComponentType<CommentContentProps>;
  SignInPrompt?: ComponentType<SignInPromptProps>;
}

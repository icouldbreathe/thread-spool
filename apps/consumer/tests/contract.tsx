import { OperationError, type OperationErrorKind, type OperationErrorOptions } from "@icouldbreathe/thread-spool";
import type {
  AvatarProps,
  CommentContentProps,
  SignInPromptProps,
  ThreadSpoolClassNames,
  ThreadSpoolComponents,
  ThreadSpoolProps,
  ThreadSpoolConfig,
} from "@icouldbreathe/thread-spool";

// This file is checked independently against the package's public declarations,
// including library declarations (skipLibCheck:false), never against src/.
const Avatar = ({ author, size, className }: AvatarProps) => <span className={className} style={{ width: size, height: size }}>{author.displayName}</span>;
const CommentContent = ({ comment, className }: CommentContentProps) => <div className={className}>{comment.body.source.value}</div>;
const SignInPrompt = ({ onSignIn, className }: SignInPromptProps) => <button className={className} onClick={() => void onSignIn()}>Sign in</button>;

export const classNames: ThreadSpoolClassNames = { root: "host-root", comment: "host-comment", form: "host-form", reply: "host-reply" };
export const components: ThreadSpoolComponents = { Avatar, CommentContent, SignInPrompt };
export const customization: Pick<ThreadSpoolProps, "classNames" | "components"> = { classNames, components };

const failureKind: OperationErrorKind = "invalid-input";
const failureOptions: OperationErrorOptions = { userMessage: "Translated validation", cause: new Error("backend") };
export const failure = new OperationError(failureKind, failureOptions);
// @ts-expect-error Backend-specific codes are not shared failure meanings.
new OperationError("character-limit");

export const freshnessConfig: ThreadSpoolConfig = { allowAnonymous: true, commentsStaleTimeMs: 60_000 };

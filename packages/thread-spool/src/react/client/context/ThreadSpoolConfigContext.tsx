/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { THREAD_SPOOL_DEFAULTS } from "@/core/defaults";
import type { ThreadSpoolConfig } from "@/core/config";

type ResolvedThreadSpoolConfig = Required<ThreadSpoolConfig>;
const ThreadSpoolConfigContext = createContext<ResolvedThreadSpoolConfig | null>(null);

export function ThreadSpoolConfigProvider({
  config,
  children,
}: {
  config?: ThreadSpoolConfig;
  children: ReactNode;
}) {
  const resolvedConfig = useMemo<ResolvedThreadSpoolConfig>(() => {
    const values = { ...THREAD_SPOOL_DEFAULTS, ...config };
    for (const key of Object.keys(
      THREAD_SPOOL_DEFAULTS,
    ) as (keyof typeof THREAD_SPOOL_DEFAULTS)[]) {
      if (values[key] === undefined) Object.assign(values, { [key]: THREAD_SPOOL_DEFAULTS[key] });
    }
    for (const key of [
      "commentsPerPage",
      "replyFetchSize",
      "replyRevealIncrement",
      "replyPreviewSize",
      "maxIndentationDepth",
      "maxReplyDepth",
      "collapsedCommentLines",
    ] as const) {
      const value = values[key];
      if (key === "maxReplyDepth" && value === null) continue;
      const minimum =
        key === "commentsPerPage" ||
        key === "replyFetchSize" ||
        key === "replyRevealIncrement" ||
        key === "collapsedCommentLines"
          ? 1
          : 0;
      if (typeof value !== "number" || !Number.isInteger(value) || value < minimum) {
        throw new Error(`Invalid ThreadSpool configuration: ${key}`);
      }
    }
    if (!isSortOptions(values.sortOptions)) {
      throw new Error("Invalid ThreadSpool configuration: sortOptions");
    }
    if (!isFormHelp(values.formHelp)) {
      throw new Error("Invalid ThreadSpool configuration: formHelp");
    }
    if (!["all", "first", "none"].includes(values.profiles)) {
      throw new Error("Invalid ThreadSpool configuration: profiles");
    }
    if (!isIdentityProviders(values.identityProviders)) {
      throw new Error("Invalid ThreadSpool configuration: identityProviders");
    }
    return values;
  }, [config]);

  return (
    <ThreadSpoolConfigContext.Provider value={resolvedConfig}>
      {children}
    </ThreadSpoolConfigContext.Provider>
  );
}

/** At least one order, each named, none offered twice, and newest among them. */
function isSortOptions(options: ResolvedThreadSpoolConfig["sortOptions"]): boolean {
  return (
    Array.isArray(options) &&
    options.length > 0 &&
    options.every((option) => Boolean(option?.value) && Boolean(option?.label)) &&
    new Set(options.map((option) => option.value)).size === options.length &&
    options.some((option) => option.value === "newest")
  );
}

/** Null, or one section or both, each with a title and something under it. */
function isFormHelp(help: ResolvedThreadSpoolConfig["formHelp"]): boolean {
  if (help === null) return true;
  if (!help) return false;
  const { information, formatting } = help;
  if (information === undefined && formatting === undefined) return false;
  if (information !== undefined && !(information?.title && information.body)) return false;
  if (formatting === undefined) return true;
  return (
    Boolean(formatting?.title) &&
    Array.isArray(formatting.formats) &&
    formatting.formats.length > 0 &&
    formatting.formats.every((format) => Boolean(format?.label) && Boolean(format?.syntax))
  );
}

/** A label for each provider listed, and a URL for each logo given. */
function isIdentityProviders(providers: ResolvedThreadSpoolConfig["identityProviders"]): boolean {
  const isFilled = (value: unknown) => typeof value === "string" && value !== "";
  return (
    typeof providers === "object" &&
    providers !== null &&
    !Array.isArray(providers) &&
    Object.values(providers).every(
      (provider) =>
        isFilled(provider?.label) && (provider.iconUrl === undefined || isFilled(provider.iconUrl)),
    )
  );
}

export function useThreadSpoolConfig() {
  const config = useContext(ThreadSpoolConfigContext);

  if (!config) {
    throw new Error("useThreadSpoolConfig must be used within a ThreadSpoolProvider");
  }

  return config;
}

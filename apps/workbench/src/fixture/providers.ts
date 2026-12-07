import type { ThreadSpoolConfig } from "@icouldbreathe/thread-spool";

// Logos from Simple Icons (simpleicons.org), supplied as a host would supply its own. They
// load from the jsDelivr CDN, so they need network access; the version is pinned.
const simpleIcon = (slug: string) =>
  `https://cdn.jsdelivr.net/npm/simple-icons@15.22.0/icons/${slug}.svg`;

/**
 * Label and logo for the popular providers, keyed by provider id. The datasets' profiles are
 * on github and gitlab; the edge-case dataset's `example-sso` is left out on purpose, to show
 * a provider with no label or icon.
 */
export const popularProviders = {
  google: { label: "Google", iconUrl: simpleIcon("google") },
  github: { label: "GitHub", iconUrl: simpleIcon("github") },
  gitlab: { label: "GitLab", iconUrl: simpleIcon("gitlab") },
  facebook: { label: "Facebook", iconUrl: simpleIcon("facebook") },
  x: { label: "X", iconUrl: simpleIcon("x") },
  apple: { label: "Apple", iconUrl: simpleIcon("apple") },
  slack: { label: "Slack", iconUrl: simpleIcon("slack") },
} satisfies NonNullable<ThreadSpoolConfig["identityProviders"]>;

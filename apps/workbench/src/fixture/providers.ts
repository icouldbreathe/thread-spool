import type { ThreadSpoolConfig } from "@icouldbreathe/thread-spool";

// Logos from Simple Icons (simpleicons.org), supplied as a host would supply its own. They
// load from the jsDelivr CDN, so they need network access; the version is pinned.
const simpleIcon = (slug: string) =>
  `https://cdn.jsdelivr.net/npm/simple-icons@15.22.0/icons/${slug}.svg`;
// Email is no brand and has no logo there, so it draws an envelope. The view box is cut to
// the drawing: space inside it would count as part of the image and lift the envelope.
const envelopeIcon = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 3 24 18"><path d="M2 3h20a2 2 0 0 1 2 2v.5L12 13 0 5.5V5a2 2 0 0 1 2-2zM0 8l12 7.5L24 8v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2z"/></svg>',
)}`;

/**
 * Label and logo for the popular providers, keyed by provider id. The datasets' own providers
 * are github, gitlab, google and email; the edge-case dataset's `example-sso` is left out on
 * purpose, to show a provider with no label or icon.
 */
export const popularProviders = {
  google: { label: "Google", iconUrl: simpleIcon("google") },
  github: { label: "GitHub", iconUrl: simpleIcon("github") },
  gitlab: { label: "GitLab", iconUrl: simpleIcon("gitlab") },
  facebook: { label: "Facebook", iconUrl: simpleIcon("facebook") },
  x: { label: "X", iconUrl: simpleIcon("x") },
  apple: { label: "Apple", iconUrl: simpleIcon("apple") },
  slack: { label: "Slack", iconUrl: simpleIcon("slack") },
  email: { label: "Email", iconUrl: envelopeIcon },
} satisfies NonNullable<ThreadSpoolConfig["identityProviders"]>;

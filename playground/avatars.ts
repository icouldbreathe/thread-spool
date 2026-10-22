// Deterministic fixture images keep mock mode independent of external services.
export function playgroundAvatar(initial: string): string {
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><rect width="32" height="32" rx="16" fill="#2563eb"/><text x="16" y="22" text-anchor="middle" font-family="sans-serif" font-size="20" fill="white">${initial}</text></svg>`)}`;
}

export function consumerUrl(
  args: Record<string, string | number | boolean | null> = {},
  independent = false,
) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(args)) params.set(name, String(value));
  if (independent) params.set("independent", "true");
  return "/?" + params;
}

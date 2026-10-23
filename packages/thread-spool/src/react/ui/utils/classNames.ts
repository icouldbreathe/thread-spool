export function joinClasses(...values: (string | undefined)[]): string {
  return values.filter(Boolean).join(" ");
}

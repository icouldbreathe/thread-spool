export const validateDisplayName = (name: string, maxLength: number): string | undefined => {
  const trimmed = name.trim();
  if (trimmed.length > maxLength) {
    return `Name cannot exceed ${maxLength} characters`;
  }
  if (trimmed.length === 0) {
    return "Name cannot be empty";
  }
  // Refuses anything that looks like a tag, such as `<b>`. Not a security check: names are
  // shown as plain text.
  if (/<[^>]*>/.test(trimmed)) {
    return "Name contains invalid characters";
  }
};

export const validateCommentContent = (content: string, maxLength: number): string | undefined => {
  const trimmed = content.trim();
  if (trimmed.length > maxLength) {
    return `Comment cannot exceed ${maxLength} characters`;
  }
  if (trimmed.length === 0) {
    return "Comment cannot be empty";
  }
};

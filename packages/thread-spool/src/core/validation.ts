import { ValidationError } from "./errors";

export const validateDisplayName = (name: string, maxLength: number): void => {
  const trimmed = name.trim();
  if (trimmed.length > maxLength) {
    throw new ValidationError(`Name cannot exceed ${maxLength} characters`);
  }
  if (trimmed.length === 0) {
    throw new ValidationError("Name cannot be empty");
  }
  // Basic XSS prevention
  if (/<[^>]*>/.test(trimmed)) {
    throw new ValidationError("Name contains invalid characters");
  }
};

export const validateCommentContent = (
  content: string,
  maxLength: number
): void => {
  const trimmed = content.trim();
  if (trimmed.length > maxLength) {
    throw new ValidationError(`Comment cannot exceed ${maxLength} characters`);
  }
  if (trimmed.length === 0) {
    throw new ValidationError("Comment cannot be empty");
  }
};

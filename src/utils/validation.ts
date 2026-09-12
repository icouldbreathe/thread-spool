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

export const validateEmail = (email: string): void => {
  const trimmed = email.trim();
  if (!trimmed) {
    throw new ValidationError("Email cannot be empty");
  }
  if (trimmed.length > 254) {
    throw new ValidationError("Email cannot exceed 254 characters");
  }
  // Basic email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed)) {
    throw new ValidationError("Invalid email format");
  }
};

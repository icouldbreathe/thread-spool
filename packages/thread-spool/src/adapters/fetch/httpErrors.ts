import { ApiError, AuthError, NotFoundError, RateLimitError, ServerError, ValidationError } from "@/core/errors";

export const handleHttpError = (status: number, data: unknown): never => {
  const message =
    (data && typeof data === "object" && "error" in data
      ? String(data.error)
      : null) || `HTTP Error ${status}`;

  if (status === 401 || status === 403) {
    throw new AuthError(message, status);
  }
  if (status === 404) {
    throw new NotFoundError(message);
  }
  if (status === 429) {
    throw new RateLimitError(message);
  }
  if (status >= 400 && status < 500) {
    throw new ValidationError(message, data);
  }
  if (status >= 500) {
    throw new ServerError(message, status);
  }

  throw new ApiError(message, status, data);
};

// Custom Error Classes
export class AppError extends Error {
  public userFriendlyMessage: string =
    "Something went wrong. Please try again.";
  public retryable: boolean = true;
  public code?: string;
  public status?: number;
  public data?: any;

  constructor(
    message: string,
    code?: string,
    status?: number,
    data?: any
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
    this.data = data;
  }
}

export class NetworkError extends AppError {
  constructor(
    message: string = "Network error",
    code: string = "NETWORK_ERROR"
  ) {
    super(message, code);
    this.name = "NetworkError";
    this.userFriendlyMessage =
      code === "OFFLINE"
        ? "You appear to be offline."
        : "Unable to reach the server. Please try again.";
  }
}

export class ApiError extends AppError {
  constructor(message: string, status: number, data?: any) {
    super(message, "API_ERROR", status, data);
    this.name = "ApiError";
    if (status >= 500)
      this.userFriendlyMessage =
        "The server encountered an error. Please try again.";
    else if (status >= 400) {
      this.userFriendlyMessage = "Invalid request. Please check your input.";
      this.retryable = false;
    }
  }
}

export class AuthError extends ApiError {
  constructor(message: string = "Unauthorized", status: number = 401) {
    super(message, status);
    this.name = "AuthError";
    this.userFriendlyMessage =
      status === 401
        ? "Please sign in to continue."
        : "You don't have permission to do that.";
    this.retryable = false;
  }
}

export class ValidationError extends ApiError {
  constructor(message: string, data?: any) {
    super(message, 400, data);
    this.name = "ValidationError";
    this.userFriendlyMessage = "Invalid request. Please check your input.";
    this.retryable = false;
  }
}

export class NotFoundError extends ApiError {
  constructor(message: string = "Not found") {
    super(message, 404);
    this.name = "NotFoundError";
    this.userFriendlyMessage = "The requested resource was not found.";
    this.retryable = false;
  }
}

export class RateLimitError extends ApiError {
  constructor(message: string = "Too many requests") {
    super(message, 429);
    this.name = "RateLimitError";
    this.userFriendlyMessage =
      "Too many requests. Please try again in a moment.";
  }
}

export class ServerError extends ApiError {
  constructor(message: string = "Server error", status: number = 500) {
    super(message, status);
    this.name = "ServerError";
    this.userFriendlyMessage =
      "The server encountered an error. Please try again.";
  }
}

export const getErrorMessage = (e: unknown) =>
  e instanceof Error ? e.message : "An unexpected error occurred";

export const handleFetchError = (error: Error): never => {
  // Don't transform AbortErrors - let them bubble up to be handled by the caller
  if (error.name === "AbortError") {
    throw error;
  }

  if (typeof window !== "undefined" && !navigator.onLine) {
    throw new NetworkError("Offline", "OFFLINE");
  }
  throw new NetworkError("Server unreachable", "UNREACHABLE");
};

export const handleHttpError = (status: number, data: any): never => {
  const message = data?.error || `HTTP Error ${status}`;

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

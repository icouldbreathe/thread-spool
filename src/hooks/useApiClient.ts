import { useCallback, useState, useRef, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { API_DEFAULT_HEADERS } from "../utils/api";
import { handleFetchError, handleHttpError, ApiError } from "../utils/errors";

const isDev = import.meta.env.DEV;
type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";

export function useApiClient() {
  const [loading, setLoading] = useState(false);
  const activeRequests = useRef<Set<AbortController>>(new Set());
  const requestCount = useRef(0);

  // Abort all ongoing requests on unmount
  useEffect(() => {
    return () => {
      activeRequests.current.forEach(ac => ac.abort());
      activeRequests.current.clear();
    };
  }, []);

  const getAuthHeaders = useCallback(async (): Promise<
    Record<string, string>
  > => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) {
      return {};
    }
    return {
      Authorization: `Bearer ${session.access_token}`,
    };
  }, []);

  const request = useCallback(
    async <T>(
      endpoint: string,
      method: HttpMethod,
      body?: unknown,
      options?: { signal?: AbortSignal }
    ): Promise<T> => {
      const ac = new AbortController();
      activeRequests.current.add(ac);

      const externalSignal = options?.signal;
      let externalAbortHandler: (() => void) | null = null;
      if (externalSignal) {
        externalAbortHandler = () => ac.abort((externalSignal as any).reason);
        if (externalSignal.aborted) {
          ac.abort((externalSignal as any).reason);
        } else {
          externalSignal.addEventListener("abort", externalAbortHandler);
        }
      }

      // Increment request count to show loading state
      requestCount.current++;
      setLoading(true);

      try {
        const authHeaders = await getAuthHeaders();
        const response = await fetch(endpoint, {
          method,
          headers: {
            ...API_DEFAULT_HEADERS,
            ...authHeaders,
          },
          ...(body ? { body: JSON.stringify(body) } : {}),
          signal: ac.signal,
        }).catch(handleFetchError);

        // Handle 204 No Content - success with empty body
        if (response.status === 204) {
          return {} as T;
        }

        const contentType = response.headers.get("content-type");
        const isJson = contentType?.includes("application/json");
        let data: any;

        if (isJson) {
          try {
            data = await response.json();
          } catch {
            throw new ApiError("Invalid JSON response", response.status);
          }
        } else {
          const text = await response.text();
          if (!response.ok) {
            data = { error: text || `HTTP ERROR: ${response.status}` };
          } else {
            throw new ApiError(
              "Expected JSON response but got non-JSON content",
              response.status
            );
          }
        }

        if (!response.ok) {
          handleHttpError(response.status, data);
        }

        return data as T;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          // Request was aborted, this is not an actual error.
          if (isDev) console.log("Request aborted");
          throw err; // Re-throw so the caller knows to stop.
        }

        console.error(`API Client Error (${method} ${endpoint}):`, err);
        throw err; // Re-throw to allow caller to handle it
      } finally {
        // Detach external abort listener if attached to avoid leaks
        if (externalSignal && externalAbortHandler) {
          externalSignal.removeEventListener("abort", externalAbortHandler);
        }
        // Clean up this request's abort controller
        activeRequests.current.delete(ac);

        // Decrement request count and update loading state
        requestCount.current--;
        if (requestCount.current === 0) {
          setLoading(false);
        }
      }
    },
    [getAuthHeaders]
  );

  return {
    loading,
    get: useCallback(
      <T>(endpoint: string, options?: { signal?: AbortSignal }) =>
        request<T>(endpoint, "GET", undefined, options),
      [request]
    ),
    post: useCallback(
      <T>(endpoint: string, body: unknown) =>
        request<T>(endpoint, "POST", body),
      [request]
    ),
    put: useCallback(
      <T>(endpoint: string, body: unknown) => request<T>(endpoint, "PUT", body),
      [request]
    ),
    del: useCallback(
      <T>(endpoint: string, body: unknown) =>
        request<T>(endpoint, "DELETE", body),
      [request]
    ),
  };
}

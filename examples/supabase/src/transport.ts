import { normalizeThreadSpoolError, isThreadSpoolErrorCode } from "@icouldbreathe/thread-spool";
import type {
  ThreadSpoolErrorCode,
  NormalizeThreadSpoolErrorOptions,
} from "@icouldbreathe/thread-spool";
import type { SupabaseClient } from "@supabase/supabase-js";

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const sqlErrorCodes = new Map<string, ThreadSpoolErrorCode>([
  ["PT400", "invalid-input"],
  ["22P02", "invalid-input"],
  ["PT401", "unauthenticated"],
  ["PT403", "forbidden"],
  ["42501", "forbidden"],
  ["PT404", "not-found"],
]);

/** Unwraps both SDK result shapes while preserving the original failure as cause. */
async function unwrapSupabaseResult(
  { data, error, status = 0 }: { data: unknown; error: unknown; status?: number },
  signal?: AbortSignal,
): Promise<unknown> {
  signal?.throwIfAborted();
  if (!error) return data;

  let payload: unknown = error;
  if (record(error) && error.context instanceof Response) {
    status = error.context.status;
    try {
      const body: unknown = await error.context.json();
      payload = record(body) ? body.error : undefined;
    } catch {
      // Non-JSON failure responses still use the HTTP status fallback.
      payload = undefined;
    }
    signal?.throwIfAborted();
  }

  const details = record(payload) ? payload : {};
  const options: NormalizeThreadSpoolErrorOptions = { status };
  if (details.details === "invalid-continuation") {
    options.code = "invalid-continuation";
  } else if (isThreadSpoolErrorCode(details.kind)) {
    options.code = details.kind;
    options.userMessage = typeof details.message === "string" ? details.message : undefined;
  } else {
    options.code = sqlErrorCodes.get(typeof details.code === "string" ? details.code : "");
  }
  throw normalizeThreadSpoolError(error, options);
}

export function createTransport(client: SupabaseClient) {
  async function rpc(
    name: string,
    args: Record<string, unknown>,
    signal?: AbortSignal,
  ): Promise<unknown> {
    signal?.throwIfAborted();
    let request = client.rpc(name, args).retry(false);
    if (signal) request = request.abortSignal(signal);
    return unwrapSupabaseResult(await request, signal);
  }

  async function write(
    operation: "create" | "update" | "delete",
    input: Record<string, unknown>,
    signal?: AbortSignal,
  ): Promise<unknown> {
    signal?.throwIfAborted();
    const data = await unwrapSupabaseResult(
      await client.functions.invoke("comments-write", {
        body: { operation, input },
        signal,
      }),
      signal,
    );
    if (!record(data)) throw new Error("Invalid Supabase comment response");
    return data.data;
  }

  return { rpc, write };
}

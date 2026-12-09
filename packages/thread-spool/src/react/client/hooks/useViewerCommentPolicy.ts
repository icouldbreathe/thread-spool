import { useQuery } from "@tanstack/react-query";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import { useThreadSpoolSession } from "../context/SessionContext";
import { useThreadSpoolConfig } from "../context/ThreadSpoolConfigContext";
import { viewerPolicyOptions } from "../queries";

export function useViewerCommentPolicy({ enabled = true }: { enabled?: boolean } = {}) {
  const adapter = useThreadSpoolAdapter();
  const { sessionKey } = useThreadSpoolSession();
  const { policyCacheTimeMs } = useThreadSpoolConfig();

  return useQuery({
    ...viewerPolicyOptions(adapter, sessionKey, policyCacheTimeMs),
    throwOnError: false,
    enabled,
  });
}

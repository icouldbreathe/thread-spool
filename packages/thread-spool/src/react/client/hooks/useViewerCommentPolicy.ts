import { useQuery } from "@tanstack/react-query";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import { useThreadSpoolSession } from "../context/SessionContext";
import { useThreadSpoolConfig } from "../context/ThreadSpoolContext";
import type { ViewerCommentPolicy } from "@/core/types";

export function useViewerCommentPolicy() {
  const adapter = useThreadSpoolAdapter();
  const { sessionKey } = useThreadSpoolSession();
  const { policyCacheTimeMs } = useThreadSpoolConfig();

  return useQuery<ViewerCommentPolicy, Error>({
    queryKey: ["viewerPolicy", sessionKey],
    queryFn: ({ signal }) => adapter.getViewerCommentPolicy(signal),
    staleTime: policyCacheTimeMs,
  });
}

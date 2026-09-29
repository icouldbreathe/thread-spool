import { useQuery } from "@tanstack/react-query";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import { useThreadSpoolSession } from "../context/SessionContext";
import type { ViewerCommentPolicy } from "@/core/types";

export function useViewerCommentPolicy() {
  const adapter = useThreadSpoolAdapter();
  const { sessionKey } = useThreadSpoolSession();

  return useQuery<ViewerCommentPolicy, Error>({
    queryKey: ["viewerPolicy", sessionKey],
    queryFn: ({ signal }) => adapter.getViewerCommentPolicy(signal),
    staleTime: 5 * 60 * 1000,
  });
}

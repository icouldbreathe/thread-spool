import { useQuery } from "@tanstack/react-query";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import { useDiscussionId } from "../context/DiscussionContext";
import { useThreadSpoolSession } from "../context/SessionContext";
import { useThreadSpoolConfig } from "../context/ThreadSpoolConfigContext";
import { viewerOptions } from "../queries";

/** What the signed-in person may do in this discussion, from the comment backend. */
export function useViewer({ enabled = true }: { enabled?: boolean } = {}) {
  const adapter = useThreadSpoolAdapter();
  const discussionId = useDiscussionId();
  const { sessionKey } = useThreadSpoolSession();
  const { viewerCacheTimeMs } = useThreadSpoolConfig();

  return useQuery({
    ...viewerOptions(adapter, sessionKey, discussionId, viewerCacheTimeMs),
    throwOnError: false,
    enabled,
  });
}

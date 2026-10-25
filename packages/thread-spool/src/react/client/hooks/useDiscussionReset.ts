import { threadSpoolKeys } from "../queries";
import { useQueryClient } from "@tanstack/react-query";
import { useThreadSpoolSession } from "../context/SessionContext";

export function useDiscussionReset(discussionId: string) {
  const queryClient = useQueryClient();
  const { sessionKey } = useThreadSpoolSession();

  // Resetting the boundary re-renders with refetched data instead of
  // reloading the page. refetchQueries (not invalidateQueries) because the
  // content observers are unmounted while the boundary shows the fallback:
  // an invalidation would trigger no refetch at all, whereas refetch starts
  // the fetch immediately, so the remounted content subscribes to the
  // in-flight fetch.
  const onReset = () => {
    void Promise.all([
      queryClient.refetchQueries({
        queryKey: threadSpoolKeys.comments(discussionId),
      }),
      queryClient.refetchQueries({
        queryKey: threadSpoolKeys.replies(discussionId),
      }),
      queryClient.refetchQueries({
        queryKey: threadSpoolKeys.viewerPolicy(sessionKey),
      }),
    ]);
  };

  return onReset;
}

import { threadSpoolKeys } from "../queries";
import { useQueryClient } from "@tanstack/react-query";
import { useThreadSpoolSession } from "../context/SessionContext";

export function useDiscussionReset(discussionId: string) {
  const queryClient = useQueryClient();
  const { sessionKey } = useThreadSpoolSession();

  // `refetchQueries`, because `invalidateQueries` refetches only queries in use, and none is
  // while the error boundary shows its fallback. The content joins this fetch as it remounts.
  const onReset = () => {
    void Promise.all([
      queryClient.refetchQueries({
        queryKey: threadSpoolKeys.comments(discussionId),
      }),
      queryClient.refetchQueries({
        queryKey: threadSpoolKeys.viewer(sessionKey, discussionId),
      }),
    ]);
  };

  return onReset;
}

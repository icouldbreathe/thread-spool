import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import { useThreadSpoolSession } from "../context/SessionContext";
import { useThreadSpoolConfig } from "../context/ThreadSpoolContext";
import { viewerPolicyOptions } from "../queries";

export function useViewerCommentPolicy() {
  const adapter = useThreadSpoolAdapter();
  const { sessionKey } = useThreadSpoolSession();
  const { policyCacheTimeMs } = useThreadSpoolConfig();

  const query = useQuery({
    ...viewerPolicyOptions(adapter, sessionKey, policyCacheTimeMs),
    throwOnError: false,
  });
  const { error, isError, errorUpdatedAt } = query;
  useEffect(() => {
    if (!isError) return;
    console.error("Failed to load viewer policy:", error);
  }, [error, isError, errorUpdatedAt]);
  return query;
}

import { createContext, useContext, type ReactNode } from "react";
import type { CommentApi } from "@/core/types";

const CommentApiContext = createContext<CommentApi | null>(null);

export function CommentApiProvider({
  api,
  children,
}: {
  api: CommentApi;
  children: ReactNode;
}) {
  return (
    <CommentApiContext.Provider value={api}>
      {children}
    </CommentApiContext.Provider>
  );
}

export function useCommentApi(): CommentApi {
  const api = useContext(CommentApiContext);
  if (!api) {
    throw new Error("useCommentApi must be used within a ThreadSpoolProvider");
  }
  return api;
}

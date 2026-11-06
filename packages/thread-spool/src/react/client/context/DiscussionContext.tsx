/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext } from "react";
import type { DiscussionOwner } from "@/core/policy";

export interface DiscussionContextValue {
  discussionId: string;
  discussionOwner?: DiscussionOwner;
}

const DiscussionContext = createContext<DiscussionContextValue | undefined>(undefined);

export const DiscussionProvider = DiscussionContext.Provider;

export function useDiscussion() {
  const value = useContext(DiscussionContext);
  if (!value) throw new Error("useDiscussion must be used within a DiscussionProvider");
  return value;
}

export function useDiscussionId(): string {
  return useDiscussion().discussionId;
}

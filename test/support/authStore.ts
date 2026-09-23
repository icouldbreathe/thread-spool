import type { User } from "@supabase/supabase-js";
import { atom } from "nanostores";

export const $user = atom<User | null>(null);

export function setMockUser(user: User | null) {
  $user.set(user);
}

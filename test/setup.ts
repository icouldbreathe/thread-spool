import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { setMockUser } from "./support/authStore";
import { supabase } from "./support/supabaseClient";

afterEach(() => {
  cleanup();
  localStorage.clear();
  setMockUser(null);
  vi.clearAllMocks();
  supabase.auth.getSession.mockResolvedValue({ data: { session: null } });
  supabase.auth.signInWithOAuth.mockResolvedValue({ error: null });
  supabase.auth.signInWithOtp.mockResolvedValue({ data: {}, error: null });
  supabase.auth.verifyOtp.mockResolvedValue({ error: null });
  supabase.auth.signOut.mockResolvedValue({ error: null });
});

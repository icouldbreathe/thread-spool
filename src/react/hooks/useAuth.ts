import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabaseClient";
import { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import { $user } from "@/stores/authStore";

export function useAuth(onSignIn?: () => void, onSignOut?: () => void) {
  const user = useStore($user);
  const cleanRedirectUrl = window.location.origin + window.location.pathname;

  async function signInWithGitHub() {
    localStorage.setItem("redirectAfterLogin", cleanRedirectUrl);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: cleanRedirectUrl },
    });
    if (error) {
      console.error("GitHub sign-in error:", error.message);
    }
  }

  async function signInWithEmail(name: string, email: string) {
    localStorage.setItem("redirectAfterLogin", cleanRedirectUrl);

    const { data, error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: cleanRedirectUrl,
        data: {
          user_name: name.trim().split(" ").join("").toLowerCase(),
          name: name.trim().split(" ")[0],
          full_name: name.trim(),
        },
      },
    });
    if (error) {
      console.error("Email sign-in error:", error.message);
      throw new Error(error.message);
    }
  }

  async function verifyOtp(token: string, email: string) {
    const { error } = await supabase.auth.verifyOtp({
      token,
      type: "email",
      email,
    });
    if (error) {
      throw new Error(error.message);
    }
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Sign-out error:", error.message);
    } else {
      onSignOut?.();
    }
  }

  return {
    user,
    signInWithGitHub,
    signInWithEmail,
    verifyOtp,
    signOut,
  };
}

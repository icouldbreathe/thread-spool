import { useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { $user } from "@/stores/authStore";

export default function AuthHandler() {
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      $user.set(session?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        $user.set(session?.user ?? null);

        // If the user just signed in, check if we need to scroll.
        if (event === "SIGNED_IN") {
          const redirectUrl = localStorage.getItem("redirectAfterLogin");
          // We check if the current URL matches the one stored before the redirect.
          if (redirectUrl && window.location.href.startsWith(redirectUrl)) {
            document.getElementById("comments")?.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });

            // Clean up the item to prevent scrolling on future page loads.
            localStorage.removeItem("redirectAfterLogin");
          }
        }
      }
    );

    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, []);

  return null;
}

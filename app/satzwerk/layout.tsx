"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SatzwerkLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      const supabase = createClient();
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        router.replace("/login");
        return;
      }
      // Ensure profile exists (covers magic-link signups)
      const { data: userData } = await supabase.auth.getUser();
      const user = userData?.user;
      if (user) {
        try {
          // Check if user logged in with password vs magic link
          // If they have app_metadata.provider === 'email' and got here through normal login, they likely have password
          const hasPasswordProvider = user.app_metadata?.provider === 'email' && 
                                     user.app_metadata?.providers?.includes('email');
          
          await supabase.from('profiles').upsert({
            id: user.id,
            first_name: user.user_metadata?.first_name || null,
            last_name: user.user_metadata?.last_name || null,
            // Only set has_password = false for pure magic link signups, otherwise preserve existing value
            ...(hasPasswordProvider ? {} : { has_password: false })
          });
        } catch (e:any) {
          // Ignore any failure
        }
      }
    };
    run();

    // Listen for browser back navigation and log out
    const handlePopState = async () => {
      const supabase = createClient();
      await supabase.auth.signOut();
      if (!cancelled) router.replace("/login");
    };
    window.addEventListener("popstate", handlePopState);
    return () => { cancelled = true; window.removeEventListener("popstate", handlePopState); };
  }, [router]);

  return <>{children}</>;
}

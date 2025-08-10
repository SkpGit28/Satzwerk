"use client";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SignOutButton() {
  const router = useRouter();
  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
  };
  return (
    <button
      className="px-3 py-1 rounded bg-red-600 text-white font-semibold hover:bg-red-700"
      onClick={handleSignOut}
    >
      Sign Out
    </button>
  );
}

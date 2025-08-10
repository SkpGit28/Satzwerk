"use client";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logout = async () => {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      router.push("/login");
    } catch (e: any) {
      setError(e?.message || "Failed to logout");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <Button onClick={logout} disabled={loading} variant={error ? 'destructive' : 'default'}>
        {loading ? 'Logging out...' : 'Logout'}
      </Button>
      {error && <span className="text-xs text-red-500">{error}</span>}
    </div>
  );
}

import Link from "next/link";
import { Button } from "./ui/button";
import { createClient } from "@/lib/supabase/server";
import { LogoutButton } from "./logout-button";
import React from "react";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function AuthButton() {
  const supabase = await createClient();
  const { data: userResp } = await supabase.auth.getUser();
  const user = userResp?.user;

  let passwordAction = "Create Password";
  try {
    if (
      user?.app_metadata?.provider === "email" ||
      user?.user_metadata?.password_created
    ) {
      passwordAction = "Update Password";
    }
  } catch {}

  return user ? (
    <div className="flex items-center gap-4">
      <div className="hidden md:block text-sm text-muted-foreground">
        Hey, {user.email}!{" "}
      </div>
      <div className="relative group">
        <div className="h-9 w-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-medium select-none">
          {user.email?.[0]?.toUpperCase() || "U"}
        </div>
        <div className="absolute right-0 mt-2 w-48 rounded-md border bg-white shadow-md opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-opacity text-sm py-2 z-50">
          <div className="px-4 py-2 font-medium border-b text-xs text-gray-500">
            Account
          </div>
          <button
            type="button"
            className="w-full text-left px-4 py-2 hover:bg-gray-50"
          >
            Personal Information
          </button>
          <button
            type="button"
            className="w-full text-left px-4 py-2 hover:bg-gray-50"
          >
            {passwordAction}
          </button>
        </div>
      </div>
      <LogoutButton />
    </div>
  ) : (
    <div className="flex gap-2">
      <Button asChild size="sm" variant={"outline"}>
        <Link href="/login">Sign in</Link>
      </Button>
      <Button asChild size="sm" variant={"default"}>
        <Link href="/sign-up">Sign up</Link>
      </Button>
    </div>
  );
}

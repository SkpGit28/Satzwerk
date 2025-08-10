"use client";

import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export function LoginForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [cooldown, setCooldown] = useState<number>(0);
  const [justSent, setJustSent] = useState(false);
  const [emailConfirmed, setEmailConfirmed] = useState(false);
  const [showPassword, setShowPassword] = useState(false); // password visibility toggle
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("email_confirmed") === "1") {
        setEmailConfirmed(true);
      }
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    try {
      if (mode === "password") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) {
          if (/Invalid login credentials/i.test(error.message)) {
            setError("Invalid email or password. Please check your credentials.");
            setIsLoading(false);
            return;
          }
          throw error;
        }
        if (data?.user) {
          try {
            // For password login, set has_password = true
            await supabase.from("profiles").upsert({ 
              id: data.user.id,
              has_password: true  // They just logged in with password
            });
          } catch (e: any) {
            // ignore any failure
          }
        }
        router.push("/satzwerk");
        return;
      } else {
        // Client-side magic link (PKCE) flow
        try {
          const { error } = await supabase.auth.signInWithOtp({
            email,
            options: {
              shouldCreateUser: false,
              emailRedirectTo: `${window.location.origin}/api/auth/verify?mode=login&next=${encodeURIComponent(
                "/satzwerk"
              )}`,
            },
          });
          if (error) {
            if (/signups? not allowed|not found|no user/i.test(error.message)) {
              setError("No account found with that email. Please sign up first.");
              return;
            }
            setError(error.message);
            return;
          }
          setJustSent(true);
          setCooldown(30);
        } catch (e: any) {
          setError(e?.message || "Unable to send magic link");
        }
      }
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  // cooldown timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (cooldown > 0) {
      interval = setInterval(() => {
        setCooldown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [cooldown]);

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Login</CardTitle>
          <CardDescription>
            {mode === "password"
              ? "Enter your credentials"
              : justSent
              ? "Check your email for the magic link"
              : "We will email you a magic link"}
          </CardDescription>
          {emailConfirmed && (
            <p className="mt-2 rounded bg-green-50 px-3 py-2 text-xs font-medium text-green-700 border border-green-200">
              Your Email has been confirmed, please login below.
            </p>
          )}
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin}>
            <div className="flex flex-col gap-6">
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="skp@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              {mode === "password" && (
                <div className="grid gap-2">
                  <div className="flex items-center">
                    <Label htmlFor="password">Password</Label>
                    <Link
                      href="/forgot-password"
                      className="ml-auto inline-block text-sm underline-offset-4 hover:underline"
                    >
                      Forgot?
                    </Link>
                  </div>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}
              {mode === "magic" && justSent && (
                <p className="text-xs text-green-600">Magic link has been sent to your email.</p>
              )}
              {error && <p className="text-sm text-red-500">{error}</p>}
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading || (mode === "magic" && cooldown > 0)}
              >
                {isLoading
                  ? mode === "password"
                    ? "Logging in..."
                    : justSent
                    ? "Sending again..."
                    : "Sending link..."
                  : mode === "password"
                  ? "Login"
                  : justSent && cooldown > 0
                  ? `Resend (in ${cooldown}s)`
                  : justSent
                  ? "Resend magic link"
                  : "Send magic link"}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setMode(mode === "password" ? "magic" : "password");
                  setError(null);
                }}
                className="text-xs text-muted-foreground hover:underline"
              >
                {mode === "password"
                  ? "Use magic link instead"
                  : "Use password instead"}
              </button>
            </div>
            <div className="mt-4 text-center text-sm">
              Don&apos;t have an account?{" "}
              <Link
                href="/sign-up"
                className="underline underline-offset-4"
              >
                Sign up
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

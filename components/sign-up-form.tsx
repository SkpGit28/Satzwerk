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
import { useState, useEffect } from "react";
import { Eye, EyeOff } from "lucide-react";

export function SignUpForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [cooldown, setCooldown] = useState<number>(0); // magic link cooldown
  const [justSent, setJustSent] = useState(false); // magic link sent flag
  const [justPasswordSignup, setJustPasswordSignup] = useState(false); // password signup success flag
  const [passwordCooldown, setPasswordCooldown] = useState(0); // password signup cooldown
  const [showRepeatPassword, setShowRepeatPassword] = useState(false); // repeat password visibility toggle
  const router = useRouter();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    if (mode === "password") {
      if (password !== repeatPassword) {
        setError("Passwords do not match");
        setIsLoading(false);
        return;
      }
      
      // Check if user already exists before attempting password signup
      try {
        const resp = await fetch('/api/auth/preflight-user', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data.exists) {
            setError('You already have an account. Please log in instead.');
            setIsLoading(false);
            return;
          }
        }
      } catch (e) {
        console.log('Preflight check failed, proceeding with signup');
      }
      
      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { first_name: firstName, last_name: lastName },
            // Redirect after confirming email to login with banner
            emailRedirectTo: `${window.location.origin}/login?email_confirmed=1`,
          },
        });
        if (error) throw error;
        if (data.user) {
          try {
            await supabase
              .from("profiles")
              .upsert({
                id: data.user.id,
                first_name: firstName,
                last_name: lastName,
                has_password: true, // Password signup
              });
          } catch (e: any) {}
        }
        // Inline success message & cooldown instead of immediate redirect
        setJustPasswordSignup(true);
        setPasswordCooldown(30);
      } catch (error: unknown) {
        setError(error instanceof Error ? error.message : "An error occurred");
      } finally {
        setIsLoading(false);
      }
    } else {
      try {
        // Check if user already exists and is confirmed before sending magic link
        try {
          const resp = await fetch('/api/auth/preflight-user', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email }),
          });
          if (resp.ok) {
            const data = await resp.json();
            if (data.exists) {
              setError('You already have an account. Please log in instead.');
              setIsLoading(false);
              return;
            }
          }
        } catch (e) {
          console.log('Preflight check failed, proceeding with signup');
        }

        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: {
            shouldCreateUser: true,
            data: { first_name: firstName, last_name: lastName },
            emailRedirectTo: `${window.location.origin}/api/auth/verify?mode=signup&next=${encodeURIComponent('/satzwerk')}`,
          },
        });
        if (error) {
          if (/already|exists/i.test(error.message)) {
            setError('You already have an account. Please log in instead.');
            return;
          }
          setError(error.message || 'Unable to send magic link');
          return;
        }
        setJustSent(true);
        setCooldown(30);
        setError(null);
        setIsLoading(false);
      } catch (error: unknown) {
        setError(error instanceof Error ? error.message : "An error occurred");
        setIsLoading(false);
      }
    }
  };

  // Magic link cooldown effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (cooldown > 0) {
      interval = setInterval(() => {
        setCooldown(prev => {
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

  // Password signup cooldown effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (passwordCooldown > 0) {
      interval = setInterval(() => {
        setPasswordCooldown(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [passwordCooldown]);

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Sign up</CardTitle>
          <CardDescription>
            {mode === "magic" && justSent
              ? "Check your email for the verification link"
              : "Create a new account"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignUp}>
            <div className="flex flex-col gap-6">
              <div className="grid gap-2 md:grid-cols-2 md:gap-4">
                <div>
                  <Label htmlFor="first-name">First name</Label>
                  <Input
                    id="first-name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="last-name">Last name</Label>
                  <Input
                    id="last-name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="m@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              {mode === "password" && (
                <>
                  <div className="grid gap-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="repeat-password">Repeat Password</Label>
                    <div className="relative">
                      <Input
                        id="repeat-password"
                        type={showRepeatPassword ? "text" : "password"}
                        required
                        value={repeatPassword}
                        onChange={(e) => setRepeatPassword(e.target.value)}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRepeatPassword(!showRepeatPassword)}
                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
                      >
                        {showRepeatPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </>
              )}
              {mode === "magic" && justSent && (
                <p className="text-xs text-green-600">Magic link has been sent to your email.</p>
              )}
              {mode === 'password' && justPasswordSignup && (
                <p className="text-xs text-green-600">Verify your email using the link which we have just sent.</p>
              )}
              {error && <p className="text-sm text-red-500">{error}</p>}
              <Button
                type="submit"
                className="w-full"
                disabled={
                  isLoading ||
                  (mode === "magic" && cooldown > 0) ||
                  (mode === 'password' && passwordCooldown > 0)
                }
              >
                {isLoading
                  ? mode === "password"
                    ? "Creating account..."
                    : justSent
                      ? "Resending..."
                      : "Sending link..."
                  : mode === "password"
                    ? justPasswordSignup && passwordCooldown > 0
                      ? `Sign up (in ${passwordCooldown}s)`
                      : "Sign up"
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
                  if (mode === 'password') { // switching to magic
                    setJustPasswordSignup(false);
                    setPasswordCooldown(0);
                  } else { // switching to password
                    setJustSent(false);
                    setCooldown(0);
                  }
                }}
                className="text-xs text-muted-foreground hover:underline"
              >
                {mode === "password"
                  ? "Use magic link instead"
                  : "Use password instead"}
              </button>
            </div>
            <div className="mt-4 text-center text-sm">
              Already have an account?{" "}
              <Link href="/login" className="underline underline-offset-4">
                Login
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

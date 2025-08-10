"use client";
import { useSearchParams } from "next/navigation";
import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
  const params = useSearchParams();
  const error = params.get('error');
  const notice = params.get('notice') || params.get('success');
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100 p-4">
      <div className="w-full max-w-sm space-y-4">
        {error && <div className="rounded border border-red-300 bg-red-50 text-red-700 text-sm px-3 py-2">{error}</div>}
        {notice && !error && <div className="rounded border border-green-300 bg-green-50 text-green-700 text-sm px-3 py-2">{notice}</div>}
        <LoginForm />
      </div>
    </main>
  );
}

"use client";
import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
    // eslint-disable-next-line no-console
    console.error("Global App Error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center bg-red-50 p-6">
        <div className="max-w-md w-full bg-white border border-red-200 rounded-lg p-6 shadow-sm">
          <h1 className="text-xl font-bold text-red-700 mb-2">Something went wrong</h1>
          <p className="text-sm text-red-600 mb-4">{error.message || "Unexpected error"}</p>
          {error.digest && <p className="text-xs text-gray-400 mb-4">Ref: {error.digest}</p>}
          <div className="flex gap-3">
            <button
              onClick={() => reset()}
              className="px-4 py-2 text-sm font-medium rounded bg-red-600 text-white hover:bg-red-700"
            >
              Retry
            </button>
            <button
              onClick={() => window.location.assign("/")}
              className="px-4 py-2 text-sm font-medium rounded border border-red-300 text-red-700 hover:bg-red-100"
            >
              Home
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}


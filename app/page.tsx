import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100">
      <div className="max-w-md w-full p-8 bg-white rounded shadow-lg text-center">
        <h1 className="text-3xl font-bold mb-4">Satzwerk – Word-Order Studio</h1>
        <p className="mb-6 text-gray-700">Learn German word order by building sentences. Sign up or sign in to get started!</p>
        <div className="flex flex-col gap-4">
          <Link href="/sign-up" className="px-4 py-2 rounded bg-blue-600 text-white font-semibold hover:bg-blue-700">Sign Up</Link>
          <Link href="/login" className="px-4 py-2 rounded bg-gray-200 text-gray-800 font-semibold hover:bg-gray-300">Sign In</Link>
        </div>
      </div>
    </main>
  );
}

import SatzwerkLayout from "./layout";
import { createClient } from "@/lib/supabase/server";
import SentenceBuilder from "@/components/satzwerk/sentence-builder";
import SignOutButton from "@/components/satzwerk/sign-out-button";
import ProfileAvatarMenu from "@/components/satzwerk/profile-avatar-menu";

export default async function SatzwerkPage() {
  // Fetch the first lesson from Supabase
  const supabase = await createClient();
  const { data: lesson, error } = await supabase
    .from("lessons")
    .select("*")
    .limit(1)
    .single();

  if (error || !lesson) {
    return (
      <main className="max-w-xl mx-auto py-12">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Satzwerk – Word-Order Studio</h1>
          <div className="flex items-center gap-4">
            <div className="w-8 h-8 bg-gray-200 rounded-full animate-pulse"></div>
            <div className="w-20 h-8 bg-gray-200 rounded animate-pulse"></div>
          </div>
        </div>
        {error ? (
          <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4">
            <p className="font-medium">Unable to load lesson</p>
            <p className="text-sm text-red-600 mt-1">Please try refreshing the page.</p>
          </div>
        ) : (
          <div className="space-y-4 animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-full"></div>
            <div className="h-16 bg-gray-100 rounded-lg"></div>
            <div className="h-12 bg-gray-100 rounded-lg"></div>
            <div className="flex gap-3">
              <div className="h-10 bg-gray-200 rounded-lg w-20"></div>
              <div className="h-10 bg-gray-200 rounded-lg w-28"></div>
            </div>
          </div>
        )}
      </main>
    );
  }

  // Scramble the word tiles
  const scrambledTiles = [...lesson.word_tiles].sort(() => Math.random() - 0.5);

  return (
    <SatzwerkLayout>
      <main className="max-w-xl mx-auto py-12">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold">Satzwerk – Word-Order Studio</h1>
          <div className="flex items-center gap-4">
            <ProfileAvatarMenu />
            <SignOutButton />
          </div>
        </div>
        <div className="mb-8 space-y-2">
          <div className="text-xl font-semibold text-gray-900">{lesson.title}</div>
          <div className="text-gray-600 leading-relaxed">{lesson.prompt}</div>
        </div>
        <SentenceBuilder
          lessonId={lesson.id}
          tiles={scrambledTiles}
          target={lesson.target_sentence}
        />
      </main>
    </SatzwerkLayout>
  );
}
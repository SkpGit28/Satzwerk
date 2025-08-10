"use client";
import { useState } from "react";
import { DndContext, closestCenter } from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { createClient } from "@/lib/supabase/client";

function Tile({ id, text }: { id: string; text: string }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={`rounded-xl border px-3 py-2 shadow-sm cursor-grab active:cursor-grabbing transition-all duration-200 select-none text-base font-medium
                  ${isDragging ? 'opacity-70 scale-[0.98] shadow-lg' : 'hover:shadow-md'}`}
      aria-roledescription="draggable word"
    >
      {text}
    </div>
  );
}

export default function SentenceBuilder({ lessonId, tiles, target }: { lessonId: string; tiles: string[]; target: string }) {
  const [order, setOrder] = useState<string[]>(tiles);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [prevCorrectness, setPrevCorrectness] = useState<string>("");
  const [isResetting, setIsResetting] = useState(false);

  // Check correctness
  const answer = order.join(" ").trim();
  const isExact = answer.toLowerCase() === target.trim().toLowerCase();
  const positionScore = Math.round(
    (order.filter((w, i) => w === target.split(" ")[i]).length / order.length) * 100
  );
  
  const currentCorrectness = isExact ? "exact" : `${positionScore}%`;
  const hasChanged = JSON.stringify(order) !== JSON.stringify(tiles);
  const shouldDisableSave = !hasChanged || isExact || saved || saving;

  // Reset tiles with animation
  const handleReset = () => {
    setIsResetting(true);
    setTimeout(() => {
      setOrder(tiles);
      setSaved(false);
      setIsResetting(false);
    }, 200);
  };

  // Save attempt
  const handleSave = async () => {
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase.from("attempts").insert({
      lesson_id: lessonId,
      user_id: null,
      word_tiles: order,
      answer_text: answer,
    });
    setSaving(false);
    if (error) {
      console.error("Save failed:", error);
      // Could add toast here for error
    } else {
      setSaved(true);
      // Could add toast here for success
    }
  };

  return (
    <div>
      <div className="mb-4">
        <DndContext
          collisionDetection={closestCenter}
          onDragEnd={({ active, over }) => {
            if (over && active.id !== over.id) {
              const oldIndex = order.indexOf(active.id as string);
              const newIndex = order.indexOf(over.id as string);
              setOrder(arrayMove(order, oldIndex, newIndex));
              setSaved(false);
              setPrevCorrectness(currentCorrectness);
            }
          }}
        >
          <SortableContext items={order} strategy={verticalListSortingStrategy}>
            <div className={`flex flex-wrap gap-2 p-4 bg-gray-50 rounded-lg shadow-inner min-h-[64px] transition-transform duration-300 ${isResetting ? 'scale-[0.98]' : ''}`}>
              {order.map((word) => (
                <Tile key={word} id={word} text={word} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>
      <div className="mb-4">
        <div className="border rounded-lg p-4 bg-white shadow-sm">
          <span className="font-mono text-lg">{answer}</span>
        </div>
        <div className="mt-3 sticky" aria-live="polite">
          <div key={currentCorrectness} className="animate-in slide-in-from-bottom-2 fade-in duration-300">
            {isExact ? (
              <span className="inline-flex items-center gap-2 bg-green-100 text-green-800 rounded-full px-3 py-1.5 text-sm font-medium">
                <span className="text-green-600">✅</span> Perfect match!
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 bg-amber-100 text-amber-800 rounded-full px-3 py-1.5 text-sm font-medium">
                <span className="text-amber-600">📝</span> {positionScore}% correct
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="flex gap-3">
        <button
          className="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 disabled:opacity-50 text-gray-800 font-medium transition-colors"
          onClick={handleReset}
          disabled={saving || isResetting}
        >
          {isResetting ? "Resetting..." : "Reset"}
        </button>
        <div className="relative">
          <button
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:text-gray-500 text-white font-medium transition-colors"
            onClick={handleSave}
            disabled={shouldDisableSave}
            title={shouldDisableSave ? (isExact ? "Perfect! No need to save" : !hasChanged ? "Rearrange words to enable save" : "Already saved") : "Save your attempt"}
          >
            {saved ? "✓ Saved" : saving ? "Saving..." : "Save Attempt"}
          </button>
        </div>
      </div>
    </div>
  );
}

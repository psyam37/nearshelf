"use client";

import { useActionState } from "react";
import { button } from "@/components/ui";
import { STOCK_LABELS } from "@/lib/stock";
import { STOCK_LEVELS, type StockLevel } from "@/lib/types";
import { updateStockLevel, type StockUpdateState } from "./actions";

// The sliding pill's colour, and text that stays readable on it.
const SELECTED_STYLES: Record<StockLevel, { thumb: string; text: string }> = {
  in_stock: { thumb: "bg-emerald-700", text: "text-white" },
  low: { thumb: "bg-amber-400", text: "text-amber-950" },
  out_of_stock: { thumb: "bg-rose-600", text: "text-white" },
};

interface StockLevelFormProps {
  pharmacyId: string;
  medicineId: string;
  medicineName: string;
  current: StockLevel | null; // null = never recorded
  /** Not confirmed in the last 2 hours: offer a one-tap "still the same". */
  unverified?: boolean;
}

export function StockLevelForm({
  pharmacyId,
  medicineId,
  medicineName,
  current,
  unverified = false,
}: StockLevelFormProps) {
  const [state, formAction, pending] = useActionState<StockUpdateState, FormData>(
    updateStockLevel,
    { status: "idle" },
  );

  return (
    <form action={formAction}>
      <input type="hidden" name="pharmacyId" value={pharmacyId} />
      <input type="hidden" name="medicineId" value={medicineId} />
      {/* Re-sending the current level re-confirms it and resets its 2 hours. */}
      {unverified && current && current !== "out_of_stock" && (
        <button
          type="submit"
          name="level"
          value={current}
          disabled={pending}
          className={`${button.primary} mb-2 w-full`}
        >
          ✓ Still {STOCK_LABELS[current].toLowerCase()}
        </button>
      )}
      {/* Three submit buttons: the one clicked sends its name/value pair. */}
      <div
        role="group"
        aria-label={`Stock level for ${medicineName}`}
        className="relative grid grid-cols-3 rounded-full border border-line bg-surface-2 p-1 sm:w-80"
      >
        {current && (
          <span
            aria-hidden
            className={`thumb absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-full shadow-sm ${SELECTED_STYLES[current].thumb}`}
            style={{ transform: `translateX(${STOCK_LEVELS.indexOf(current) * 100}%)` }}
          />
        )}
        {STOCK_LEVELS.map((level) => (
          <button
            key={level}
            type="submit"
            name="level"
            value={level}
            disabled={pending}
            aria-pressed={current === level}
            className={`relative min-h-10 rounded-full px-1 text-[13px] font-semibold whitespace-nowrap transition-colors disabled:opacity-60 sm:min-h-9 ${
              current === level ? SELECTED_STYLES[level].text : "text-muted hover:text-ink"
            }`}
          >
            {STOCK_LABELS[level]}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="mt-1 h-4 text-right text-xs">
        {pending ? (
          <span className="text-muted">Saving…</span>
        ) : state.status === "error" ? (
          <span className="text-rose-600">{state.message}</span>
        ) : state.status === "saved" ? (
          <span className="text-accent">Saved</span>
        ) : null}
      </p>
    </form>
  );
}

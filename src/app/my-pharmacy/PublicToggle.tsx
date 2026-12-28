"use client";

import { useActionState } from "react";
import { Icon, SwitchTrack } from "@/components/ui";
import { setPublicListing, type ListingState } from "./actions";

interface PublicToggleProps {
  pharmacyId: string;
  medicineId: string;
  listed: boolean;
  controlled: boolean;
}

/** "Show publicly" switch for one medicine. Controlled drugs are locked off. */
export function PublicToggle({ pharmacyId, medicineId, listed, controlled }: PublicToggleProps) {
  const [state, formAction, pending] = useActionState<ListingState, FormData>(setPublicListing, {
    status: "idle",
  });

  if (controlled) {
    return (
      <span
        title="Controlled drugs are never shown to the public, for safety."
        className="inline-flex items-center gap-1 text-xs text-muted"
      >
        <Icon name="shield" className="h-3.5 w-3.5" />
        Not shown publicly
      </span>
    );
  }

  return (
    <form action={formAction} className="inline-flex items-center gap-2">
      <input type="hidden" name="pharmacyId" value={pharmacyId} />
      <input type="hidden" name="medicineId" value={medicineId} />
      <input type="hidden" name="listed" value={String(!listed)} />
      <button
        type="submit"
        role="switch"
        aria-checked={listed}
        disabled={pending}
        className="group inline-flex items-center gap-2 text-xs font-medium disabled:opacity-60"
      >
        <SwitchTrack on={listed} />
        <span className={listed ? "text-accent" : "text-muted"}>
          {listed ? "Shown to patients" : "Show to patients"}
        </span>
      </button>
      {state.status === "error" && <span className="text-xs text-rose-600">{state.message}</span>}
    </form>
  );
}

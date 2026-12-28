"use client";

import { useActionState } from "react";
import { SwitchTrack } from "@/components/ui";
import { setClinicianSharing, type ListingState } from "./actions";

interface ClinicianSharingToggleProps {
  pharmacyId: string;
  shared: boolean;
}

/** "Show our stock to GP practices" switch for the whole pharmacy. */
export function ClinicianSharingToggle({ pharmacyId, shared }: ClinicianSharingToggleProps) {
  const [state, formAction, pending] = useActionState<ListingState, FormData>(setClinicianSharing, {
    status: "idle",
  });

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="pharmacyId" value={pharmacyId} />
      <input type="hidden" name="shared" value={String(!shared)} />
      <button
        type="submit"
        role="switch"
        aria-checked={shared}
        disabled={pending}
        className="inline-flex items-center gap-3 text-sm font-medium disabled:opacity-60"
      >
        <SwitchTrack on={shared} />
        <span className="text-left">
          {shared
            ? "Verified GP practice and locum pharmacists can see our stock levels"
            : "Our stock levels are hidden from GP practice and locum pharmacists"}
        </span>
      </button>
      {state.status === "error" && <span className="text-sm text-rose-600">{state.message}</span>}
    </form>
  );
}

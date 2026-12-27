"use client";
// A search result visitors can try. Nothing here is real or sent anywhere: the
// pharmacies are made up, and the "answer" is a timer.
//
// The story follows the app's own rule: an answer older than 2 hours shows as
// "Unverified" (see lib/stock.ts). Asking turns it back into a yes.
//
// Scrolling on, the same card stays pinned and turns over to StoryFace, which
// acts out "How it works" (see HomeMotion.tsx).

import { useEffect, useRef, useState } from "react";
import type { Audience } from "@/components/HomeHero";
import { StoryFace } from "@/components/HomeStory";
import { StockBadge } from "@/components/StockBadge";
import { Icon } from "@/components/ui";
import type { StockLevel } from "@/lib/types";

type Phase = "idle" | "asking" | "confirmed";

interface DemoRow {
  name: string;
  distance: string;
  level: StockLevel;
  updated: string;
  verified: boolean;
  /** Checked minutes ago: gets the live pulse. */
  fresh?: boolean;
}

const ASKED = "Old Street Chemist";
const ANSWER_AFTER_MS = 1500;

const ROWS: DemoRow[] = [
  {
    name: "Hoxton Square Pharmacy",
    distance: "195 m",
    level: "in_stock",
    updated: "updated 8 min ago",
    verified: true,
    fresh: true,
  },
  {
    name: "Shoreditch Health",
    distance: "354 m",
    level: "low",
    updated: "updated 1 h ago",
    verified: true,
  },
  {
    name: ASKED,
    distance: "535 m",
    level: "in_stock",
    updated: "updated 3 h ago",
    verified: false,
  },
  {
    name: "Angel Late Pharmacy",
    distance: "1.9 km",
    level: "out_of_stock",
    updated: "updated 5 h ago",
    verified: true,
  },
];

export function DemoCard({ audience }: { audience: Audience }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const cardRef = useRef<HTMLDivElement>(null);
  const askRef = useRef<HTMLButtonElement>(null);
  useSettleOnView(cardRef);

  useEffect(() => {
    if (phase !== "asking") return;
    const timer = setTimeout(() => setPhase("confirmed"), ANSWER_AFTER_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  function reset() {
    setPhase("idle");
    askRef.current?.focus({ preventScroll: true });
  }

  return (
    <div ref={cardRef} data-phase={phase} data-stage className="stage">
      <div data-tilt className="demo-card relative rounded-3xl border border-line bg-surface">
        <div data-try className="p-4 sm:p-5">
          <div className="flex items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2.5 text-sm whitespace-nowrap max-[359px]:gap-1.5 max-[359px]:px-2 max-[359px]:text-[13px]">
            <Icon name="search" className="h-4 w-4 text-muted" />
            <span className="font-medium">Sertraline 50mg tablets</span>
            <span className="ml-auto rounded-md bg-surface-2 px-1.5 py-0.5 text-xs text-muted">
              near N1
            </span>
          </div>

          <ul className="mt-2 divide-y divide-line">
            {ROWS.map((row, i) => (
              <Row
                key={row.name}
                row={row}
                index={i}
                confirmed={row.name === ASKED && phase === "confirmed"}
              />
            ))}
          </ul>

          <button
            ref={askRef}
            type="button"
            data-phase={phase}
            aria-disabled={phase !== "idle"}
            onClick={() => phase === "idle" && setPhase("asking")}
            className="ask mt-3 text-sm font-semibold"
          >
            <Face on={phase === "idle"}>
              <Icon name="message" className="h-4 w-4" />
              Ask {ASKED} to confirm
            </Face>
            <Face on={phase === "asking"}>
              Asking {ASKED}
              <span className="ask-dots">
                <i />
                <i />
                <i />
              </span>
            </Face>
            <Face on={phase === "confirmed"}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="ask-tick h-[18px] w-[18px] shrink-0"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} />
              </svg>
              {ASKED} confirmed: they have it
            </Face>
          </button>
        </div>
        <StoryFace />
      </div>

      <div className="relative mt-4">
        <div
          data-try
          className="flex min-h-6 items-center justify-center gap-3 text-center text-xs text-muted"
        >
          <p>
            {audience === "staff"
              ? "Try it. This is a demo, so nothing is sent."
              : "Try what pharmacies see: they can ask each other for you."}
          </p>
          {phase === "confirmed" && (
            <button
              type="button"
              onClick={reset}
              className="shrink-0 rounded font-semibold text-accent underline-offset-4 hover:underline"
            >
              Play again
            </button>
          )}
        </div>
        {/* On phones the step line sits here, under the pinned card. */}
        <div data-rail aria-hidden className="story-rail lg:hidden">
          <span data-rail-line />
          <i />
          <i />
          <i />
        </div>
      </div>
      <p role="status" className="sr-only">
        {phase === "confirmed" && `${ASKED} confirmed: they have it`}
      </p>
    </div>
  );
}

function Row({ row, index, confirmed }: { row: DemoRow; index: number; confirmed: boolean }) {
  const verified = row.verified || confirmed;
  return (
    <li
      className="demo-row relative flex items-center justify-between gap-3 py-3"
      style={{ "--i": index } as React.CSSProperties}
    >
      {row.name === ASKED && (
        <span
          aria-hidden
          className="demo-wash absolute inset-x-[-0.5rem] inset-y-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60"
        />
      )}
      <div className="relative min-w-0">
        <p className="truncate text-sm font-semibold">{row.name}</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
          <span>
            {row.distance} · {confirmed ? "confirmed just now" : row.updated}
          </span>
          {(row.fresh || confirmed) && <span aria-hidden className="demo-pulse" />}
        </p>
      </div>
      {/* The key makes a new badge when the answer arrives, so it can pop in. */}
      <span
        key={String(verified)}
        className={`relative shrink-0 ${row.name === ASKED ? "demo-badge" : ""}`}
      >
        <StockBadge level={row.level} verified={verified} />
      </span>
    </li>
  );
}

/** One of the button's three faces. Only the current one is seen or read out. */
function Face({ on, children }: { on: boolean; children: React.ReactNode }) {
  return (
    <span className="ask-face" data-on={on ? "" : undefined} aria-hidden={!on}>
      {children}
    </span>
  );
}

/**
 * The rows settle in on page load (plain CSS). On phones the card starts below
 * the fold, where nobody would see that, so hold them until it scrolls in.
 */
function useSettleOnView(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const card = ref.current;
    if (!card) return;
    let first = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          delete card.dataset.settle;
          observer.disconnect();
        } else if (first) {
          card.dataset.settle = "waiting";
        }
        first = false;
      },
      { threshold: 0.25 },
    );
    observer.observe(card);
    return () => {
      observer.disconnect();
      delete card.dataset.settle;
    };
  }, [ref]);
}

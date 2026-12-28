// "How it works", told by scrolling. Two halves:
//
//   StorySteps  the words, which scroll past as normal
//   StoryFace   what the pinned card shows meanwhile: scan, sort, ask
//
// Nothing moves in this file. HomeMotion.tsx finds the `data-s` parts below and
// drives them from the scroll position. Without it (no JavaScript, reduced
// motion, very short screens) the steps are a plain list and StoryFace stays hidden.

import Link from "next/link";
import { PackArt } from "@/components/PackArt";
import { StockBadge } from "@/components/StockBadge";
import { Icon } from "@/components/ui";
import type { StockLevel } from "@/lib/types";

const STEPS = [
  { title: "Find the medicine", text: "Type a name or scan the pack." },
  { title: "See who has it nearby", text: "Best stock first, then nearest, on a map and a list." },
  { title: "Ask them to confirm", text: "Get a yes or no before you send the patient over." },
];

export function StorySteps() {
  return (
    <div className="max-lg:mx-auto max-lg:max-w-md">
      <h2
        data-story-heading
        className="max-w-md pt-10 pb-10 text-2xl font-semibold tracking-tight text-balance sm:text-3xl lg:pt-24"
      >
        From “we’re out” to “they have it” in under a minute
      </h2>

      <ol data-story className="story relative">
        <svg
          aria-hidden
          fill="none"
          strokeLinecap="round"
          className="pointer-events-none absolute inset-0 hidden h-full w-full overflow-visible lg:block"
        >
          <path data-s="track" stroke="var(--line)" strokeWidth="3" />
          <path data-s="line" stroke="var(--home-line)" strokeWidth="3" />
        </svg>
        {STEPS.map((step, i) => (
          <li key={step.title} data-step className="story-step">
            <div className="story-words flex gap-5">
              <span
                data-node
                className="story-node flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-bold lg:h-12 lg:w-12 lg:text-lg"
              >
                {i + 1}
              </span>
              <div className="pt-1 lg:pt-1.5">
                <h3 className="text-xl font-semibold tracking-tight lg:text-[28px] lg:leading-tight">
                  {step.title}
                </h3>
                <p className="mt-1 max-w-[34ch] text-base text-muted lg:mt-2 lg:text-lg">
                  {step.text}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ol>

      <Link
        href="/search"
        className="mt-8 mb-6 ml-16 inline-flex items-center gap-2 font-semibold text-accent underline-offset-4 hover:underline lg:ml-[4.25rem]"
      >
        Try it now
        <Icon name="arrow" className="h-4 w-4" />
      </Link>
    </div>
  );
}

/* --------------------------------------------------------------- the card */

interface StoryRow {
  name: string;
  detail: string;
  level: StockLevel;
  verified: boolean;
  /** Where the row sits before the list is sorted. */
  before: number;
}

// In sorted order. `before` puts the best one last, so step 2 can lift it to the top.
const ROWS: StoryRow[] = [
  {
    name: "Hoxton Square Pharmacy",
    detail: "195 m · updated 8 min ago",
    level: "in_stock",
    verified: true,
    before: 3,
  },
  {
    name: "Shoreditch Health",
    detail: "354 m · updated 1 h ago",
    level: "low",
    verified: true,
    before: 0,
  },
  {
    name: "Old Street Chemist",
    detail: "535 m · updated 3 h ago",
    level: "in_stock",
    verified: false,
    before: 1,
  },
  {
    name: "Angel Late Pharmacy",
    detail: "1.9 km · updated 5 h ago",
    level: "out_of_stock",
    verified: true,
    before: 2,
  },
];

export function StoryFace() {
  return (
    <div aria-hidden data-s="face" className="story-face absolute inset-0 flex flex-col p-4 sm:p-5">
      <div className="flex items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2.5 text-sm whitespace-nowrap max-[359px]:gap-1.5 max-[359px]:px-2 max-[359px]:text-[13px]">
        <Icon name="search" className="h-4 w-4 text-muted" />
        <span className="grid">
          <span data-s="placeholder" className="[grid-area:1/1] text-muted">
            Scan or type a medicine
          </span>
          <span data-s="query" className="font-medium opacity-0 [grid-area:1/1]">
            Sertraline 50mg tablets
          </span>
        </span>
        <span className="ml-auto rounded-md bg-surface-2 px-1.5 py-0.5 text-xs text-muted">
          near N1
        </span>
      </div>

      <div className="relative mt-2 flex-1">
        {/* Step 1: a pack goes under the scanner */}
        <div
          data-s="scan"
          className="absolute inset-0 -bottom-[60px] flex flex-col items-center justify-center gap-5"
        >
          <div data-s="frame" className="scan-frame relative w-[84%] max-w-[320px] p-4">
            <i />
            <i />
            <i />
            <i />
            <PackArt className="w-full drop-shadow-[0_14px_18px_rgb(30_50_40/0.22)]" />
            <div className="absolute inset-x-1 inset-y-0 overflow-clip">
              <div data-s="beam" className="scan-beam" />
            </div>
          </div>
          <p
            data-s="match"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#def3e6] px-3 py-1.5 text-xs font-semibold text-brand-800 opacity-0"
          >
            <Icon name="check" className="h-4 w-4" />
            Matched in NHS dm+d
          </p>
        </div>

        {/* Step 2: the list sorts itself. Step 3: Old Street answers. */}
        <ul data-s="list" className="flex flex-col opacity-0">
          {ROWS.map((row, i) => {
            const asked = !row.verified;
            return (
              <li
                key={row.name}
                data-row
                data-before={row.before}
                className="relative flex items-center justify-between gap-3 border-t border-line bg-surface py-3"
                style={{ zIndex: ROWS.length - i }}
              >
                {i === 0 && (
                  <span
                    data-s="lift"
                    className="absolute inset-x-[-0.625rem] inset-y-0 rounded-xl bg-surface opacity-0 shadow-[0_14px_28px_-8px_rgb(20_60_45/0.45)] ring-1 ring-line"
                  />
                )}
                {asked && (
                  <span
                    data-s="wash"
                    className="absolute inset-x-[-0.5rem] inset-y-1 rounded-xl bg-emerald-50 opacity-0 dark:bg-emerald-950/60"
                  />
                )}
                <div className="relative min-w-0">
                  <p className="truncate text-sm font-semibold">{row.name}</p>
                  <p className="mt-0.5 grid text-xs text-muted">
                    <span data-s={asked ? "old" : undefined} className="[grid-area:1/1]">
                      {row.detail}
                    </span>
                    {asked && (
                      <span data-s="new" className="opacity-0 [grid-area:1/1]">
                        535 m · confirmed just now
                      </span>
                    )}
                  </p>
                </div>
                <span className="relative grid shrink-0 justify-items-end">
                  <span data-s={asked ? "old" : undefined} className="[grid-area:1/1]">
                    <StockBadge level={row.level} verified={row.verified} />
                  </span>
                  {asked && (
                    <span data-s="new" className="opacity-0 [grid-area:1/1]">
                      <StockBadge level={row.level} />
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <div
        data-s="button"
        className="relative mt-3 grid min-h-12 rounded-[14px] text-sm font-semibold opacity-0"
      >
        <span data-s="glow" className="story-glow opacity-0" />
        <span className="story-ask flex items-center justify-center gap-2 rounded-[14px] px-3 text-white [grid-area:1/1]">
          <Icon name="message" className="h-4 w-4" />
          Ask Old Street Chemist to confirm
        </span>
        <span
          data-s="yes"
          className="story-yes flex items-center justify-center gap-1.5 rounded-[14px] px-2 text-center text-[12.5px] text-balance text-brand-800 sm:gap-2 sm:px-3 sm:text-sm opacity-0 [grid-area:1/1]"
        >
          <Icon name="check" className="h-[18px] w-[18px] shrink-0" />
          Old Street Chemist confirmed: they have it
        </span>
        <span data-s="tap" className="story-tap opacity-0" />
      </div>
    </div>
  );
}

"use client";
// The tiny demo on /counter: a pretend shop seen from above. Opening a second
// till shortens the line, which is the whole point of the product.

import { useEffect, useRef, useState } from "react";
import { Card, SwitchTrack } from "@/components/ui";
import { STEP_SECONDS, busyShop, nextStep, type Shopper } from "@/lib/counter-demo";

const STEP_MS = 900;
const LONG_LINE = 3;
const TILLS = [30, 68]; // across the shop, in %

function position({ place, spot }: Shopper): { left: string; top: string } {
  if (place === "line") return { left: `${84 - spot * 14}%`, top: "70%" };
  if (place === "till") return { left: `${TILLS[spot]}%`, top: "38%" };
  return place === "served" ? { left: "96%", top: "44%" } : { left: "4%", top: "92%" };
}

const clock = (steps: number) => {
  const s = steps * STEP_SECONDS;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function CounterDemo() {
  const [shop, setShop] = useState(busyShop);
  const [playing, setPlaying] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);

  // Plays only while on screen, and not at all for reduced motion until asked.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !playing) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (entry.isIntersecting) timer = setInterval(() => setShop(nextStep), STEP_MS);
    });
    observer.observe(root);
    return () => {
      observer.disconnect();
      clearInterval(timer);
    };
  }, [playing]);

  useEffect(() => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setPlaying(false));
    return () => clearTimeout(timer);
  }, []);

  const line = shop.shoppers.filter((s) => s.place === "line");
  const longest = Math.max(0, ...line.map((s) => s.steps));
  const isLong = line.length >= LONG_LINE;
  const twoTills = shop.tills === 2;

  return (
    <Card raised className="overflow-hidden">
      <div ref={rootRef}>
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3 text-sm">
          <p className="font-semibold">Demo shop</p>
          <button
            type="button"
            onClick={() => setPlaying(!playing)}
            className="rounded-lg px-2 py-1 font-medium text-muted hover:text-ink"
          >
            {playing ? "Pause" : "Play"}
          </button>
        </div>

        <div
          role="img"
          aria-label="A pretend pharmacy seen from above, with customers waiting in line for the till"
          className="relative h-64 overflow-hidden bg-surface-2"
        >
          {TILLS.map((x, i) => (
            <div
              key={x}
              className={`absolute top-5 grid h-11 w-[30%] -translate-x-1/2 place-items-center rounded-xl text-xs font-semibold transition-colors duration-300 ${
                i < shop.tills
                  ? "bg-brand-700 text-white dark:bg-brand-600"
                  : "border border-dashed border-silver-400 text-muted dark:border-silver-700"
              }`}
              style={{ left: `${x}%` }}
            >
              {i < shop.tills ? `Till ${i + 1}` : "Closed"}
            </div>
          ))}

          {shop.shoppers.map((s) => (
            <div
              key={s.id}
              className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 transition-[left,top,opacity] duration-700 ease-out motion-reduce:transition-none starting:opacity-0 ${
                s.place === "served" || s.place === "left" ? "opacity-0" : ""
              }`}
              style={position(s)}
            >
              <span
                className={`h-7 w-7 rounded-full border-2 border-surface shadow-card transition-colors duration-300 ${
                  s.place === "left"
                    ? "bg-rose-500"
                    : s.place === "line"
                      ? "bg-amber-400"
                      : "bg-emerald-500"
                }`}
              />
              {s.place === "line" && (
                <span className="text-[11px] font-semibold text-muted tabular-nums">
                  {clock(s.steps)}
                </span>
              )}
            </div>
          ))}
        </div>

        <p
          className={`border-y border-line px-5 py-2.5 text-sm font-medium ${
            isLong
              ? "bg-amber-50 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
              : "text-muted"
          }`}
        >
          {isLong
            ? `${line.length} people waiting${twoTills ? "" : ". Time to open the second till?"}`
            : "The line is moving well"}
        </p>

        <dl className="grid grid-cols-3 divide-x divide-line text-center">
          <Figure label="Longest wait" value={clock(longest)} />
          <Figure label="Served" value={shop.served} />
          <Figure label="Gave up" value={shop.left} />
        </dl>

        <button
          type="button"
          role="switch"
          aria-checked={twoTills}
          onClick={() => {
            setShop((s) => ({ ...s, tills: s.tills === 1 ? 2 : 1 }));
            setPlaying(true);
          }}
          className="flex w-full items-center justify-between gap-4 border-t border-line px-5 py-4 text-left text-sm font-semibold hover:bg-surface-2"
        >
          Open the second till
          <SwitchTrack on={twoTills} />
        </button>
      </div>
    </Card>
  );
}

function Figure({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="px-2 py-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

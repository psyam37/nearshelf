"use client";
// The four features as a bento grid. Each card acts its feature out in a small
// loop, and the cards' edges light up around the cursor. The loops are plain CSS
// (home.css): paused off screen, off for reduced motion, and there's a button
// to stop them, because movement that never ends is hard work for some readers.

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { PACK_CODES, PackArt } from "@/components/PackArt";
import { StockBadge } from "@/components/StockBadge";
import { Icon } from "@/components/ui";

export function FeatureBento() {
  const [paused, setPaused] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);

  // Only play while the grid is on screen.
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const observer = new IntersectionObserver(([entry]) =>
      grid.toggleAttribute("data-away", !entry.isIntersecting),
    );
    observer.observe(grid);
    return () => observer.disconnect();
  }, []);

  // Every card gets the cursor's position, so neighbours' edges catch the light too.
  function moveLight(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    for (const card of event.currentTarget.children as HTMLCollectionOf<HTMLElement>) {
      const box = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${event.clientX - box.left}px`);
      card.style.setProperty("--my", `${event.clientY - box.top}px`);
    }
  }

  return (
    <section className="relative mx-auto max-w-5xl px-4 pt-16 pb-12 sm:px-6 lg:pt-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="max-w-lg text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          Everything a pharmacy team needs, nothing it doesn’t
        </h2>
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          className="inline-flex min-h-9 items-center gap-2 rounded-lg px-2 text-sm font-medium text-muted hover:text-ink motion-reduce:hidden"
        >
          <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden className="h-3.5 w-3.5">
            <path d={paused ? "M4 2.5v11l9.5-5.5Z" : "M4 2.5h3v11H4zM9 2.5h3v11H9z"} />
          </svg>
          {paused ? "Play animations" : "Pause animations"}
        </button>
      </div>

      <div className="relative">
        <div aria-hidden className="bento-light" />
        <div
          ref={gridRef}
          data-paused={paused ? "" : undefined}
          onPointerMove={moveLight}
          className="bento mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          <BentoCard
            className="lg:col-span-3"
            title="Live stock levels"
            text="In stock, low or out, updated by each pharmacy and pushed to every screen the moment it changes."
          >
            <LiveLoop />
          </BentoCard>
          <BentoCard
            className="lg:col-span-2"
            title="Scan any pack"
            text="Use the camera or your counter’s USB scanner. Barcodes and the square codes on UK packs both work."
          >
            <ScanLoop />
          </BentoCard>
          <BentoCard
            className="lg:col-span-2"
            title="Secure by design"
            text="Staff can only change their own pharmacy’s stock. The database enforces it, not just the app."
          >
            <SecureLoop />
          </BentoCard>
          <BentoCard
            className="lg:col-span-3"
            title="Ask to confirm"
            text="One tap sends “Do you have this?” to another pharmacy. Their answer appears for you live."
          >
            <AskLoop />
          </BentoCard>
        </div>
      </div>
    </section>
  );
}

function BentoCard({
  title,
  text,
  className,
  children,
}: {
  title: string;
  text: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <article className={`bento-card flex flex-col rounded-3xl p-5 sm:p-6 ${className}`}>
      <div aria-hidden className="flex h-44 items-center justify-center">
        {children}
      </div>
      <h3 className="mt-6 text-lg font-semibold tracking-tight">{title}</h3>
      <p className="mt-1 max-w-[52ch] text-[15px] leading-relaxed text-muted">{text}</p>
    </article>
  );
}

/* -------------------------------------------------------------- the loops */

/** One pharmacy changes its level; three other screens follow a moment later. */
function LiveLoop() {
  return (
    <div className="flex w-full max-w-md items-center max-[359px]:scale-90">
      <div className="shrink-0 rounded-2xl border border-line bg-surface p-2.5 shadow-sm sm:w-[8.5rem] sm:p-3">
        <p className="text-xs text-muted">Your pharmacy</p>
        <p className="mt-0.5 mb-2.5 text-sm font-semibold">Sertraline</p>
        <LevelCycle lag={0} />
      </div>
      <svg
        viewBox="0 0 100 140"
        preserveAspectRatio="none"
        fill="none"
        className="h-36 min-w-4 flex-1"
      >
        {["M0 70C50 70 50 23 100 23", "M0 70H100", "M0 70C50 70 50 117 100 117"].map((d) => (
          <g key={d} strokeWidth="2" strokeLinecap="round">
            <path d={d} stroke="var(--line)" vectorEffect="non-scaling-stroke" />
            <path d={d} stroke="var(--home-line)" pathLength={1} className="live-signal" />
          </g>
        ))}
      </svg>
      <ul className="grid shrink-0 gap-2">
        {["Hoxton Square", "Shoreditch", "Old Street"].map((name, i) => (
          <li
            key={name}
            className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-2.5 py-2 shadow-sm sm:px-3"
          >
            <span className="hidden text-xs font-medium whitespace-nowrap min-[480px]:block sm:hidden lg:block">
              {name}
            </span>
            <LevelCycle lag={0.55 + i * 0.12} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function LevelCycle({ lag }: { lag: number }) {
  return (
    <span
      className="level-cycle grid w-[6.25rem]"
      style={{ "--lag": `${lag}s` } as React.CSSProperties}
    >
      <span>
        <StockBadge level="in_stock" />
      </span>
      <span>
        <StockBadge level="low" />
      </span>
      <span>
        <StockBadge level="out_of_stock" />
      </span>
    </span>
  );
}

/** The scanner hops between the barcode and the square code. */
function ScanLoop() {
  const { barcode, square } = PACK_CODES;
  return (
    <PackArt className="w-full max-w-[250px] drop-shadow-[0_12px_16px_rgb(30_50_40/0.18)]">
      {[barcode, square].map((code, i) => (
        <g key={code.x} className={`code-hop code-hop-${i + 1}`}>
          <rect
            x={code.x - 5}
            y={code.y - 5}
            width={code.width + 10}
            height={code.height + 10}
            rx="6"
            fill="#10b981"
            fillOpacity=".12"
            stroke="#0f9f70"
            strokeWidth="2.5"
          />
          <rect
            x={code.x - 5}
            y={code.y - 1}
            width={code.width + 10}
            height="2.5"
            fill="#0f9f70"
            className="code-beam"
            style={{ "--drop": `${code.height}px` } as React.CSSProperties}
          />
        </g>
      ))}
    </PackArt>
  );
}

/** Your own row opens to you. Someone else's stays locked. */
function SecureLoop() {
  return (
    <div className="relative w-full max-w-[17rem]">
      <div className="flex h-14 items-center justify-between rounded-xl border border-line bg-surface px-4 text-sm font-medium shadow-sm">
        Your pharmacy
        <span className="own-cycle grid w-[6.25rem] justify-items-end">
          <span>
            <StockBadge level="low" />
          </span>
          <span>
            <StockBadge level="in_stock" />
          </span>
        </span>
      </div>
      <div className="mt-2 flex h-14 items-center justify-between rounded-xl border border-dashed border-line bg-surface-2/70 px-4 text-sm font-medium text-muted">
        Another pharmacy
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          className="lock-shake h-5 w-5"
        >
          <rect x="5" y="11" width="14" height="9.5" rx="2.5" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
      </div>
      <svg
        viewBox="0 0 24 24"
        className="secure-pointer absolute top-7 right-6 h-6 w-6 drop-shadow-md"
      >
        <path
          d="M5 3l14 8-6.2 1.6L9.6 18.5Z"
          fill="#0e1d17"
          stroke="#fff"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

/** A question goes out, someone types, the answer comes back. */
function AskLoop() {
  return (
    <div className="flex w-full max-w-md flex-col gap-2.5 text-sm font-medium">
      <p className="ask-out self-end rounded-2xl rounded-br-md bg-brand-700 px-4 py-2.5 text-white">
        Do you have sertraline 50mg tablets?
      </p>
      <div className="grid justify-items-start">
        <span className="ask-typing rounded-2xl rounded-bl-md border border-line bg-surface px-4 py-3.5 text-muted [grid-area:1/1]">
          <span className="ask-dots flex">
            <i />
            <i />
            <i />
          </span>
        </span>
        <p className="ask-back flex items-center gap-2 rounded-2xl rounded-bl-md bg-[#def3e6] px-4 py-2.5 text-brand-800 [grid-area:1/1]">
          <Icon name="check" className="h-4 w-4 shrink-0" />
          Yes, we have it in stock.
        </p>
      </div>
      <p className="ask-back text-xs font-normal text-muted">Old Street Chemist, just now</p>
    </div>
  );
}

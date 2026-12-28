"use client";
// The top of the landing page. One switch, "Pharmacy staff" or "I'm a patient",
// changes the words, the warmth of the background and where the button goes.
// The card on the right belongs to the hero and to "How it works" below it: it
// stays pinned while the steps scroll past.

import Link from "next/link";
import { useState } from "react";
import { DemoCard } from "@/components/DemoCard";
import { StorySteps } from "@/components/HomeStory";
import { Icon, button, type IconName } from "@/components/ui";

export type Audience = "staff" | "patient";

interface AudienceCopy {
  id: Audience;
  label: string;
  icon: IconName;
  headline: [string, string];
  text: string;
  /** The line that matters most to this reader. It gets the highlighter. */
  highlight: string;
  cta: { href: string; label: string };
  points: string[];
}

// Patients can't send "ask to confirm" requests: they see the list, then call
// ahead. So only the staff version promises an answer in one tap.
const AUDIENCES: AudienceCopy[] = [
  {
    id: "staff",
    label: "Pharmacy staff",
    icon: "store",
    headline: ["Find the medicine.", "Skip the phone calls."],
    text: "When the shelf is empty and someone’s waiting, see who nearby has it and ask them to confirm in one tap.",
    highlight: "Zero wasted phone calls.",
    cta: { href: "/search", label: "Search nearby stock" },
    points: ["Levels, not exact counts", "Shows when each was checked", "Built on NHS dm+d"],
  },
  {
    id: "patient",
    label: "I’m a patient",
    icon: "search",
    headline: ["Find your medicine.", "Know before you go."],
    text: "When your pharmacy has run out, see who nearby says they have it, then call ahead before you travel.",
    highlight: "Peace of mind for your prescription.",
    cta: { href: "/find", label: "Find my medicine" },
    points: ["No sign-up", "We don’t keep your location", "Shows when each was checked"],
  },
];

export function HomeHero() {
  const [audience, setAudience] = useState<Audience>("staff");

  return (
    <section data-audience={audience} className="relative">
      <Atmosphere audience={audience} />

      <div className="mx-auto max-w-5xl gap-x-12 px-4 pb-12 sm:px-6 lg:grid lg:grid-cols-[1.2fr_1fr]">
        <div className="hero-copy pt-10 pb-14 sm:pt-14 lg:py-10">
          <div>
            <AudienceSwitch value={audience} onChange={setAudience} />

            <h1 className="home-swap mt-7 text-[clamp(1.75rem,9.2vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.03em] sm:text-[52px]">
              {AUDIENCES.map((copy) => (
                <span key={copy.id} {...offWhen(copy.id !== audience)}>
                  {copy.headline.map((line, i) => (
                    // Each line rises from behind an invisible edge (home.css).
                    <span key={line} className="mask">
                      <span
                        style={{ "--line": i } as React.CSSProperties}
                        className={
                          i === 0
                            ? "text-balance"
                            : `text-balance ${copy.id === "patient" ? "text-[var(--home-warm-accent)]" : "text-accent"}`
                        }
                      >
                        {line}{" "}
                      </span>
                    </span>
                  ))}
                </span>
              ))}
            </h1>

            <div className="home-swap mt-5 max-w-lg text-lg leading-relaxed" aria-live="polite">
              {AUDIENCES.map((copy) => (
                <p key={copy.id} {...offWhen(copy.id !== audience)} className="text-muted">
                  {copy.text}{" "}
                  <strong
                    className="home-marker font-semibold text-ink"
                    style={{ "--marker": `var(--home-marker-${copy.id})` } as React.CSSProperties}
                  >
                    {copy.highlight}
                  </strong>
                </p>
              ))}
            </div>

            <div className="home-swap mt-8">
              {AUDIENCES.map((copy) => (
                <div key={copy.id} {...offWhen(copy.id !== audience)}>
                  <Link href={copy.cta.href} className={`${button.primary} px-6 py-3.5 text-base`}>
                    {copy.cta.label}
                    <Icon name="arrow" className="h-4 w-4" />
                  </Link>
                  <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
                    {copy.points.map((point) => (
                      <li key={point} className="flex items-center gap-1.5">
                        <Icon name="check" className="h-4 w-4 text-accent" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DemoCard audience={audience} />
        <StorySteps />
      </div>
    </section>
  );
}

/** Hides the version that isn't chosen, from the eye, the keyboard and screen readers. */
function offWhen(off: boolean) {
  return off ? { "data-off": "", "aria-hidden": true, inert: true } : {};
}

/** Two radio buttons, drawn as one sliding switch. Arrow keys work for free. */
function AudienceSwitch({
  value,
  onChange,
}: {
  value: Audience;
  onChange: (audience: Audience) => void;
}) {
  return (
    <fieldset className="relative inline-grid grid-cols-2 rounded-full border border-line bg-surface/70 p-1 shadow-sm backdrop-blur-sm">
      <legend className="sr-only">Who are you finding a medicine for?</legend>
      {/* Clipped, so when the pill springs past the end it presses into the edge. */}
      <span aria-hidden className="absolute inset-0 overflow-clip rounded-full">
        <span className="home-thumb absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-surface shadow-[0_1px_3px_rgb(40_50_40/0.18)] ring-1 ring-line dark:bg-brand-800 dark:ring-brand-600" />
      </span>
      {AUDIENCES.map((copy) => (
        <label
          key={copy.id}
          className={`relative flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-500 sm:px-5 ${
            value === copy.id ? "text-ink" : "text-muted hover:text-ink"
          }`}
        >
          <input
            type="radio"
            name="audience"
            value={copy.id}
            checked={value === copy.id}
            onChange={() => onChange(copy.id)}
            className="sr-only"
          />
          <Icon name={copy.icon} className="h-4 w-4 max-[359px]:hidden" />
          {copy.label}
        </label>
      ))}
    </fieldset>
  );
}

/** Soft colour that slowly breathes. Staff get sage and teal, patients more sun. */
function Atmosphere({ audience }: { audience: Audience }) {
  return (
    <div aria-hidden className="home-air">
      <div className="home-sky">
        <div style={{ opacity: audience === "staff" ? 1 : 0.4 }}>
          <Blob tint="sage" className="-top-[30%] -left-[15%] h-[110%] w-[75%]" />
          <Blob tint="teal" className="top-[5%] -right-[20%] h-[105%] w-[75%]" delay={-2.5} />
        </div>
        <div style={{ opacity: audience === "staff" ? 0.5 : 1 }}>
          <Blob tint="cream" className="-top-[25%] left-[20%] h-[90%] w-[65%]" delay={-1.2} />
        </div>
        <div style={{ opacity: audience === "staff" ? 0 : 1 }}>
          <Blob tint="peach" className="top-[0%] -right-[12%] h-[105%] w-[70%]" delay={-3.6} />
        </div>
      </div>
    </div>
  );
}

function Blob({
  tint,
  className,
  delay = 0,
}: {
  tint: "sage" | "teal" | "cream" | "peach";
  className: string;
  delay?: number;
}) {
  return (
    <i
      className={className}
      style={
        { "--tint": `var(--home-${tint})`, animationDelay: `${delay}s` } as React.CSSProperties
      }
    />
  );
}

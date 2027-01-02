import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { CounterDemo } from "@/components/CounterDemo";
import { Card, Icon, button, type IconName } from "@/components/ui";

const description =
  "Counter by NearShelf will show pharmacies how long customers wait, and when they give up. In early development.";

export const metadata: Metadata = {
  title: "Counter",
  description,
};

const ANSWERS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "clock",
    title: "How long do people wait?",
    text: "See waits by hour and day, instead of relying on what the team remembers.",
  },
  {
    icon: "logout",
    title: "When do they give up?",
    text: "Find out how long a line gets before people start leaving it.",
  },
  {
    icon: "chart",
    title: "Did the change help?",
    text: "Move a break or open a till, then compare one week with the next.",
  },
];

export default function CounterPage() {
  return (
    <main className="flex-1">
      <section className="mx-auto grid max-w-5xl items-center gap-x-12 gap-y-12 px-4 pt-14 pb-16 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-20">
        <div>
          <p className="text-lg font-semibold tracking-tight">
            Counter <span className="font-normal text-muted">by NearShelf</span>
          </p>
          <h1 className="mt-4 text-[clamp(2rem,9.6vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.03em] sm:text-[52px]">
            <span className="mask">
              <span>See who walks away</span>
            </span>{" "}
            <span className="mask">
              <span className="text-accent" style={{ "--row": 1 } as CSSProperties}>
                from the counter.
              </span>
            </span>
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">
            Your till records everyone who buys. Counter is being built to show you the people who
            waited, gave up and left.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href="/pilot" className={`${button.primary} px-6 py-3.5 text-base`}>
              Register interest
              <Icon name="arrow" className="h-4 w-4" />
            </Link>
            <p className="text-sm text-muted">In early development</p>
          </div>
        </div>
        <div>
          <CounterDemo />
          <p className="mt-3 text-center text-xs text-muted">
            A simulation with made-up customers, sped up.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <h2 className="text-[30px] leading-[1.12] font-semibold tracking-[-0.03em] text-balance sm:text-[40px]">
          Three questions it will answer
        </h2>
        <div className="arrive mt-8 grid gap-4 sm:grid-cols-3">
          {ANSWERS.map((item) => (
            <Card key={item.title} className="p-6">
              <Icon name={item.icon} className="h-6 w-6 text-accent" />
              <h3 className="mt-3 font-semibold">{item.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{item.text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pt-4 sm:px-6">
        <Card className="grid gap-x-12 gap-y-4 p-6 sm:p-8 md:grid-cols-2">
          <h2 className="text-2xl font-semibold tracking-tight text-balance">
            Designed to count people, not identify them
          </h2>
          <p className="leading-relaxed text-muted">
            We&apos;re designing Counter to use a camera without face recognition, to analyse video
            inside your pharmacy, and to keep only times and totals. It will be separate from the
            rest of NearShelf, and off unless you choose to use it.
          </p>
        </Card>
        <p className="mt-10 text-center text-muted">
          Want to help shape it?{" "}
          <Link href="/pilot" className="font-semibold text-accent underline underline-offset-4">
            Tell us about your pharmacy
          </Link>{" "}
          and mention Counter in your message.
        </p>
      </section>
    </main>
  );
}

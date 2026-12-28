import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Card, Icon, LogoMark, button, type IconName } from "@/components/ui";

export const metadata: Metadata = {
  title: "For pharmacies",
  description:
    "Stop phoning around. NearShelf shows which pharmacies near you have a medicine, and lets you ask them all in one tap. Free pilot for independent pharmacies.",
};

const heading =
  "mt-2 text-[30px] leading-[1.12] font-semibold tracking-[-0.03em] text-balance sm:text-[40px]";

// The pilot form: approved pharmacies get a private demo link.
const PILOT_HREF = "/pilot";

/** A screenshot that switches with the visitor's light/dark theme. */
function Screen({
  name,
  alt,
  width,
  height,
}: {
  name: string;
  alt: string;
  width: number;
  height: number;
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-lift">
      <Image
        src={`/screens/paper/${name}-light.webp`}
        alt={alt}
        width={width}
        height={height}
        className="block w-full dark:hidden"
      />
      <Image
        src={`/screens/paper/${name}-dark.webp`}
        alt={alt}
        width={width}
        height={height}
        className="hidden w-full dark:block"
      />
    </div>
  );
}

const PAINS = [
  { stat: "10+", label: "phone calls to find one shortage item" },
  { stat: "20 min", label: "of a pharmacist's time, per search" },
  { stat: "1", label: "patient leaving empty-handed, again" },
];

const STEPS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "bolt",
    title: "Ask everyone at once",
    text: "One request reaches every pharmacy within 2, 5 or 10 miles, as a notification.",
  },
  {
    icon: "check",
    title: "Someone taps “Confirm we have it”",
    text: "The pack is held for 30 minutes. A text-only chat opens for the handover.",
  },
  {
    icon: "message",
    title: "Tell the patient where to go",
    text: "NearShelf shows the address, phone number and the steps, right when you need them.",
  },
  {
    icon: "store",
    title: "Release the prescription",
    text: "Return it to the NHS Spine in your PMR. The other pharmacy downloads and dispenses it.",
  },
];

const SAFEGUARDS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "shield",
    title: "GPhC-verified staff only",
    text: "Every account is checked against the GPhC register and your NHS ODS code.",
  },
  {
    icon: "message",
    title: "No patient data",
    text: "Not stored, not sent. Enforced by the database, not just the app.",
  },
  {
    icon: "bolt",
    title: "Built for the counter",
    text: "Push alerts, one-tap answers, and a 30-minute hold.",
  },
];

const FAQS: { q: string; a: ReactNode }[] = [
  {
    q: "Is this legal? We can't trade medicines with other businesses.",
    a: "Correct, and NearShelf never does. There are no payments, orders or stock transfers. It only shows who has a medicine, so the patient's prescription can go to that pharmacy. Medicines never move between businesses, so no Wholesale Dealer's Licence is involved.",
  },
  {
    q: "What about patient data and GDPR?",
    a: "NearShelf holds no patient data at all. Requests contain stock details only, and the handover chat refuses anything that looks like an NHS number, date of birth, postcode or phone number. The only personal data is your staff's name and GPhC number, used to verify them.",
  },
  {
    q: "Do I have to change my PMR? We use ProScript Connect / Titan.",
    a: "No. NearShelf runs in a browser tab next to ProScript Connect, Titan or any other PMR, and works with the same USB barcode scanner. You can also upload a stock report exported from your PMR to set your levels in one go. A direct live link with PMR vendors is planned.",
  },
  {
    q: "Will competitors see all my stock?",
    a: "Only signed-in, GPhC-verified pharmacy staff see stock levels, and only as In stock / Low / Out, never quantities. Verified pharmacists at GP practices can see them too, so they send patients to you first; you can switch that off. The public only sees medicines you choose to list.",
  },
  {
    q: "What about controlled drugs?",
    a: "Staff can find them like anything else, but they are never shown to the public, so your pharmacy is never advertised as holding Schedule 2 stock.",
  },
  {
    q: "How much time does it take?",
    a: "A quick shelf check each morning (one tap confirms everything is still correct), and a tap when a request comes in. Most pharmacies spend a few minutes a day.",
  },
  {
    q: "What does it cost?",
    a: "Nothing during the pilot. We want feedback from a small group of local pharmacies first.",
  },
];

export default function PharmaciesPage() {
  return (
    <main className="flex-1">
      {/* Hero */}
      <section className="mx-auto grid max-w-5xl items-center gap-x-12 gap-y-14 px-4 pt-14 pb-20 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:pt-20">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3.5 py-1.5 text-xs font-semibold text-accent shadow-card">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Now inviting local pharmacies to the pilot
          </p>
          <h1 className="mt-6 text-[clamp(2rem,9.6vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.03em] sm:text-[52px]">
            <span className="mask">
              <span>Stop phoning round.</span>
            </span>{" "}
            <span className="mask">
              <span className="text-accent" style={{ "--row": 1 } as CSSProperties}>
                Find it in one tap.
              </span>
            </span>
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">
            When a wholesaler can&apos;t supply, NearShelf shows which pharmacies near you have it,
            and asks them all at once. Your patient leaves knowing exactly where to go.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={PILOT_HREF} className={`${button.primary} px-6 py-3.5 text-base`}>
              Join the free pilot
              <Icon name="arrow" className="h-4 w-4" />
            </Link>
            <a href="#how-it-works" className={`${button.secondary} px-6 py-3.5 text-base`}>
              See how it works
            </a>
          </div>
        </div>
        <div className="relative hidden lg:block">
          {/* The top of the request feed; the rest fades out. */}
          <div className="max-h-[34rem] overflow-hidden rounded-3xl [mask-image:linear-gradient(#000_72%,transparent)]">
            <Screen name="requests" alt="NearShelf request feed" width={1600} height={2800} />
          </div>
          <div className="absolute bottom-10 -left-10 flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-lift">
            <LogoMark className="h-9 w-9" />
            <div className="text-sm">
              <p className="font-semibold">Patient waiting: Sertraline 50mg</p>
              <p className="text-xs text-muted">Hoxton Square Pharmacy · 0.3 mi</p>
            </div>
          </div>
        </div>
      </section>

      {/* The problem */}
      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <p className="text-xs font-semibold tracking-[0.14em] text-accent uppercase">The problem</p>
        <h2 className={`${heading} max-w-2xl`}>Shortages turn your team into a call centre</h2>
        <div className="arrive mt-8 grid gap-4 sm:grid-cols-3">
          {PAINS.map((pain) => (
            <Card key={pain.label} className="p-6">
              <p className="text-5xl font-semibold tracking-[-0.04em] text-accent">{pain.stat}</p>
              <p className="mt-2 text-sm text-muted">{pain.label}</p>
            </Card>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">
          Typical figures pharmacists describe; your mileage will vary.
        </p>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20">
        <div className="mx-auto grid max-w-5xl items-start gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <div className="lg:sticky lg:top-24">
            <p className="text-xs font-semibold tracking-[0.14em] text-accent uppercase">
              How it works
            </p>
            <h2 className={heading}>Move the prescription, not the medicine</h2>
            <p className="mt-3 text-muted">
              The legal way to help a patient during a shortage, made quick.
            </p>
            <ol
              className="steps mt-8 [&>li:not(:last-child)]:pb-8"
              style={{ "--node": "2.5rem" } as CSSProperties}
            >
              {STEPS.map((step, i) => (
                <li key={step.title}>
                  <span className="step-node dark:bg-brand-600">{i + 1}</span>
                  <div className="arrive pl-1">
                    <p className="flex items-center gap-2 text-lg font-semibold tracking-tight">
                      <Icon name={step.icon} className="h-4 w-4 shrink-0 text-accent" />
                      {step.title}
                    </p>
                    <p className="mt-1 text-muted">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="arrive">
            <Screen
              name="search"
              alt="NearShelf search with map and verified stock"
              width={1600}
              height={3280}
            />
          </div>
        </div>
      </section>

      {/* Your shelf, your rules */}
      <section className="mx-auto grid max-w-5xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2">
        <div className="arrive">
          <Screen
            name="pharmacy"
            alt="My pharmacy: stock levels and public listings"
            width={1600}
            height={2026}
          />
        </div>
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-accent uppercase">
            Your shelf, your rules
          </p>
          <h2 className={heading}>Honest stock, in seconds a day</h2>
          <ul className="mt-6 space-y-4">
            {[
              ["Levels, not counts", "In stock / Low / Out. Competitors never see quantities."],
              [
                "Always fresh",
                "Anything not confirmed in 2 hours shows as Unverified. One tap re-confirms the lot.",
              ],
              [
                "Scan or import",
                "Scan packs with your USB scanner, or upload a stock report from ProScript Connect or Titan.",
              ],
              [
                "You choose what patients see",
                "List shortage items like HRT for local patients. Controlled drugs are never public.",
              ],
            ].map(([title, text]) => (
              <li key={title} className="flex gap-3">
                <Icon name="check" className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                <span>
                  <strong className="font-semibold">{title}.</strong>{" "}
                  <span className="text-muted">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Works with your PMR */}
      <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
        <Card className="flex flex-col gap-6 p-8 sm:flex-row sm:items-center">
          <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
            <Icon name="scan" className="h-7 w-7" />
          </span>
          <div className="flex-1">
            <h2 className="text-xl font-semibold">
              Works alongside ProScript Connect, Titan and other PMRs
            </h2>
            <p className="mt-1 text-sm text-muted">
              Nothing to install: NearShelf runs in a browser tab next to your PMR, with the same
              barcode scanner. Upload a CSV stock report to set your levels in one go. Direct PMR
              integration is on the roadmap.
            </p>
            <Link
              href="/install"
              className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline"
            >
              Or install it as an app on your phone and dispensary PC
              <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>
        </Card>
      </section>

      {/* Security strip */}
      <section className="mx-auto grid max-w-5xl gap-4 px-4 pb-4 sm:grid-cols-3 sm:px-6">
        {SAFEGUARDS.map((item) => (
          <Card key={item.title} className="arrive p-6">
            <Icon name={item.icon} className="h-6 w-6 text-accent" />
            <h3 className="mt-3 font-semibold">{item.title}</h3>
            <p className="mt-1 text-sm text-muted">{item.text}</p>
          </Card>
        ))}
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h2 className={heading}>Questions pharmacists ask</h2>
        <div className="mt-8 space-y-3">
          {FAQS.map((faq) => (
            <details
              key={faq.q}
              className="fold group rounded-[1.25rem] border border-line bg-surface shadow-card open:border-brand-300 dark:open:border-brand-700"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-semibold [&::-webkit-details-marker]:hidden">
                {faq.q}
                <span className="rounded-full bg-surface-2 p-1 text-muted transition-transform group-open:rotate-90">
                  <Icon name="arrow" className="h-4 w-4" />
                </span>
              </summary>
              <p className="px-5 pb-5 leading-relaxed text-muted">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Call to action */}
      <section className="mx-auto max-w-5xl px-4 pb-8 sm:px-6">
        <div className="bg-logo relative overflow-hidden rounded-[2rem] px-6 py-14 text-center text-white shadow-lift sm:px-16">
          <LogoMark className="mx-auto h-14 w-14" />
          <h2 className="mt-5 text-[30px] leading-[1.12] font-semibold tracking-[-0.03em] text-balance sm:text-[40px]">
            Be one of the first pharmacies on NearShelf
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-100/85">
            Free during the pilot. Ask to join and we&apos;ll send you a private demo to try first.
            When you&apos;re ready, your team joins with their GPhC numbers and you&apos;re live.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href={PILOT_HREF}
              className="press inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-brand-900 hover:bg-brand-50"
            >
              Join the free pilot
              <Icon name="arrow" className="h-4 w-4" />
            </Link>
            <Link
              href="/find"
              className="press inline-flex items-center rounded-xl px-6 py-3 font-semibold text-white ring-1 ring-white/30 hover:bg-white/10"
            >
              See the patient view
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

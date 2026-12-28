"use client";
// All of the landing page's scroll and cursor movement: smooth scrolling, the
// pinned story, and the card's tilt. It renders nothing. It finds the parts
// marked with `data-` attributes and moves them.
//
// Loaded after the page is readable (see HomeMotionLoader.tsx), and the page
// makes complete sense if it never arrives.

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

gsap.registerPlugin(useGSAP, ScrollTrigger, Flip);
// Phones resize the page as the address bar hides. Don't rebuild for that.
ScrollTrigger.config({ ignoreMobileResize: true });

const MOVES = "(prefers-reduced-motion: no-preference)";

export default function HomeMotion() {
  // useGSAP undoes everything when the page is left, including when Next hides
  // it to keep Back instant.
  useGSAP(() => {
    const home = document.querySelector<HTMLElement>("main.home");
    if (!home) return;

    const media = gsap.matchMedia();
    media.add(MOVES, smoothScroll);
    // Keep in step with the same query in home.css, which pins the card.
    media.add(`${MOVES} and (min-height: 620px)`, () => scrollStory(home));
    media.add(`${MOVES} and (max-width: 1023px) and (min-height: 620px)`, () => hideHeading(home));
    media.add(`${MOVES} and (hover: hover) and (pointer: fine)`, () => tiltCard(home));
  });

  return null;
}

/* ---------------------------------------------------------- smooth scroll */

function smoothScroll() {
  // Fingers already have momentum, so Lenis only smooths wheels and trackpads.
  const lenis = new Lenis({ lerp: 0.11, anchors: true });
  const frame = (seconds: number) => lenis.raf(seconds * 1000);
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(frame);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(frame);
    gsap.ticker.lagSmoothing(500, 33);
    lenis.destroy();
  };
}

/* ------------------------------------------------------- the pinned story */

function scrollStory(home: HTMLElement) {
  const story = home.querySelector<HTMLElement>("[data-story]");
  const stage = home.querySelector<HTMLElement>("[data-stage]");
  if (!story || !stage) return;

  const steps = [...story.querySelectorAll<HTMLElement>("[data-step]")];
  const rows = [...stage.querySelectorAll<HTMLElement>("[data-row]")];
  const part = (name: string) => stage.querySelectorAll<HTMLElement>(`[data-s="${name}"]`);
  const { drawLine, stopMeasuring } = connectSteps(story, stage, steps);

  // Put the rows out of order, note where they are, then let them fall back.
  // Flip works out the movement between the two.
  rows.forEach((row) => (row.style.order = row.dataset.before!));
  const jumbled = Flip.getState(rows);
  rows.forEach((row) => (row.style.order = ""));

  // One timeline, 0 to 1, tied to the scroll. `scrub` adds a little lag so
  // the card follows your finger rather than twitching with it.
  const timeline = gsap.timeline({
    defaults: { ease: "power2.inOut", duration: 0.05 },
    scrollTrigger: { trigger: story, start: "top 85%", end: "bottom 80%", scrub: 0.6 },
    onUpdate: () => drawLine(timeline.progress()),
  });

  timeline
    // The card turns from "try me" into the story.
    .to(stage.querySelectorAll("[data-try]"), { autoAlpha: 0 }, 0.02)
    .fromTo(part("face"), { autoAlpha: 0 }, { autoAlpha: 1 }, 0.05)
    .fromTo("[data-rail]", { autoAlpha: 0 }, { autoAlpha: 1 }, 0.05)

    // Step 1: the beam passes down the pack, and it's recognised.
    .from(part("frame"), { y: 30, scale: 0.92, duration: 0.09, ease: "power3.out" }, 0.05)
    .fromTo(part("beam"), { yPercent: -100 }, { yPercent: 0, duration: 0.17, ease: "none" }, 0.14)
    .to(part("beam"), { opacity: 0, duration: 0.02 }, 0.31)
    .fromTo(
      part("frame"),
      { "--found": 0 },
      { "--found": 1, duration: 0.03, immediateRender: false },
      0.3,
    )
    .fromTo(
      part("match"),
      { opacity: 0, y: 10, scale: 0.9 },
      { opacity: 1, y: 0, scale: 1, ease: "back.out(2)" },
      0.31,
    )
    .to(part("placeholder"), { opacity: 0, duration: 0.02 }, 0.32)
    .fromTo(part("query"), { opacity: 0 }, { opacity: 1, duration: 0.03 }, 0.335)

    // Step 2: the list arrives in any old order, then sorts itself.
    .to(part("scan"), { autoAlpha: 0, scale: 0.94 }, 0.41)
    .fromTo(part("list"), { opacity: 0, y: 14 }, { opacity: 1, y: 0 }, 0.445)
    .fromTo(part("button"), { opacity: 0, y: 14 }, { opacity: 1, y: 0 }, 0.455)
    .add(Flip.from(jumbled, { duration: 0.17, ease: "power2.inOut" }), 0.51)
    // The best match lifts off the list on its way up, then settles.
    .to(part("lift"), { opacity: 1, duration: 0.03 }, 0.5)
    .to(part("lift"), { opacity: 0, duration: 0.04 }, 0.67)

    // Step 3: press, answer, glow.
    .fromTo(part("tap"), { opacity: 0, scale: 1.8 }, { opacity: 1, scale: 1 }, 0.75)
    .to(part("button"), { scale: 0.95, duration: 0.03, ease: "power2.out" }, 0.795)
    .to(part("tap"), { opacity: 0, scale: 1.5, duration: 0.04 }, 0.825)
    .to(part("button"), { scale: 1, duration: 0.08, ease: "back.out(4)" }, 0.825)
    .to(part("yes"), { opacity: 1, duration: 0.04 }, 0.83)
    .to(part("wash"), { opacity: 1 }, 0.84)
    .to(part("old"), { opacity: 0, duration: 0.02 }, 0.84)
    .fromTo(part("new"), { opacity: 0 }, { opacity: 1, duration: 0.03 }, 0.855)
    .to(part("glow"), { opacity: 1, duration: 0.07 }, 0.85)
    .set({}, {}, 1); // makes the whole thing exactly 1 long

  story.dataset.live = "";
  drawLine(timeline.progress());

  return () => {
    stopMeasuring();
    delete story.dataset.live;
    gsap.set(rows, { clearProps: "all" });
    rows.forEach((row, i) => (row.style.zIndex = String(rows.length - i)));
  };
}

/**
 * Draws the line through the step numbers. Across a computer screen it curves
 * down beside the words; on a phone it's the short rail under the card.
 */
function connectSteps(story: HTMLElement, stage: HTMLElement, steps: HTMLElement[]) {
  const track = story.querySelector<SVGPathElement>('[data-s="track"]')!;
  const line = story.querySelector<SVGPathElement>('[data-s="line"]')!;
  const rail = stage.querySelector<HTMLElement>("[data-rail]")!;
  const railStops = [...rail.querySelectorAll("i")];

  function measure() {
    const box = story.getBoundingClientRect();
    const points = steps.map((step) => {
      const node = step.querySelector("[data-node]")!.getBoundingClientRect();
      return {
        x: node.left + node.width / 2 - box.left,
        y: node.top + node.height / 2 - box.top,
      };
    });
    const d = points.reduce((path, b, i) => {
      if (i === 0) return `M${b.x} ${b.y}`;
      const a = points[i - 1];
      const third = (b.y - a.y) / 3;
      return `${path}C${a.x + 26} ${a.y + third} ${b.x - 26} ${b.y - third} ${b.x} ${b.y}`;
    }, "");
    track.setAttribute("d", d);
    line.setAttribute("d", d);
    const length = line.getTotalLength();
    line.style.strokeDasharray = `${length} ${length + 10}`;
    line.dataset.length = String(length);
  }
  measure();
  ScrollTrigger.addEventListener("refresh", measure);

  function drawLine(progress: number) {
    // The line reaches step 1 at 0.1, step 2 at 0.45 and step 3 at 0.8, just
    // as the card starts acting each one out.
    const drawn = gsap.utils.clamp(0, 1, (progress - 0.1) / 0.7);
    line.style.strokeDashoffset = String(Number(line.dataset.length) * (1 - drawn));
    line.style.opacity = drawn > 0 ? "1" : "0";
    rail.style.setProperty("--drawn", String(drawn));
    [steps, railStops].forEach((stops) =>
      stops.forEach((stop, i) => {
        stop.toggleAttribute("data-lit", progress >= 0.1 && drawn >= i / 2 - 0.02);
        // The one being told right now (phones show only this one).
        stop.toggleAttribute(
          "data-now",
          progress >= 0.1 && Math.min(2, Math.floor((drawn + 0.02) * 2)) === i,
        );
      }),
    );
  }

  return {
    drawLine,
    stopMeasuring: () => ScrollTrigger.removeEventListener("refresh", measure),
  };
}

/** On phones the heading would slide under the pinned card, so fade it first. */
function hideHeading(home: HTMLElement) {
  const heading = home.querySelector<HTMLElement>("[data-story-heading]");
  const stage = home.querySelector<HTMLElement>("[data-stage]");
  if (!heading || !stage) return;
  const cardBottom = () => parseFloat(getComputedStyle(stage).top) + stage.offsetHeight;
  gsap.to(heading, {
    autoAlpha: 0,
    ease: "none",
    scrollTrigger: {
      trigger: heading,
      start: () => `top ${cardBottom() + 10}px`,
      end: () => `top ${cardBottom() - 30}px`,
      scrub: true,
    },
  });
}

/* ------------------------------------------------------------------- tilt */

const MAX_TILT = 5; // degrees: enough to feel, not enough to blur the words

function tiltCard(home: HTMLElement) {
  const zone = home.querySelector<HTMLElement>("[data-stage]");
  const card = zone?.querySelector<HTMLElement>("[data-tilt]");
  if (!zone || !card) return;

  gsap.set(card, { transformPerspective: 1000 });
  let turnX: ((degrees: number) => unknown) | undefined;
  let turnY: typeof turnX;

  function enter() {
    const follow = { duration: 0.5, ease: "power3.out" };
    gsap.killTweensOf(card!, "rotationX,rotationY"); // the spring below, if still going
    turnX = gsap.quickTo(card!, "rotationX", follow);
    turnY = gsap.quickTo(card!, "rotationY", follow);
  }
  function move(event: PointerEvent) {
    const box = zone!.getBoundingClientRect();
    turnX?.((0.5 - (event.clientY - box.top) / box.height) * 2 * MAX_TILT);
    turnY?.(((event.clientX - box.left) / box.width - 0.5) * 2 * MAX_TILT);
  }
  // Let go, and it springs back level.
  function leave() {
    gsap.killTweensOf(card!, "rotationX,rotationY");
    gsap.to(card!, {
      rotationX: 0,
      rotationY: 0,
      duration: 1.2,
      ease: "elastic.out(1, 0.45)",
    });
  }

  zone.addEventListener("pointerenter", enter);
  zone.addEventListener("pointermove", move);
  zone.addEventListener("pointerleave", leave);
  return () => {
    zone.removeEventListener("pointerenter", enter);
    zone.removeEventListener("pointermove", move);
    zone.removeEventListener("pointerleave", leave);
    gsap.killTweensOf(card);
    gsap.set(card, { clearProps: "transform" });
  };
}

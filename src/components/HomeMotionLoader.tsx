"use client";
// Fetches the animation code (GSAP and Lenis) as its own file, in the browser
// only, so it never holds up the words on the page.

import dynamic from "next/dynamic";

export const HomeMotionLoader = dynamic(() => import("@/components/HomeMotion"), { ssr: false });

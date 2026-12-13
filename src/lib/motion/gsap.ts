"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let registered = false;

/** Returns the GSAP instance with ScrollTrigger registered once in the browser. */
export function getGsap(): typeof gsap {
  if (typeof window !== "undefined" && !registered) {
    gsap.registerPlugin(ScrollTrigger);
    registered = true;
  }
  return gsap;
}

/**
 * Runs a GSAP setup callback only when the user has not requested reduced
 * motion, returning a cleanup function that reverts every created tween.
 */
export function runReducedSafeMotion(
  scope: Element | null,
  setup: (g: typeof gsap) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const g = getGsap();
  const mm = g.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const ctx = g.context(() => {
      setup(g);
    }, scope ?? undefined);
    return () => ctx.revert();
  });

  return () => mm.revert();
}

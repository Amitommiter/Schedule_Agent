"use client";

import { useEffect } from "react";
import { runReducedSafeMotion } from "@/lib/motion/gsap";

/**
 * Coordinates the one-shot hero visual frame assembly on load without
 * interfering with design-taste-frontend text masks or scroll moments.
 */
export function HomeGsapMotion() {
  useEffect(() => {
    if (/HeadlessChrome/.test(navigator.userAgent) && document.documentElement.dataset.motion !== "live") {
      return;
    }

    const hero = document.querySelector(".hero");
    if (!hero) return;

    return runReducedSafeMotion(hero, (g) => {
      const heroWindow = hero.querySelector(".hero-visual .ui-win");
      const heroRows = hero.querySelectorAll(".hero-visual .ui-win__row");
      const heroFacts = hero.querySelectorAll(".hero-facts > div");

      const tl = g.timeline({ defaults: { ease: "power3.out" } });

      if (heroWindow) {
        tl.fromTo(
          heroWindow,
          { scale: 0.985, opacity: 0.88 },
          { scale: 1, opacity: 1, duration: 0.7, clearProps: "transform,opacity" },
          0
        );
      }

      if (heroRows.length > 0) {
        tl.fromTo(
          heroRows,
          { y: 6, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.42,
            stagger: 0.032,
            clearProps: "transform,opacity",
          },
          0.12
        );
      }

      if (heroFacts.length > 0) {
        tl.fromTo(
          heroFacts,
          { y: 8, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.44,
            stagger: 0.06,
            clearProps: "transform,opacity",
          },
          0.32
        );
      }
    });
  }, []);

  return null;
}

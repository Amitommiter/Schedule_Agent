"use client";

import { useEffect, useRef } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { runReducedSafeMotion } from "@/lib/motion/gsap";

/**
 * Drives GSAP + ScrollTrigger entrance, scroll progress, and section
 * choreography across the landing page while honoring reduced-motion settings.
 */
export function HomeGsapMotion() {
  const progressRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const main = document.querySelector("main#top");
    if (!main) return;

    const cleanup = runReducedSafeMotion(document.body, (g) => {
      if (progressRef.current) {
        g.fromTo(
          progressRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              trigger: main,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.15,
            },
          }
        );
      }

      // 1. Hero visual clip-path settle + sidebar/row cascade
      const hero = main.querySelector(".hero");
      if (hero) {
        const heroWindow = hero.querySelector(".hero-visual .ui-win");
        const heroSide = hero.querySelectorAll(".hero-visual .ui-win__nav");
        const heroRows = hero.querySelectorAll(".hero-visual .ui-win__row");
        const heroFacts = hero.querySelectorAll(".hero-facts > div");

        const heroTl = g.timeline({ defaults: { ease: "expo.out" } });

        if (heroWindow) {
          heroTl.fromTo(
            heroWindow,
            {
              y: 26,
              scale: 0.95,
              opacity: 0,
              clipPath: "inset(10% 0% 0% 0% round 16px)",
            },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              clipPath: "inset(0% 0% 0% 0% round 16px)",
              duration: 0.9,
              clearProps: "transform,opacity,clipPath",
            },
            0.05
          );
        }

        if (heroSide.length > 0) {
          heroTl.fromTo(
            heroSide,
            { x: -12, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              duration: 0.45,
              stagger: 0.04,
              clearProps: "transform,opacity",
            },
            0.22
          );
        }

        if (heroRows.length > 0) {
          heroTl.fromTo(
            heroRows,
            { x: 18, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              duration: 0.5,
              stagger: 0.045,
              clearProps: "transform,opacity",
            },
            0.25
          );
        }

        if (heroFacts.length > 0) {
          heroTl.fromTo(
            heroFacts,
            { y: 18, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.55,
              stagger: 0.08,
              clearProps: "transform,opacity",
            },
            0.35
          );
        }
      }

      // 2. Preview section: dual-pane workspace arrival + row cascade
      const preview = main.querySelector("#preview");
      if (preview) {
        const appFrame = preview.querySelector(".app.ui");
        const appRows = preview.querySelectorAll(".app__pane--list .ui-win__row");
        const calDays = preview.querySelectorAll(".ui-cal__cell.is-in");

        if (appFrame) {
          const previewTl = g.timeline({
            scrollTrigger: {
              trigger: preview,
              start: "top 78%",
              once: true,
            },
            defaults: { ease: "expo.out" },
          });

          previewTl.fromTo(
            appFrame,
            { y: 40, scale: 0.965, opacity: 0 },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.85,
              clearProps: "transform,opacity",
            }
          );

          if (appRows.length > 0) {
            previewTl.fromTo(
              appRows,
              { x: -14, opacity: 0 },
              {
                x: 0,
                opacity: 1,
                duration: 0.45,
                stagger: 0.035,
                clearProps: "transform,opacity",
              },
              0.2
            );
          }

          if (calDays.length > 0) {
            previewTl.fromTo(
              calDays,
              { scale: 0.88, opacity: 0.4 },
              {
                scale: 1,
                opacity: 1,
                duration: 0.35,
                stagger: 0.03,
                clearProps: "transform,opacity",
              },
              0.35
            );
          }
        }
      }

      // 3. Features section: staggered card reveal + inner stage lift
      const features = main.querySelector("#features");
      if (features) {
        const cards = features.querySelectorAll("article.card");
        if (cards.length > 0) {
          g.fromTo(
            cards,
            { y: 36, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.72,
              stagger: 0.12,
              ease: "power3.out",
              clearProps: "transform,opacity",
              scrollTrigger: {
                trigger: features,
                start: "top 78%",
                once: true,
              },
            }
          );

          const stages = features.querySelectorAll(".stage > div");
          if (stages.length > 0) {
            g.fromTo(
              stages,
              { y: 20, scale: 0.96, opacity: 0 },
              {
                y: 0,
                scale: 1,
                opacity: 1,
                duration: 0.7,
                stagger: 0.12,
                delay: 0.15,
                ease: "power3.out",
                clearProps: "transform,opacity",
                scrollTrigger: {
                  trigger: features,
                  start: "top 78%",
                  once: true,
                },
              }
            );
          }
        }
      }

      // 4. Workflow section: spec list left-to-right + diagram frame sweep
      const workflow = main.querySelector("#workflow");
      if (workflow) {
        const specItems = workflow.querySelectorAll(".rows--spec li");
        const diagramFrame = workflow.querySelector(".frame--split");

        const wfTl = g.timeline({
          scrollTrigger: {
            trigger: workflow,
            start: "top 76%",
            once: true,
          },
          defaults: { ease: "power3.out" },
        });

        if (specItems.length > 0) {
          wfTl.fromTo(
            specItems,
            { x: -18, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              duration: 0.5,
              stagger: 0.1,
              clearProps: "transform,opacity",
            },
            0
          );
        }

        if (diagramFrame) {
          wfTl.fromTo(
            diagramFrame,
            { y: 30, scale: 0.965, opacity: 0 },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.85,
              ease: "expo.out",
              clearProps: "transform,opacity",
            },
            0.12
          );
        }
      }

      // 5. FAQ badges + stacked question reveal
      const faq = main.querySelector("#faq");
      if (faq) {
        const badges = faq.querySelectorAll(".faq__visual-badge");
        const items = faq.querySelectorAll(".faq__item");

        if (badges.length > 0) {
          g.fromTo(
            badges,
            { scale: 0.8, y: 14, opacity: 0 },
            {
              scale: 1,
              y: 0,
              opacity: 1,
              duration: 0.45,
              stagger: 0.09,
              ease: "power3.out",
              clearProps: "transform,opacity",
              scrollTrigger: {
                trigger: faq,
                start: "top 80%",
                once: true,
              },
            }
          );
        }

        if (items.length > 0) {
          g.fromTo(
            items,
            { y: 22, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.55,
              stagger: 0.08,
              ease: "power3.out",
              clearProps: "transform,opacity",
              scrollTrigger: {
                trigger: faq,
                start: "top 78%",
                once: true,
              },
            }
          );
        }
      }
    });

    const refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 350);
    document.fonts?.ready.then(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      window.clearTimeout(refreshTimer);
      cleanup();
    };
  }, []);

  return <div ref={progressRef} className="gsap-scroll-progress" aria-hidden="true" />;
}

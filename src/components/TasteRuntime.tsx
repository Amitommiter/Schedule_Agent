"use client";

import { useEffect } from "react";

const FEATURE_SCRIPTS = [
  "/assets/motion/motion.js",
  "/assets/layout/layout.js",
  "/assets/diagrams/mount.js",
];

function appendModuleScript(src: string): Promise<void> {
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-taste-src="${src}"]`
    );
    if (existing) {
      resolve();
      return;
    }

    const script = document.createElement("script");
    script.type = "module";
    script.src = src;
    script.async = false;
    script.dataset.tasteSrc = src;
    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener("error", () => resolve(), { once: true });
    document.body.appendChild(script);
  });
}

/**
 * Loads the design-taste-frontend runtime modules after React hydration so
 * DOM enhancements (hero masks, diagram SVGs, nav panels, word highlights)
 * never trigger hydration mismatch errors.
 */
export function TasteRuntime() {
  useEffect(() => {
    let active = true;

    async function boot() {
      await appendModuleScript("/assets/system.js");
      if (!active) return;
      await Promise.all(FEATURE_SCRIPTS.map((src) => appendModuleScript(src)));
    }

    void boot();

    return () => {
      active = false;
    };
  }, []);

  return null;
}

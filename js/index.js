import Lenis from "./vendor/lenis.mjs";
import { createBackground } from "./background.js";

const READY_TIMEOUT = 600;

const root = document.documentElement;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const timeout = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Marks elements as ".is-visible" once they scroll into view.
function revealOnScroll(elements) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.classList.add("is-visible");
        observer.unobserve(target);
      }
    },
    { rootMargin: "0px 0px -10% 0px" },
  );

  elements.forEach((element) => observer.observe(element));
  root.classList.add("has-reveal");
}

let background;
try {
  background = createBackground({ intro: !reducedMotion });
} catch (error) {
  console.warn("Background unavailable:", error);
}

if (background && !reducedMotion) {
  const lenis = new Lenis({ autoRaf: true });
  lenis.on("scroll", ({ progress, velocity }) =>
    background.setScroll({ progress, velocity }),
  );
}

revealOnScroll(document.querySelectorAll(".reveal"));

// Start the intro together with the DNA, or after the timeout at the latest.
Promise.race([background?.ready, timeout(READY_TIMEOUT)])
  .catch((error) => console.warn("Background failed to load:", error))
  .finally(() => root.classList.add("is-ready"));

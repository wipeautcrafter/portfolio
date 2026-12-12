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

// Keeps the clearing wrapped around the intro content.
function trackClearing(canvas, content) {
  const REACH = 1.6;
  let frame = 0;

  const update = () => {
    frame = 0;
    let top = Infinity;
    let bottom = -Infinity;
    let left = Infinity;
    let right = -Infinity;
    for (const element of content) {
      const rect = element.getBoundingClientRect();
      top = Math.min(top, rect.top);
      bottom = Math.max(bottom, rect.bottom);
      left = Math.min(left, rect.left);
      right = Math.max(right, rect.right);
    }

    const { style } = canvas;
    style.setProperty("--clear-x", `${(left + right) / 2}px`);
    style.setProperty("--clear-y", `${(top + bottom) / 2}px`);
    style.setProperty("--clear-rx", `${((right - left) / 2) * REACH}px`);
    style.setProperty("--clear-ry", `${((bottom - top) / 2) * REACH}px`);
  };

  const schedule = () => (frame ||= requestAnimationFrame(update));
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  update();
}

let background;
try {
  background = createBackground({ intro: !reducedMotion });
  trackClearing(background.canvas, document.querySelectorAll(".intro > *"));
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

// Hides the scroll hint once the visitor starts scrolling.
const updateScrolled = () =>
  root.classList.toggle("is-scrolled", scrollY > 40);
addEventListener("scroll", updateScrolled, { passive: true });
updateScrolled();

// Start the intro together with the DNA, or after the timeout at the latest.
Promise.race([background?.ready, timeout(READY_TIMEOUT)])
  .catch((error) => console.warn("Background failed to load:", error))
  .finally(() => root.classList.add("is-ready"));

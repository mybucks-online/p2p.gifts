/**
 * Static landing page (index.html). The page works without this script; it
 * only adds the Inter font and the rotating hero preview.
 */
import { loadInterFont } from "@p2p-gifts/lib/webFonts";

loadInterFont();

const ROTATE_MS = 4500;
const ENTER_EFFECTS = ["", "enter-up", "enter-right", "enter-scale"];

function startHeroRotation() {
  const slides = [
    ...document.querySelectorAll<HTMLImageElement>(".hero-images img"),
  ];
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (slides.length < 2 || motion.matches) {
    return;
  }

  // Only the first slide ships with a src, so the others don't compete with
  // the first paint. Load them now that the page is ready.
  for (const slide of slides) {
    if (slide.dataset.src) {
      slide.src = slide.dataset.src;
      delete slide.dataset.src;
    }
  }

  let index = 0;
  window.setInterval(() => {
    if (motion.matches || document.hidden) {
      return;
    }
    const current = slides[index];
    index = (index + 1) % slides.length;
    const next = slides[index];

    current.classList.remove("is-visible", ...ENTER_EFFECTS.filter(Boolean));
    current.setAttribute("aria-hidden", "true");

    const effect =
      ENTER_EFFECTS[Math.floor(Math.random() * ENTER_EFFECTS.length)];
    next.classList.add("is-visible", ...(effect ? [effect] : []));
    next.removeAttribute("aria-hidden");
  }, ROTATE_MS);
}

if (document.readyState === "complete") {
  startHeroRotation();
} else {
  window.addEventListener("load", startHeroRotation, { once: true });
}

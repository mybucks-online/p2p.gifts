/**
 * Google Fonts are added from JS instead of a <link> in index.html, so they
 * never block the first paint. Text renders in the fallback font and swaps in.
 */
const googleFontsUrl = (fonts: { family: string; weights: string }[]) =>
  `https://fonts.googleapis.com/css2?${fonts
    .map(
      ({ family, weights }) =>
        `family=${family.replace(/ /g, "+")}:wght@${weights}`,
    )
    .join("&")}&display=swap`;

/** UI font, needed on every page. */
const INTER_URL = googleFontsUrl([
  { family: "Inter", weights: "400;500;600;700" },
]);

/** Decorative fonts used only by the gift card editor. */
const GIFT_CARD_FONTS_URL = googleFontsUrl([
  { family: "Pacifico", weights: "400" },
  { family: "Fredoka", weights: "400;500;600;700" },
  { family: "Grand Hotel", weights: "400" },
  { family: "Dancing Script", weights: "400;500;600;700" },
  { family: "Montserrat", weights: "400;500;600;700" },
  { family: "Poppins", weights: "400;500;600;700" },
]);

const loaded = new Map<string, Promise<void>>();

/** Adds the stylesheet once; resolves when it has loaded (or failed). */
function loadStylesheet(href: string): Promise<void> {
  let promise = loaded.get(href);
  if (!promise) {
    promise = new Promise((resolve) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.addEventListener("load", () => resolve(), { once: true });
      link.addEventListener("error", () => resolve(), { once: true });
      document.head.appendChild(link);
    });
    loaded.set(href, promise);
  }
  return promise;
}

export const loadInterFont = () => loadStylesheet(INTER_URL);

export const loadGiftCardFonts = () => loadStylesheet(GIFT_CARD_FONTS_URL);

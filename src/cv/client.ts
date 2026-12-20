/*
 * The quick read's only script (`cv/index.html`). The page is static HTML rendered at build time; this styles it and
 * pours each project's drink into its empty glass, the bar's own rendered glassware. Without scripts the glass stays
 * empty and nothing else is missing.
 */
import "@fontsource/silkscreen/400.css";
import "./cv.css";
import { projects } from "../data/projects";
import { drinkUrl } from "../sections/drinkDraw";

async function pour() {
  for (const img of document.querySelectorAll<HTMLImageElement>("img[data-drink]")) {
    const p = projects.find((o) => o.slug === img.dataset.drink);
    if (p && !("art" in p.cocktail)) img.src = await drinkUrl(p.cocktail, 1);
  }
}

async function start() {
  const main = document.getElementById("cv")!;
  // dev: the page isn't prerendered by `vite`, so it is rendered here (dropped from the build)
  if (import.meta.env.DEV && !main.children.length) {
    const [{ createRoot }, { flushSync }, { createElement }, { CvPage }] = await Promise.all([
      import("react-dom/client"),
      import("react-dom"),
      import("react"),
      import("./CvPage"),
    ]);
    const root = createRoot(main);
    flushSync(() => root.render(createElement(CvPage)));
  }
  await pour();
}

start();

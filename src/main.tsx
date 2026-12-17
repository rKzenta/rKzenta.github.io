import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/silkscreen/400.css";
import "@fontsource/pixelify-sans/400.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/700.css";
import "./bar/bar.css";
import "./site.css";
import App from "./App";

/** Puts the app on the page (`boot.ts`, once the first scenes' pictures are in). */
export function mount() {
  const root = createRoot(document.getElementById("root")!);
  if (import.meta.env.DEV && new URLSearchParams(location.search).has("sprites")) {
    // dev only: the bottles, glasses and plates side by side (src/dev/SpritePreview.tsx)
    import("./dev/SpritePreview").then(({ default: SpritePreview }) => root.render(<SpritePreview />));
  } else if (import.meta.env.DEV && new URLSearchParams(location.search).has("counter")) {
    // dev only: the counter close-up experiments (src/dev/CounterLab.tsx, roadmap phase 21)
    import("./dev/CounterLab").then(({ default: CounterLab }) => root.render(<CounterLab />));
  } else {
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  }
}

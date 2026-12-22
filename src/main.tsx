import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/silkscreen/400.css";
import "@fontsource/pixelify-sans/400.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/700.css";
import "./bar/bar.css";
import "./site.css";
import App from "./App";
import { ErrorBoundary } from "./ErrorBoundary";

/** What is left of the page if the app throws. */
const broken = (
  <p role="alert" className="p-6 text-center font-pixel text-sm text-text">
    Something broke behind the bar.{" "}
    <a href="/cv/" className="text-hot underline">
      The quick read
    </a>{" "}
    has it all.
  </p>
);

/** Puts the app on the page (`boot.ts`, once the first scenes' pictures are in). */
export function mount() {
  const root = createRoot(document.getElementById("root")!);
  const params = new URLSearchParams(location.search);
  if (import.meta.env.DEV && params.has("sprites")) {
    // dev only: the bottles, glasses and plates side by side (src/dev/SpritePreview.tsx)
    import("./dev/SpritePreview").then(({ default: SpritePreview }) => root.render(<SpritePreview />));
  } else if (import.meta.env.DEV && params.has("og")) {
    // dev only: the link preview picture, for tools/og.ts (src/dev/OgCard.tsx)
    import("./dev/OgCard").then(({ default: OgCard }) => root.render(<OgCard />));
  } else {
    root.render(
      <StrictMode>
        <ErrorBoundary fallback={broken}>
          <App />
        </ErrorBoundary>
      </StrictMode>,
    );
  }
}

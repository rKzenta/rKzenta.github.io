import { useEffect } from "react";
import { MixerProvider } from "./bar/audio/useMixer";
import { SoundButton } from "./bar/SoundButton";
import { TipsyProvider } from "./bar/tipsy";
import { useReducedMotion } from "./bar/useScrollProgress";
import { Footer } from "./sections/Footer";
import { LastCall } from "./sections/LastCall";
import { Menu } from "./sections/Menu";
import { Shelves } from "./sections/Shelves";
import { Story } from "./sections/Story";

export default function App() {
  // With motion, the projects are the last frame of the story (the shelf widens); without it, a plain section.
  const reduced = useReducedMotion();
  // no dragging anything off the page (images are also `draggable={false}`; this catches links and the rest)
  useEffect(() => {
    const stop = (e: DragEvent) => e.preventDefault();
    document.addEventListener("dragstart", stop);
    return () => document.removeEventListener("dragstart", stop);
  }, []);
  return (
    <MixerProvider>
      <TipsyProvider>
        <main className="tipsy-target overflow-x-clip">
          <Story />
          {reduced && <Shelves />}
          <Menu />
          <LastCall />
        </main>
        <Footer />
        {/* outside <main>: the tipsy sway transforms it, which would unpin a fixed child */}
        <SoundButton />
      </TipsyProvider>
    </MixerProvider>
  );
}

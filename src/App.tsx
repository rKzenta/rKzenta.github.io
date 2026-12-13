import { useEffect } from "react";
import { MixerProvider } from "./bar/audio/useMixer";
import { SoundButton } from "./bar/SoundButton";
import { TipsyProvider } from "./bar/tipsy";
import { Story } from "./sections/Story";

export default function App() {
  // no dragging anything off the page (images are also `draggable={false}`; this catches links and the rest)
  useEffect(() => {
    const stop = (e: DragEvent) => e.preventDefault();
    document.addEventListener("dragstart", stop);
    return () => document.removeEventListener("dragstart", stop);
  }, []);
  return (
    <MixerProvider>
      <TipsyProvider>
        {/* the page ends at the bar: projects, skills, contacts and the shot game open from inside it */}
        <main className="tipsy-target overflow-x-clip">
          <Story />
        </main>
        {/* outside <main>: the tipsy sway transforms it, which would unpin a fixed child */}
        <SoundButton />
      </TipsyProvider>
    </MixerProvider>
  );
}

import { counterArt } from "../data/counterArt";
import { contacts, profile } from "../data/profile";
import { CounterScene } from "./CounterScene";

/** The owner's business card, taken from the holder on the counter and held over it: who owns the bar and where to reach them, as plain text and real links. */
export function ContactsPanel() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <CounterScene />
      <div className="absolute inset-0 flex flex-col justify-end overflow-y-auto px-5 pt-16 pb-[6vh] sm:px-8">
      {/* the card itself: `counterArt.card`, stretched whole: a nine-slice drew seams across it */}
      <div
        className="pixelated relative mx-auto w-full max-w-sm px-10 py-9 text-[#1c1028] drop-shadow-[0_0_24px_rgba(255,95,184,0.35)]"
        style={{ background: `url(${counterArt.card}) center / 100% 100% no-repeat` }}
      >
        <p className="font-pixel text-xs text-[#9d4edd]">{profile.handle} · owner</p>
        <h2 id="contacts-title" className="selectable mt-1 font-pixel text-xl leading-tight">
          {profile.name}
        </h2>
        <p className="selectable mt-2 font-mono text-sm">{profile.role}</p>
        <ul className="mt-5 grid gap-1.5 border-t-2 border-dashed border-[#c9b3d6] pt-4 font-mono text-sm">
          {contacts.map((c) => (
            <li key={c.label} className="flex items-baseline justify-between gap-4">
              <span className="font-pixel text-[10px] text-[#7a5aa0] uppercase">{c.label}</span>
              <a href={c.href} target="_blank" rel="noopener noreferrer" className="selectable text-[#c2185b] underline decoration-dotted hover:text-[#9d4edd]">
                {c.value}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-4 text-center font-mono text-xs text-text/80">take one. the bar is open every night.</p>
      </div>
    </div>
  );
}

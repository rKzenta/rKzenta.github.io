import { contacts, profile } from "../data/profile";

/** The owner's business card from the holder on the counter: who owns the bar and where to reach them, as plain text and real links. */
export function ContactsPanel() {
  return (
    <div className="px-5 pt-8 pb-8 sm:px-8">
      {/* the card itself: off-white stock with a pink edge, the way a bar hands them out */}
      <div className="pixel-bevel relative mx-auto max-w-sm bg-[#f3e9f7] px-5 py-6 text-[#1c1028] shadow-[0_0_24px_rgba(255,95,184,0.35)]">
        <span className="absolute inset-y-0 left-0 w-1.5 bg-pink" aria-hidden />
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
      <p className="mt-5 text-center font-mono text-xs text-dim">take one. the bar is open every night.</p>
    </div>
  );
}

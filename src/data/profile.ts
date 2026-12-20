/** The owner and founder of the bar: the site's author. She speaks about this person, never as them. */
export const profile = {
  handle: "rKzenta",
  name: "Alex Semachkin",
  role: "Native Windows & .NET developer from Ukraine",
  jp: "ゼンタ ・ ネオン",
  github: "https://github.com/rKzenta",
  since: 2019,
  /** The quick read's About (`src/cv/`): plain words, third person like the rest of the site. */
  about: [
    "Alex Semachkin (rKzenta) is a developer from Ukraine who builds native software for Windows, mostly in C# on .NET, with C++ and Win32 underneath when a tool has to start fast or reach deep into the system.",
    "The main project is NeoDock, a dock launcher for Windows shipped as a single NativeAOT binary. Around it: shell extensions for Explorer, desktop apps in WPF, Avalonia and WinForms, web backends on ASP.NET Core, and applied cryptography on the side.",
  ],
};

/**
 * The bartender: her own character (roadmap phase 09b), who works the owner's bar. Her name is on the dialog's speaker
 * plate; she talks about the owner, the owner's drinks (projects) and bottles (skills).
 */
export const bartender = {
  name: "Vesper",
  /** The dialog box's aside, next to her name. */
  aside: "// rKzenta's bar",
};

/** Where to reach the owner, printed on the business card on the counter. Add a line here to add a contact. */
export const contacts: { label: string; value: string; href: string }[] = [
  { label: "github", value: "github.com/rKzenta", href: profile.github },
];

/** The owner and founder of the bar: the site's author. She speaks about this person, never as them. */
export const profile = {
  handle: "rKzenta",
  name: "Alex Semachkin",
  role: "Native Windows & .NET developer from Ukraine",
  jp: "ゼンタ ・ ネオン",
  github: "https://github.com/rKzenta",
  since: 2019,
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

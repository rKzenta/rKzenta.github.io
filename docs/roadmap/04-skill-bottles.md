# Phase 04: skill bottles (#3a)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Data:** `skills.ts` → `Skill {id, name, category: "language"|"platform"|"framework"|"library"|"tool"|"domain", abv: number /* 4..70, fundamentality */, note: string /* what I did with it */, since?: number, bottle?: Partial<BottleSpec>}`. Projects reference skills by id in `ingredients`.

**Strength scale (fundamentality → drink type → shelf):**

| ABV | Drink | Meaning | Shelf |
|-----|-------|---------|-------|
| 4–8 | beer/cider bottle | narrow libs, bots SDKs | bottom |
| 12–15 | wine | supporting tech (REST, Blazor) | bottom/mid |
| 20–30 | liqueur/vermouth | UI frameworks (WPF, Avalonia, WinForms) | mid |
| 40–45 | gin/rum/whisky | languages and runtimes (C#, .NET, C++) | upper |
| 55–70 | absinthe/cask strength | foundations (Win32/COM, NativeAOT, cryptography) | top shelf |
The label shows a pixel "ABV %" so the scale reads without explanation; an in-scene legend on a small brass plate: "the stronger, the more fundamental".

**Bottle renderer:** `src/bar/Bottle.tsx`, built like `Cocktail` v2: templates (longneck, wine, liqueur, square gin, whisky, decanter, absinthe) on a fixed grid (e.g. 12x32), liquid as a dithered gradient, label color by category, cap/foil color, cached data URL. Zero API cost.

**Scene:** bottles fill the cabinet shelves of the empty plate (phase 02), sorted by ABV (top = strongest), then by category. Hover: a 1 px neon outline + name tag. Click: she reaches for it (pose from phase 06 when available), the bottle moves to the counter, and a **label card** opens: name, ABV/meaning, category, note, years, "in cocktails:" (projects using it, links into the menu). "Put back" returns it.

**Bar tools:** dev tools (VS, VS Code, Git, GitHub, Windows...) are bar tools on the counter or a rail (shaker, jigger, strainer...) with tooltips, not bottles.

**Done when:** every skill is a bottle; strength reads at a glance; each bottle opens a card with links to projects; works on phones (the shelf view).

**Checklist**
- [x] `skills.ts`: 16 skills (one per README item) with ABV, category, note (drafts, to review), optional line and
      year; `strength`, `bottleOf`, `shelves`, `projectsWith`; `barTools` as bar tools. `Project.ingredients` are ids.
- [x] `src/bar/Bottle.tsx`: 8 templates on 14x44, dithered liquid, ABV digits on the label, `lit` neon outline.
- [x] Bottles on both cabinet shelves (the art's `bottles-top`/`bottles-bottom` hidden), hover tag, click → on the
      dialog box + label card + her line; put back; one thing on the box at a time.
- [x] Strength legend plate on the cabinet's left drawer; bar tools on a mat on the back counter.
- [x] `LabelCard` (`#bottle/<id>`), `SkillsPanel` as the shelves up close, recipe ingredients open labels.
- [x] Desktop and phone (shelf view) checked in the browser.

**Done (2026-12-13):** the bottles are drawn at one wall pixel per sprite pixel, standing on the planks at wall y 95
and 217. The bar tools went to the back counter in front of the cabinet's drawers: the front counter's free space next
to the dialog box is taken by the art's tap and bottles. The notes in `skills.ts` are drafts from the README and
NeoDock and `since` is empty until the user fills them in. The README's skill sprites are no longer used by the site.

## Notes from the code (2026-12-13)
- `src/data/skills.ts` today holds 6 *grouped* skill cocktails with 16x16 sprites ported from the profile README
  generator: C# Neat (C#, .NET, NativeAOT), Native Shell on the Rocks (C++, COM shell extensions, Win32), XAML Spritz
  (WPF, Avalonia, WinForms), Blazor Sunrise (ASP.NET Core, Blazor, REST APIs), Cipher Sour (applied cryptography, AES,
  post-quantum), Bot Fizz (Telegram and Discord bots). This phase splits them into individual skills, about 16
  bottles: that is the number the cabinet must hold (answers phase 02's open question about regenerating it bigger).
- `barTools` (`cs,dotnet,cpp,visualstudio,vscode,git,github,githubactions,windows`) is the starting list for the bar
  tools; the languages in it (`cs`, `dotnet`, `cpp`) are bottles, not tools.
- The README skill sprites can stay in the profile README; the site no longer needs them once `Menu` is gone (phase 03).

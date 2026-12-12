import type { Palette } from "../bar/PixelSprite";

export type Skill = { key: string; name: string; desc: string; tag: string; rows: string[]; palette: Palette };

// 16x16 sprites ported 1:1 from SPRITES in rKzenta/_variants/generators/gen4.py (the README skills menu).
const BASE: Palette = { g: "#e9dcff", G: "#8f7fb0", w: "#ffffff" };

export const skills: Skill[] = [
  {
    key: "neat", name: "C# Neat", desc: "C#, .NET, NativeAOT", tag: "house",
    rows: ["................", "................", "................", "................",
      "...........oo...", "..gggggggggogg..", "..g........o.g..", "..gPPPPPPPPPPg..",
      "..gPiiiPPPPPPg..", "..gPiwiPPPPPPg..", "..gPiiiPPPpPPg..", "..gPPPPPPPPPPg..",
      "..gPPPPPPPPPPg..", "..gggggggggggg..", "..GGGGGGGGGGGG..", "................"],
    palette: { ...BASE, P: "#9d4edd", p: "#c084fc", i: "#bfe9ff", o: "#ff8a3d" },
  },
  {
    key: "rocks", name: "Native Shell on the Rocks", desc: "C++, COM shell extensions, Win32", tag: "strong",
    rows: ["................", "................", "...gggggggggg...", "...g........g...",
      "...g.iii....g...", "...gRiwiRRRRg...", "...gRiiiRiiig...", "...gRRRRRiwig...",
      "...gRRRRRiiig...", "...gRRRRRRRRg...", "...gRRrRRRRRg...", "...gRRRRRRRRg...",
      "...gRRRRRRRRg...", "...gggggggggg...", "...GGGGGGGGGG...", "................"],
    palette: { ...BASE, R: "#ff5fb8", r: "#ffd6ec", i: "#bfe9ff" },
  },
  {
    key: "spritz", name: "XAML Spritz", desc: "WPF, Avalonia, WinForms", tag: "smooth",
    rows: ["...........oo...", "....ggggggggo...", "....g......g....", "....gOOOOOOg....",
      "....gObOOOOg....", "....gOOOObOg....", "....gOOOOOOg....", ".....gObOOg.....",
      "......gOOg......", ".......gg.......", ".......gg.......", ".......gg.......",
      ".......gg.......", ".....gggggg.....", "................", "................"],
    palette: { ...BASE, O: "#ff9f43", b: "#ffe0b3", o: "#4ade80" },
  },
  {
    key: "sunrise", name: "Blazor Sunrise", desc: "ASP.NET Core, Blazor, REST APIs", tag: "light",
    rows: ["..........ss....", ".........s......", "....gggggsgg....", "....g....s.g....",
      "....gYYYYsYg....", "....gYYYYYYg....", "....gyyyyyyg....", "....gOOOOOOg....",
      "....gOOOOOOg....", "....gRRRRRRg....", "....gRRRRRRg....", "....gCCCCCCg....",
      "....gCCCCCCg....", "....gggggggg....", "....GGGGGGGG....", "................"],
    palette: { ...BASE, Y: "#fde68a", y: "#fbbf24", O: "#fb923c", R: "#f43f5e", C: "#be123c", s: "#c084fc" },
  },
  {
    key: "sour", name: "Cipher Sour", desc: "applied cryptography, AES, post-quantum", tag: "bitter",
    rows: ["................", "...........kk...", "..........k..k..", "..........kkkk..",
      "..........kLkk..", ".gggggggggkkkkg.", ".gVVVVVVVVVVVVg.", "..gVVvVVVVVVVg..",
      "...gVVVVVVVVg...", "....ggVVVVgg....", "......gggg......", ".......gg.......",
      ".......gg.......", ".......gg.......", ".....gggggg.....", "................"],
    palette: { ...BASE, V: "#4ade80", v: "#bbf7d0", k: "#fde68a", L: "#0a0510" },
  },
  {
    key: "fizz", name: "Bot Fizz", desc: "Telegram and Discord bots", tag: "sweet",
    rows: ["........a.......", ".......aaa......", "......gBBg......", "......gBBg......",
      "......gBBg......", ".....gBBBBg.....", "....gBBBBBBg....", "....gBeBBeBg....",
      "....gBeBBeBg....", "....gBBBBBBg....", "....gBmmmmBg....", "....gBBBBBBg....",
      "....gBbBBBBg....", "....gBBBbBBg....", "....gggggggg....", "................"],
    palette: { ...BASE, B: "#22d3ee", b: "#e0f2fe", e: "#0a0510", m: "#0a0510", a: "#ff5fb8" },
  },
];

export const barTools = "cs,dotnet,cpp,visualstudio,vscode,git,github,githubactions,windows";

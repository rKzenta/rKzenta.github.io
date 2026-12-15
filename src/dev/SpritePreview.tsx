import { Bottle, BOTTLE_H, BOTTLE_W, type BottleShape } from "../bar/Bottle";
import { Cocktail, type CocktailSpec } from "../bar/Cocktail";
import { NamePlate } from "../bar/NamePlate";
import { projects } from "../data/projects";
import { shelves } from "../data/skills";
import { SHOWPIECES_ART, TOOLS_ART } from "../data/spriteArt";
import { decanterOf } from "../sections/BackBar";
import { ArtImg, BottleArt } from "../sections/SpriteArt";

/*
 * Dev only (`?sprites` in `npm run dev`): the generated sprites (skill bottles, tools, show cocktails) and the
 * procedural bottles and glasses side by side, over the wall's dark.
 */
const GLASSES: CocktailSpec[] = [
  { glass: "martini", liquid: ["#ff5fb8", "#c2185b"], garnish: "cherry" },
  { glass: "coupe", liquid: ["#c084fc", "#9d4edd"], garnish: "twist", rim: "sugar" },
  { glass: "rocks", liquid: ["#fb923c", "#c2410c"], garnish: "orange" },
  { glass: "highball", liquid: ["#22d3ee", "#0e7490"], garnish: "mint" },
  { glass: "flute", liquid: ["#fde68a", "#f59e0b"] },
  { glass: "shot", liquid: ["#f87171", "#991b1b"] },
  { glass: "mug", liquid: ["#fbbf24", "#92400e"] },
  { glass: "tiki", liquid: ["#fb7185", "#f59e0b", "#7c2d12"], garnish: "umbrella" },
  { glass: "snifter", liquid: ["#d97706", "#78350f"] },
  { glass: "martini", liquid: ["#bbf7d0", "#4ade80"], garnish: "olive" },
  { glass: "coupe", liquid: ["#fef3c7", "#fbbf24"], garnish: "lime", rim: "salt" },
];

const SHAPES: BottleShape[] = ["beer", "wine", "liqueur", "spirit", "whisky", "absinthe", "decanter", "carafe", "crystal"];

function Row({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-6">
      <h2 className="mb-2 font-pixel text-xs text-dim">{title}</h2>
      <div className="flex flex-wrap items-end gap-3">{children}</div>
    </section>
  );
}

export default function SpritePreview() {
  return (
    <div className="min-h-screen bg-[#1a0f24] p-6 text-text">
      {shelves.map((row, i) => (
        <Row key={i} title={`shelf ${i + 1}, scene size x1 and x4`}>
          <div className="flex items-end gap-[3px] bg-[#0f0818] p-2">
            {row.map((s) => (
              <BottleArt key={s.id} skill={s} px={1} />
            ))}
          </div>
          {row.map((s) => (
            <div key={s.id} className="flex flex-col items-center gap-1">
              <BottleArt skill={s} px={4} />
              <NamePlate name={s.name} abv={`${s.abv}%`} />
            </div>
          ))}
        </Row>
      ))}
      <Row title="bar tools and show cocktails x4">
        {[...Object.entries(TOOLS_ART), ...Object.entries(SHOWPIECES_ART)].map(([id, art]) => (
          <ArtImg key={id} art={art} px={4} lit litClassName="opacity-0 hover:opacity-100" />
        ))}
      </Row>
      <Row title="procedural bottles (skills without a sprite): every shape, seeds a..d">
        {SHAPES.flatMap((shape) =>
          ["a", "b", "c", "d"].map((seed) => (
            <Bottle key={shape + seed} spec={{ shape, seed, liquid: ["#fbbf24", "#b45309"], label: "#c084fc", cap: "#7a3a1c" }} px={3} />
          )),
        )}
      </Row>
      <Row title="decanters">
        {projects.map((p) => (
          <Bottle key={p.slug} spec={decanterOf(p)} px={4} />
        ))}
        <Bottle spec={{ ...decanterOf(projects[0]), shape: "carafe" }} px={4} />
      </Row>
      <Row title="glasses x1 and x4">
        <div className="flex items-end gap-1 bg-[#0f0818] p-2">
          {GLASSES.map((g, i) => (
            <Cocktail key={i} spec={g} px={1} glow={false} />
          ))}
        </div>
        {GLASSES.map((g, i) => (
          <Cocktail key={i} spec={g} px={4} glow={false} />
        ))}
      </Row>
      <p className="font-mono text-xs text-dim">
        bottle grid {BOTTLE_W}x{BOTTLE_H}
      </p>
    </div>
  );
}

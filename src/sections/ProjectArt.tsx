import type { Project } from "../data/projects";
import { Drink, GLASS_H, GLASS_W } from "./GlassSprite";

/** A project's drink: the cocktail on the rendered glassware, or its generated image. */
export function ProjectArt({ project, px, fill }: { project: Project; px: number; fill?: number }) {
  return "art" in project.cocktail ? (
    <img draggable={false} src={project.cocktail.art} alt="" width={GLASS_W * px} height={GLASS_H * px} className="pixelated neon-glow" />
  ) : (
    <Drink spec={project.cocktail} px={px} level={fill} />
  );
}

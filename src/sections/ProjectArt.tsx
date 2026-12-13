import { Cocktail, SPRITE_H, SPRITE_W } from "../bar/Cocktail";
import type { Project } from "../data/projects";

/** A project's drink: the procedural cocktail or its generated image. */
export function ProjectArt({ project, px, fill }: { project: Project; px: number; fill?: number }) {
  return "art" in project.cocktail ? (
    <img draggable={false} src={project.cocktail.art} alt="" width={SPRITE_W * px} height={SPRITE_H * px} className="pixelated neon-glow" />
  ) : (
    <Cocktail spec={project.cocktail} px={px} level={fill} />
  );
}

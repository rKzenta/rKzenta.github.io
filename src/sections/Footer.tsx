import { profile } from "../data/profile";

export function Footer() {
  return (
    <footer className="border-t border-edge bg-bg px-4 pt-16 pb-10 text-center">
      <h2 className="font-pixel text-sm text-lilac-2">shift log</h2>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcSet="https://raw.githubusercontent.com/rKzenta/rKzenta/output/neon-snake-dark.svg" />
        <img
          draggable={false}
          src="https://raw.githubusercontent.com/rKzenta/rKzenta/output/neon-snake-dark.svg"
          alt="A snake eating the GitHub contribution graph"
          className="mx-auto mt-6 w-full max-w-3xl"
          loading="lazy"
        />
      </picture>
      <nav className="mt-10 flex flex-wrap justify-center gap-6 font-pixel text-xs" aria-label="Links">
        <a href={profile.github} className="text-pink hover:text-hot">github</a>
        <a href="#menu" className="text-lilac-2 hover:text-hot">menu</a>
        <a href="#on-tap" className="text-lilac-2 hover:text-hot">on tap</a>
        <a href="#last-call" className="text-lilac-2 hover:text-hot">last call</a>
      </nav>
      <p className="mt-10 font-mono text-xs text-dim">✦ last call. thanks for stopping by ✦</p>
    </footer>
  );
}

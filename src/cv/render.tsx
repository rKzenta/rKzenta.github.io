import { renderToStaticMarkup } from "react-dom/server";
import { contacts, profile } from "../data/profile";
import { skills } from "../data/skills";
import { CvPage } from "./CvPage";

/**
 * The quick read rendered at build time (`tools/prerender.ts`, after `vite build --ssr` of this file): the page's markup
 * and its `Person` JSON-LD, both from the data modules.
 */
export function render(): { html: string; head: string } {
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    alternateName: profile.handle,
    jobTitle: profile.role,
    description: profile.about[0],
    url: "https://rkzenta.github.io/cv/",
    image: "https://rkzenta.github.io/art/avatar.png",
    sameAs: [...new Set([profile.github, ...contacts.map((c) => c.href)])],
    knowsAbout: [...skills].sort((a, b) => b.abv - a.abv).map((s) => s.name),
  };
  // "<" can't end the script early
  const json = JSON.stringify(person).replaceAll("<", "\\u003c");
  return { html: renderToStaticMarkup(<CvPage />), head: `<script type="application/ld+json">${json}</script>` };
}

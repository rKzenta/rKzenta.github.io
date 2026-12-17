import { useEffect, useRef, useState, type ReactNode } from "react";
import { ditherStyle } from "../../bar/DitherDissolve";
import { NeonSign } from "../../bar/NeonSign";
import { quadToUnit } from "../../bar/perspective";
import { seeded } from "../../bar/random";
import { projects, type Project } from "../../data/projects";
import { cocktailAbv, skillById } from "../../data/skills";
import { useHub } from "../../sections/BarHub";
import { LabelCard } from "../../sections/LabelCard";
import { ProjectArt } from "../../sections/ProjectArt";
import fingerLeft from "./art/finger-left.png";
import fingerRight from "./art/finger-right.png";
import herMenu from "./art/her-menu.png";
import cover from "./art/menu-cover.png";
import edge from "./art/menu-edge.png";
import page from "./art/menu-page.png";
import { between, close, HER_X, lerp, lying, mix, NearCounter, OnQuad, part, Sprite, standing, upright, useTween, WallSpace, type StageView } from "./stage";

/*
 * The menu in your hands, one timeline: the counter comes up, the closed booklet slides over, you lift it and open it.
 * One tall page: the list first, then a page per drink, turned like a leaf.
 */

const EDGE = 244;
/** Three made-up drinks beside the real one, to see the list with more than one on it. */
const MENU: Project[] = [
  ...projects,
  { ...projects[0], slug: "demo-1", name: "Demo: Sideboard", drink: "Night Shift", pinned: false, tagline: "A made-up project for the mock-up.", ingredients: ["csharp", "avalonia"], flavor: ["quiet"], cocktail: { glass: "rocks", liquid: ["#22d3ee", "#0e7490"], garnish: "mint" } },
  { ...projects[0], slug: "demo-2", name: "Demo: Ledger", drink: "Slow Burn", pinned: false, tagline: "Another made-up one.", ingredients: ["win32", "csharp", "nativeaot"], flavor: ["dry"], cocktail: { glass: "coupe", liquid: ["#fde68a", "#fb923c"], garnish: "orange" } },
  { ...projects[0], slug: "demo-3", name: "Demo: Relay", drink: "Cold Start", pinned: false, tagline: "The last made-up one.", ingredients: ["nativeaot", "win32"], flavor: ["sharp"], cocktail: { glass: "highball", liquid: ["#4ade80", "#15803d"], garnish: "lime" } },
];
const LAYER_COLORS = ["#c2185b", "#9d4edd", "#0e7490", "#fb923c", "#15803d"];

/** The big glass in section: each ingredient a layer, the base at the bottom; a layer opens its bottle's label. */
function Cutaway({ p }: { p: Project }) {
  const { openLabel } = useHub();
  const skills = p.ingredients.map(skillById).filter((s) => !!s);
  return (
    <div className="mx-auto mt-3 flex w-full max-w-[320px] flex-col-reverse">
      <div className="mx-auto h-2 w-28 bg-[#8b6aa8]" />
      <div className="mx-auto h-6 w-2 bg-[#8b6aa8]" />
      {skills.map((s, i) => (
        <button key={s.id} type="button" onClick={() => openLabel(s.id)} className="group relative flex h-9 cursor-pointer items-center" aria-label={`${s.name}, ${s.abv}%: read the bottle's label`}>
          {/* the glass widens upward in steps */}
          <span
            className="mx-auto flex h-full items-center justify-center border-x-[3px] border-[#c9b3d6] group-hover:brightness-150"
            style={{ width: `${34 + (i + 1) * (26 / skills.length)}%`, background: LAYER_COLORS[i % LAYER_COLORS.length] }}
          />
          <span className="absolute right-0 font-mono text-[11px] whitespace-nowrap group-hover:text-hot">
            {s.name}
            <span className="block text-right text-dim">{s.abv}%</span>
          </span>
          {i === 0 && <span className="absolute left-0 font-pixel text-[10px] text-amber">base</span>}
        </button>
      ))}
      <div className="mx-auto h-1 bg-[#e9d5ff]" style={{ width: "62%" }} />
    </div>
  );
}

function List({ pick }: { pick(i: number): void }) {
  return (
    <>
      <h2 className="flex flex-col items-center gap-2">
        <NeonSign text="MENU" px={4} />
        <span className="font-mono text-xs text-dim">every drink is one of the owner's projects</span>
      </h2>
      <ol className="mt-4 space-y-1">
        {MENU.map((p, i) => (
          <li key={p.slug}>
            <button type="button" onClick={() => pick(i + 1)} className="flex w-full cursor-pointer items-end gap-3 border-b border-dashed border-edge py-1.5 text-left hover:text-pink">
              <ProjectArt project={p} px={2} />
              <span className="min-w-0 flex-1 pb-1">
                <span className="block font-pixel text-xs">
                  {p.drink}
                  {p.pinned && <span className="ml-2 text-amber">✦</span>}
                </span>
                <span className="block truncate font-mono text-xs text-dim">{p.name}</span>
              </span>
              <span className="pb-1 font-mono text-xs text-dim">~{cocktailAbv(p)}%</span>
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}

function Drink({ p, order }: { p: Project; order(): void }) {
  return (
    <>
      <p className="text-center font-pixel text-xs text-lilac-2">
        {p.drink} <span className="text-amber">~{cocktailAbv(p)}%</span>
      </p>
      <Cutaway p={p} />
      <h3 className="mt-3 text-center font-pixel text-xl neon-text">{p.name}</h3>
      <p className="mt-2 font-mono text-sm">{p.tagline}</p>
      <p className="mt-2 flex flex-wrap gap-1.5 font-mono text-xs">
        {p.flavor.map((f) => (
          <span key={f} className="rounded border border-lilac/50 px-2 text-lilac-2">
            {f}
          </span>
        ))}
      </p>
      <p className="mt-3 font-mono text-xs leading-relaxed text-text/90">{p.description}</p>
      <div className="mt-4 grid grid-cols-[2fr_1fr] gap-2 font-pixel text-xs">
        <button type="button" onClick={order} className="pixel-bevel cursor-pointer bg-pink px-3 py-2 text-bg hover:bg-hot">
          ▸ order
        </button>
        <a href={p.repo} target="_blank" rel="noopener noreferrer" className="grid place-items-center rounded border border-lilac text-lilac-2">
          github
        </a>
      </div>
    </>
  );
}

/** The leaf in the air: parchment with a glass and strokes for text, drawn in perspective, hinged on the left. */
function Leaf({ w, h, turn }: { w: number; h: number; turn: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [art, setArt] = useState<ImageData | null>(null);
  const cw = Math.round(w / 3);
  const ch = Math.round(h / 3);
  const pad = Math.round(ch * 0.08);
  useEffect(() => {
    const im = new Image();
    im.src = page;
    im.decode().then(() => {
      const c = document.createElement("canvas");
      c.width = cw;
      c.height = ch;
      const ctx = c.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(im, 0, 0, cw, ch);
      const rnd = seeded(3);
      ctx.fillStyle = "#c2185b";
      for (let y = 0; y < ch * 0.18; y += 2) ctx.fillRect(cw / 2 - 16 + y / 2, ch * 0.14 + y, 32 - y, 2);
      ctx.fillStyle = "#8b6aa8";
      for (let y = ch * 0.45; y < ch * 0.85; y += 6) ctx.fillRect(cw * 0.16, y, cw * rnd.range(0.4, 0.68), 2);
      setArt(ctx.getImageData(0, 0, cw, ch));
    });
  }, [cw, ch]);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx || !art) return;
    const out = ctx.createImageData(cw, ch + pad * 2);
    // eight drawn frames, like the rest of the site's motion
    const angle = (Math.round(turn * 8) / 8) * Math.PI;
    const far = Math.cos(angle) * cw;
    const lift = Math.sin(angle) * pad;
    if (Math.abs(far) > 1) {
      const at = quadToUnit([[0, pad], [far, pad - lift], [far, pad + ch + lift], [0, pad + ch]]);
      for (let y = 0; y < ch + pad * 2; y++)
        for (let x = 0; x < cw; x++) {
          const [u, v] = at(x + 0.5, y + 0.5);
          if (u < 0 || u > 1 || v < 0 || v > 1) continue;
          const i = (Math.min(ch - 1, Math.floor(v * ch)) * cw + Math.min(cw - 1, Math.floor(u * cw))) * 4;
          // the free half darkens as the leaf stands up
          const shade = 1 - Math.sin(angle) * u * 0.5;
          out.data.set([art.data[i] * shade, art.data[i + 1] * shade, art.data[i + 2] * shade, art.data[i + 3]], (y * cw + x) * 4);
        }
    }
    ctx.putImageData(out, 0, 0);
  }, [art, turn, cw, ch, pad]);
  return <canvas ref={ref} width={cw} height={ch + pad * 2} className="pixelated pointer-events-none absolute left-0" style={{ top: -pad * 3, width: cw * 3, height: (ch + pad * 2) * 3 }} aria-hidden />;
}

/** The booklet's open page at its own size: parchment, thickness behind, and what is written on it. */
function Booklet({ w, h, children, hidden }: { w: number; h: number; children: ReactNode; hidden: boolean }) {
  const skin = { backgroundImage: `url(${page})`, backgroundSize: "100% 100%" };
  return (
    <div className="relative" style={{ width: w, height: h }}>
      {[3, 2, 1].map((i) => (
        <div key={i} className="pixelated absolute inset-0 brightness-50" style={{ ...skin, translate: `${i * 4}px ${i * 4}px` }} />
      ))}
      <img src={edge} alt="" draggable={false} className="pixelated absolute top-1 h-full max-w-none" style={{ left: w - 4, width: (h * 39) / 320 / 2 }} />
      <div className="pixelated absolute inset-0 overflow-y-auto px-9 py-14 [scrollbar-width:none]" style={skin}>
        <div style={hidden ? { visibility: "hidden" } : undefined}>{children}</div>
      </div>
    </div>
  );
}

/** The camera and the lift of the booklet at a moment of the way in. */
function moment(W: number, H: number, narrow: boolean, t: number) {
  const focus = narrow ? 0.5 : 0.28;
  const up = part(t, 0, 0.3);
  return { camera: between(standing(W, H), close(W, H, 1.02, focus), part(t, 0, 0.35)), up, lift: part(t, 0.52, 0.84) };
}

export function menuStage(W: number, H: number, narrow: boolean, t: number): StageView {
  const { camera, up, lift } = moment(W, H, narrow, t);
  return { camera, gone: up, her: t < 0.12, dim: 0.2 * up + 0.2 * lift };
}

export function MenuScene({ W, H, narrow, t, slow, order }: { W: number; H: number; narrow: boolean; t: number; slow: number; order(): void }) {
  const { camera, up, lift } = moment(W, H, narrow, t);
  const slide = part(t, 0.2, 0.5);

  const h = Math.min(narrow ? H * 0.74 : H * 0.86, 720);
  const w = Math.min(W - 28, h * 0.66);
  const cx = narrow ? W / 2 - 4 : W * 0.66;
  const bottom = narrow ? H - 62 : H * 0.95;
  const held = upright(cx, bottom - h / 2, w, h);
  const counterY = camera.y + (EDGE + 46) * camera.s;
  const on = lying(cx, counterY, w * 0.62, h * 0.2);
  const from = lying(camera.x + HER_X * camera.s, camera.y + (EDGE + 14) * camera.s, w * 0.34, h * 0.09);
  const quad = mix(mix(from, on, slide), held, lift);

  // pages: 0 is the list; a turn runs from the page shown to the one asked for
  const [at, setAt] = useState(0);
  const [to, setTo] = useState(0);
  const turning = at !== to;
  const turned = useTween(turning ? 1 : 0, turning ? 380 * slow : 0);
  useEffect(() => {
    if (turning && turned === 1) setAt(to);
  }, [turning, turned, to]);
  const forward = to > at;
  // forward the old leaf flies off the next page; back the leaf comes in over the old one
  const under = turning ? (forward ? to : at) : at;
  const go = (i: number) => !turning && i >= 0 && i <= MENU.length && setTo(i);

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    if (e.key === "ArrowLeft") go(at - 1);
    if (e.key === "ArrowRight") go(at + 1);
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => keys.current(e);
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, []);

  const [tilt, setTilt] = useState([0, 0]);
  const touch = useRef<number | null>(null);
  const open = t >= 0.84;
  const opening = part(t, 0.84, 1);

  return (
    <div
      className="absolute inset-0"
      onPointerMove={(e) => {
        // the whole booklet leans after the pointer by whole art pixels; the text stays flat and sharp
        const next = [Math.round((e.clientX / W - 0.66) * 4) * 3, Math.round((e.clientY / H - 0.5) * 3) * 3];
        if (next[0] !== tilt[0] || next[1] !== tilt[1]) setTilt(next);
      }}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const x0 = touch.current;
        touch.current = null;
        const dx = x0 === null ? 0 : e.changedTouches[0].clientX - x0;
        if (Math.abs(dx) > 50) go(at + (dx < 0 ? 1 : -1));
      }}
    >
      <WallSpace W={W} H={H} camera={camera}>
        {/* the wall's css box is scaled back to wall px inside */}
        <div className="absolute top-0 left-0 origin-top-left" style={{ width: 512, height: 341, scale: `${standing(W, H).s}` }}>
        {t >= 0.12 && <Sprite src={herMenu} w={288} h={494} cx={HER_X} bottom={EDGE + 14} style={t < 0.24 ? ditherStyle(Math.max((t - 0.12) / 0.12, 1 / 16), 4) : undefined} />}
        <NearCounter edge={EDGE} up={up} />
        </div>
      </WallSpace>

      {slide > 0 && !open && (
        <OnQuad quad={quad} w={w} h={h} style={{ filter: "drop-shadow(0 10px 8px rgba(0,0,0,.6))" }}>
          <img src={cover} alt="" draggable={false} className="pixelated h-full w-full" />
        </OnQuad>
      )}
      {open && (
        <div className="absolute" style={{ left: cx - w / 2, top: bottom - h, translate: `${tilt[0]}px ${tilt[1]}px`, filter: "drop-shadow(0 18px 24px rgba(0,0,0,.6))" }}>
          <div className="relative" style={opening < 1 ? ditherStyle(Math.max(opening, 1 / 16), 4) : undefined}>
            <Booklet w={w} h={h} hidden={turning && !forward && turned < 0.95}>
              {under === 0 ? <List pick={go} /> : <Drink key={under} p={MENU[under - 1]} order={order} />}
            </Booklet>
            {turning && <Leaf w={w} h={h} turn={forward ? turned : 1 - turned} />}
          </div>
          {at > 0 && !turning && (
            <button type="button" onClick={() => go(0)} className="pixel-bevel absolute -top-3 left-6 cursor-pointer bg-pink px-3 py-2 font-pixel text-[10px] text-bg">
              ▾ list
            </button>
          )}
        </div>
      )}
      {lift > 0 && (
        <>
          <img src={fingerLeft} alt="" draggable={false} className="pixelated pointer-events-none absolute max-w-none" style={{ left: cx - w / 2 - 92 + tilt[0], top: lerp(H, bottom - 110, lift) + tilt[1], width: 142 * 1.5 }} />
          <img src={fingerRight} alt="" draggable={false} className="pixelated pointer-events-none absolute max-w-none" style={{ left: cx + w / 2 - 48 + tilt[0], top: lerp(H, bottom - 140, lift) + tilt[1], width: 66 * 1.8 }} />
        </>
      )}
      {open && (
        <nav className="absolute flex items-center justify-center gap-4 font-pixel text-xs text-lilac-2" style={{ left: cx - w / 2, width: w, bottom: Math.max(8, H - bottom - 44) }} aria-label="Pages">
          <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous page" className="pixel-bevel cursor-pointer bg-cell px-3 py-2 text-text disabled:opacity-40">
            ◂
          </button>
          <span>
            page {at + 1} / {MENU.length + 1}
          </span>
          <button type="button" onClick={() => go(at + 1)} disabled={at === MENU.length} aria-label="Next page" className="pixel-bevel cursor-pointer bg-cell px-3 py-2 text-text disabled:opacity-40">
            ▸
          </button>
        </nav>
      )}
      <LabelCard />
    </div>
  );
}

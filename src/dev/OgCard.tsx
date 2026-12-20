import { NeonSign } from "../bar/NeonSign";
import { bartender, profile } from "../data/profile";
import { street } from "../data/scenes";
import { MID_DROP } from "../data/trainPlace";

/*
 * Dev only, `?og`: the link preview picture (1200x630) for `tools/og.ts` to screenshot into `public/og.png`. The
 * street of the intro at the bar's door, Vesper in front of it, the owner's name on the left.
 */
const W = 1200;
const H = 630;
/** The street's three layers at the card's height (3:1), slid so the door stands right of the middle. */
const SW = H * 3;
const DOOR_AT = 0.76 * W;
const LEFT = DOOR_AT - (street.door.x / 100) * SW;
const pctY = (y: number) => (y / street.grid.h) * 100;

export default function OgCard() {
  return (
    <div className="relative overflow-hidden bg-[#05030c]" style={{ width: W, height: H }}>
      <div className="absolute top-0" style={{ left: LEFT, width: SW, height: H }}>
        <img src="/art/street-far.png" alt="" className="pixelated absolute inset-0 h-full w-full" />
        <img src="/art/street-mid.png" alt="" className="pixelated absolute inset-0 h-full w-full" style={{ top: `${MID_DROP * 100}%` }} />
        <img src="/art/street-near.png" alt="" className="pixelated absolute inset-0 h-full w-full" />
        <div
          className="absolute flex items-center justify-center"
          style={{ left: `${street.sign.x - street.sign.w / 2}%`, top: `${street.sign.y - street.sign.h / 2}%`, width: `${street.sign.w}%`, height: `${street.sign.h}%` }}
        >
          <NeonSign text="rKzenta" px={6} className="h-auto w-[82%]" />
        </div>
        <img
          src="/art/bartender-street.png"
          alt=""
          className="pixelated absolute w-auto max-w-none -translate-x-1/2"
          style={{ left: `${street.door.x}%`, bottom: `${100 - pctY(street.door.feetY)}%`, height: `${pctY(street.door.height)}%` }}
        />
      </div>
      <div className="absolute inset-y-0 left-0 w-[60%] bg-[linear-gradient(90deg,#05030cf2,#05030cc0_55%,transparent)]" />
      <div className="absolute top-[150px] left-[72px]">
        <p className="font-pixel text-[26px] text-lilac-2">{profile.name}</p>
        <p className="mt-3 font-pixel text-[88px] leading-none neon-text">{profile.handle}</p>
        <p className="mt-7 max-w-[560px] font-mono text-[28px] leading-snug text-text">{profile.role}</p>
        <p className="mt-6 font-mono text-[22px] text-dim">
          owner of a neon bar · {bartender.name} pours the projects
        </p>
      </div>
    </div>
  );
}

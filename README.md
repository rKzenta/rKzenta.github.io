# rkzenta.github.io

A neon bar where the projects are on the shelves. The personal site of [rKzenta](https://github.com/rKzenta), in the
same style as the profile README: VA-11 Hall-A–inspired, pixel art, pink neon, rain.

Live: <https://rkzenta.github.io/>

## Run

```powershell
npm install
npm run dev      # http://localhost:5173
npm run build    # type check + production build into dist/
```

Pushing to `main` deploys the site with GitHub Actions (`.github/workflows/deploy.yml`). In the repository settings,
Pages must use **GitHub Actions** as the source.

What comes next (the bar as the hub for everything) is planned in [`docs/roadmap/`](docs/roadmap/README.md).

## Put a project on the shelves

Add an entry to [`src/data/projects.ts`](src/data/projects.ts) and push. A drink needs a glass
(`martini`, `coupe`, `rocks`, `highball`, `flute`, `shot`), two liquid colors and an optional garnish
(`cherry`, `lime`, `orange`, `straw`, `umbrella`). The pixel cocktail is drawn from that, nothing to paint.
To use a picture instead, put a PNG in `public/art/cocktails/` and set `cocktail: { art: "/art/cocktails/x.png" }`.

## Art

The bartender is an original character, generated with the OpenAI Images API and snapped to a real pixel grid.
The tools live in [`tools/art/`](tools/art/) and run by hand, never in CI (see [CLAUDE.md](CLAUDE.md)).

## License

Code: MIT. The bartender art in `public/art/` is part of this site; please do not reuse it as your own avatar.

# Color Lab

The first step of the plan in [docs/blueprint.md](docs/blueprint.md): find someone's color season from two selfies and a drape quiz. Everything runs in the browser. There is no login, server or database.

## Run it

```
npm install
npm run dev
```

Open http://localhost:3000. Use that address rather than the "Network" one Next.js prints: on the network address, buttons do nothing in development and browsers block the camera. The first run downloads two face models (20 MB) into `public/models` and checks them against pinned checksums.

Browsers only allow the camera on `localhost` or a secure (https) address, so using it on a phone means putting the site online first.

To test it with other people, see [docs/testing.md](docs/testing.md).

| Command | What it does |
|---|---|
| `npm test` | Tests the color maths, face reading and season model |
| `npm run typecheck` | Checks types |
| `npm run lint` | Checks code style |
| `npm run build` | Builds for production |

## How it works

1. `src/lib/quality.ts` checks the camera picture before a photo is allowed.
2. `src/lib/measure.ts` uses the white paper to cancel out the light, then reads skin, hair, eye and lip colors.
3. `src/lib/seasons.ts` turns those into odds for 12 seasons, and updates them after each drape pick.
4. `src/lib/drapes.ts` makes pairs of drapes that differ in one way only.

The pages are `/` (home), `/scan`, `/palette`, `/looks` and `/check`. The navbar and footer read them from `src/lib/pages.ts`.

After the result, people can:

- try the palette on their own face (`src/lib/makeup.ts`)
- find their makeup style by comparing looks on their own face (`src/lib/taste.ts`)
- see where makeup goes for the style that suits their coloring and for their favorite (`src/lib/looks.ts`, `src/lib/placement.ts`)
- save the palette as a card or on the device (`src/lib/card.ts`, `src/lib/saved.ts`)
- check an item's color at `/check` (`src/lib/match.ts`)

The product name is set once, in `src/lib/brand.ts`. See [docs/competitors.md](docs/competitors.md) for why these features were chosen.

## Privacy

Photos are held in memory and disappear when the tab closes. If someone chooses to keep their palette, only the season name is stored on their device. `next.config.ts` sets a security policy that stops the page contacting any other server. That also blocks the usage metrics MediaPipe tries to send to Google.

## Still to check with real people

- Season positions (`seasons.ts`) and palettes (`palettes.ts`) are starting values. A color consultant should review them.
- Makeup styles, placements and who they suit (`looks.ts`, `placement.ts`) are starting values. A makeup artist should review them.
- Photos alone match color experts on the main season about half the time (51% on 912 held-out faces). The drape quiz has to do the rest.
- Phones that boost color may make people read as warmer than they are.
- Nobody has yet tested whether people can judge drapes on a phone screen.
- Faces have been tested from studio portraits, not from ordinary phone selfies in ordinary rooms.

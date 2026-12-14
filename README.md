# STARWELL, a city hotel concept

A Compass Digital showcase landing page for a fictional Colombo city hotel. Ride a glass lift through one night: lobby, your room on the eighth, the bar on the fifteenth, the rooftop pool, then breakfast on the mezzanine and back to the key desk.

Live: https://compass-hotel.vercel.app/

STARWELL is not a real business. Floors, rooms and services are sample content, and the photos are Unsplash stock (see CREDITS.md).

## Files

- `index.html`, `style.css`, `script.js`: the page. No build step for these.
- `assets/js/lift.min.js`: the 3D lift (three.js plus `src/scene.js`), bundled and minified.
- `src/scene.js`: the 3D scene source.
- `assets/fonts/`: Poiret One and Lexend, self-hosted WOFF2.
- `tests/site.test.mjs`: checks run by `npm test` and by GitHub Actions on every push.

## Contacts

Change Compass Digital's WhatsApp, phone and email in the `CONFIG` object at the top of `script.js`.

## Rebuilding the 3D bundle

Only needed after editing `src/scene.js`. Uses three@0.187.0 and esbuild from npm:

```sh
npm install --no-save three@0.187.0 esbuild
npx esbuild src/scene.js --bundle --format=esm --minify --target=es2020 --outfile=assets/js/lift.min.js
```

## Tests

```sh
npm test
```

## Deploy

Vercel project `compass-hotel` (team NUVIRA), production branch `main`, static, no build command.

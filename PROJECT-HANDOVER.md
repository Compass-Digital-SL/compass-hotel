# Project handover: STARWELL

## What this is

A portfolio concept page by Compass Digital for a city hotel. It shows what a hotel site could feel like: a 3D lift ride through the building, a key rack of room types, a gallery of lit windows and a key card request form that hands off to WhatsApp or email.

## Replace before a real launch

- The brand name STARWELL, the wordmark and the favicon.
- Every photograph (all are Unsplash stock of other places) with the hotel's own.
- The floors in the story (G lobby, 08 room, 15 bar, R pool, M breakfast) to match the real building, in `index.html` and in `LEVELS` in `script.js`.
- Room names and descriptions in the key rack, and the room chips in the form.
- The concept notices in the hero, rooms section and footer, and the JSON-LD description.
- The contacts in `CONFIG` in `script.js`, if enquiries should go to the hotel instead of Compass Digital.
- `assets/og.jpg` (share image), the canonical URL, `robots.txt` and `sitemap.xml` if the domain changes.
- Real business facts the page leaves out on purpose: address, star rating, prices, opening hours, policies.

## Notes

- The form sends nothing by itself. It builds a message the visitor sends on WhatsApp or by email.
- The 3D runs only where WebGL works and the visitor hasn't asked for reduced motion; everyone else gets the stacked floors with sliding CSS doors.

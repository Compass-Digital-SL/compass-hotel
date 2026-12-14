# STARWELL design notes

STARWELL is a fictional Colombo city hotel built round a glass lift that rises through a "star well" atrium. Compass Digital portfolio concept, batch 5.

## The story: one night, told by the lift's floor needle

The visitor stands inside a 3D glass lift car, facing closed doors with an Art Deco floor dial above them. Scrolling moves the lift. At each stop the doors slide open onto that floor's landing, where a photo sits behind a neon-framed doorway, and the camera leans out a little before the doors close again.

| Stop | Floor | What is behind the doors |
| --- | --- | --- |
| Hero | G | Closed doors, the dial, the headline |
| 1 | G | Lobby |
| 2 | 08 | Your room |
| 3 | 15 | The bar |
| 4 | R | Rooftop pool after dark |
| 5 | M | Breakfast at first light (the lift goes back down) |
| 6 | G | Key desk; doors stay open and hand over to the key card form |

The floors are the structure, not the hours: the story is told by where the lift is, and the needle on the dial is the signature detail.

## 3D

`src/scene.js` (three.js r187). The car stays still; the atrium (slabs with neon edges, rails, room doors in a lit/dim pattern, floor numbers on the slab edges, a star field above the roof) moves past it. Physical glass panels, a neon ring light in the car ceiling, ACES tone mapping and a RoomEnvironment reflection map. The render loop runs only while scroll or pointer is settling and pauses off-screen.

Fallback (no WebGL, reduced motion, data saver or a weak device): the same floors stacked as sections. Each photo sits behind two CSS lift door leaves that slide apart when it scrolls into view.

## Look

- Display: Poiret One. Body: Lexend 300/400/500. Neither font had been used on any earlier Compass page.
- Ground: midnight indigo `#14123A`, deep `#0C0B26`, raised `#1D1A4C`.
- Accent: neon-tube cream `#FFF1C1`, used for lines, the dial, lit buttons and glows. Text `#ECE9F7`, secondary `#B7B3D9`, muted `#8C88B8`.

## Navigation: the lift button panel

A rounded lift panel fixed to the right edge (a row along the bottom on phones). Its display shows the current floor and ticks through the numbers while the lift travels, with an up or down arrow. Round buttons R, 15, 08, M, G ride the lift to that floor; word buttons go to Keys (rooms), Views (gallery) and Book (form). The lit button marks where you are.

## Rooms: the key rack

A pigeonhole rack with three cubbies (City room, Corner room, Roof suite), each with a photo and a cream key tag hanging from a ring. "Choose this key" fills the room on the form and goes there. Sample wording only; no sizes or prices.

## Gallery: lit windows

A building face of nine windows. Each photo is dark until you point at it (on touch screens, as it reaches the middle). The face tilts back and straightens as it scrolls into view. Click opens a larger view in a dialog.

## Form: the key card

A key sleeve with dates, a guest stepper, room chips, name, phone and optional email and note. A key card beside it fills in as you type. "Tap the card on the reader" checks the fields, slides the card onto the reader and lights it, then shows the message with buttons to send it on WhatsApp or by email. It is a request, not a booking; nothing is paid.

# ICE FLOW

A dog team pulls you down a frozen river that has come loose from the ground. One HTML file, no downloads, no menus.

**Drag** to carve. **Tap** (or flick up) to jump. Tap again in the air to flip.
Keyboard: arrows or A/D, space, M for sound.

- **The line of light is the tune.** Across the ice is pitch, along it is time. Ride the line and you play it.
- **The dogs are the clock.** The music is worked out from metres travelled, not seconds, so the beat is always the speed of the team.
- **The ice shows how well you are riding.** There is no meter. Ride well and the walls rise and curl over until you are in a barrel, and the sky goes from dawn to aurora. Slip and it relaxes. Nothing stops, resets or cuts.
- **You ride with yourself.** Your last time round comes back as a team made of light, on the line you left, singing harmony. Every other lap the tune is written on the opposite wall, so the two of you cross.

## How it is built

`source/` holds the script in the order it is joined; `bld.mjs` inlines three.js r128, the font (not included here) and a small sound bank (the one in `gangline/`).

- `90-path` one closed curve through the sky, stored as a float texture. A point on the ice is `(s, q, h)`. One number, CURL, rolls the sheet from open bowl to barrel, in the shader and in the physics alike.
- `91-score` the line, the jumps, the hoops, written in beats.
- `92-sky`, `93-river`, `94-things` shaders and everything standing on the river.
- `95-team` dogs, sled, rider, their reflections, and the team of light. Everyone runs the path the lead dog took.
- `96-sound` the band. `97-main` the ride: fixed 1/120 s steps, drawn between steps.

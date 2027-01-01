# GANGLINE

Play: https://hartswf0.github.io/make-photo/gangline/

One red rope joins a team of golden retrievers, a sled and you. Nine runs up the northern Iditarod, from Willow to Nome, with streetball on the way. Twice on every run the trail splits three ways: up a ridge, straight on, or out over open water. One HTML file, no network requests. It was called Clause 43.

## Controls

| | Touch | Keys |
|---|---|---|
| Ride anywhere on the slope | drag, either thumb: the sled goes as far across as the thumb does and stays there | left, right |
| Slide | keep dragging hard the same way | Shift + left, right |
| Brake | (keys only) | down |
| Shoot | tap, right side or on the thing | Space |
| Bend the ball | keep holding after the shot | hold Space, arrows |
| Cross, legs, back, spin | right flick: across, back and forth, down, circle | J L, U, K, I |
| Shoot | tap anywhere: if the iron is lit and the beads are showing, it goes in |  space |
| Crossover | quick swipe | J, L |
| Grind | steer on to a log, pipe or ice ridge, then lean against the tip | same |
| Take the high line | lean towards the timber gate before the trail splits | same |
| Skim | steer off the bank on to open water, then carve: go flat and you sink | same |
| Board slide | right flick while grinding | J, L |
| Tricks in the air | draw circles and up-down strokes | arrows |
| Fell off | tap or stroke down to pull in along the rope | Space |
| Pause | tap the black strip | P |

## Build

    cd source && npm install && node build.mjs

writes `source/dist/gangline.html`, which is the same file as `index.html`. `__LOIS_KERNEL__.runGates()` in the console runs the eight kernel checks. `SCION.md` is the system instruction the project is built under.

Typeface: Archivo (SIL OFL, see `source/OFL-Archivo.txt`) and IBM Plex Mono.

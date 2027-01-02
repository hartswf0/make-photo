# ICE-BUD

Play: https://hartswf0.github.io/make-photo/icebud/

The GANGLINE dog team on, in and under ice. Four runs, one HTML file, no network requests.

1. **Black Lake.** Clear ice that bulges under your weight and breaks up behind you. Stay just ahead of it to ride the wave. Steer on to a geyser and it throws you.
2. **The Throat.** One long cave inside a glacier. Ride the walls. Green hall with ice columns, sunset hall, spears of ice over the snowmen's heads: hit one with the ball and it comes down on them.
3. **The Slide.** Two caves, downhill, with the giant jump between them.
4. **The Whale.** Night, sea ice. Something knocks seven times from below. Stand on the knock and it throws you. Then it comes up.

## Controls

Drag anywhere to ride, tap to shoot, tap a spear to bring it down, quick swipe to cross over, draw circles in the air for tricks, tap the black strip to pause. Keys: arrows, Space, P.

## Build

It shares its source with GANGLINE. In `../gangline/source`: `npm install && V=ice node build.mjs`, which writes `dist/icebud.html`. The ice code is in `09-ice.js`, `16-tunnel.js`, `69-zzz*.js`, `93-zzcave.js`, `93-zzlake.js`, `93-zzwhale.js` and `94-zzzice.js`.

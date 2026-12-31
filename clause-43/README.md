# Clause 43

A golden retriever sled team plays basketball down the northern Iditarod, Willow to Nome, in nine legs.

Play: https://hartswf0.github.io/make-photo/clause-43/

- **Hold** when the arrow appears, **drag** the ring onto the hoop, **let go**. A lob on target sends a dog up for the alley-oop.
- **Tap** while the dog is in the air to flip it. Too many flips and it lands in the snow.
- Hold and let go at people beside the trail to knock them down.
- The team swings onto snow ramps by itself (drag left to skip one). Tap in the air to dunk.
- Keyboard: Space holds, throws and flips; arrows aim and steer.

`index.html` is the whole game in one file (Three.js r128 and the font are inlined, nothing is fetched).

## Build

```
cd source && npm install && npm run build
cp dist/clause43_iditarod_scion.html ../index.html
```

Add `?leg=5` to start on another leg.

# FLOW GANG

GANGLINE, ICE-BUD and ICE FLOW in one game. Five dogs, one sled, one basketball, a river of ice in the sky. One HTML file, no downloads, no menus.

- **Drag** to carve.
- **Tap** a person or a hoop to throw at it. The ball is live: keep tapping and it goes from one to the next without coming home.
- **Tap the same hoop again** and a dog goes up and finishes it.
- **Flick up** near a hoop and you dunk it yourself. Flick again in the air to flip.
- **Tap a pink snowball** to bat it back at whoever threw it.

Keyboard: arrows or A/D, space to throw, up to jump, M for sound.

- **Every catch, hit and slam lands on the beat.** Flights are measured in metres travelled, and so is the music.
- **Timing counts.** Throw as the ring closes and it drops clean and scores more. Rush a long one and it kicks off the iron; tap while it hangs and a dog puts it back.
- **The number on your back** is the run you have going. The harnesses light up as it builds. When all five are lit, the next hoop is a five-dog passing dunk.
- **Each lap changes.** People move, hoops start sliding, runners turn up with a hoop on their back.

## Source

`source/` is joined in filename order by `bld.mjs`, which inlines three.js r128, the font (not included here) and the sound bank from `gangline/`. The river, sky and team come from `iceflow/`. The new part is `96-gang.js`: the ball, hoops, crowd, dog dunks and snowballs.

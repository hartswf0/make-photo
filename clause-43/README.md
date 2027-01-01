# Clause 43

A golden retriever sled team plays basketball down the northern Iditarod, Willow to Nome, in nine legs.

Play: https://hartswf0.github.io/make-photo/clause-43/

One finger, or one button:

- **Tap** a snowman, a hoop or a balloon to throw at it. The yellow button aims for you.
- **Swipe sideways and hold** to throw the tail out. Swipe back to switch sides. Let go for a boost: the longer the slide, the bigger the boost.
- **Tap in the air** to spin the sled off a ramp, or to flip the dog that is going up for the ball. Every dog has its own dunk.
- When a snowball comes back, **tap as the ring turns green** to send it back harder.
- **Big green arrows** on the button mean swipe that way: a log or a slab of ice. Miss it and you come off the sled. Tap to get up faster.
- **Every dog has a power**: Scout rapid fire, Goldie double points, Sunny howl, Biscuit bulldozer, Butter turbo, Tux split shot. When a star floats over a dog, **tap that dog**. Its dunk sets it off too. Pick your star dog on the pause screen.
- **When you score, the yeti charges.** Time slows down. Tap **SIC HIM** to send a dog at him, and tap again for each one after that. Three dogs bring him down and the rest pile on, then they run back to the line. You can also swipe to slide past him. Do nothing and he packs you into a snowball.
- **The finger that throws the ball keeps the ball.** Press to throw, keep holding, and push left, right, up or down to steer it in slow motion. The dots show where it will go and the rings show what it will hit. The blue bar is how long you have left.
- **Draw your tricks.** In the air, press anywhere and draw. Circles spin. Up is a backflip, down is a front flip, across is a roll for the dogs. Draw before the ramp to wind up. The green bar is the air you have left. Let go to level out; still drawing when you land sideways is SKETCHY and costs your streak.
- It works for the sled, a dunking dog, the giant hoop (each half circle flips the next dog) and the yeti (each loop sends a dog).
- **Draw your sign** in the pause screen. When STEEZ is full, draw it on the button: it goes up in the sky and pays extra. A plain tap still works.
- With a keyboard: hold Space and use the arrows to steer the ball; use the arrows in the air for tricks.
- **The round arrow** in the bar restarts the stretch at once.
- **The giant hoop:** every stretch has one. The whole team goes off the lip. Tap once for each dog to flip it, and once more for the sled.
- **In an avalanche, hit RUN** (or F) as fast as you can. The walls close in when you slow down.
- **Top plays** run again in slow motion at the end of each stretch. Tap to skip.
- A fall spills your points over the snow as gold balls. **Keep tapping** while you are down to win most of them back.
- Finish a leg without coming off for a **clean run** bonus.
- Style fills **S T E E Z**. When it is full, press **GO OFF**: everything counts double and the dogs do their super dunks.
- Points earn sleds, outfits, balls and dog looks. Pause to change them.
- Keyboard: Space throws and flips, left and right arrows slide.

`index.html` is the whole game in one file. Nothing is fetched while it runs.

## Character no-no sheet

Rules every character is checked against:

- Eyes never cross. Pupils sit straight ahead or slightly outward.
- Pupils are one size on a character.
- Teeth and tusks are rounded. The Snow King is the one exception: his are icicles.
- No spectator wears the rainbow hat, or the 43 bib.
- The camera stays behind the sled while you are in control. It never turns to face backwards.

## Build

```
cd source && npm install && npm run build
cp dist/clause43_iditarod_scion.html ../index.html
```

Add `?leg=5` to start on another leg.

## Credits

- Three.js r128 (MIT). IBM Plex Mono and Bowlby One (SIL Open Font License; see `source/OFL-Bowlby-One.txt`).
- Impact sounds by Kenney (CC0).
- Recorded clips from freesound.org by way of ESC-50, all CC0: "Dog Barking" by Jace, "Dog Barks.wav" by UnderlinedDesigns, "DogBARKING.wav" by ahill86, "FX_Dog Barking.wav" by davidmenke, "A dog barking (close recording)" by felix.blume, "angry_dogs.wav" by polipa, "cheering and clapping crowd 1 & 2" by AlaskaRobotics, "civildefense.wav" by guitarguy1985, "glass-explosion_01.ogg" by C_Rogers, "027.wav" by gevaroy, "Clap_ses2.wav" by freesound.
- The music is synthesized in the page.

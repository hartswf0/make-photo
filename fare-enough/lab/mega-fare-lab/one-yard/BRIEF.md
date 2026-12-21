# One Yard: brief (Watson, 21 Dec 2026)

## Goal

Make one world that holds all of Up Back's machines and dynamics and also CARVE's places: Coast, Walland, Smokies, Dragon/Deals Gap, Linncove and Baja. The player can be any animal or any vehicle. The animals are mischievous: unless you feed them and befriend them, they carry off the junk and build things with it. The result is a junkyard war between people, machines and animals, where destroying is how you create.

## Priorities (heaviest first)

| # | Workstream | Why it comes first |
|---|---|---|
| 1 | **Controller** | Every other feature goes through it. The current thumb controls are awkward, especially for older players, and the menus sit at the top of the screen. |
| 2 | **The Forge** (garage and smasher combined, drive-through, smashing as a skill) | This is the core loop: smash, remake, forge. Today the smasher is a button you press while waiting in line, and the operator cannot see the world. |
| 3 | **Free placement** | Today only studded parts attach, and adding a stud means digging through menus. Any part should go anywhere on a vehicle, quickly. |
| 4 | **Animals as players, and the mischief economy** | Feeding wins friendship. Unfed animals steal junk, including from the smasher intake, and build with it. New species: scorpion, praying mantis, armadillo. Fix the dog walking through solid objects, and open up the forest so it feels less closed in. |
| 5 | **One ground** | CARVE's worlds become terrain for the Up Back host. CARVE's six cars join the fleet. |
| 6 | **Co-op: destroy is create** | One player runs the Forge (design, smash, remake) while another drives, feeds and fetches. Both see the same world. |
| 7 | **Sound** | Effects follow the actual material and the actual force, and every animal gets a voice. |
| 8 | **Invitation rings** | As you get close to something, a ring shows what you can do with it, inviting you to explore and to make things. |
| 9 | **Sand look** | CARVE's Coast and Baja sand reads as skin or cake icing. Either make it read as real grain, or commit to an original food-weather world in the spirit of "Cloudy with a Chance of Meatballs" (its feeling only, never its characters or designs). |
| 10 | **Physics gaps from wave 1** | Load paths, cargo that counts as ground, part lineage, and a press that can stop. See `WAVE-1.md`. |

## What each item must deliver

**1. Controller.** It should read as a game controller: big, legible, labelled controls at the edges, used with the thumbs.
- No menus along the top.
- One context button that names what it will do.
- Portrait, plus landscape when the phone is turned sideways, with no lost function.
- Tap targets of at least 56 px, high contrast, and nothing that requires a precise drag or two fingers.
- A hold-assist and a slower-steering option for older players.
- The same layout drives vehicles, animals and the Forge.
- Losing tracking never fires an action.

**2. Forge.** The garage and smasher become one building you can drive straight through, entering on one side and leaving on the other.
- **Smashing is a skill.** The operator aims, times the stroke, sets the force and chooses where to bite. Different choices give different outputs: clean parts, bent parts, bricks or bales.
- **Watching the yard.** The operator can see the yard through a window or second view, sees what is coming, and can react.
- **The same station is the workshop.** Add parts, remove parts, smash, remake and forge. Every output keeps the IDs of its parents.

**3. Free placement.**
- Grab any part and touch it to any surface of the vehicle, and it attaches at that point. Snap to studs where studs exist; otherwise use a surface weld with a strength value.
- Move, rotate and remove parts in place.
- No catalog menus needed for common parts: the parts you have recently carried or broken sit in a tray at the thumb.
- Mass, centre of mass and inertia update as parts are added. Breakaway's `api.mutant` already computes these.

**4. Animals.**
- Any animal is playable, with species-specific moves:
  - scorpion: grabs and tail-strikes
  - mantis: climbs and snatches
  - armadillo: rolls and digs
  - dog: fetches
  - donkey: carries loads
- **Mischief economy.** Hungry animals target junk, especially parts left at the smasher. They carry pieces away and build nests or towers. Feeding them makes them friendly: they stop stealing and may help.
- Animals collide with the world. The dog clipping through objects is a bug.
- Add clearings and sight lines in the forest.

**5. One ground.**
- Load CARVE's USGS terrain packs (Walland, Smokies, Dragon, Linncove) and its generated Baja into the host as selectable regions, then link them through the atlas doors and trough.
- Map CARVE's six cars onto host vehicles using their power, sand-grip, mud-grip and turn-rate values.

**6. Co-op.** Two seats: Forge and Field. Repair the existing `?coop` and room-join system before extending it.

**7. Sound.** Synthesized contact sounds keyed to material and impulse:
- metal, glass, tire, wood, clay, sand, water
- engine and hydraulic sounds keyed to load
- animal calls with a mood state: hungry, friendly, fleeing

**8. Rings.** Within reach, a ring around a thing shows its verbs:
- feed, ride, grab, weld, smash, carry
- the ring grows as you approach
- the ring never blocks the view of contact

**9. Sand.** Build two variants behind a toggle, A/B them, and keep whichever reads better:
- (a) Honest grain: fine micro-normals, sparkle, ripples, wet-dry contrast and visible tire ruts.
- (b) An original food-weather world.

## Acceptance (every workstream)

- **Device timing:** record baseline and changed runs on a real phone (33 ms frame budget) and on desktop (16.7 ms). Report p50 and p95 frame times and memory after 10 resets.
- **Playtest:** a first-time player, including at least one older player, completes the task in that workstream without being told how.
- **Gates F1 to F10:** score each pass, fail or untested, with one piece of evidence. The gates are defined in the Leonidas `master.md`:
  - F1 the same world persists
  - F2 a load changes a later action
  - F3 rigs and animals stay distinguishable
  - F4 there are two viable uses
  - F5 the camera keeps contact readable
  - F6 sound follows material and force
  - F7 no modal interrupts the move
  - F8 device costs are measured
  - F9 every claim has a trace
  - F10 a second team finds a new use
- **Handoff:** each workstream returns the smallest working change, a replayable seed, one rejected hypothesis, unmeasured risks and the next decision.

# Five steps and a transverse trough

[Full depletion](index.html) · [Flush pickup](index.html?trial=trial3) · [Lowered pickup](index.html?trial=pass6)

Every sphere begins in the bin. Five treads lift rows. A short bridge feeds a trough running across the steps. The lift pauses whenever the trough holds at least three balls, including balls beyond the gate. Balls already crossing the bridge carry on. Eight were in the trough at the busiest instant. The first gate holds one ball while the second restrains its follower. An always-pending request starts when one ball is at the front, after the previous two-second stroke ends.

## The repair

The first tread is 16 mm wide and slopes 12° toward the next step. Starting its center flush with the floor leaves the upstream lip about 1.7 mm high. The original 6° bin with 60 loose spheres stalled with ten still inside. A 4 mm lower start puts the lip about 2.3 mm below the floor. Keep the upper endpoint fixed. This gives the first tread 38 mm travel, the others 34 mm. On the same fill, all 60 exited. Three 60-ball trials with 18.2, 18.5 and 18.8 mm spheres each cleared at that setting. The 16 mm negative control used the original flush setup and doubled on the first command.

## Full-bin test

Nominal width 128 mm, length 240 mm, 6° floor, 24 mm stair rise, 8 mm bridge, 24 mm clear trough at 12°. The rear gate tip closes at 17.6 mm. The bulk fill consists of 300 identical 18.5 mm, 3 g rigid spheres initially jittered on a 20 mm grid. The effective friction coefficient is 0.22. Both solver rates use seed 1234. A 0.6 s settling period precedes the reported time.

| Solver | First command | Last crossing | Completed singles | Peak stair load | Peak finger load |
|---|---:|---:|---:|---:|---:|
| 120 Hz | 2.750 s | 601.467 s | 300/300 | 1.839 N | 0.613 N |
| 240 Hz | 2.742 s | 601.446 s | 300/300 | 2.159 N | 1.533 N |

Counts agree across the same initial lot. Peak forces depend strongly on solver rate. Stair load sums absolute vertical normal impulses per alternating group divided by the time step. Finger load sums normal impulses on one blade per step. Neither includes moving structure, drive losses, dirty surfaces, stop deceleration, bearing drag or frictional shear. Maximum detected step or gate penetration was 0.751 mm at 120 Hz and 0.344 mm at 240 Hz.

### Scope

Rapier simulates sphere contacts in one world with prescribed kinematic drives, instantaneous pausing and perfect knowledge of stock. Each ID is removed once its center passes the trough edge. A delivery needs a real catch and confirmation. Starts, exits and loads are in each JSON. A result can starve without an explicit fault, so compare the number released with the amount loaded. In the coupled trials the field named counts bins crossings by elapsed second. The loads array counts exits per completed gate command. No phone, hardware, out-of-round product, motor limits or physical fixture have been tested. The viewer depicts contact surfaces as simplified solids and cuts away lower supports and walls. It is a physics model and carries no LDraw build claim.

### Reproduction

Install the parent dependencies using npm ci in One-Turn. From this directory run the following commands. They regenerate the data in place.

```sh
node step.mjs
node joint.mjs 0 1 2 3 4 5 6
node refine.mjs 0 1 2 3 4 5 6 7 8 9
node deplete.mjs 120
node deplete.mjs 240
node replay.mjs
node check.mjs
```

The full depletion film is a second 120 Hz solve with a strict check against the saved exit timestamps and IDs. It samples positions every 50 ms. The rail and stops have prescribed motions. Use the speed control or scrub directly to depletion. The short 300-ball flush film ends after 17.6 seconds, including the initial settle. For a physical test, first measure the effect of stopping delay on the transfer queue and check rear tip clearance under a worst-case shaft load.

### Cup extension

The table above describes crossing tests. In bin.mjs, receive.mjs adds a catch and requires 100 ms below 30 mm/s in 3D near the floor. Run node bin.mjs with a case number 0 to 4. Trials 0 to 3 each caught all 300. The historical early0 trace stops at 134 on a 1.216 mm contact overlap. It uses an earlier cup check and is excluded from the score. Reproduce it with node early.mjs 0.

# Leonidas wave 1: results (19 Dec 2026)

**Scope.** The 11 first-run trials for the last wheel (050, 072, 022, 045, 063, 001, 002, 021, 051, 054, 092). The builds were isolated copies of `breakaway-v2.html` (sha256 e59e2f81…), never edited. Every fixture was runtime JS.

**Observation failed.** All 11 observe orders were blocked. YouTube refused playback in the cloud browser, and the user's computer was offline. Every result below is therefore a design hypothesis tested in the game, not a match against reference footage.

## Verdicts from blind critics

| Trial | Comparison | Verdict | Finding |
|---|---|---|---|
| 050 | Pull rim, shell free vs braced | Circular | The shell drag came from code the builder added. The game's own tether releases at about 0.5 s at full throttle, and recoil costs the truck 1.92 m |
| 072 | Claw on door centre vs seam | Survives | The dent ignores where the jaw bites. Maximum dent is 0.1403 m at both sites |
| 022 | Battery slung lower | Partly survives | Roll is identical, because COM height never feeds roll |
| 045 | Wheel mounted through an armor plate | Partly survives | Wheel loss is fixture-made. The bare hub costs 63° of heading against 80° |
| 063 | Soft vs stiff spring under a load | Partly survives | Lean is identical, because spring rate never feeds lean |
| 001, 002, 021 | Gate post, strap, counterweight | Circular | All three ran on an injected planar model. The game has no load paths |
| 051 | Grip the shell at mid vs end | Survives | It tips the opposite way to the order. The bin was virtual |
| 054 | Hold-to-press vs tap buttons | Circular | The advantage came from a scripted assumption |
| 092 | Bricks in a row vs a stack | Circular | The truck only shoves bricks |

## What the engine lacks (the gaps to fix)

1. Support is all or nothing. There is no load path, seated post, strap or hinge torque.
2. Cargo and bricks are not ground. `support()` reads terrain only, and there is no step-height limit.
3. A pressed brick keeps only an `originName` string, and its ID comes from a pool that is reused after reset, so lineage is lost.
4. The press runs a fixed 2.2 s stroke with no stop or reverse.
5. Losing a part does not remove its function. There is no plate-to-wheel link.
6. COM height never feeds roll. Corner spring rate never feeds lean.
7. Mounted parts pass through terrain without any physical effect.
8. Wrecks have no rim joint.
9. Bins are solid boxes with no opening.

## Process faults to avoid next time

- **Blind passes leaked.** Critics finished one trial before blind-checking the next, and the builders' shared scripts covered every trial in a step, so the answers were visible. Rule: write every blind judgment for a step before opening any builder file.
- **Run files carried labels.** Some included raw input traces and fixture arguments that named the variant. Rule: strip both from published runs.
- **Synthetic input was ignored.** Breakaway ignores synthetic `KeyboardEvent`s. Use Playwright's keyboard.
- **Seeds were not replicates.** In these windows the seed only changes cosmetic randomness. Vary a physical input instead.

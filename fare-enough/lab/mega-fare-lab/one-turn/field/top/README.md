# Surface pick

[Watch](./) · [LDraw bin](store.mpd) · [Bin list](store.csv) · [Results](result.json)

**HOLD.** Give the bin no outlet. A depth camera selects the highest sphere center. A narrow suction wand lifts vertically, crosses the rim and vents above a separate cup. At depth z above the starting center, squared separation from a stationary neighbor increases by z² + 2z times the initial nonnegative center-height difference. This removes geometric wedging on an ideal vertical path. It cannot prove adhesion, tracking or neighbor stability. This is hybrid hardware. Vacuum equipment and a sensing gantry are additional components.

[WO2005031847A1, sheet 2, Fig. 2](https://patentimages.storage.googleapis.com/65/10/2f/767a8fc589a6dd/WO2005031847A1.pdf#page=26) lowers turret 5 carrying ports 2 into loose solder spheres. Sheet 3 shows a rotating bin. This prototype instead scans above the pile and uses one port. [Schmalz SUF 6 SI-55 SC020](https://www.schmalz.com/en-ca/products/automation-743270/vacuum-grippers-746238/vacuum-suction-cups-301609/flat-suction-cups-round-301610/10.01.01.13963) specifies 8 mm minimum convex radius and 1.4 N theoretical force at 60 kPa differential on an even dry surface. That value needs testing on a curved shell.

## Reproduce from field/top after npm ci at project root

```sh
python3 bin.py
for i in 0 1 2; do node pile.mjs "$i"; done
node screen.mjs
```

Rapier drops 300 separated spheres in a 160 × 160 × 144 mm bin at 360 Hz with 1.5 s initial settling. Each step removes the highest center under an ideal seal, then lets the remaining pile settle for 0.1 s. The replay interpolates between those snapshots and uses a calculated gantry trajectory. The release falls analytically to a virtual collection plane and disappears. The 292-piece LDraw bin has a tiled base. Wall bending, stud contact, seals, actuators, vision and catch verification remain unmodeled. The replay's overhead hardware is schematic. The aperture has no bulk column on it.

Three lots run from full to empty. Reject nominal starting overlap over 0.2 mm, a wand clearance below 1 mm or a target outside the bin. Five of 900 selections triggered the overlap screen. Continue deletion for diagnostic access checks. The alternate coarse run used COARSE=1, 240 Hz, six solver iterations and 16 steps between selections. Rebuild the primary results after any coarse diagnostic.

Assumed axis speed 400 mm/s, acceleration 1.5 m/s², sequential XY then Z, reverse to return and 0.5 s total dwell. All 900 paths exceed 2 s. Assume a 50% curved seal force factor, 3× design reserve and friction 0.25. Require the reserved sum of accelerated weight and lateral acceleration load divided by friction. Vary maintained vacuum differential as a proxy for leakage. At 4 g, 20 kPa passes the force screen and 10 kPa fails. Airflow, startup, tube volume, peel and leakage rate require measurement. The lift-axis example assumes a 120 g carriage and excludes drag, backlash and stalls.

**Reject on the bench** if a dry pick, pair, delayed release or lost seal escapes detection. Use inert balls, pressure logging, a protected transfer path and independent cup scale. Stop on a mismatch. No blind retry. Measure translation speed and pickup error after refilling and at the final corner.

**Mutation prompt** · Retain highest-center selection. Eliminate the slow return trip by bringing a retractable receiver beneath the raised sphere. Compare maximal travel, loss of seal, collision with the receiver, and clearance to the last ball. Test again with the original untuned lots and fresh lots.

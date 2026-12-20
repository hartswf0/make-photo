# Does the original drawer refill?

**The first two turns passed every trial. The third turn missed every cold start.** A full load of 300 spheres remained in the same Rapier world for five 3.2 s requests. Each cell counts distinct ball centres crossing 30 mm below the deck on that request.

| S1, 18.5 mm | Seeds | 1 | 2 | 3 | 4 | 5 |
|---|---|---:|---:|---:|---:|---:|
| Published load, three prepositioned | 827 | 1 | 1 | 1 | 1 | 0 |
| Three prepositioned, reduced jitter | 827, 828, 829 | 1 | 1 | 1 | 1 | 1 |
| Empty neck, reduced jitter | 827, 828, 829 | 1 | 1 | 0 | 0 | 0 |

In each cold run, balls 33 and 82 exited by 4.43 s. **298 remained.** No run triggered the viewer’s 1 mm contact overlap limit at the meter. Disabling rigid-body sleep preserved the original and cold-start counts. This demonstrates starvation under a narrow family of initial packings. It cannot estimate field reliability or establish a particular load-bearing arch.

## Geometry

[The MPD](../ldraw/S1.mpd) and [the contact model](../ldraw/bake.mjs) give a 24 mm square inlet, 28.8 mm of neck above the cover and seven tiers widening to 136 mm. Each tier rises 9.6 mm over 8 mm horizontally, with a 45° face and 1.6 mm step. The upper chamber in the simulation is 136 × 136 × 110.4 mm. The inlet spans 1.30 ball diameters at 18.5 mm and 1.50 at 16 mm. The assumed 3 g spheres weigh 8.83 N together. Walls, frame and sliding contacts share that load.

[Yang et al.](https://doi.org/10.1088/1674-1056/ac2f2f) imaged clogs of spheres in 3D hoppers. [López-Rodríguez et al.](https://doi.org/10.1103/PhysRevE.99.032901) measured angle sensitivity in 2D. Both motivate testing the actual square, stepped transition. Neither supplies a safe outlet ratio here.

## Reproduce the baseline

After `npm ci`, run from the project root with Node 24 and GNU sed. This runs the original viewer's [S1 physics](../ldraw/bake.mjs) in memory, omitting the file writer. The matched sets use a 7 × 7 grid with ±0.16 mm horizontal jitter to prevent initial sphere overlap. The first three balls move from the staged well to the bulk fill for the cold tests. The original uses ±0.5 mm. All loads settle for 1 s. The meter is kinematically driven.

```sh
cd ldraw
for trial in original p827 u827 p828 u828 p829 u829; do
  echo "$trial"
  transform=""
  if [ "$trial" != original ]; then
    transform="s/rand()-.5/(rand()-.5)*.32/g; s/seed=827/seed=${trial#?}/"
    case "$trial" in u*) transform="$transform; s/j=i-3/j=i/; s/p=i<3?/p=false?/" ;; esac
  fi
  sed -e "$transform" -e 's/steps=144/steps=720/' \
    -e 's/pose(key,t)/pose(key,t<0?0:t%3.2)/' \
    -e '/^let frames=/,$d' bake.mjs | \
    (cat; echo 'console.log(events.map(e=>[e.ball,e.t]),limit); w.free()') | \
    node --input-type=module - S1 300 18.5
done
```

## Proposed acceptance test

Freeze the design, control code and thresholds before opening new trials. Use unseen fill orders, random pours and their mirrors, minimum and maximum measured ball diameters, mixed lots, measured friction extremes and ±2° installation tilt. Include five-ball end loads and full 300-ball depletion runs. Retain each load across requests and clear the catch tray between vends. Video the neck and cup with a common time marker.

- Require one captured ball per request, none between requests, and a reloaded pocket before the next turn while stock remains. Stop the consecutive-success score at the first violation. Count the remaining planned demand as unserved. Report the worst stratum and every reset.
- Zero exits by cycle end is a miss. An empty pocket with stock upstream is starvation. Call a bridge a **candidate** only if the downstream path is open and a contact chain spans opposing funnel walls for at least 0.5 s with centres moving less than 0.25 mm. Check contacts in both plan and section.
- Record two or more exits as overfeed. Separate solver overlap, measured motor stall, power loss and manual intervention. Any unsafe load, uncommanded release or invalid simulation disqualifies a pass. Recheck finalists at half the timestep and on a restrained bench.


# Up Back · Boxing Day

## Not-list

- Base-Day keeps its own page and room codes.
- The yard stays open. Players can drive, ride and build without opening any gifts.
- The edition adds no menu, timer, score panel or automatic film.
- Players in other editions do not share this round.
- A screenshot or a triangle count cannot establish a stable frame rate.

## Play

1. [Open Boxing Day](https://hartswf0.github.io/make-photo/fare-enough/lab/mega-fare-lab/boxing-day/).
2. Tap the cab to get out.
3. Tap a nearby present to walk to the present.
4. After each pickup, follow the arrow in the message.
5. To play with friends, use **Play together** inside Boxing Day.

The orchard, the road to the garage, the garage and the camp contain 26 presents in total.
The group shares the count. The last gift ends the hunt. The yard stays open.

## Option Map

| Option | Benefit | Risk | Cost if omitted |
| --- | --- | --- | --- |
| Update Base-Day | Current links open the event. | The event changes existing sessions. | Players need a separate link. |
| Make a smaller map | The renderer draws fewer objects. | Players lose locations and interactions. | The full yard still needs memory. |
| Use a separate edition | Players keep the original map and controls. | Both pages need future fixes. | Players lose the option to choose editions. |

## Decision Record

The release uses the separate edition. The original gift system supplies 26 presents. Each present opens once per round.

The main objection concerns memory. A smaller map could reduce memory use. This release keeps the map and reduces the work for each frame.

The decision applies from 25 December 2026 through the first release. Reopen the decision only for a condition in Kill Criteria.

## Stop-Doing Ledger

| Change | Work removed | Capacity available | Owner | Date |
| --- | --- | --- | --- | --- |
| Start at the orchard | Skip the opening film and automatic camp film. | Players control the truck immediately after load. | Game maintainer | 25 Dec 2026 |
| Use a gift trail | Move existing presents and stop the 40-second resets. | The trail needs no extra boxes. | Game maintainer | 25 Dec 2026 |
| Show the next direction | Replace the pickup caption. | One message uses the existing space. | Game maintainer | 25 Dec 2026 |
| Show the edition title | Replace the loading graphic. | The title needs no separate screen. | Game maintainer | 25 Dec 2026 |
| Draw the mobile view | Remove the blur and edge filters. | The lens uses one color sample per pixel. | Game maintainer | 25 Dec 2026 |
| Rotate the view | Delay canvas changes until the next draw. | One frame handles all pending size changes. | Game maintainer | 25 Dec 2026 |
| Build the scenery | Read vertex data directly. | The builder skips a temporary geometry copy for each part. | Game maintainer | 25 Dec 2026 |
| Cache local shadows | Skip repeated shadow draws while the light and nearby scene stay stable. | More time for moving objects. | Game maintainer | 26 Dec 2026 |
| Load roof and floor heights | Skip 48 initial scans on compatible phones. | The renderer can draw the first playable frames sooner. | Game maintainer | 26 Dec 2026 |
| Simplify distant detail | Draw fewer triangles for distant animals, bonsais and dig sites. | Nearby objects keep their detail. | Game maintainer | 26 Dec 2026 |
| Reduce mobile texture sizes | Remove the unused depth texture and reduce texture resolution. | The renderer needs less memory. | Game maintainer | 26 Dec 2026 |

## Kill Criteria

The game maintainer applies these rules from 25 December 2026.

1. If the page changes Base-Day, stop the release to protect existing sessions.
2. If the phone repeatedly stops responding on the garage route, pause expansion. Test a smaller active area.
3. If two players see different open gifts after a join, pause group play tests. Check the shared state.
4. If a gift reopens or the total exceeds 26, stop the round. Check the gift identifiers.


## Mobile tests, 26 December 2026

Chromium used software WebGL and a 393 × 819 touch viewport. The flight test also used 819 × 393.
The table counts triangles in the main view and the shadow map. It excludes other passes.

| Sample | Previous triangles | New triangles | Previous shadow draws | New shadow draws |
| --- | ---: | ---: | ---: | ---: |
| Orchard at start | 898,426 | 260,197 | 112 | 5 |
| Garage in flight | 333,702 | 228,074 | 115 | 16 |
| Next garage sample | 322,561 | 194,333 | 115 | 0 |

The test covered flight, screen rotation, driving, feeding, riding, destruction and tree changes.
Two local tabs used BroadcastChannel to check gifts, tree changes and a late join. This test skipped graphics draws.
Software rendering still showed slow frames. These tests cannot predict frame times on a physical phone.

## Changes to the map

The mobile renderer loads the initial heights from `surfaceSeed`. Changes during play still use `HI.mark()`.
If a future release moves buildings, regenerate the height data for the new layout.
To use the live survey instead, set `surfaceSeed` to `null`.

## The wild animals

The deer, armadillos and possums come from Base-Day: `python3 up-back-base-day/src/wild/fit.py boxing-day/index.html` puts them into a finished page. What was studied, and who made the LDraw parts, is in the [Base-Day README](../up-back-base-day/README.md).

# Inclined pocket disc

[Orbit the measured paths](./) · [Indexed sweep](sweep3.json) · [Stop and restart](requests.json) · [Challenge lots](stress.json)

**Decision · Hold.** This candidate draws from a loose pile. The entire 300-ball fill loads a tilted disc, so eliminating the narrow funnel introduces a substantial drive load. Its contact solids are a custom geometry study. LEGO connections, bearings, retention, a motor, jam cutoff and a physical catch are open.

## Proposal

Put the outlet at the highest point of the rotor. Move shallow open pockets upward from below the loose stock. Let stacked followers roll back down. Let a captured sphere fall through a stationary port in the backplate. Count every crossing and reconcile IDs. Reject uncommanded pairs, empty indexes during a request and excessive interference. Challenge the design by pausing at full load.

The contact model uses a 42° plane, 336 mm inside diameter, 24 radial dividers each 16 × 25.2 × 13 mm, a 142 mm hub radius and a 32 mm square port centered 155 mm uphill. Divider clearance over the plate is 0.35 mm. All 3 g spheres start above the moving surfaces on randomly permuted cells in the bottom half of the bin. Mass stays fixed even in size challenges. A 72-segment wall encloses the pile. Gravity has downhill and through-plate components. A ball center crossing 20 mm behind the plate ends its trajectory. The count applies at the port, before a catch.

## Measurements

After 700 ms settling, each index advances 15° over 70% of a 270 ms cycle, then dwells. The viewer plays a 240 Hz rigid-body simulation sampled at 15 Hz, quantized at 0.1 mm and interpolated for display. The wall is transparent. Ink marks indicate the moving reference and stationary outlet. The trial starts with no staged balls.

| Sphere | Friction | Hz | Dry startup | Empty between exits | Exits | Last crossing |
|---|---|---|---|---|---|---|
| 18.2 mm | 0.15 | 240 | 6 | 0 | 300 | 83.263 s |
| 18.8 mm | 0.42 | 240 | 6 | 0 | 300 | 83.271 s |
| 18.5 mm | 0.25 | 480 | 6 | 0 | 300 | 83.258 s |
| 18.5 mm | 0.25 | 240 | 6 | 2 | 300 | 83.804 s |

These are cycling tests. At 240 Hz the nominal disc sent 299 singles before two empty indexes and the last single. The finer time step changed the tail, so last-ball behavior is unresolved. A separate constant-speed run in sweep4 has nine nominal time windows containing two events. Adjacent exits are at least 416 ms apart. This is timing aliasing around the 420 ms window boundary.

At 300 fill, adding a 1.73 s wait to each index after six startup indexes yielded four singles before computed rotor intrusion exceeded the 1 mm simulation limit. This invalidates the run. It cannot establish whether hardware jams. A 40-ball dwell test leaves two dry requests before the first single. The 25 mm stock failed to discharge on standard tooling, then cleared with a wider annulus but skipped indexes. With 10 mm balls and oversized pockets one index released seven. Blind indexing is unsuitable. A loader needs occupancy sensing ahead of the discharge and an independent catch check.

Three further 300-ball tests issued six requests each after six startup moves. At 240 Hz, extending the index interval to 550 ms and holding the rotor for another 1.45 s gave six singles at 42° and six at 32°. Peak running normal moments were 675 and 545 N·mm respectively. Repeating the fast 42° case at 480 Hz also cleared six single requests. The sensitivity to time step weakens any claim that a physical jam explains the failed trace. These six-request tests cover startup only.

The rotor follows a prescribed angle with unlimited driving force. The normal moment estimate sums signed rotor contact impulses multiplied by solver frequency and their instantaneous moment arms about the axis. The unsigned estimate adds a friction allowance. These proxies omit rotor inertia, drive friction, compliance and stall dynamics. Impact peaks vary with time step. Size neither motor nor bracket from these values alone.

## Repeat

Run npm ci in the project root, then use this directory with Node 24. Each command regenerates result files in place.

```sh
for i in 0 1 2 3 4; do node sweep.mjs "$i"; done
node stress.mjs
node requests.mjs
for i in 0 1 2; do node service.mjs "$i"; done
node verify.mjs
```

Sweep 3 creates the gzip-compressed replay. Event tuples contain sphere ID, seconds and zero-based index. Each saved frame contains time, rotor angle in radians and repeated ID and XYZ coordinates in tenths of a millimeter. Verify checks every frame against the recorded exits. The service runs vary index speed, inclination and solver frequency at a two-second request cadence. The first six indexes are automatic startup moves.

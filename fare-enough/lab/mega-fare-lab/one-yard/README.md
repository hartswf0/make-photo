# One Yard: start here

This folder is the handoff for any AI or person continuing Up Back. Read the files in this order:

1. `BRIEF.md` lists what Watson asked for (21 Dec 2026), in priority order, with the acceptance tests.
2. `INVENTORY.md` maps every existing Up Back, CARVE and sibling build in this repo: paths, what each can do, and which to build on.
3. `WAVE-1.md` gives the measured results of the first Leonidas swarm. It covers what the game engine cannot yet do and what went wrong in the process.
4. `PROMPTS.md` holds ten copy-paste swarm prompts, one per workstream, each with full context. Give a worker the shared preamble plus one workstream.
5. `tools/yardharness.py` is a deterministic headless runner for the single-file builds: seeded Math.random, frozen frame loop, fixed 1/60 s steps.
6. `last-wheel.html` is a small standalone prototype of the "who gets the last wheel" minute. It is a reference for mechanics only. It does not use Up Back's engine, so do not extend it.

## Rules every worker keeps

- Work in a copy. Never overwrite a live page, a save format or a URL route without a migration. Main is published on GitHub Pages.
- Keep existing rigs, studs, camera, inputs, query routes (`?rig=`, `?practice`, `?studs`, `?parts`, `?coop` and the rest) and `window.yard`.
- Use original assets and scenes. References supply physical questions only, never designs, characters or footage.
- Report observation, hypothesis and measured result separately. Never report queued work as done. A null result is a result.
- No emoji in UI. Draw icons as vector or CSS marks.
- Phone first: the simulation and the part being worked on stay visible, controls sit in their own region and nothing scrolls. It must play in portrait and in landscape.

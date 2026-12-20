# Breeding the instructions

The question is whether independent executions of a revised instruction produce more reliable dispensers than executions of the original. One lucky machine cannot settle it. This command runs a language model as the designer and mutator, with a separate local physics scorer. It only searches the six fields supported by the arena.

## Run locally

Use Node 22 or newer in the directory containing `physics.mjs`. Install the project dependencies first. The first test works without dependencies.

```sh
node evolve.mjs --self-test
node evolve.mjs --mock --rounds 1 --out fixture.json
node evolve.mjs --mock --benchmark fixture.json --out replay.json
```

The self-test injects a simulated HTTP endpoint and synthetic scores. Mock mode runs actual arena physics with a seeded random design generator that ignores the prompts. Neither provides evidence of model improvement.

## Use a model

Set `OPENAI_MODEL` and `OPENAI_API_KEY` in the process environment. To use another compatible provider set `OPENAI_BASE_URL` to its trusted API root, including the version prefix. The default is https://api.openai.com/v1. The command appends `/chat/completions`. Only HTTPS or loopback HTTP is accepted. Credentials go in the authorization header. Keep them out of prompts, reports, and source files.

```sh
node evolve.mjs --live --rounds 3 --repeats 2 --seed 42 --out trial.json
node evolve.mjs --live --benchmark trial.json --repeats 8 --out replication.json
```

Live mode sends the design brief, prompts, candidate fields, scores and a limited training trace to the chosen endpoint. Model calls can incur charges. With six seeds the first command makes at most 30 calls. The bound is (seeds + rounds + 3) × repeats + 2 × rounds. A benchmark costs one call per prompt per repeat. There are no automatic retries. Network errors and malformed mutation instructions halt a run. Choose a fresh output path. A completed report is written once, with no request headers or endpoint credentials.

## Read the experiment

1. Every initial task prompt P, including fixed baseline S0, goes into a fresh model conversation per repeat. Existing seed specs are ignored. When P names exact dimensions, the test measures prompt adherence as well as design quality. Every design must return exactly six allowed values. Generated code never runs.
2. The local evaluator scores each valid output against training cases. Ranking prefers more valid replies, then higher mean score, then higher worst score. Malformed outputs count against validity and have no simulated score.
3. Two distinct units compete. The model crosses their mutation instructions M using weak trial evidence. A second call executes this revised M to rewrite the winning P with a useful donor constraint. Independent model calls then generate the child's machines. A child can replace the lower-ranked unit if it ties or beats it. Every rejected child remains in the lineage.
4. Freeze the training champion, original S0 and strongest child before scoring fresh outputs on the holdout. Only unique IDs are tested. The report records each P and M, parents, replacements, machine outputs, traces and scores. Positive `deltaVsBaseline` means a higher holdout mean than S0. A missing delta indicates invalid outputs. Training and holdout totals use different cases and scales.
5. Repeating a benchmark resamples designs on the same test conditions. It does not create a new holdout. The seed controls local tournament draws and mock data. Model output may vary or repeat. Review per-case failure traces and repeat with new physical conditions before making any reliability claim.

## Compare external prompts

Supply a previous report, a JSON array with the reference first, or a file like this. Each entry can be plain text or a unit with P and optional M. Benchmark mode skips mutation and uses fresh held-out evaluations. IDs are reassigned in file order.

```json
{
  "baseline": "Use a shuttle with bore 19, depth 19.2, slope 55, phase 0 and stir 0.",
  "challengers": [
    {"P":"Size a shuttle for the largest ball. Defend against bridging without admitting a second ball."},
    {"P":"Choose gate separation from diameter limits. Close the top before releasing the bottom."}
  ]
}
```

The scoring harness checks simulated dispensing. Real motor torque, frame stiffness, sensor behavior and buildability require separate tests.

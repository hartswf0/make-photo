# Vend contract

Rattle supplies two decision functions. One checks whether the hub can acknowledge a completed cycle. The other screens the geometry of a closed rectangular shuttle. The hub runs MicroPython. Anthropic's native toolchain targets x86-64 Linux.

## Reproduce the checks

Run `python3 test.py --hub` here with Python 3 and Node. This checks that the generated files match the Rattle source, that the hub contains the same guard and a call to it, and that each rejecting branch corresponds to an acceptance clause. The test also compares both translations with an independent expected result over 5,436 input combinations and the JS geometry adapter over 26,880 dimensional combinations. Pass counts measure software test coverage. They supply no physical reliability estimate.

Run `python3 generate.py` to regenerate `check.js` and `finish.py` after editing `src/lib.rt`. Replace the generated block in `../motor/hub.py` with `finish.py`, then rerun the checks. The translator accepts only a sequence of integer comparisons returning 0 on rejection and a final 1. The separate `clauses.py` compares their complements to the named postconditions. Neither tool implements AnTT.

## Bench interpretation

- `finish(1, 5, 0, 0, 899, 1000)` passes. Arguments are complete sensor pulses, absolute encoder error in degrees, blocked flag, fault latch, heartbeat age in milliseconds and time parked in milliseconds. A pulse may represent more than one touching ball. Inspect the outlet during trials. The hub handles stall, timeout, command sequencing and latching before this check.
- `VendContract.fits(160,240,240,192,480)` passes. Inputs are sphere diameter, pocket width, pocket length along travel, height and stroke in tenths of a millimetre. Assume equal inlet, outlet and pocket lengths, with port centres one stroke apart. The fixed ports cannot both overlap the moving hole with positive area when stroke is at least twice that length. Nominal 48 mm gives zero dimensional margin for this condition.
- The farthest apart two centres could be in a closed pocket is the diagonal after subtracting one diameter from each dimension. This must be strictly smaller than a diameter. For 16 mm spheres in a 24 × 24 × 19.2 mm pocket, that distance is 11.76 mm. At 14.4 mm it equals one diameter, so the screen rejects the combination. Screen the smallest and largest measured balls and worst assembly tolerances. This calculation excludes two fully enclosed spheres only. A second ball may protrude from the inlet and jam the moving edge. A rigid-body trial and physical test are still required.

## Native proof status

The [upstream compiler](https://github.com/anthropics/rattle/tree/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle) was unavailable here. Its documented bootstrap needs 32 GiB of RAM and several hours. The local checks above ran successfully. Native compilation and AnTT proof checking remain pending. The included default tactic may need additional proof terms. A passing native build would cover the Rattle functions, excluding the translator, preprocessing, Pybricks runtime, wiring, sensor interpretation and mechanics.

Use the [official build directions](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/README.md#building-from-source) on an appropriately provisioned Linux host. After bootstrapping, run `bash prove.sh /path/to/anthropics/rattle` with the repository root, the folder containing both `antt/` and `rattle/`. The script stages an external Bazel module in a temporary directory and invokes the checked library target. Treat any compile or proof failure as unresolved.

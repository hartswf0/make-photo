# Crank comparison with the revised inventory

The tables use 263.29 g and 262.29 g as estimated moving masses. All torques are in mN·m at the crank. Headroom is the difference divided by the stated ceiling. Rows use unrounded inputs.

## Complete dispensing traces

A completed trace has 300 distinct receipts and single exits. The [independent deck check](deck-checks.json) measures post-step overlap during an initial interval. Values above 1 mm fail that check. Those traces still provide sensitivity cases. No whole-run geometric certification follows from a short check.

| Trace | Crank Hz | Manifold mm | Direct mm / seconds checked | Projected demand | Twice-peak demand | Twice-peak margin | Combined stress margin at twice peak |
|---|---:|---:|---:|---:|---:|---:|---:|
| flatA.json | 0.50 | 0.8837 | 1.0067 / 66 (fails) | 60.03 | 111.14 | +3.10 | -91.80 |
| flatB.json | 0.50 | 0.8784 | 0.9401 / 70 | 52.46 | 99.87 | +14.37 | -77.71 |
| flatS.json | 0.20 | 0.9814 | 0.9930 / 10 | 50.80 | 92.79 | +92.28 | -23.67 |
| flatY5.json | 0.20 | 0.9885 | 1.0141 / 5 (fails) | 47.98 | 94.23 | +90.84 | -25.46 |

The following tables take the highest contact estimates at each speed across both complete and short traces. The 9:1 early sample can exceed a complete trace.

## 9:1 at 0.20 Hz

Contact data from flatS.json, flatY5.json, 20 s pace trial. The friction allowance comes only from the short probe at this pace.

| Load model | Condition | Required | Ceiling | Margin | Headroom | Motor rpm / limit |
|---|---|---:|---:|---:|---:|---:|
| Projected normals | Reference | 53.50 | 231.34 | +177.84 | 76.87% | 108 / 201.00 |
| Projected normals | Screened | 53.50 | 185.07 | +131.57 | 71.09% | 108 / 160.80 |
| Projected normals | Low supply | 53.50 | 148.06 | +94.55 | 63.86% | 108 / 128.64 |
| Projected normals | Combined stress | 90.88 | 116.33 | +25.45 | 21.88% | 108 / 128.64 |
| With probe allowance | Reference | 63.72 | 231.34 | +167.62 | 72.46% | 108 / 201.00 |
| With probe allowance | Screened | 63.72 | 185.07 | +121.35 | 65.57% | 108 / 160.80 |
| With probe allowance | Low supply | 63.72 | 148.06 | +84.34 | 56.96% | 108 / 128.64 |
| With probe allowance | Combined stress | 103.65 | 116.33 | +12.68 | 10.90% | 108 / 128.64 |
| Twice peak | Reference | 98.33 | 231.34 | +133.00 | 57.49% | 108 / 201.00 |
| Twice peak | Screened | 98.33 | 185.07 | +86.73 | 46.87% | 108 / 160.80 |
| Twice peak | Low supply | 98.33 | 148.06 | +49.72 | 33.58% | 108 / 128.64 |
| Twice peak | Combined stress | 146.92 | 116.33 | -30.59 | -26.30% | 108 / 128.64 |

Across 144 stress combinations, projected normals pass 144, the probe allowance passes 144 and twice peak passes 126.

## 5:1 at 0.50 Hz

Contact data from flatA.json, flatB.json, 20 s pace trial. The friction allowance comes only from the short probe at this pace.

| Load model | Condition | Required | Ceiling | Margin | Headroom | Motor rpm / limit |
|---|---|---:|---:|---:|---:|---:|
| Projected normals | Reference | 60.03 | 142.80 | +82.77 | 57.96% | 150 / 201.00 |
| Projected normals | Screened | 60.03 | 114.24 | +54.21 | 47.46% | 150 / 160.80 |
| Projected normals | Low supply | 60.03 | 91.39 | +31.37 | 34.32% | 150 / 128.64 |
| Projected normals | Combined stress | 99.71 | 71.81 | -27.90 | -38.86% | 150 / 128.64 |
| With probe allowance | Reference | 68.39 | 142.80 | +74.41 | 52.11% | 150 / 201.00 |
| With probe allowance | Screened | 68.39 | 114.24 | +45.85 | 40.13% | 150 / 160.80 |
| With probe allowance | Low supply | 68.39 | 91.39 | +23.00 | 25.17% | 150 / 128.64 |
| With probe allowance | Combined stress | 110.17 | 71.81 | -38.36 | -53.42% | 150 / 128.64 |
| Twice peak | Reference | 111.14 | 142.80 | +31.66 | 22.17% | 150 / 201.00 |
| Twice peak | Screened | 111.14 | 114.24 | +3.10 | 2.71% | 150 / 160.80 |
| Twice peak | Low supply | 111.14 | 91.39 | -19.75 | -21.61% | 150 / 128.64 |
| Twice peak | Combined stress | 163.60 | 71.81 | -91.80 | -127.83% | 150 / 128.64 |

Across 144 stress combinations, projected normals pass 68, the probe allowance passes 60 and twice peak passes 11.

See [assumptions and limitations](README.md) and the [complete calculations](report.json).

#!/usr/bin/env python3
"""
Independent VSM S3* Blind & Counterfactual Verification Harness for the First Experiment Gate:
  - Card 033 -> Critic L-099 (Observer L-097, Builder L-098)
  - Card 065 -> Critic L-195 (Observer L-193, Builder L-194)
  - Card 066 -> Critic L-198 (Observer L-196, Builder L-197)

Owner: sled-critic
Owned Worktree: /home/antigravity/worktrees/wt-tests (NEVER modifies /home/antigravity/worktrees/wt-sled)
Output Dir: /home/antigravity/leonidas-out/first-experiment/critic/

Browser Lock Rule:
  flock -w 180 /tmp/leonidas_browser.lock python3 /home/antigravity/worktrees/wt-tests/fare-enough/lab/mega-fare-lab/up-back-cerebro/tests/critic_first_experiment.py
"""
from __future__ import annotations

import functools
import hashlib
import http.server
import json
import math
import os
import random
import re
import socketserver
import subprocess
import sys
import threading
from pathlib import Path
from typing import Any

from playwright.sync_api import sync_playwright

WT_SLED = Path(os.environ.get("LEONIDAS_TARGET_WT", "/home/antigravity/worktrees/wt-sled"))
WT_TESTS = Path("/home/antigravity/worktrees/wt-tests")
BUILD_DIR = Path("/home/antigravity/leonidas-out/first-experiment/build")
CRITIC_DIR = Path(os.environ.get("LEONIDAS_OUT_DIR", "/home/antigravity/leonidas-out/first-experiment/critic"))
S2_CONTRACT_PATH = Path("/home/antigravity/leonidas-out/schema/s2_contract.json")
BASELINE_SHA = "e6cca93db2eeccca758bb968e30eed98897f7b4b"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt: str, *args: Any) -> None:
        pass


class ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


def start_server(root: Path) -> tuple[ReusableTCPServer, int]:
    handler = functools.partial(QuietHandler, directory=str(root))
    srv = ReusableTCPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, port


def audit_git_and_source(wt_sled: Path) -> dict[str, Any]:
    """Read-only git & static source audit of wt-sled for hidden speed rules or forbidden edits."""
    head_sha = subprocess.check_output(
        ["git", "-C", str(wt_sled), "rev-parse", "HEAD"], text=True
    ).strip()
    status_porcelain = subprocess.check_output(
        ["git", "-C", str(wt_sled), "status", "--porcelain"], text=True
    ).strip()
    diff_stat = subprocess.check_output(
        ["git", "-C", str(wt_sled), "diff", "--stat", BASELINE_SHA], text=True
    ).strip()
    diff_text = subprocess.check_output(
        ["git", "-C", str(wt_sled), "diff", BASELINE_SHA], text=True
    )

    added_lines = [
        line[1:]
        for line in diff_text.splitlines()
        if line.startswith("+") and not line.startswith("+++")
    ]
    added_blob = "\n".join(added_lines)

    # Check for forbidden prior-art travel-drag / hidden speed rules in added experiment code
    suspicious_patterns = {
        "prior_art_travel_div_85_3": bool(re.search(r"travel\s*/\s*85\.3", added_blob)),
        "legacy_rail_id": 'id="rail"' in added_blob,
        "legacy_dockspot_id": 'id="dockSpot"' in added_blob,
        "touch_cerebro_save_key": "cerebro.upback.4" in added_blob,
    }
    return {
        "wt_sled_head_sha": head_sha,
        "wt_sled_clean_worktree": (status_porcelain == ""),
        "wt_sled_status_porcelain": status_porcelain,
        "diff_stat_vs_baseline": diff_stat,
        "added_line_count": len(added_lines),
        "suspicious_patterns": suspicious_patterns,
    }


def compute_divergence(
    series_0: list[dict[str, Any]],
    series_1: list[dict[str, Any]],
) -> dict[str, Any]:
    """Compute exact last frame before and first frame after physical divergence."""
    observable_keys = (
        "box_pos_m",
        "sled_com_m",
        "pan_reaction_N",
        "drawbar_tension_N",
        "slip_ratio",
        "distance_m",
        "front_axle_load_N",
        "front_wheel_lift_m",
        "rig_v_mps",
    )
    first_exact_tick: int | None = None
    first_visible_box_tick: int | None = None
    first_pan_10N_tick: int | None = None
    first_third_obj_front_axle_tick: int | None = None

    n = min(len(series_0), len(series_1))
    for i in range(n):
        r0, r1 = series_0[i], series_1[i]
        if first_exact_tick is None and any(abs(float(r0[k]) - float(r1[k])) > 0.0 for k in observable_keys):
            first_exact_tick = i
        if first_visible_box_tick is None and abs(r0["box_pos_m"] - r1["box_pos_m"]) >= 0.01:
            first_visible_box_tick = i
        if first_pan_10N_tick is None and abs(r0["pan_reaction_N"] - r1["pan_reaction_N"]) >= 10.0:
            first_pan_10N_tick = i
        if first_third_obj_front_axle_tick is None and (
            abs(r0["front_axle_load_N"] - r1["front_axle_load_N"]) >= 25.0
            or abs(r0["front_wheel_lift_m"] - r1["front_wheel_lift_m"]) >= 0.005
        ):
            first_third_obj_front_axle_tick = i

    if first_exact_tick is None:
        return {"diverged": False, "first_exact_tick": None}

    last_before = max(0, first_exact_tick - 1)
    r0_before, r1_before = series_0[last_before], series_1[last_before]
    r0_after, r1_after = series_0[first_exact_tick], series_1[first_exact_tick]

    return {
        "diverged": True,
        "last_tick_before_divergence_90hz": last_before,
        "last_time_before_divergence_s": round(r0_before["time_s"], 6),
        "last_12fps_frame_before_divergence": int(math.floor(r0_before["time_s"] * 12.0)),
        "first_tick_after_divergence_90hz": first_exact_tick,
        "first_time_after_divergence_s": round(r0_after["time_s"], 6),
        "first_12fps_frame_after_divergence": int(math.ceil(r0_after["time_s"] * 12.0)),
        "changed_at_exact_divergence": {
            k: [r0_after[k], r1_after[k]]
            for k in observable_keys
            if abs(float(r0_after[k]) - float(r1_after[k])) > 0.0
        },
        "state_at_last_tick_before_divergence": {
            k: [r0_before[k], r1_before[k]] for k in ("distance_m", "box_pos_m", "pan_reaction_N", "drawbar_tension_N", "slip_ratio", "front_axle_load_N")
        },
        "first_visible_box_shift_1cm_tick_90hz": first_visible_box_tick,
        "first_pan_delta_10N_tick_90hz": first_pan_10N_tick,
        "first_third_object_front_axle_delta_25N_tick_90hz": first_third_obj_front_axle_tick,
    }


def check_physical_invariants(history: list[dict[str, Any]], label: str) -> dict[str, Any]:
    """
    Independent physics & sign audit across every tick of a recorded curve:
    1. S2 longitudinal slip ratio formula consistency.
    2. Sled vertical force equilibrium: N_pan + N_sled_rear + T_vert == M_sled * g (2600 * 9.81 = 25506 N).
    3. Unilateral chain & ghost-overrun check (Coordinator #26):
       - Does the sled ever ghost-pass ahead of the tractor rear hitch and pull backwards with huge negative Tx?
       - Does drawbar_horiz_N ever go strongly negative (<-50 N) while drawbar_tension_N > 50 N?
    4. Non-negative normal forces: N_pan >= 0, N_sled_rear >= 0, N_front >= 0, N_drive >= 0.
    """
    m_sled_g = 2600.0 * 9.81  # 25506.0 N
    max_sled_vert_err_N = 0.0
    max_slip_formula_err = 0.0
    min_drawbar_horiz_N = 0.0
    min_drawbar_horiz_tick = 0
    max_bumper_contact_N = 0.0
    min_rig_ahead_of_sled_m = 999.0
    ghost_reverse_tension_ticks: list[dict[str, Any]] = []
    overrun_ticks: list[int] = []
    negative_normal_ticks: list[int] = []

    for row in history:
        t = int(row["tick"])
        n_pan = float(row["pan_reaction_N"])
        n_rear = float(row["sled_rear_axle_N"])
        t_tot = float(row["drawbar_tension_N"])
        f_bump = float(row.get("bumper_contact_N", 0.0))
        tx = float(row["drawbar_horiz_N"])
        ty = float(row["drawbar_vert_N"])
        n_front = float(row["front_axle_load_N"])
        n_drive = float(row["drive_axle_load_N"])
        v_rig = float(row["rig_v_mps"])
        v_rim = float(row["wheel_rim_v_mps"])
        slip = float(row["slip_ratio"])

        # 1. S2 slip ratio check
        expected_slip = (v_rim - v_rig) / max(abs(v_rim), abs(v_rig), 0.05)
        expected_slip = max(-1.0, min(1.0, expected_slip))
        max_slip_formula_err = max(max_slip_formula_err, abs(slip - expected_slip))

        # 2. Sled vertical force balance
        vert_sum = n_pan + n_rear + ty
        max_sled_vert_err_N = max(max_sled_vert_err_N, abs(vert_sum - m_sled_g))

        # 3. Normal force positivity
        if min(n_pan, n_rear, n_front, n_drive) < -1e-4:
            negative_normal_ticks.append(t)

        # 4. Drawbar horizontal sign, bumper contact & ghost-overrun check (#26)
        max_bumper_contact_N = max(max_bumper_contact_N, f_bump)
        if "rig_z_m" in row and "sled_z_m" in row:
            rig_ahead = float(row["rig_z_m"]) - float(row["sled_z_m"])
            min_rig_ahead_of_sled_m = min(min_rig_ahead_of_sled_m, rig_ahead)
            # Sled eye is at +4.30 m ahead of sled rear axle; tractor hitch is at -0.54 m behind tractor rear axle => min center separation ~ 4.84 m
            if rig_ahead < 4.50:
                overrun_ticks.append(t)
        if tx < min_drawbar_horiz_N:
            min_drawbar_horiz_N = tx
            min_drawbar_horiz_tick = t
        # Chain tension pulling backwards (T_mag > 50 N while Tx + F_bump < -50 N) indicates ghost overrun
        net_chain_tx = tx + f_bump
        if t_tot > 50.0 and net_chain_tx < -50.0:
            ghost_reverse_tension_ticks.append(
                {
                    "tick": t,
                    "time_s": row["time_s"],
                    "drawbar_tension_N": t_tot,
                    "bumper_contact_N": f_bump,
                    "drawbar_horiz_N": tx,
                    "net_chain_tx_N": round(net_chain_tx, 4),
                    "rig_v_mps": v_rig,
                    "sled_v_mps": row["sled_v_mps"],
                }
            )

    return {
        "label": label,
        "ticks_checked": len(history),
        "max_slip_formula_abs_err": round(max_slip_formula_err, 8),
        "max_sled_vertical_balance_err_N": round(max_sled_vert_err_N, 4),
        "negative_normal_force_tick_count": len(negative_normal_ticks),
        "max_bumper_contact_N": round(max_bumper_contact_N, 2),
        "min_rig_minus_sled_axle_z_m": round(min_rig_ahead_of_sled_m, 4),
        "overrun_tick_count": len(overrun_ticks),
        "min_drawbar_horiz_N": round(min_drawbar_horiz_N, 4),
        "min_drawbar_horiz_tick": min_drawbar_horiz_tick,
        "ghost_reverse_chain_tension_count": len(ghost_reverse_tension_ticks),
        "ghost_reverse_chain_tension_sample": ghost_reverse_tension_ticks[:5],
    }


def capture_png_fast(cdp_session: Any, out_path: Path) -> None:
    import base64
    res = cdp_session.send("Page.captureScreenshot", {"format": "png"})
    out_path.write_bytes(base64.b64decode(res["data"]))


def main() -> int:
    CRITIC_DIR.mkdir(parents=True, exist_ok=True)
    frames_dir = CRITIC_DIR / "frames"
    frames_dir.mkdir(parents=True, exist_ok=True)

    git_audit = audit_git_and_source(WT_SLED)
    s2_contract = json.loads(S2_CONTRACT_PATH.read_text(encoding="utf-8"))
    trace_033_path = BUILD_DIR / "traces" / "L-098_card_033.trace.json"
    builder_trace = json.loads(trace_033_path.read_text(encoding="utf-8")) if trace_033_path.exists() else None

    srv, port = start_server(WT_SLED)
    base_url = f"http://127.0.0.1:{port}/fare-enough/lab/mega-fare-lab/up-back-cerebro/mountain-build.html"

    page_errors: list[str] = []
    console_errors: list[str] = []

    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(
                executable_path=os.getenv("CHROME_BIN"),
                args=[
                    "--use-angle=swiftshader",
                    "--enable-unsafe-swiftshader",
                    "--disable-dev-shm-usage",
                ],
            )
            try:
                # 0. Preserved Default Link Check (?animal=Raccoon&studs&parts)
                p_def = browser.new_page(viewport={"width": 1280, "height": 720}, has_touch=False)
                p_def.on("pageerror", lambda e: page_errors.append(f"default_link: {e}"))
                p_def.route("https://**", lambda route: route.abort())
                p_def.add_init_script("window.requestAnimationFrame = fn => { window.__raf = fn; return 1; };")
                p_def.goto(base_url + "?animal=Raccoon&studs&parts", wait_until="domcontentloaded")
                p_def.wait_for_function("!!window.yard", polling=50, timeout=30000)
                p_def.wait_for_timeout(200)
                default_link_check = p_def.evaluate(
                    """() => {
                        yard.advance(1/90); yard.draw(1/90); yard.dash.sync();
                        return {
                            experiment_active: !!(yard.experiment && yard.experiment.active),
                            studs_active: !!yard.studs?.active,
                            parts_visible: !document.getElementById('partsBox')?.hidden,
                            legacy_rail_present: !!document.getElementById('rail'),
                            save_key_untouched: localStorage.getItem('cerebro.upback.4') === null
                        };
                    }"""
                )
                p_def.close()

                # 1. Independent Blind S3* Verification Page (Desktop 1280x720)
                page = browser.new_page(viewport={"width": 1280, "height": 720}, has_touch=False)
                cdp_desktop = page.context.new_cdp_session(page)
                page.on("pageerror", lambda e: page_errors.append(f"critic_desktop: {e}"))
                page.on(
                    "console",
                    lambda m: console_errors.append(m.text) if m.type == "error" else None,
                )
                page.route("https://**", lambda route: route.abort())
                page.add_init_script("window.requestAnimationFrame = fn => { window.__raf = fn; return 1; };")
                page.goto(base_url + "?experiment=sled&blind=1", wait_until="domcontentloaded")
                page.wait_for_function("!!window.yard && !!window.yard.experiment", polling=50, timeout=30000)
                page.wait_for_timeout(200)

                def run_blind_or_configured(
                    opts: dict[str, Any],
                    total_ticks: int = 945,
                    screenshot_ticks: tuple[int, ...] = (),
                    screenshot_prefix: str | None = None,
                ) -> dict[str, Any]:
                    page.evaluate(
                        """(opts) => {
                            yard.experiment.enter(opts);
                            if (opts.blind || opts.take) {
                                yard.draw(1/90);
                                yard.dash.sync();
                            }
                        }""",
                        opts,
                    )
                    dom_blind_audit = page.evaluate(
                        r"""() => {
                            const ids = ['signal', 'notice', 'rate', 'specs', 'feedback'];
                            const texts = {};
                            for (const id of ids) {
                                const el = document.getElementById(id);
                                texts[id] = el ? (el.innerText || el.textContent || '').trim() : '';
                            }
                            const joined = Object.values(texts).join(' | ');
                            const leaks_label = /Take\s*[AB]|locked|advancing|rear-locked|travel-coupled/i.test(joined);
                            return {texts, leaks_label};
                        }"""
                    )

                    cur = 0
                    bounds_at_ticks: dict[int, Any] = {}
                    targets = sorted(set(t for t in screenshot_ticks if 0 <= t <= total_ticks))
                    if targets and targets[0] == 0:
                        bounds_at_ticks[0] = page.evaluate(
                            """() => {
                                const gl = yard.renderer.getContext();
                                yard.draw(1/90); yard.dash.sync(); gl.finish();
                                return yard.experiment.screenBounds();
                            }"""
                        )
                        if screenshot_prefix:
                            capture_png_fast(cdp_desktop, frames_dir / f"{screenshot_prefix}_tick0000.png")
                        targets = targets[1:]

                    all_stops = targets + ([total_ticks] if (not targets or targets[-1] < total_ticks) else [])
                    for stop in all_stops:
                        n_step = stop - cur
                        if n_step > 0:
                            page.evaluate(
                                """(count) => {
                                    for (let i = 0; i < count; i++) yard.advance(1/90);
                                }""",
                                n_step,
                            )
                            cur = stop
                        if stop in screenshot_ticks:
                            bounds_at_ticks[stop] = page.evaluate(
                                """() => {
                                    const gl = yard.renderer.getContext();
                                    yard.draw(1/90);
                                    yard.dash.sync();
                                    gl.finish();
                                    return yard.experiment.screenBounds();
                                }"""
                            )
                            if screenshot_prefix:
                                capture_png_fast(cdp_desktop, frames_dir / f"{screenshot_prefix}_tick{stop:04d}.png")

                    out = page.evaluate(
                        """() => ({
                            history: yard.experiment.history(),
                            final_state: yard.experiment.state(),
                            config: yard.experiment.config,
                            mpd: yard.experiment.exportMPD(),
                            bounds_end: yard.experiment.screenBounds()
                        })"""
                    )
                    out["dom_blind_audit"] = dom_blind_audit
                    out["bounds_at_ticks"] = bounds_at_ticks
                    return out

                # =========================================================================
                # STEP 1: VSM S3* Randomized Blind A/B Rerun Across All 10 Fixed Seeds
                #         + Same-Seed Repeatability Check (Cards 033 [L-099] & 065 [L-195])
                # =========================================================================
                rng = random.Random(0x53335354)  # Deterministic S3* blind randomizer seed
                blind_trials_033_065: list[dict[str, Any]] = []
                blind_correct_count = 0

                for seed_id in range(1, 11):
                    # True conditions hidden behind randomized tokens ("BLIND_SLOT_0", "BLIND_SLOT_1")
                    true_pair = [
                        {"true_take": "A", "transfer": False, "gearRate": 0.0},
                        {"true_take": "B", "transfer": True, "gearRate": 0.175},
                    ]
                    rng.shuffle(true_pair)

                    slot_runs: list[dict[str, Any]] = []
                    for slot_idx, hidden_cfg in enumerate(true_pair):
                        snap_ticks = (0, 46, 47, 180, 450, 774, 854, 945) if seed_id == 1 else ()
                        snap_prefix = f"s3star_seed1_slot{slot_idx}" if seed_id == 1 else None
                        res = run_blind_or_configured(
                            {
                                "seed": seed_id,
                                "wheelbaseM": 2.05,
                                "drawbarHeightM": 0.58,
                                "transfer": hidden_cfg["transfer"],
                                "gearRate": hidden_cfg["gearRate"],
                                "boxStartM": 0.0,
                                "blind": True,
                                "useTrace": True,
                            },
                            total_ticks=945,
                            screenshot_ticks=snap_ticks,
                            screenshot_prefix=snap_prefix,
                        )
                        slot_runs.append(res)

                    # BLIND CLASSIFIER: Decide which slot has active weight transfer WITHOUT reading hidden_cfg!
                    # Criteria purely from physical observables: pan normal reaction growth, box travel, spin-out arrest
                    h0, h1 = slot_runs[0]["history"], slot_runs[1]["history"]
                    pan_gain_0 = max(r["pan_reaction_N"] for r in h0[:855]) - h0[0]["pan_reaction_N"]
                    pan_gain_1 = max(r["pan_reaction_N"] for r in h1[:855]) - h1[0]["pan_reaction_N"]
                    dist_854_0 = h0[854]["distance_m"]
                    dist_854_1 = h1[854]["distance_m"]

                    predicted_B_slot = 0 if (pan_gain_0 > pan_gain_1 and dist_854_0 < dist_854_1) else 1
                    actual_B_slot = 0 if true_pair[0]["true_take"] == "B" else 1
                    blind_match = (predicted_B_slot == actual_B_slot)
                    if blind_match:
                        blind_correct_count += 1

                    # Unpack unblinded A and B after blind prediction is locked
                    run_A = slot_runs[1 - actual_B_slot]
                    run_B = slot_runs[actual_B_slot]

                    # S3* Unchanged Repeatability Run (randomized order again!)
                    rep_order = ["A", "B"]
                    rng.shuffle(rep_order)
                    rep_results: dict[str, dict[str, Any]] = {}
                    for tk in rep_order:
                        rep_results[tk] = run_blind_or_configured(
                            {
                                "seed": seed_id,
                                "wheelbaseM": 2.05,
                                "drawbarHeightM": 0.58,
                                "transfer": (tk == "B"),
                                "gearRate": 0.175 if tk == "B" else 0.0,
                                "boxStartM": 0.0,
                                "blind": True,
                                "useTrace": True,
                            },
                            total_ticks=945,
                        )

                    max_pos_err_A = max(abs(x["distance_m"] - y["distance_m"]) for x, y in zip(run_A["history"], rep_results["A"]["history"]))
                    max_pos_err_B = max(abs(x["distance_m"] - y["distance_m"]) for x, y in zip(run_B["history"], rep_results["B"]["history"]))
                    max_force_err_B = max(abs(x["drawbar_tension_N"] - y["drawbar_tension_N"]) for x, y in zip(run_B["history"], rep_results["B"]["history"]))
                    max_slip_err_B = max(abs(x["slip_ratio"] - y["slip_ratio"]) for x, y in zip(run_B["history"], rep_results["B"]["history"]))

                    div = compute_divergence(run_A["history"], run_B["history"])
                    inv_A_wot = check_physical_invariants(run_A["history"][:855], f"Seed{seed_id}_TakeA_WOT_0_854")
                    inv_A_full = check_physical_invariants(run_A["history"], f"Seed{seed_id}_TakeA_Full_0_945")
                    inv_B_full = check_physical_invariants(run_B["history"], f"Seed{seed_id}_TakeB_Full_0_945")

                    blind_trials_033_065.append(
                        {
                            "seed_id": seed_id,
                            "randomized_slot_order": [true_pair[0]["true_take"], true_pair[1]["true_take"]],
                            "blind_dom_leaked_label": (
                                slot_runs[0]["dom_blind_audit"]["leaks_label"]
                                or slot_runs[1]["dom_blind_audit"]["leaks_label"]
                            ),
                            "predicted_B_slot": predicted_B_slot,
                            "actual_B_slot": actual_B_slot,
                            "blind_identification_correct": blind_match,
                            "take_A_wot_distance_m": round(run_A["history"][854]["distance_m"], 4),
                            "take_A_final_distance_m": round(run_A["final_state"]["distance_m"], 4),
                            "take_A_final_distance_studs": round(run_A["final_state"]["distance_studs"], 2),
                            "take_A_wot_v_rig_mps": round(run_A["history"][854]["rig_v_mps"], 4),
                            "take_A_wot_slip_ratio": round(run_A["history"][854]["slip_ratio"], 4),
                            "take_A_peak_pan_wot_N": round(max(r["pan_reaction_N"] for r in run_A["history"][:855]), 2),
                            "take_B_final_distance_m": round(run_B["final_state"]["distance_m"], 4),
                            "take_B_final_distance_studs": round(run_B["final_state"]["distance_studs"], 2),
                            "take_B_spinout_tick": run_B["final_state"].get("spinout_tick"),
                            "take_B_wot_v_rig_mps": round(run_B["history"][854]["rig_v_mps"], 4),
                            "take_B_wot_wheel_rim_v_mps": round(run_B["history"][854]["wheel_rim_v_mps"], 4),
                            "take_B_wot_slip_ratio": round(run_B["history"][854]["slip_ratio"], 4),
                            "take_B_peak_pan_N": round(max(r["pan_reaction_N"] for r in run_B["history"]), 2),
                            "take_B_peak_drawbar_tension_N": round(max(r["drawbar_tension_N"] for r in run_B["history"]), 2),
                            "take_B_min_front_axle_N": round(min(r["front_axle_load_N"] for r in run_B["history"][18:855]), 2),
                            "take_B_max_front_lift_m": round(max(r["front_wheel_lift_m"] for r in run_B["history"]), 4),
                            "same_seed_repeat_max_pos_err_A_m": max_pos_err_A,
                            "same_seed_repeat_max_pos_err_B_m": max_pos_err_B,
                            "same_seed_repeat_max_force_err_B_N": max_force_err_B,
                            "same_seed_repeat_max_slip_err_B": max_slip_err_B,
                            "divergence": div,
                            "invariants_A_wot": inv_A_wot,
                            "invariants_A_full": inv_A_full,
                            "invariants_B_full": inv_B_full,
                            "bounds_at_ticks_slot0": slot_runs[0]["bounds_at_ticks"] if seed_id == 1 else {},
                            "bounds_at_ticks_slot1": slot_runs[1]["bounds_at_ticks"] if seed_id == 1 else {},
                        }
                    )

                # =========================================================================
                # STEP 2: Blind Randomized Wheelbase Test Across 10 Seeds (Card 066 [L-198])
                # =========================================================================
                blind_trials_066: list[dict[str, Any]] = []
                blind_066_correct = 0
                for seed_id in range(1, 11):
                    wb_pair = [
                        {"label": "short_wb_1.925m", "wheelbaseM": 1.925},
                        {"label": "long_wb_3.300m", "wheelbaseM": 3.300},
                    ]
                    rng.shuffle(wb_pair)
                    wb_runs = []
                    for s_idx, wcfg in enumerate(wb_pair):
                        st = (0, 350, 520, 780, 945) if seed_id == 1 else ()
                        sp = f"s3star_066_seed1_slot{s_idx}" if seed_id == 1 else None
                        wb_runs.append(
                            run_blind_or_configured(
                                {
                                    "seed": seed_id,
                                    "wheelbaseM": wcfg["wheelbaseM"],
                                    "drawbarHeightM": 0.58,
                                    "transfer": True,
                                    "gearRate": 0.175,
                                    "boxStartM": 0.0,
                                    "blind": True,
                                    "useTrace": True,
                                },
                                total_ticks=945,
                                screenshot_ticks=st,
                                screenshot_prefix=sp,
                            )
                        )
                    # Blind classifier for Card 066: shorter wheelbase has greater front-axle unloading (lower min N_front / larger front lift)
                    min_nf_0 = min(r["front_axle_load_N"] for r in wb_runs[0]["history"][18:855])
                    min_nf_1 = min(r["front_axle_load_N"] for r in wb_runs[1]["history"][18:855])
                    lift_0 = max(r["front_wheel_lift_m"] for r in wb_runs[0]["history"])
                    lift_1 = max(r["front_wheel_lift_m"] for r in wb_runs[1]["history"])
                    pred_short_slot = 0 if (lift_0 > lift_1 or min_nf_0 < min_nf_1) else 1
                    act_short_slot = 0 if wb_pair[0]["label"] == "short_wb_1.925m" else 1
                    if pred_short_slot == act_short_slot:
                        blind_066_correct += 1

                    r_short = wb_runs[act_short_slot]
                    r_long = wb_runs[1 - act_short_slot]
                    div_066 = compute_divergence(r_short["history"], r_long["history"])
                    blind_trials_066.append(
                        {
                            "seed_id": seed_id,
                            "randomized_slot_order": [wb_pair[0]["label"], wb_pair[1]["label"]],
                            "blind_identification_correct": (pred_short_slot == act_short_slot),
                            "short_wb_distance_m": round(r_short["final_state"]["distance_m"], 4),
                            "short_wb_distance_studs": round(r_short["final_state"]["distance_studs"], 2),
                            "short_wb_min_front_axle_N": round(min(r["front_axle_load_N"] for r in r_short["history"][18:855]), 2),
                            "short_wb_max_front_lift_m": round(max(r["front_wheel_lift_m"] for r in r_short["history"]), 4),
                            "long_wb_distance_m": round(r_long["final_state"]["distance_m"], 4),
                            "long_wb_distance_studs": round(r_long["final_state"]["distance_studs"], 2),
                            "long_wb_min_front_axle_N": round(min(r["front_axle_load_N"] for r in r_long["history"][18:855]), 2),
                            "long_wb_max_front_lift_m": round(max(r["front_wheel_lift_m"] for r in r_long["history"]), 4),
                            "divergence": div_066,
                        }
                    )

                # =========================================================================
                # STEP 3: Counterfactual Sham Controls, Stop Rules 1 & 2, and Return-Pass
                #         Mechanism Interventions & Competing Explanations
                # =========================================================================

                # 3A. Stop Rule 1 Sweep: Move CoM manually across 4 stations with transfer=False (fixed 2600 kg mass!)
                com_sweep = []
                for box_u in (0.0, 1.10, 2.20, 3.20):
                    r_com = run_blind_or_configured(
                        {
                            "seed": 1,
                            "wheelbaseM": 2.05,
                            "drawbarHeightM": 0.58,
                            "transfer": False,
                            "gearRate": 0.0,
                            "boxStartM": box_u,
                            "blind": True,
                            "useTrace": True,
                        },
                        total_ticks=945,
                    )
                    com_sweep.append(
                        {
                            "box_start_m": box_u,
                            "sled_com_tick0_m": round(r_com["history"][0]["sled_com_m"], 4),
                            "pan_reaction_tick0_N": round(r_com["history"][0]["pan_reaction_N"], 2),
                            "wot_distance_tick854_m": round(r_com["history"][854]["distance_m"], 4),
                            "final_distance_m": round(r_com["final_state"]["distance_m"], 4),
                            "spinout_tick": r_com["final_state"].get("spinout_tick"),
                        }
                    )

                # 3B. Stop Rule 2 Mid-Run Disconnects at Tick 250 and Tick 450 + Pure Constant-WOT No-Brake Trace (945 ticks WOT!)
                mid_disconnects = {}
                for cut_tick in (250, 450):
                    md = page.evaluate(
                        """(cutTick) => {
                            yard.experiment.enter({
                                seed: 1, wheelbaseM: 2.05, drawbarHeightM: 0.58,
                                transfer: true, gearRate: 0.175, boxStartM: 0.0, blind: true, useTrace: true
                            });
                            for (let i = 0; i < cutTick; i++) yard.advance(1/90);
                            const atCut = yard.experiment.state();
                            yard.experiment.setTransfer(false);
                            for (let i = cutTick; i < 855; i++) yard.advance(1/90);
                            const atWotEnd = yard.experiment.state();
                            return {atCut, atWotEnd};
                        }""",
                        cut_tick,
                    )
                    mid_disconnects[f"cut_tick_{cut_tick}"] = {
                        "box_at_cut_m": round(md["atCut"]["box_pos_m"], 6),
                        "box_at_wot_end_m": round(md["atWotEnd"]["box_pos_m"], 6),
                        "v_rig_at_cut_mps": round(md["atCut"]["rig_v_mps"], 4),
                        "v_rig_at_wot_end_mps": round(md["atWotEnd"]["rig_v_mps"], 4),
                        "distance_at_wot_end_m": round(md["atWotEnd"]["distance_m"], 4),
                    }

                # Pure WOT 945-tick trace (no brake cut at tick 855!) to test whether ANY hidden speed decay exists and isolate #26
                no_brake_events = [
                    {"tick": 0, "kind": "vehicle_control", "rig_id": "puller", "throttle": 0, "brake": 1, "steer": 0},
                    {"tick": 18, "kind": "vehicle_control", "rig_id": "puller", "throttle": 0.25, "brake": 0, "steer": 0},
                    {"tick": 72, "kind": "vehicle_control", "rig_id": "puller", "throttle": 0.65, "brake": 0, "steer": 0},
                    {"tick": 126, "kind": "vehicle_control", "rig_id": "puller", "throttle": 1.0, "brake": 0, "steer": 0},
                ]
                pure_wot_A = run_blind_or_configured(
                    {
                        "seed": 1,
                        "wheelbaseM": 2.05,
                        "drawbarHeightM": 0.58,
                        "transfer": False,
                        "gearRate": 0.0,
                        "boxStartM": 0.0,
                        "blind": True,
                        "useTrace": True,
                        "events": no_brake_events,
                    },
                    total_ticks=945,
                )
                pure_wot_A_inv = check_physical_invariants(pure_wot_A["history"], "Pure_WOT_TakeA_NoEndBrake")

                # 3C. Card 066 (L-198) Counterfactual Sham Control: Minimize drawbar height lever arm (h_d = 0.18 m ground hitch)
                cf_066_low_hd_short = run_blind_or_configured(
                    {
                        "seed": 1,
                        "wheelbaseM": 1.925,
                        "drawbarHeightM": 0.18,
                        "transfer": True,
                        "gearRate": 0.175,
                        "boxStartM": 0.0,
                        "blind": True,
                        "useTrace": True,
                    },
                    total_ticks=945,
                )
                cf_066_low_hd_long = run_blind_or_configured(
                    {
                        "seed": 1,
                        "wheelbaseM": 3.300,
                        "drawbarHeightM": 0.18,
                        "transfer": True,
                        "gearRate": 0.175,
                        "boxStartM": 0.0,
                        "blind": True,
                        "useTrace": True,
                    },
                    total_ticks=945,
                )

                # 3D. Return-Pass Prompt 2 ("Change the mechanism" - change exactly ONE parameter):
                #   - For L-099 (Card 033): Change gearRate from 0.175 -> 0.280 m/m (steeper sled class gearing on same inputs)
                #   - For L-195 (Card 065): Change boxStartM / pre-stage pin from 0.00 m -> 0.85 m (pre-loaded pan class rule)
                #   - For L-198 (Card 066): Change drawbarHeightM from 0.58 m -> 1.02 m (excessive high hitch -> wheelie-bar load theft!)
                rp2_033_steep_gear = run_blind_or_configured(
                    {
                        "seed": 1,
                        "wheelbaseM": 2.05,
                        "drawbarHeightM": 0.58,
                        "transfer": True,
                        "gearRate": 0.280,
                        "boxStartM": 0.0,
                        "blind": True,
                        "useTrace": True,
                    },
                    total_ticks=945,
                )
                rp2_065_prestaged_box = run_blind_or_configured(
                    {
                        "seed": 1,
                        "wheelbaseM": 2.05,
                        "drawbarHeightM": 0.58,
                        "transfer": True,
                        "gearRate": 0.175,
                        "boxStartM": 0.85,
                        "blind": True,
                        "useTrace": True,
                    },
                    total_ticks=945,
                )
                rp2_066_high_hitch_short = run_blind_or_configured(
                    {
                        "seed": 1,
                        "wheelbaseM": 1.925,
                        "drawbarHeightM": 1.02,
                        "transfer": True,
                        "gearRate": 0.175,
                        "boxStartM": 0.0,
                        "blind": True,
                        "useTrace": True,
                    },
                    total_ticks=945,
                )
                rp2_066_high_hitch_long = run_blind_or_configured(
                    {
                        "seed": 1,
                        "wheelbaseM": 3.300,
                        "drawbarHeightM": 1.02,
                        "transfer": True,
                        "gearRate": 0.175,
                        "boxStartM": 0.0,
                        "blind": True,
                        "useTrace": True,
                    },
                    total_ticks=945,
                )

                # 3E. Serialized MPD Clean-Load Roundtrip Check
                mpd_B_text = page.evaluate(
                    "() => { yard.experiment.enter({take:'B', seed:1, wheelbaseM:2.05, drawbarHeightM:0.58}); return yard.experiment.exportMPD(); }"
                )
                mpd_roundtrip_state = page.evaluate(
                    """(mpdText) => {
                        yard.experiment.enter({take:'A', seed:1, wheelbaseM:3.3, boxStartM:2.0});
                        yard.experiment.loadMPD(mpdText);
                        yard.experiment.startTrace();
                        for (let i = 0; i < 945; i++) yard.advance(1/90);
                        return yard.experiment.state();
                    }""",
                    mpd_B_text,
                )

                page.close()

                # 4. Touch Viewport (390x844) Single Side-Shot & Blind Read Check
                p_touch = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
                cdp_touch = p_touch.context.new_cdp_session(p_touch)
                p_touch.on("pageerror", lambda e: page_errors.append(f"critic_touch: {e}"))
                p_touch.route("https://**", lambda route: route.abort())
                p_touch.add_init_script("window.requestAnimationFrame = fn => { window.__raf = fn; return 1; };")
                p_touch.goto(base_url + "?experiment=sled&blind=1", wait_until="domcontentloaded")
                p_touch.wait_for_function("!!window.yard && !!window.yard.experiment", polling=50, timeout=30000)
                p_touch.wait_for_timeout(200)
                touch_check = p_touch.evaluate(
                    """() => {
                        const gl = yard.renderer.getContext();
                        yard.experiment.enter({take:'B', seed:1, wheelbaseM:2.05, drawbarHeightM:0.58, blind:true, useTrace:true});
                        const bounds = {};
                        for (const target of [0, 450, 774]) {
                            while (yard.experiment.state().tick < target) yard.advance(1/90);
                            yard.draw(1/90); yard.dash.sync(); gl.finish();
                            bounds[target] = yard.experiment.screenBounds();
                        }
                        return {bounds, state_774: yard.experiment.state()};
                    }"""
                )
                capture_png_fast(cdp_touch, frames_dir / "s3star_touch_390x844_blind_tick0774.png")
                p_touch.close()

            finally:
                browser.close()
    finally:
        srv.shutdown()
        srv.server_close()

    # Compile comprehensive S3* raw audit report
    seed1_trial = blind_trials_033_065[0]
    mpd_roundtrip_err_m = abs(mpd_roundtrip_state["distance_m"] - seed1_trial["take_B_final_distance_m"])

    # Aggregate any physics failures across all checks
    ghost_overrun_seeds = [
        t["seed_id"]
        for t in blind_trials_033_065
        if t["invariants_A_full"]["ghost_reverse_chain_tension_count"] > 0
        or t["invariants_B_full"]["ghost_reverse_chain_tension_count"] > 0
        or t["invariants_A_full"]["overrun_tick_count"] > 0
        or t["invariants_B_full"]["overrun_tick_count"] > 0
    ]

    summary = {
        "git_and_source_audit": git_audit,
        "preserved_default_link_check": default_link_check,
        "page_errors": page_errors,
        "console_errors": console_errors,
        "s3_star_blind_033_065": {
            "seeds_tested": 10,
            "blind_accuracy": f"{blind_correct_count}/10",
            "any_dom_label_leak": any(t["blind_dom_leaked_label"] for t in blind_trials_033_065),
            "max_same_seed_repeat_pos_err_m": max(
                max(t["same_seed_repeat_max_pos_err_A_m"], t["same_seed_repeat_max_pos_err_B_m"])
                for t in blind_trials_033_065
            ),
            "max_same_seed_repeat_force_err_N": max(t["same_seed_repeat_max_force_err_B_N"] for t in blind_trials_033_065),
            "max_same_seed_repeat_slip_err": max(t["same_seed_repeat_max_slip_err_B"] for t in blind_trials_033_065),
            "mpd_clean_load_roundtrip_pos_err_m": mpd_roundtrip_err_m,
            "ghost_reverse_chain_overrun_seeds": ghost_overrun_seeds,
            "trials": blind_trials_033_065,
        },
        "s3_star_blind_066_wheelbase": {
            "seeds_tested": 10,
            "blind_accuracy": f"{blind_066_correct}/10",
            "trials": blind_trials_066,
        },
        "counterfactuals": {
            "stop_rule_1_com_sweep_transfer_off": com_sweep,
            "stop_rule_2_midrun_disconnects": mid_disconnects,
            "stop_rule_2_pure_wot_no_end_brake": {
                "tick_450_v_mps": round(pure_wot_A["history"][450]["rig_v_mps"], 4),
                "tick_854_v_mps": round(pure_wot_A["history"][854]["rig_v_mps"], 4),
                "tick_944_v_mps": round(pure_wot_A["history"][944]["rig_v_mps"], 4),
                "final_distance_m": round(pure_wot_A["final_state"]["distance_m"], 4),
                "invariants": pure_wot_A_inv,
            },
            "card_066_low_drawbar_height_sham_control": {
                "short_wb_1.925m_hd_0.18m": {
                    "distance_m": round(cf_066_low_hd_short["final_state"]["distance_m"], 4),
                    "min_front_axle_N": round(min(r["front_axle_load_N"] for r in cf_066_low_hd_short["history"][18:855]), 2),
                    "max_front_lift_m": round(max(r["front_wheel_lift_m"] for r in cf_066_low_hd_short["history"]), 4),
                },
                "long_wb_3.300m_hd_0.18m": {
                    "distance_m": round(cf_066_low_hd_long["final_state"]["distance_m"], 4),
                    "min_front_axle_N": round(min(r["front_axle_load_N"] for r in cf_066_low_hd_long["history"][18:855]), 2),
                    "max_front_lift_m": round(max(r["front_wheel_lift_m"] for r in cf_066_low_hd_long["history"]), 4),
                },
            },
            "return_pass_prompt_2_single_mechanism_changes": {
                "L099_steep_gear_0.280": {
                    "distance_m": round(rp2_033_steep_gear["final_state"]["distance_m"], 4),
                    "spinout_tick": rp2_033_steep_gear["final_state"].get("spinout_tick"),
                    "peak_pan_N": round(max(r["pan_reaction_N"] for r in rp2_033_steep_gear["history"]), 2),
                },
                "L195_prestaged_box_0.85m": {
                    "distance_m": round(rp2_065_prestaged_box["final_state"]["distance_m"], 4),
                    "spinout_tick": rp2_065_prestaged_box["final_state"].get("spinout_tick"),
                    "tick0_pan_N": round(rp2_065_prestaged_box["history"][0]["pan_reaction_N"], 2),
                },
                "L198_high_hitch_1.02m_short_vs_long": {
                    "short_wb_distance_m": round(rp2_066_high_hitch_short["final_state"]["distance_m"], 4),
                    "short_wb_max_lift_m": round(max(r["front_wheel_lift_m"] for r in rp2_066_high_hitch_short["history"]), 4),
                    "short_wb_max_drive_axle_N": round(max(r["drive_axle_load_N"] for r in rp2_066_high_hitch_short["history"][18:855]), 2),
                    "long_wb_distance_m": round(rp2_066_high_hitch_long["final_state"]["distance_m"], 4),
                    "long_wb_max_lift_m": round(max(r["front_wheel_lift_m"] for r in rp2_066_high_hitch_long["history"]), 4),
                    "long_wb_max_drive_axle_N": round(max(r["drive_axle_load_N"] for r in rp2_066_high_hitch_long["history"][18:855]), 2),
                },
            },
        },
        "touch_390x844_blind_check": touch_check,
    }

    out_json = CRITIC_DIR / "s3_star_raw_verification.json"
    out_json.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(f"Wrote S3* raw verification report to {out_json}")
    print(
        json.dumps(
            {
                "wt_sled_sha": git_audit["wt_sled_head_sha"],
                "wt_sled_clean": git_audit["wt_sled_clean_worktree"],
                "blind_033_065": f"{blind_correct_count}/10",
                "blind_066": f"{blind_066_correct}/10",
                "ghost_overrun_seeds": ghost_overrun_seeds,
                "page_errors": len(page_errors),
            }
        )
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())

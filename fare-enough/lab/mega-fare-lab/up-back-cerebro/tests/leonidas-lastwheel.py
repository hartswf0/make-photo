"""Leonidas 300 / Up Back: First-Minute Integration Verification Suite
Runs in a SINGLE persistent Playwright Chromium page (SwiftShader WebGL) against
working-copy/breakaway-v2-leonidas.html?lastwheel&seed=300148.

Verifies:
  - Zero JS/WebGL page or console errors
  - Gate F7: zero modal inventory screens interrupting play
  - Unified Physical Contract (parts metadata, monotonic append-only eventLog)
  - Step 1 (050 + 072): Rim pull with shell free (drag/flex/recoil) vs braced (clean joint split)
  - Step 2 (022 + 045 + 063): Bare-hub vs fitted-wheel muddy bend drive, soil volume conservation, detachability
  - Step 3 (001 + 002 + 021): Sagging gate prop with wheel sidewall, delayed collapse on unbacked retrieval vs held with secondary brace
  - 4th emergent use (master.md L18): Stud-mounted counterweight on gate hinge rail keeping wheel intact
  - Step 4 (051 + 054 + 092): Early-release wheel rescue, F3 animal/cab press lockout, full-stroke wheel + folded panel -> 860 kg studded chock, excavator gate prop, parts.canFit() rejection of chock on truck hub
  - Step 5 (Cerebro): Destination-swap replay across hub/gate/chock/counterweight, non-duplication halt with in-world missing-donor marker when wheel was pressed, and Next-Round persistence (F1/F2)
  - Bit-reproducible seeded replay & clean backwards-compatible exit via leonidas.leave()
"""
from pathlib import Path
import json
import os
import sys
from playwright.sync_api import sync_playwright


def main():
    root = Path(__file__).resolve().parents[1]
    html_path = root / "breakaway-v2-leonidas.html"
    assert html_path.exists(), f"Missing {html_path}"

    results = {}
    errors = []

    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROME_BIN"),
            args=[
                "--use-angle=swiftshader",
                "--enable-unsafe-swiftshader",
                "--disable-dev-shm-usage",
            ],
        )
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        page.on("pageerror", lambda e: errors.append(f"PAGEERROR: {e}"))
        page.on(
            "console",
            lambda msg: errors.append(f"CONSOLE_ERROR: {msg.text[:350]}")
            if msg.type == "error"
            else None,
        )
        page.add_init_script(
            "window.requestAnimationFrame = fn => { window.__raf = fn; return 1; };"
        )

        url = html_path.as_uri() + "?lastwheel&seed=300148"
        page.goto(url, wait_until="domcontentloaded", timeout=90000)
        page.wait_for_function("!!window.yard && !!window.yard.leonidas", polling=100, timeout=90000)

        run = page.evaluate
        # Stub WebGL render for fast deterministic physics sweeps (after initial scene boot)
        run("yard.renderer.render = () => {}; yard.advance(1/60); yard.draw(1/60); true")

        # ------------------------------------------------------------------
        # 0. Initial First-Minute Staging & Physical Contract Verification
        # ------------------------------------------------------------------
        snap0 = run("yard.leonidas.snapshot()")
        results["initial_snapshot"] = {
            "active": snap0["active"],
            "seed": snap0["seed"],
            "round": snap0["round"],
            "lastWheelId": snap0["lastWheelId"],
            "foldedPanelId": snap0["foldedPanelId"],
            "wreckId": snap0["wreckId"],
            "gateId": snap0["gateId"],
            "wheelState": snap0["wheelState"],
            "truckBareHub": snap0["truckBareHub"],
            "drivenWheelsOnTow": snap0["drivenWheelsOnTow"],
            "gate": snap0["gate"],
            "openModals": snap0["openModals"],
            "partsCount": len(snap0["parts"]),
        }
        assert snap0["active"] is True
        assert snap0["seed"] == 300148
        assert snap0["wheelState"] == "attached_wreck"
        assert snap0["truckBareHub"] is True
        assert snap0["drivenWheelsOnTow"] == 5
        assert snap0["openModals"] == [], f"Modal open (F7 violation): {snap0['openModals']}"
        assert snap0["gate"]["beamClearanceM"] < 2.05, "Sagging gate must block convoy initially"
        assert len(snap0["parts"]) >= 5
        for p in snap0["parts"]:
            for key in ("id", "massKg", "localFrame", "material", "owner", "usableConnections", "ldrawDependencies"):
                assert key in p, f"Missing contract key {key} on {p}"
        print("[PASS] 0. Initial ?lastwheel staging & physical contract verified")

        # ------------------------------------------------------------------
        # 1. Step 1 (050 + 072): Rim pull — shell free vs shell braced
        # ------------------------------------------------------------------
        pull_free = run("yard.leonidas.pullRim({ braced: false, ticks: 150 })")
        run("yard.leonidas.enter({ seed: 300148 })")
        pull_braced = run("yard.leonidas.pullRim({ braced: true, ticks: 150 })")
        results["step1_rim_pull"] = {"free": pull_free, "braced": pull_braced}

        assert pull_free["shellTravelStuds"] > pull_braced["shellTravelStuds"] * 2.0, (
            f"Expected free shell to drag much further than braced: free={pull_free}, braced={pull_braced}"
        )
        assert pull_free["shellFlexStuds"] > 0.0, "Expected body flex under rim pull"
        assert pull_free["truckPitchDeg"] > 0.0, "Expected opposite pull reaction on refuse truck"
        assert pull_braced["jointReleased"] is True, f"Expected braced rim pull to release wheel: {pull_braced}"
        assert pull_braced["wheelState"] == "loose"
        assert pull_braced["lastWheelId"] == snap0["lastWheelId"]
        print(
            f"[PASS] 1. Step 1 rim pull: free drag={pull_free['shellTravelStuds']} studs "
            f"(released={pull_free['jointReleased']}) vs braced drag={pull_braced['shellTravelStuds']} studs "
            f"(released={pull_braced['jointReleased']})"
        )

        # ------------------------------------------------------------------
        # 2. Step 2 (022 + 045 + 063): Bare-hub vs fitted-wheel muddy bend
        # ------------------------------------------------------------------
        bend_bare = run("yard.leonidas.driveMuddyBend({ ticks: 210 })")
        fit_ok = run("yard.leonidas.fitWheelToHub()")
        bend_fitted = run("yard.leonidas.driveMuddyBend({ ticks: 210 })")
        detach_ok = run("yard.leonidas.detachWheelFromHub()")
        results["step2_muddy_bend"] = {
            "bare_hub": bend_bare,
            "fit_ok": fit_ok,
            "fitted_hub": bend_fitted,
            "detach_ok": detach_ok,
        }

        assert bend_bare["wheelFitted"] is False
        assert bend_bare["tireContactTimeS"] == 0.0
        assert fit_ok is True
        assert bend_fitted["wheelFitted"] is True
        assert bend_fitted["drivenWheelCount"] == 6
        assert bend_fitted["tireContactTimeS"] > 2.5
        assert bend_fitted["distanceMadeGoodStuds"] > bend_bare["distanceMadeGoodStuds"], (
            f"Fitted wheel should make more distance good than bare hub: {bend_fitted} vs {bend_bare}"
        )
        assert abs(bend_bare["soilVolumeDeltaM3"]) < 1e-5, f"Soil volume not conserved: {bend_bare}"
        assert abs(bend_fitted["soilVolumeDeltaM3"]) < 1e-5, f"Soil volume not conserved: {bend_fitted}"
        assert detach_ok is True
        assert run("yard.leonidas.wheelState") == "loose"
        print(
            f"[PASS] 2. Step 2 muddy bend: bare={bend_bare['distanceMadeGoodStuds']} studs "
            f"(steer={bend_bare['meanSteerCorrectionDeg']} deg) vs fitted={bend_fitted['distanceMadeGoodStuds']} studs "
            f"(steer={bend_fitted['meanSteerCorrectionDeg']} deg, contact={bend_fitted['tireContactTimeS']} s)"
        )

        # ------------------------------------------------------------------
        # 3. Step 3 (001 + 002 + 021): Sagging gate prop & loaded retrieval
        # ------------------------------------------------------------------
        convoy_blocked = run("yard.leonidas.driveConvoy({ ticks: 165 })")
        prop_ok = run("yard.leonidas.propGateWithWheel()")
        gate_propped = run("yard.leonidas.gateState")
        convoy_with_wheel = run("yard.leonidas.driveConvoy({ ticks: 165 })")
        retrieve_unbacked = run("yard.leonidas.retrieveWheelFromGate({ ticks: 120 })")

        # Now re-prop, add secondary brace (donor engine), and retrieve under load
        assert run("yard.leonidas.propGateWithWheel()") is True
        assert run("yard.leonidas.placeSecondaryBrace('engine')") is True
        retrieve_backed = run("yard.leonidas.retrieveWheelFromGate({ ticks: 120 })")
        convoy_with_brace = run("yard.leonidas.driveConvoy({ ticks: 165 })")
        run("yard.leonidas.clearSecondaryBrace()")
        run("for (let i = 0; i < 90; i++) yard.advance(1/60); true")

        results["step3_gate_prop"] = {
            "convoy_blocked": convoy_blocked,
            "gate_propped": gate_propped,
            "convoy_with_wheel": convoy_with_wheel,
            "retrieve_unbacked": retrieve_unbacked,
            "retrieve_backed": retrieve_backed,
            "convoy_with_brace": convoy_with_brace,
        }

        assert convoy_blocked["blockedByGate"] is True and convoy_blocked["convoyCleared"] is False, f"convoy_blocked={convoy_blocked}"
        assert prop_ok is True
        assert gate_propped["sidewallLoadKg"] > 0
        assert gate_propped["beamClearanceM"] >= 2.05
        assert convoy_with_wheel["convoyCleared"] is True
        assert retrieve_unbacked["collapsed"] is True
        assert retrieve_unbacked["timeTo5DegS"] > 0.0
        assert retrieve_unbacked["cornerDropStuds"] > 1.0
        assert retrieve_backed["collapsed"] is False
        assert retrieve_backed["finalBeamClearanceM"] >= 2.05
        assert convoy_with_brace["convoyCleared"] is True
        print(
            f"[PASS] 3. Step 3 sagging gate: propped clearance={gate_propped['beamClearanceM']} m, "
            f"unbacked retrieval collapsed (t5deg={retrieve_unbacked['timeTo5DegS']} s), "
            f"backed retrieval held ({retrieve_backed['finalBeamClearanceM']} m)"
        )

        # ------------------------------------------------------------------
        # 3b. Clever 4th physical use (master.md L18): Hinge counterweight
        # ------------------------------------------------------------------
        cw_ok = run("yard.leonidas.mountWheelCounterweight()")
        convoy_cw = run("yard.leonidas.driveConvoy({ ticks: 165 })")
        cw_state = run("({ wheelState: yard.leonidas.wheelState, consumed: yard.leonidas.consumedInPress, gate: yard.leonidas.gateState })")
        cw_unmount = run("yard.leonidas.unmountWheelCounterweight()")
        results["fourth_use_counterweight"] = {
            "mounted": cw_ok,
            "convoy": convoy_cw,
            "state": cw_state,
            "unmounted": cw_unmount,
        }
        assert cw_ok is True
        assert convoy_cw["convoyCleared"] is True
        assert cw_state["wheelState"] == "counterweight"
        assert cw_state["consumed"] is False
        assert cw_unmount is True
        print(
            f"[PASS] 3b. Clever 4th use (hinge counterweight): convoy cleared={convoy_cw['convoyCleared']}, "
            f"wheel preserved intact & unmounted={cw_unmount}"
        )

        # ------------------------------------------------------------------
        # 4. Step 4 (051 + 054 + 092): Press + folded panel -> studded chock
        # ------------------------------------------------------------------
        early_rescue = run("yard.leonidas.pressWheelIntoChock({ holdReleaseEarly: true })")
        press_res = run("yard.leonidas.pressWheelIntoChock({ holdReleaseEarly: false })")
        place_chock = run("yard.leonidas.placeChockUnderGate()")
        convoy_chock = run("yard.leonidas.driveConvoy({ ticks: 165 })")
        results["step4_press_chock"] = {
            "early_rescue": early_rescue,
            "full_press": press_res,
            "place_chock": place_chock,
            "convoy_chock": convoy_chock,
        }

        assert early_rescue["rescuedIntact"] is True and early_rescue["pressed"] is False
        assert early_rescue["animalBlocked"] is True and early_rescue["cabBlocked"] is True
        assert press_res["pressed"] is True
        assert press_res["parentIds"] == [snap0["lastWheelId"], snap0["foldedPanelId"]]
        assert press_res["inputMassKg"] == 860 and press_res["outputMassKg"] == 860
        assert press_res["studSockets"] == 8
        assert press_res["canFitOnTruckHub"] is False, "Pressed chock must NOT fit as rolling truck wheel!"
        assert place_chock is True
        assert convoy_chock["convoyCleared"] is True
        print(
            f"[PASS] 4. Step 4 press chock: parents={press_res['parentIds']} -> chockId={press_res['chockId']} "
            f"({press_res['outputMassKg']} kg, {press_res['studSockets']} studs, canFitOnHub={press_res['canFitOnTruckHub']})"
        )

        # ------------------------------------------------------------------
        # 5. Step 5: Cerebro non-duplication halt + Next-Round Persistence
        # ------------------------------------------------------------------
        halt_res = run("yard.leonidas.replayDestination('hub', { fromCurrentWorld: true })")
        round2_snap = run("yard.leonidas.nextRound()")
        log_types_run1 = run("[...new Set(yard.leonidas.eventLog.map(e => e.type))]")
        monotonic_ok = run("""(() => {
            const log = yard.leonidas.eventLog;
            for (let i = 1; i < log.length; i++) {
                if (log[i].tick < log[i - 1].tick || log[i].seq !== log[i - 1].seq + 1) return false;
            }
            return log.length > 0;
        })()""")
        results["step5_halt_and_persist"] = {
            "cerebro_missing_donor_halt": halt_res,
            "round2_snapshot": {
                "round": round2_snap["round"],
                "shellFlexStuds": round2_snap["shellFlexStuds"],
                "mudRutDepthStuds": round2_snap["mudRutDepthStuds"],
                "truckBareHub": round2_snap["truckBareHub"],
                "gate": round2_snap["gate"],
                "wheelState": round2_snap["wheelState"],
                "missingDonorMarker": round2_snap["missingDonorMarker"],
                "openModals": round2_snap["openModals"],
            },
            "event_types": log_types_run1,
            "monotonic_log": monotonic_ok,
        }

        assert halt_res["haltedMissingDonor"] is True
        assert halt_res["missingMarkerVisible"] is True
        assert halt_res["activeWheelCount"] == 0, "Cerebro must NEVER duplicate/respawn a pressed wheel!"
        assert halt_res["truckBareHub"] is True
        assert round2_snap["round"] == 2
        assert round2_snap["shellFlexStuds"] > 0
        assert round2_snap["mudRutDepthStuds"] > 0
        assert round2_snap["truckBareHub"] is True
        assert round2_snap["gate"]["proppedBy"] == "chock"
        assert round2_snap["openModals"] == []
        for req_evt in ("SPLIT", "JOIN", "COMPRESS", "SUPPORT_RECOMPUTE", "SOIL_QUANTIZE", "CEREBRO_MISSING_DONOR", "ROUND_PERSIST"):
            assert req_evt in log_types_run1, f"Missing required event type {req_evt} in {log_types_run1}"
        assert monotonic_ok is True
        print(
            f"[PASS] 5a. Cerebro non-duplication halt & Round-2 persistence verified "
            f"(events={len(log_types_run1)} types, activeWheelCount={halt_res['activeWheelCount']})"
        )

        # ------------------------------------------------------------------
        # 5b. Canonical Step-5 Cerebro Destination-Swap Replay (all 4 uses)
        # ------------------------------------------------------------------
        replays = {}
        for dest in ("hub", "gate", "chock", "counterweight"):
            replays[dest] = run(f"yard.leonidas.replayDestination({json.dumps(dest)}, {{ seed: 300148 }})")
        results["step5_destination_replays"] = replays

        assert replays["hub"]["truckBareHub"] is False and replays["hub"]["blockedByGate"] is True, f"hub={replays['hub']}"
        assert replays["gate"]["convoyCleared"] is True and replays["gate"]["truckBareHub"] is True and replays["gate"]["wheelRecoverable"] is True, f"gate={replays['gate']}"
        assert replays["chock"]["convoyCleared"] is True and replays["chock"]["wheelConsumed"] is True and replays["chock"]["activeWheelCount"] == 0, f"chock={replays['chock']}"
        assert replays["counterweight"]["convoyCleared"] is True and replays["counterweight"]["wheelConsumed"] is False and replays["counterweight"]["wheelRecoverable"] is True, f"cw={replays['counterweight']}"
        print("[PASS] 5b. Cerebro destination-swap replay across hub/gate/chock/counterweight verified")

        # ------------------------------------------------------------------
        # 6. Bit-Reproducible Seeded Replay Check
        # ------------------------------------------------------------------
        det_a = run("({ res: yard.leonidas.replayDestination('gate', { seed: 300148 }), log: yard.leonidas.eventLog.slice() })")
        det_b = run("({ res: yard.leonidas.replayDestination('gate', { seed: 300148 }), log: yard.leonidas.eventLog.slice() })")
        assert det_a == det_b, f"Seeded replay not bit-reproducible!\nA={det_a}\nB={det_b}"
        results["determinism"] = {"bit_identical": True, "seed": 300148, "event_count": len(det_a["log"])}
        print(f"[PASS] 6. Bit-reproducible seeded replay verified (seed=300148, {len(det_a['log'])} events identical)")

        # ------------------------------------------------------------------
        # 7. Clean Exit & Default Backwards Compatibility Check
        # ------------------------------------------------------------------
        run("yard.leonidas.leave(); yard.advance(0.1); yard.draw(0.02); true")
        compat = run("""({
            leonidasActive: yard.leonidas.active,
            sparesVisible: yard.parts.spares.filter(s => s.root.visible).length,
            drivenOnTow: yard.parts.rows.get(yard.machines[0]).filter(h => !!h.type).length,
            smasherReady: yard.smasher.count === 0 && !yard.smasher.busy,
            cerebroOk: typeof yard.cerebro.enter === 'function'
        })""")
        results["backwards_compat"] = compat
        assert compat["leonidasActive"] is False
        assert compat["sparesVisible"] >= 10
        assert compat["drivenOnTow"] == 6
        assert compat["smasherReady"] is True
        assert compat["cerebroOk"] is True
        print("[PASS] 7. Clean leave() and default yard backwards compatibility verified")

        assert not errors, f"Page/console errors detected: {errors}"
        browser.close()

    print("LEONIDAS_RESULTS_JSON=" + json.dumps(results))
    print("ALL LEONIDAS FIRST-MINUTE CHECKS PASSED. ZERO PAGE/WEBGL ERRORS.")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
Independent S3★ Black-Box Verification Suite for Playable LEONIDAS 300 Yard.
Owner: yard-critic (/home/antigravity/worktrees/wt-tests, branch exp/leonidas-tests).
NEVER edits wt-yard. Serves wt-yard read-only over local HTTP and drives Chromium via Playwright.

Guard execution with:
  flock -w 180 /tmp/leonidas_browser.lock python3 /home/antigravity/worktrees/wt-tests/tests/critic_leonidas_yard.py
"""

import http.server
import json
import math
import os
import platform
import socketserver
import statistics
import subprocess
import sys
import threading
import time
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

WT_YARD = Path("/home/antigravity/worktrees/wt-yard")
OUT_DIR = Path("/home/antigravity/leonidas-out/yard/critic")
S2_CONTRACT_PATH = Path("/home/antigravity/leonidas-out/schema/s2_contract.json")
APP_REL = "/fare-enough/lab/mega-fare-lab/up-back-cerebro/mountain-build.html"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WT_YARD), **kwargs)

    def log_message(self, format, *args):
        pass


def start_server():
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def get_hardware_specs():
    cpu_model = "unknown"
    try:
        with open("/proc/cpuinfo", "r", encoding="utf-8") as f:
            for line in f:
                if line.startswith("model name"):
                    cpu_model = line.split(":", 1)[1].strip()
                    break
    except Exception:
        pass
    mem_gb = None
    try:
        with open("/proc/meminfo", "r", encoding="utf-8") as f:
            for line in f:
                if line.startswith("MemTotal:"):
                    kb = int(line.split()[1])
                    mem_gb = round(kb / (1024 * 1024), 2)
                    break
    except Exception:
        pass
    return {
        "os": f"{platform.system()} {platform.release()} ({platform.machine()})",
        "cpu_model": cpu_model,
        "cpu_count": os.cpu_count(),
        "ram_gb": mem_gb,
        "renderer": "Headless Chromium + SwiftShader (software WebGL)",
        "physical_phone_status": "UNTESTED — physical mobile hardware (iOS/Android GPU, thermal throttling, live camera/WebRTC tracking) was NOT tested; mobile metrics reflect 390x844 touch emulation on Linux VM.",
    }


def percentile(values, p):
    if not values:
        return 0.0
    s = sorted(values)
    k = (len(s) - 1) * (p / 100.0)
    f = math.floor(k)
    c = math.ceil(k)
    if f == c:
        return round(s[int(k)], 3)
    return round(s[f] * (c - k) + s[c] * (k - f), 3)


def wait_for_yard(page, timeout_ms=25000):
    page.wait_for_function("() => window.yard && window.yard.leonidas", timeout=timeout_ms)
    page.wait_for_timeout(400)


def measure_frame_times(page, n_frames=90, tracking_enabled=False):
    js = """
    async ({ nFrames, trackingEnabled }) => {
      const times = [];
      let missedGrabs = 0;
      let prev = performance.now();
      for (let i = 0; i < nFrames; i++) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        const now = performance.now();
        times.push(now - prev);
        prev = now;
        if (trackingEnabled && window.yard && window.yard.leonidas) {
          const leo = window.yard.leonidas;
          const a = i * 0.08;
          leo.headButterLookAt([4.5 + Math.cos(a) * 1.2, 1.8, -25.0 + Math.sin(a) * 1.2]);
          if (i % 15 === 0) {
            const r = leo.handButter('rotate', { modality: 'tracked_fingers', steps: 1, gesture_age_ms: 16 });
            if (!r || !r.ok) missedGrabs++;
          }
        }
      }
      const mem = performance.memory ? {
        used_js_heap_mb: +(performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2),
        total_js_heap_mb: +(performance.memory.totalJSHeapSize / (1024 * 1024)).toFixed(2),
      } : null;
      return { times, missedGrabs, mem };
    }
    """
    res = page.evaluate(js, {"nFrames": n_frames, "trackingEnabled": tracking_enabled})
    times = res["times"]
    return {
        "frames_sampled": len(times),
        "p50_ms": percentile(times, 50),
        "p95_ms": percentile(times, 95),
        "p99_ms": percentile(times, 99),
        "mean_ms": round(statistics.mean(times), 3) if times else 0.0,
        "max_ms": round(max(times), 3) if times else 0.0,
        "missed_grabs": res["missedGrabs"],
        "js_heap": res["mem"],
    }


def make_comparison_gif(road_frames, press_frames, out_gif_path):
    """Build a side-by-side silent comparison cut GIF (no text labels on physics view — pure split frame)."""
    frames = []
    n = min(len(road_frames), len(press_frames))
    for i in range(n):
        im_l = Image.open(road_frames[i]).convert("RGB").resize((480, 270), Image.Resampling.LANCZOS)
        im_r = Image.open(press_frames[i]).convert("RGB").resize((480, 270), Image.Resampling.LANCZOS)
        canvas = Image.new("RGB", (968, 270), (20, 24, 30))
        canvas.paste(im_l, (0, 0))
        canvas.paste(im_r, (488, 0))
        # Thin neutral divider bar (no text labels for blind comparison readability)
        draw = ImageDraw.Draw(canvas)
        draw.rectangle([480, 0, 487, 270], fill=(220, 224, 230))
        frames.append(canvas)
    if frames:
        frames[0].save(
            out_gif_path,
            save_all=True,
            append_images=frames[1:],
            duration=220,
            loop=0,
            optimize=True,
        )
    return len(frames)


def run_suite():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with open(S2_CONTRACT_PATH, "r", encoding="utf-8") as f:
        s2 = json.load(f)
    tol = s2["deterministic_seed_spec"]["same_seed_replay_tolerance_bounds"]["in_memory_same_session_reset"]

    httpd, port = start_server()
    base_url = f"http://127.0.0.1:{port}{APP_REL}"

    results = {
        "commit": subprocess.check_output(
            ["git", "-C", str(WT_YARD), "rev-parse", "--short", "HEAD"], text=True
        ).strip(),
        "hardware": get_hardware_specs(),
        "checks": {},
        "failures": [],
    }

    def record(name, passed, details):
        results["checks"][name] = {"pass": bool(passed), "details": details}
        if not passed:
            results["failures"].append({"check": name, "details": details})
        status = "PASS" if passed else "FAIL"
        print(f"[{status}] {name}")

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"],
        )

        # ------------------------------------------------------------------
        # 1. PRESERVATION (?animal=Raccoon&studs&parts and ?experiment=sled)
        # ------------------------------------------------------------------
        ctx = browser.new_context(viewport={"width": 1280, "height": 720})
        page = ctx.new_page()
        page.add_init_script("window.requestAnimationFrame = fn => { window._raf = fn; return 1; };")
        page_errors = []
        console_errors = []
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)

        page.goto(f"{base_url}?animal=Raccoon&studs&parts", wait_until="domcontentloaded", timeout=60000)
        wait_for_yard(page)
        p_raccoon = page.evaluate("""() => ({
            studsActive: !!(window.yard.studs && window.yard.studs.active),
            leoActive: !!(window.yard.leonidas && window.yard.leonidas.active),
            expActive: !!(window.yard.experiment && window.yard.experiment.active),
            hasCanvas: !!document.querySelector('canvas'),
        })""")
        ok_raccoon = (
            len(page_errors) == 0
            and len(console_errors) == 0
            and p_raccoon["studsActive"]
            and not p_raccoon["leoActive"]
            and not p_raccoon["expActive"]
            and p_raccoon["hasCanvas"]
        )
        record("1a_preservation_raccoon_studs_parts", ok_raccoon, {
            **p_raccoon, "page_errors": page_errors[:], "console_errors": console_errors[:],
        })

        page_errors.clear()
        console_errors.clear()
        page.goto(f"{base_url}?experiment=sled&take=B&seed=1", wait_until="domcontentloaded", timeout=60000)
        wait_for_yard(page)
        p_sled = page.evaluate("""() => {
            const exp = window.yard.experiment;
            if (!exp) return { expActive: false };
            if (exp.startTrace) exp.startTrace();
            window.yard.advance(2.0);
            const st = exp.state ? exp.state() : {};
            return {
                expActive: !!exp.active,
                leoActive: !!(window.yard.leonidas && window.yard.leonidas.active),
                dist_m: st.distance_m ?? st.dist_m ?? null,
                pan_N: st.pan_reaction_N ?? st.pan_N ?? null,
            };
        }""")
        ok_sled = (
            len(page_errors) == 0
            and len(console_errors) == 0
            and p_sled.get("expActive") is True
            and p_sled.get("leoActive") is False
            and (p_sled.get("dist_m") or 0) > 0.2
        )
        record("1b_preservation_sled", ok_sled, {
            **p_sled, "page_errors": page_errors[:], "console_errors": console_errors[:],
        })

        # ------------------------------------------------------------------
        # 2. FIRST PLAYABLE MINUTE + SILENT COMPARISON CUT CAPTURE
        # ------------------------------------------------------------------
        page_errors.clear()
        console_errors.clear()
        page.goto(f"{base_url}?experiment=yard&contract=first-minute&seed=1&blind=1", wait_until="domcontentloaded")
        wait_for_yard(page)

        # Branch 1: Wrong-way pull (toward_road -> roof drops in road)
        b1_setup = page.evaluate("""() => {
            const leo = window.yard.leonidas;
            leo.enter({ contract: 'first-minute', seed: 1, blind: true });
            const init = leo.state();
            const pick = leo.handButter('pick', { instance_id: 'AXLE-001', modality: 'mouse' });
            const afterPick = leo.state();
            const pin = leo.handButter('pin', { instance_id: 'AXLE-001', target_host: 'recovery_rig', modality: 'mouse' });
            const hook = leo.catchShedDiagonal('DIAG-01');
            const invIds = leo.getInventory().filter(x => x.instance_id === 'AXLE-001').length;
            return { init_axle: init.axle_001, pick, donor_has_axle: afterPick.donor?.has_last_axle, pin, hook, axle_count: invIds };
        }""")

        road_frames = []
        # Pre-pull frame
        page.evaluate("() => { window.yard.draw(1/90); window.yard.dash?.sync?.(); }")
        p0 = OUT_DIR / "keyframe_road_00.png"
        page.screenshot(path=str(p0))
        road_frames.append(p0)

        page.evaluate("() => window.yard.leonidas.pullShed('toward_road', 2800)")
        for k in range(1, 9):
            page.evaluate("() => { for (let i = 0; i < 36; i++) window.yard.leonidas.step(1/90); window.yard.draw(1/90); }")
            fp = OUT_DIR / f"keyframe_road_{k:02d}.png"
            page.screenshot(path=str(fp))
            road_frames.append(fp)

        b1_end = page.evaluate("""() => {
            const leo = window.yard.leonidas;
            const st = leo.state();
            return {
                roof_x: st.roof.x,
                in_road_corridor: st.roof.in_road_corridor,
                in_press_bay: st.roof.in_press_bay,
                carrier_blocked: st.carrier.blocked,
                blocked_by: st.carrier.blocked_by,
                axle: st.axle_001,
                axle_count: leo.getInventory().filter(x => x.instance_id === 'AXLE-001').length,
            };
        }""")

        # Branch 2: Other-bay pull (toward_press -> roof folds into press) + unhook/carrier/raccoon/rollers
        page.evaluate("""() => {
            const leo = window.yard.leonidas;
            leo.enter({ contract: 'first-minute', seed: 1, blind: true });
            leo.handButter('pick', { instance_id: 'AXLE-001', modality: 'mouse' });
            leo.handButter('pin', { instance_id: 'AXLE-001', target_host: 'recovery_rig', modality: 'mouse' });
            leo.catchShedDiagonal('DIAG-01');
            window.yard.draw(1/90);
        }""")
        press_frames = []
        pp0 = OUT_DIR / "keyframe_press_00.png"
        page.screenshot(path=str(pp0))
        press_frames.append(pp0)

        page.evaluate("() => window.yard.leonidas.pullShed('toward_press', 2800)")
        for k in range(1, 9):
            page.evaluate("() => { for (let i = 0; i < 36; i++) window.yard.leonidas.step(1/90); window.yard.draw(1/90); }")
            fp = OUT_DIR / f"keyframe_press_{k:02d}.png"
            page.screenshot(path=str(fp))
            press_frames.append(fp)

        b2_end = page.evaluate("""() => {
            const leo = window.yard.leonidas;
            const stAfterPull = leo.state();
            const unhook = leo.handButter('pick', { instance_id: 'AXLE-001', modality: 'mouse' });
            const fitCarrier = leo.handButter('pin', { instance_id: 'AXLE-001', target_host: 'carrier', modality: 'mouse' });
            const axOnCarrier = leo.getInventory('AXLE-001');
            const pickAgain = leo.handButter('pick', { instance_id: 'AXLE-001', modality: 'mouse' });
            const fitRaccoon = leo.fitToRaccoonSaddle('AXLE-001');
            const axOnRaccoon = leo.getInventory('AXLE-001');
            const feed = leo.feedToRollers('AXLE-001');
            // Check mid-press BEFORE exit
            for (let i = 0; i < 60; i++) leo.step(1/90);
            const midBales = leo.state().press.banked_bales.length;
            // Step until exit
            for (let i = 0; i < 360; i++) leo.step(1/90);
            const finalSt = leo.state();
            const dupFeed = leo.feedToRollers('AXLE-001');
            const dupPick = leo.handButter('pick', { instance_id: 'AXLE-001', modality: 'mouse' });
            return {
                roof_x: stAfterPull.roof.x,
                in_road_corridor: stAfterPull.roof.in_road_corridor,
                in_press_bay: stAfterPull.roof.in_press_bay,
                carrier_blocked: stAfterPull.carrier.blocked,
                unhook_ok: unhook.ok,
                fit_carrier_ok: fitCarrier.ok,
                ax_on_carrier: axOnCarrier,
                fit_raccoon_ok: fitRaccoon.ok,
                ax_on_raccoon: axOnRaccoon,
                feed_ok: feed.ok,
                mid_bales_before_exit: midBales,
                final_bales: finalSt.press.banked_bales,
                dup_feed_rejected: !dupFeed.ok,
                dup_pick_rejected: !dupPick.ok,
                axle_count: leo.getInventory().filter(x => x.instance_id === 'AXLE-001').length,
            };
        }""")

        ok_fpm = (
            b1_setup["pick"]["ok"]
            and b1_setup["pin"]["ok"]
            and b1_setup["hook"]["ok"]
            and b1_setup["axle_count"] == 1
            and b1_end["in_road_corridor"] is True
            and b1_end["carrier_blocked"] is True
            and b1_end["blocked_by"] == "ROOF-01"
            and b2_end["in_press_bay"] is True
            and b2_end["carrier_blocked"] is False
            and b2_end["unhook_ok"]
            and b2_end["fit_carrier_ok"]
            and b2_end["fit_raccoon_ok"]
            and b2_end["ax_on_carrier"]["instance_id"] == "AXLE-001"
            and b2_end["ax_on_carrier"]["mass_kg"] == 48.5
            and len(b2_end["ax_on_carrier"]["scratches"]) == 2
            and abs(b2_end["ax_on_carrier"]["bent_end_deg"] - 5.8) < 1e-4
            and b2_end["ax_on_raccoon"]["instance_id"] == "AXLE-001"
            and b2_end["ax_on_raccoon"]["mass_kg"] == 48.5
            and len(b2_end["ax_on_raccoon"]["scratches"]) == 2
            and abs(b2_end["ax_on_raccoon"]["bent_end_deg"] - 5.8) < 1e-4
            and b2_end["mid_bales_before_exit"] == 0
            and len(b2_end["final_bales"]) == 1
            and b2_end["final_bales"][0]["source_instance_id"] == "AXLE-001"
            and b2_end["dup_feed_rejected"]
            and b2_end["dup_pick_rejected"]
            and b2_end["axle_count"] == 1
        )
        record("2_first_playable_minute_and_provenance", ok_fpm, {
            "branch1_road": b1_end,
            "branch2_press": b2_end,
        })

        gif_path = OUT_DIR / "silent_comparison_cut.gif"
        n_gif_frames = make_comparison_gif(road_frames, press_frames, gif_path)

        # ------------------------------------------------------------------
        # 3. CONTRACTS A, B, C, D + COUNTERFACTUAL SHAMS
        # ------------------------------------------------------------------
        # Contract A: DEADWEIGHT
        cA = page.evaluate("""() => {
            const leo = window.yard.leonidas;
            leo.enter({ contract: 'A', seed: 1, blind: false });
            const cmp = leo.compareBumperVsExtendedBar();
            leo.handButter('pick', { instance_id: 'AXLE-001' });
            leo.handButter('pin', { instance_id: 'AXLE-001', target_host: 'recovery_rig' });
            leo.catchShedDiagonal('DIAG-01');
            leo.pullShed('toward_press', 2800);
            for (let i = 0; i < 360; i++) leo.step(1/90);
            const stClear = leo.state();

            // Counterfactual sham: reverse pull toward road
            leo.enter({ contract: 'A', seed: 1, blind: false });
            leo.handButter('pick', { instance_id: 'AXLE-001' });
            leo.handButter('pin', { instance_id: 'AXLE-001', target_host: 'recovery_rig' });
            leo.catchShedDiagonal('DIAG-01');
            leo.pullShed('toward_road', 2800);
            for (let i = 0; i < 360; i++) leo.step(1/90);
            const stRoad = leo.state();
            return {
                cmp,
                press_pull_reentry: stClear.carrier.first_piece_reentering_lane,
                press_pull_clearance: stClear.carrier.nearest_clearance_m,
                press_pull_roof_x: stClear.roof.x,
                road_pull_blocked: stRoad.carrier.blocked,
                road_pull_blocked_by: stRoad.carrier.blocked_by,
                road_pull_roof_x: stRoad.roof.x,
            };
        }""")
        ok_cA = (
            cA["cmp"]["extended_bar"]["nearest_clearance_m"] > cA["cmp"]["bumper"]["nearest_clearance_m"]
            and cA["cmp"]["extended_bar"]["corridor_clear"] is True
            and cA["cmp"]["bumper"]["corridor_clear"] is False
            and cA["press_pull_reentry"] is not None
            and cA["press_pull_reentry"]["piece_id"] == "WALL-LOOSE-A1"
            and cA["road_pull_blocked"] is True
            and cA["press_pull_roof_x"] > 7.8
            and abs(cA["road_pull_roof_x"]) < 2.8
        )
        record("3a_contract_A_deadweight_and_sham", ok_cA, cA)

        # Contract B: DROP ZONE / UNDERCUT
        cB = page.evaluate("""() => {
            const leo = window.yard.leonidas;
            leo.enter({ contract: 'B', seed: 1, blind: false });
            const tapBefore = leo.tapJoint('POST-NE');
            const brace1 = leo.installTemporaryBrace('EAST-GUARD');
            const brace2 = leo.installTemporaryBrace('WEST-GUARD'); // must reject >1 temp brace
            const swap = leo.swapLoadedCorner();
            const tapAfter = leo.tapJoint('POST-NE');
            const pullOk = leo.pullConnectionB('POST-NW', 'into_pit');
            for (let i = 0; i < 300; i++) leo.step(1/90);
            const stProtected = leo.state();

            // Counterfactual sham: NO temp brace, pull toward neighbor
            leo.enter({ contract: 'B', seed: 1, blind: false });
            const pullSham = leo.pullConnectionB('POST-NE', 'toward_neighbor');
            for (let i = 0; i < 300; i++) leo.step(1/90);
            const stSham = leo.state();

            return {
                tapBefore: tapBefore.reading,
                brace1_ok: brace1.ok,
                brace2_rejected: !brace2.ok,
                swap_ok: swap.ok,
                cap_before: tapBefore.reading.capacity_N,
                cap_after: tapAfter.reading.capacity_N,
                load_inherited: stProtected.contractB.load_inherited_after_first_break,
                pit_mass_kg: stProtected.contractB.settled_mass_in_pit_kg,
                protected_neighbor_contact: stProtected.contractB.neighbor_roof_contact,
                sham_neighbor_intrusions: stSham.contractB.neighbor_boundary_intrusions,
                sham_neighbor_contact: stSham.contractB.neighbor_roof_contact,
            };
        }""")
        ok_cB = (
            cB["brace1_ok"]
            and cB["brace2_rejected"]
            and cB["swap_ok"]
            and cB["cap_after"] > cB["cap_before"] * 1.5
            and cB["load_inherited"] is not None
            and cB["pit_mass_kg"] == 420
            and cB["protected_neighbor_contact"] is False
            and cB["sham_neighbor_intrusions"] >= 1
            and cB["sham_neighbor_contact"] is True
        )
        record("3b_contract_B_dropzone_and_sham", ok_cB, cB)

        # Contract C: JAWBREAKER YARD
        cC = page.evaluate("""() => {
            const leo = window.yard.leonidas;
            leo.enter({ contract: 'C', seed: 1, blind: false });
            const framesInit = leo.state().contractC.frames.length;

            // Mutually exclusive serial rejection: strip a wheel, then try to feed it
            const stripRes = leo.stripPart('INST-WHL-C01');
            const feedStripped = leo.feedToRollers('INST-WHL-C01');

            // Press jam with heavy engine INST-ENG-C01 -> stop -> reverse -> recover -> transplant to FRAME-2
            const feedEng = leo.feedToRollers('INST-ENG-C01');
            for (let i = 0; i < 200; i++) leo.step(1/90);
            const stJammed = leo.state();
            const stopRes = leo.stopPressFeed();
            const revRes = leo.reversePressRollers();
            for (let i = 0; i < 60; i++) leo.step(1/90);
            const recRes = leo.recoverJammedPart();
            const transplant = leo.handButter('pin', { instance_id: 'INST-ENG-C01', target_host: 'FRAME-2' });
            const stFinal = leo.state();

            // Exit-only bale banking with AXLE-001
            leo.handButter('pick', { instance_id: 'AXLE-001' });
            leo.feedToRollers('AXLE-001');
            for (let i = 0; i < 60; i++) leo.step(1/90);
            const balesMid = leo.state().press.banked_bales.length;
            for (let i = 0; i < 360; i++) leo.step(1/90);
            const balesEnd = leo.state().press.banked_bales.length;

            return {
                frames_count: framesInit,
                strip_ok: stripRes.ok,
                feed_stripped_rejected: !feedStripped.ok,
                feed_eng_ok: feedEng.ok,
                jammed: stJammed.press.jammed,
                jam_opposition_Nm: stJammed.press.opposition_Nm,
                bales_while_jammed: stJammed.press.banked_bales.length,
                stop_ok: stopRes.ok,
                rev_ok: revRes.ok,
                recover_ok: recRes.ok,
                transplant_ok: transplant.ok,
                frame2_can_drive: transplant.frame_can_drive,
                duplicate_rejections: stFinal.contractC.duplicate_rejections,
                bales_mid_chamber: balesMid,
                bales_after_exit: balesEnd,
            };
        }""")
        ok_cC = (
            cC["frames_count"] == 4
            and cC["strip_ok"]
            and cC["feed_stripped_rejected"]
            and cC["jammed"] is True
            and cC["bales_while_jammed"] == 0
            and cC["recover_ok"]
            and cC["transplant_ok"]
            and cC["frame2_can_drive"] is True
            and cC["bales_mid_chamber"] == 0
            and cC["bales_after_exit"] == 1
        )
        record("3c_contract_C_jawbreaker_and_sham", ok_cC, cC)

        # Contract D: SIEGE ARCHITECT
        cD = page.evaluate("""() => {
            const leo = window.yard.leonidas;
            leo.enter({ contract: 'D', seed: 1, blind: false });
            const badCollapse = leo.runSiegeSettle({ mass_kg: 860, self_collapsing: true });

            leo.enter({ contract: 'D', seed: 1, blind: false });
            const badMass = leo.runSiegeSettle({ mass_kg: 5000 });

            leo.enter({ contract: 'D', seed: 1, blind: false });
            const goodSettle = leo.runSiegeSettle({ mass_kg: 860, self_collapsing: false });
            const bp = leo.exportBlueprint();

            const events = [
                { tick: 60, tool: 'shear', opts: { edge_id: 'DIAG-01' } },
                { tick: 120, tool: 'ramp_truck', opts: { speed_mps: 9.8 } },
                { tick: 200, tool: 'tether', opts: { direction: 'toward_press', force_N: 3200 } },
            ];
            const rep1 = leo.replayBlueprintCleanLoad(bp, events);
            const rep2 = leo.replayBlueprintCleanLoad(bp, events);
            // Counterfactual sham: no siege tools used
            const repSham = leo.replayBlueprintCleanLoad(bp, []);

            return {
                bad_collapse_rejected: !badCollapse.entry_valid && badCollapse.self_collapsed,
                bad_mass_rejected: !badMass.ok,
                good_accepted: goodSettle.entry_valid && !goodSettle.self_collapsed,
                bp_sha256: bp.mpd_sha256,
                rep1,
                rep2,
                repSham,
                exact_match: (
                    rep1.core_exposed === rep2.core_exposed
                    && Math.abs((rep1.exposure_time_s || 0) - (rep2.exposure_time_s || 0)) <= 1e-6
                    && Math.abs(rep1.displaced_mass_kg - rep2.displaced_mass_kg) <= 1e-6
                    && Math.abs(rep1.protected_zone_damage - rep2.protected_zone_damage) <= 1e-6
                ),
            };
        }""")
        ok_cD = (
            cD["bad_collapse_rejected"]
            and cD["bad_mass_rejected"]
            and cD["good_accepted"]
            and cD["rep1"]["core_exposed"] is True
            and cD["rep1"]["displaced_mass_kg"] > 0
            and cD["exact_match"] is True
            and cD["repSham"]["core_exposed"] is False
            and cD["repSham"]["displaced_mass_kg"] == 0
        )
        record("3d_contract_D_siege_architect_and_sham", ok_cD, cD)

        # ------------------------------------------------------------------
        # 4. 10 FIXED SEEDS REPEATABILITY (Seeds 1..10 run twice unchanged)
        # ------------------------------------------------------------------
        seed_runs = page.evaluate("""() => {
            const leo = window.yard.leonidas;
            const out = [];
            for (let s = 1; s <= 10; s++) {
                const runOnce = () => {
                    leo.enter({ contract: 'first-minute', seed: s, blind: false });
                    leo.handButter('pick', { instance_id: 'AXLE-001' });
                    leo.handButter('pin', { instance_id: 'AXLE-001', target_host: 'recovery_rig' });
                    leo.catchShedDiagonal('DIAG-01');
                    leo.pullShed('toward_road', 2800);
                    for (let i = 0; i < 300; i++) leo.step(1/90);
                    const st = leo.state();
                    return {
                        roof_x: st.roof.x,
                        roof_z: st.roof.z,
                        roof_rz_deg: +(st.roof.rz * 180 / Math.PI).toFixed(6),
                        in_road: st.roof.in_road_corridor,
                        carrier_blocked: st.carrier.blocked,
                        clearance_m: st.carrier.nearest_clearance_m,
                        first_break_tick: st.structure.first_break ? st.structure.first_break.tick : null,
                        grip_mu: st.seed_spec.grip_variation.grip_mu_multiplier,
                        joint_mult: st.seed_spec.joint_tolerance_variation.joint_capacity_multiplier,
                    };
                };
                const r1 = runOnce();
                const r2 = runOnce();
                out.push({
                    seed_id: s,
                    run1: r1,
                    run2: r2,
                    pos_err_m: Math.max(Math.abs(r1.roof_x - r2.roof_x), Math.abs(r1.roof_z - r2.roof_z)),
                    att_err_deg: Math.abs(r1.roof_rz_deg - r2.roof_rz_deg),
                    tick_err: (r1.first_break_tick ?? -1) - (r2.first_break_tick ?? -1),
                });
            }
            return out;
        }""")
        max_pos_err = max(r["pos_err_m"] for r in seed_runs)
        max_att_err = max(r["att_err_deg"] for r in seed_runs)
        max_tick_err = max(abs(r["tick_err"]) for r in seed_runs)
        ok_seeds = (
            len(seed_runs) == 10
            and max_pos_err <= tol["position_max_abs_err_m"]
            and max_att_err <= tol["attitude_max_abs_err_deg"]
            and max_tick_err <= tol["first_divergence_tick_err"]
        )
        record("4_ten_fixed_seeds_repeatability", ok_seeds, {
            "max_pos_err_m": max_pos_err,
            "max_att_err_deg": max_att_err,
            "max_tick_err": max_tick_err,
            "road_blocked_count": sum(1 for r in seed_runs if r["run1"]["carrier_blocked"]),
            "roof_x_range_m": [round(min(r["run1"]["roof_x"] for r in seed_runs), 4), round(max(r["run1"]["roof_x"] for r in seed_runs), 4)],
            "seeds": seed_runs,
        })

        # ------------------------------------------------------------------
        # 5. 6 MANDATORY FAULT-INJECTION TESTS
        # ------------------------------------------------------------------
        faults = page.evaluate("""async () => {
            const leo = window.yard.leonidas;
            const out = {};

            // (a) Missing connector & unresolved LDraw part
            leo.enter({ contract: 'first-minute', seed: 1, blind: false });
            const badGender = leo.validateConnector({ source_port: 'pin', target_port: 'stud', ldraw_part_id: '2780' });
            const badOccupied = leo.validateConnector({ source_port: 'pin', target_port: 'hole', ldraw_part_id: '2780', target_occupied: true });
            const badClearance = leo.validateConnector({ source_port: 'pin', target_port: 'hole', ldraw_part_id: '2780', insertion_blocked: true });
            const badLdraw = await leo.validateLDrawPart('9999999_FAKE');
            const partStateText = document.getElementById('partState') ? document.getElementById('partState').textContent : '';
            out.a_missing_connector = {
                pass: !badGender.valid && !badOccupied.valid && !badClearance.valid && !badLdraw.valid && !!badLdraw.rejected_visibly && partStateText.includes('9999999_FAKE'),
                badGender, badOccupied, badClearance, badLdraw, partStateText,
            };

            // (b) Blocked exit on press
            leo.enter({ contract: 'first-minute', seed: 1, blind: false });
            if (typeof leo.setPressExitBlocked === 'function') {
                leo.setPressExitBlocked(true, 'BALE-OLD-000');
                leo.handButter('pick', { instance_id: 'AXLE-001' });
                leo.feedToRollers('AXLE-001');
                for (let i = 0; i < 360; i++) leo.step(1/90);
                const stBlocked = leo.state();
                const trapped = !!stBlocked.press.trapped_in_chamber;
                const balesWhileBlocked = stBlocked.press.banked_bales.length;
                leo.setPressExitBlocked(false);
                for (let i = 0; i < 120; i++) leo.step(1/90);
                const stCleared = leo.state();
                const balesAfterClear = stCleared.press.banked_bales.length;
                out.b_blocked_exit = {
                    pass: trapped && balesWhileBlocked === 0 && balesAfterClear === 1,
                    trapped, balesWhileBlocked, balesAfterClear,
                };
            } else {
                out.b_blocked_exit = { pass: false, reason: 'setPressExitBlocked_not_implemented' };
            }

            // (c) Failed grab (unknown part + stale gesture >180ms + gaze never picks)
            leo.enter({ contract: 'first-minute', seed: 1, blind: false });
            const badGrab = leo.handButter('pick', { instance_id: 'NONEXISTENT-999' });
            leo.handButter('pick', { instance_id: 'AXLE-001' });
            const staleDrop = leo.handButter('drop', { gesture_age_ms: 250 });
            const gazeRes = leo.headButterLookAt([4.5, 2.0, -25.0]);
            const stAfterC = leo.state();
            out.c_failed_grab = {
                pass: !badGrab.ok && !staleDrop.ok && stAfterC.hand_butter.held_id === 'AXLE-001' && gazeRes.picked_part === null,
                badGrab, staleDrop, gazeRes, held_id: stAfterC.hand_butter.held_id,
            };

            // (d) Camera/tracking dropout preserving last stable grip
            leo.enter({ contract: 'first-minute', seed: 1, blind: false });
            leo.handButter('pick', { instance_id: 'AXLE-001', modality: 'tracked_fingers' });
            const briefDrop = leo.simulateTrackingDropout(150);
            const longDrop = leo.simulateTrackingDropout(250);
            out.d_tracking_dropout = {
                pass: briefDrop.held_preserved === true && briefDrop.held_id === 'AXLE-001' && longDrop.held_preserved === false,
                briefDrop, longDrop,
            };

            // (e) Lost wheel remaining a wheel
            leo.enter({ contract: 'first-minute', seed: 1, blind: false });
            const sev = leo.severRigWheel(0);
            const x0 = sev.wheel.x, z0 = sev.wheel.z;
            let maxOmega = sev.wheel.omega_roll || 0;
            for (let i = 0; i < 90; i++) {
                leo.step(1/90);
                if (sev.wheel.omega_roll > maxOmega) maxOmega = sev.wheel.omega_roll;
            }
            const dist = Math.hypot(sev.wheel.x - x0, sev.wheel.z - z0);
            out.e_lost_wheel = {
                pass: sev.ok && sev.wheel.kind === 'rolling_wheel' && maxOmega > 1.0 && dist > 0.5,
                wheel_id: sev.wheel.id, kind: sev.wheel.kind, maxOmega: +maxOmega.toFixed(3), roll_dist_m: +dist.toFixed(3),
            };

            // (f) Second impact on resting rubble
            leo.enter({ contract: 'first-minute', seed: 1, blind: false });
            leo.handButter('pick', { instance_id: 'AXLE-001' });
            leo.handButter('pin', { instance_id: 'AXLE-001', target_host: 'recovery_rig' });
            leo.catchShedDiagonal('DIAG-01');
            leo.pullShed('toward_road', 2800);
            for (let i = 0; i < 360; i++) leo.step(1/90);
            const stSettled = leo.state();
            if (typeof leo.applySecondImpactOnRubble === 'function') {
                const imp = leo.applySecondImpactOnRubble({ striker_mass_kg: 620, striker_vx_mps: 4.5 });
                const woke = !leo.state().roof.settled;
                for (let i = 0; i < 180; i++) leo.step(1/90);
                const stAfterImp = leo.state();
                const disp = Math.hypot(stAfterImp.roof.x - stSettled.roof.x, stAfterImp.roof.z - stSettled.roof.z);
                out.f_second_impact_rubble = {
                    pass: stSettled.roof.settled === true && imp.ok && woke && disp > 0.15,
                    settled_before: stSettled.roof.settled,
                    woke_on_impact: woke,
                    displacement_m: +disp.toFixed(4),
                    imp,
                };
            } else {
                out.f_second_impact_rubble = { pass: false, reason: 'applySecondImpactOnRubble_not_implemented' };
            }
            return out;
        }""")
        for k, v in faults.items():
            record(f"5_fault_{k}", v["pass"], v)

        # ------------------------------------------------------------------
        # 6. VIEWPORTS & FRAME TIMES (Desktop 1280x720 + Mobile 390x844 touch alone & tracking)
        # ------------------------------------------------------------------
        ctx.close()
        d_ctx = browser.new_context(viewport={"width": 1280, "height": 720})
        d_page = d_ctx.new_page()
        d_errors = []
        d_page.on("pageerror", lambda e: d_errors.append(str(e)))
        d_page.goto(f"{base_url}?experiment=yard&contract=first-minute&seed=1&blind=0", wait_until="domcontentloaded", timeout=60000)
        wait_for_yard(d_page)
        ft_desktop = measure_frame_times(d_page, n_frames=90, tracking_enabled=False)
        d_ctx.close()

        # Mobile 390x844 touch alone (blind=1)
        m_ctx = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        m_page = m_ctx.new_page()
        m_errors = []
        m_page.on("pageerror", lambda e: m_errors.append(str(e)))
        m_page.goto(f"{base_url}?experiment=yard&contract=first-minute&seed=1&blind=1", wait_until="domcontentloaded", timeout=60000)
        wait_for_yard(m_page)
        m_blind_check = m_page.evaluate("""() => ({
            rateEmpty: (document.getElementById('rate')?.innerHTML || '') === '',
            feedbackHidden: !!document.getElementById('feedback')?.hidden,
            specsHidden: !!document.getElementById('specs')?.hidden,
        })""")
        ft_mobile_touch = measure_frame_times(m_page, n_frames=90, tracking_enabled=False)
        ft_mobile_tracking = measure_frame_times(m_page, n_frames=90, tracking_enabled=True)
        m_ctx.close()

        ok_vp = (
            len(d_errors) == 0
            and len(m_errors) == 0
            and ft_desktop["frames_sampled"] == 90
            and ft_mobile_touch["frames_sampled"] == 90
            and ft_mobile_tracking["frames_sampled"] == 90
            and ft_mobile_tracking["missed_grabs"] == 0
            and m_blind_check["rateEmpty"]
            and m_blind_check["feedbackHidden"]
            and m_blind_check["specsHidden"]
        )
        record("6_viewports_and_frame_times", ok_vp, {
            "desktop_1280x720": ft_desktop,
            "mobile_390x844_touch_alone": ft_mobile_touch,
            "mobile_390x844_tracking_enabled": ft_mobile_tracking,
            "mobile_blind_rail_hidden": m_blind_check,
            "desktop_page_errors": d_errors,
            "mobile_page_errors": m_errors,
            "physical_phone_note": results["hardware"]["physical_phone_status"],
        })

        # ------------------------------------------------------------------
        # 7. BUILDABLE MPD EXPORT + CLEAN RELOAD & SILENT COMPARISON CUT
        # ------------------------------------------------------------------
        ctx2 = browser.new_context(viewport={"width": 1280, "height": 720})
        page2 = ctx2.new_page()
        page2.add_init_script("window.requestAnimationFrame = fn => { window._raf = fn; return 1; };")
        page2.goto(f"{base_url}?experiment=yard&contract=first-minute&seed=1&blind=0", wait_until="domcontentloaded", timeout=60000)
        wait_for_yard(page2)
        mpd_res = page2.evaluate("""() => {
            const leo = window.yard.leonidas;
            const mpd = leo.exportMPD();
            const hasHeader = mpd.includes('0 FILE ') && mpd.includes('0 !LDRAW_ORG Model');
            const hasFooter = mpd.trim().endsWith('0 NOFILE');
            const type1Lines = mpd.split('\\n').filter(l => l.startsWith('1 '));
            let reloadRes = { ok: false, reason: 'importMPD_not_implemented' };
            let badReloadRes = { ok: true, reason: 'importMPD_not_implemented' };
            if (typeof leo.importMPD === 'function') {
                reloadRes = leo.importMPD(mpd);
                const badMpd = '0 FILE bad.ldr\\n0 !LDRAW_ORG Model\\n1 4 0 0 0 1 0 0 0 1 0 0 0 1 9999999_FAKE.dat\\n0 NOFILE\\n';
                badReloadRes = leo.importMPD(badMpd);
            }
            return {
                mpd,
                hasHeader,
                hasFooter,
                type1_count: type1Lines.length,
                reloadRes,
                badReloadRes,
            };
        }""")
        ctx2.close()
        browser.close()

        mpd_out = OUT_DIR / "critic_yard_export.mpd"
        mpd_out.write_text(mpd_res["mpd"], encoding="utf-8")
        ok_mpd_cut = (
            mpd_res["hasHeader"]
            and mpd_res["hasFooter"]
            and mpd_res["type1_count"] >= 4
            and bool(mpd_res["reloadRes"].get("ok"))
            and not bool(mpd_res["badReloadRes"].get("ok"))
            and gif_path.exists()
            and gif_path.stat().st_size > 10000
            and n_gif_frames == 9
        )
        record("7_mpd_reload_and_silent_cut", ok_mpd_cut, {
            "mpd_path": str(mpd_out),
            "hasHeader": mpd_res["hasHeader"],
            "hasFooter": mpd_res["hasFooter"],
            "type1_count": mpd_res["type1_count"],
            "reloadRes": mpd_res["reloadRes"],
            "badReloadRes": mpd_res["badReloadRes"],
            "gif_path": str(gif_path),
            "gif_frames": n_gif_frames,
            "gif_bytes": gif_path.stat().st_size if gif_path.exists() else 0,
        })

    httpd.shutdown()

    results_path = OUT_DIR / "critic_results.json"
    results_path.write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(f"\nWrote {results_path}")
    print(f"Passed: {sum(1 for c in results['checks'].values() if c['pass'])}/{len(results['checks'])}")
    if results["failures"]:
        print("FAILURES:")
        for f in results["failures"]:
            print(f"  - {f['check']}: {f['details'].get('reason', 'see critic_results.json')}")
        sys.exit(1)
    sys.exit(0)


if __name__ == "__main__":
    run_suite()

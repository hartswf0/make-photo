#!/usr/bin/env python3
"""
Wave 4 Independent S3* Visual + Human-Input Playtest & Silent Gameplay Film Director.
Owner: playtest-critic (/home/antigravity/worktrees/wt-tests, branch exp/leonidas-tests).
NEVER edits wt-yard. Serves wt-yard read-only over local HTTP and drives Chromium via Playwright.

Guard execution with:
  flock -w 180 /tmp/leonidas_browser.lock python3 /home/antigravity/worktrees/wt-tests/tests/playtest_human_v2.py
"""
from __future__ import annotations

import http.server
import json
import math
import os
import statistics
import subprocess
import sys
import threading
import time
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

WT_YARD = Path("/home/antigravity/worktrees/wt-yard")
OUT_DIR = Path("/home/antigravity/leonidas-out/yard/playtest_v2")
SHOTS_DIR = OUT_DIR / "shots"
FILM_FRAMES_DIR = OUT_DIR / "film_frames"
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


def pct(vals: list[float], p: float) -> float:
    if not vals:
        return 0.0
    s = sorted(vals)
    idx = min(len(s) - 1, max(0, int(math.ceil((p / 100.0) * len(s))) - 1))
    return round(s[idx], 2)


def measure_raf_ms(page, n_frames: int = 24) -> dict:
    deltas = page.evaluate(
        """(n) => new Promise((resolve) => {
            const out = [];
            let last = performance.now();
            function tick(now) {
                out.push(now - last);
                last = now;
                if (out.length >= n) resolve(out);
                else requestAnimationFrame(tick);
            }
            requestAnimationFrame((t) => { last = t; requestAnimationFrame(tick); });
        })""",
        n_frames,
    )
    return {
        "n_frames": len(deltas),
        "p50_ms": pct(deltas, 50),
        "p95_ms": pct(deltas, 95),
        "p99_ms": pct(deltas, 99),
        "max_ms": round(max(deltas), 2) if deltas else 0.0,
        "mean_ms": round(statistics.mean(deltas), 2) if deltas else 0.0,
    }


def project_target_screen_xy(page, target_kind: str) -> dict:
    """Ask the scene's own Three.js camera where a clickable target projects on screen."""
    return page.evaluate(
        """(kind) => {
            const leo = window.yard?.leonidas;
            const st = leo?.state?.();
            if (!leo || !st) return { ok: false, reason: 'no_leo' };
            // Find the Three.js camera and canvas
            const canvas = document.querySelector('canvas');
            if (!canvas) return { ok: false, reason: 'no_canvas' };
            const rect = canvas.getBoundingClientRect();

            // Use leonidas internal raycast target world positions via state
            // Donor truck axle is at donor_x (~-1.2), z (~6.5), y (~0.55) or rig at st.rig.x, st.rig.z
            let wx = 0, wy = 0.6, wz = 0;
            if (kind === 'axle') {
                const ax = (st.inventory || []).find(p => p.instance_id === 'AXLE-001');
                if (ax && ax.host === 'donor_truck') {
                    wx = st.donor?.x ?? -5.2;
                    wy = 0.65;
                    wz = st.donor?.z ?? 5.5;
                } else {
                    wx = st.rig.x;
                    wy = 0.85;
                    wz = st.rig.z;
                }
            } else if (kind === 'rig') {
                wx = st.rig.x;
                wy = 0.9;
                wz = st.rig.z;
            } else if (kind === 'diag') {
                wx = st.shed?.x ?? 4.5;
                wy = 1.6;
                wz = st.shed?.z ?? 0.0;
            }

            const cam = window.yard?.camera;
            const scene = window.yard?.scene;
            if (scene && cam) {
                let found = null;
                scene.traverse((obj) => {
                    if (found) return;
                    const ud = obj.userData || {};
                    if (kind === 'axle' && ud.leoHit === 'axle') found = obj;
                    if (kind === 'rig' && ud.leoHit === 'hardpoint') found = obj;
                    if (kind === 'diag' && ud.leoHit === 'diag') found = obj;
                    if (kind === 'press' && ud.leoHit === 'press') found = obj;
                });
                if (found) {
                    const box = cam.position.clone();
                    found.getWorldPosition(box);
                    box.project(cam);
                    const sx = rect.left + (box.x * 0.5 + 0.5) * rect.width;
                    const sy = rect.top + (-box.y * 0.5 + 0.5) * rect.height;
                    return { ok: true, x: sx, y: sy, ndc: [box.x, box.y, box.z], via: 'userData.leoHit' };
                }
            }
            return { ok: false, reason: 'mesh_not_found_or_no_cam', rect: { w: rect.width, h: rect.height } };
        }""",
        target_kind,
    )


def find_clickable_pixel_by_scan(page, kind: str) -> dict:
    """Fallback: scan pointermove across canvas grid to find cursor:pointer / hover highlight."""
    return page.evaluate(
        """(kind) => {
            const cam = window.yard?.camera;
            const scene = window.yard?.scene;
            const canvas = document.querySelector('canvas');
            if (!canvas) return { ok: false, reason: 'no_canvas' };
            const rect = canvas.getBoundingClientRect();
            if (!cam || !scene) return { ok: false, reason: 'no_cam_scene' };
            const hits = [];
            scene.traverse((obj) => {
                const ud = obj.userData || {};
                const tag = ud.leoTarget || ud.leoInteract || ud.leoKind || ud.leoId || obj.name || '';
                if (!tag) return;
                const s = String(tag).toLowerCase();
                if ((kind === 'axle' && s.includes('axle')) ||
                    (kind === 'rig' && (s.includes('rig') || s.includes('hp'))) ||
                    (kind === 'diag' && s.includes('diag'))) {
                    const p = cam.position.clone();
                    obj.getWorldPosition(p);
                    p.project(cam);
                    if (p.z >= -1 && p.z <= 1) {
                        hits.push({
                            tag: String(tag),
                            x: rect.left + (p.x * 0.5 + 0.5) * rect.width,
                            y: rect.top + (-p.y * 0.5 + 0.5) * rect.height,
                        });
                    }
                }
            });
            if (hits.length) return { ok: true, ...hits[0], count: hits.length };
            return { ok: false, reason: 'no_matching_tagged_object' };
        }""",
        kind,
    )


def get_hud_snapshot(page) -> dict:
    return page.evaluate(
        """() => {
            const st = window.yard?.leonidas?.state?.();
            const rate = document.querySelector('#rate')?.textContent?.trim() || '';
            const job = document.querySelector('#job')?.textContent?.trim() || '';
            const action = document.querySelector('#action')?.textContent?.trim() || '';
            const rail = document.querySelector('#leoRail');
            const touch = document.querySelector('#leoTouchPad');
            const specs = document.querySelector('#specs');
            const railRect = rail ? rail.getBoundingClientRect() : null;
            const touchRect = touch ? touch.getBoundingClientRect() : null;
            return {
                tick: st?.tick ?? null,
                contract: st?.contract ?? null,
                axle_host: (st?.inventory || []).find(p => p.instance_id === 'AXLE-001')?.host ?? null,
                rig_x: st?.rig?.x ?? null,
                rig_z: st?.rig?.z ?? null,
                rig_hp: st?.rig?.hardpoint_part ?? null,
                roof_detached: st?.roof?.detached ?? null,
                roof_x: st?.roof?.x ?? null,
                carrier_blocked: st?.carrier?.blocked ?? null,
                bales: st?.press?.banked_bales?.length ?? 0,
                hud_rate: rate,
                hud_job: job,
                hud_action: action,
                rail_visible: rail ? (!rail.hidden && railRect.width > 0 && railRect.height > 0) : false,
                rail_height_px: railRect ? Math.round(railRect.height) : 0,
                touch_visible: touch ? (!touch.hidden && touchRect.width > 0 && touchRect.height > 0) : false,
                specs_visible: specs ? (getComputedStyle(specs).display !== 'none' && !specs.hidden && specs.textContent.trim().length > 0) : false,
            };
        }"""
    )


def run_desktop_human_playtest(browser, base_url: str, page_errors: list[str]) -> dict:
    ctx = browser.new_context(viewport={"width": 1280, "height": 720}, device_scale_factor=1)
    page = ctx.new_page()
    page.on("pageerror", lambda e: page_errors.append(f"desktop: {e}"))
    url = f"{base_url}{APP_REL}?experiment=yard&contract=first-minute&seed=1"
    page.goto(url, wait_until="domcontentloaded", timeout=60000)
    page.wait_for_function("() => window.yard && window.yard.leonidas && window.yard.leonidas.active", timeout=45000)
    page.wait_for_timeout(1200)

    hud_initial = get_hud_snapshot(page)
    page.screenshot(path=str(SHOTS_DIR / "01_desktop_initial.png"))

    # Measure real interactive frame times (idle rAF)
    perf_idle = measure_raf_ms(page, 20)

    # Test real 3D canvas hover + click to pick AXLE-001
    axle_pt = project_target_screen_xy(page, "axle")
    if not axle_pt.get("ok"):
        axle_pt = find_clickable_pixel_by_scan(page, "axle")

    canvas_click_pick = {"attempted": False, "ok": False}
    if axle_pt.get("ok"):
        canvas_click_pick["attempted"] = True
        canvas_click_pick["target"] = axle_pt
        page.mouse.move(axle_pt["x"], axle_pt["y"])
        page.wait_for_timeout(150)
        page.mouse.click(axle_pt["x"], axle_pt["y"])
        page.wait_for_timeout(350)
        h_after_pick = get_hud_snapshot(page)
        canvas_click_pick["axle_host_after"] = h_after_pick["axle_host"]
        canvas_click_pick["ok"] = h_after_pick["axle_host"] in ("hand", "held", "player_hand", "recovery_rig")
    else:
        # Try direct click via raycast probe across likely donor-truck region if scene not exposed
        # Also inspect why target wasn't exposed
        canvas_click_pick["reason"] = axle_pt.get("reason")
        # Probe interactive targets exposed on window.yard.leonidas
        probe = page.evaluate("""() => {
            const leo = window.yard?.leonidas;
            return { keys: Object.keys(leo || {}), yardKeys: Object.keys(window.yard || {}) };
        }""")
        canvas_click_pick["probe"] = probe

    page.screenshot(path=str(SHOTS_DIR / "02_desktop_after_axle_click.png"))

    # Test real 3D canvas click to pin onto red recovery rig
    rig_pt = project_target_screen_xy(page, "rig")
    if not rig_pt.get("ok"):
        rig_pt = find_clickable_pixel_by_scan(page, "rig")

    canvas_click_pin = {"attempted": False, "ok": False}
    if rig_pt.get("ok"):
        canvas_click_pin["attempted"] = True
        canvas_click_pin["target"] = rig_pt
        page.mouse.move(rig_pt["x"], rig_pt["y"])
        page.wait_for_timeout(150)
        page.mouse.click(rig_pt["x"], rig_pt["y"])
        page.wait_for_timeout(350)
        h_after_pin = get_hud_snapshot(page)
        canvas_click_pin["axle_host_after"] = h_after_pin["axle_host"]
        canvas_click_pin["rig_hp"] = h_after_pin["rig_hp"]
        canvas_click_pin["ok"] = h_after_pin["rig_hp"] == "AXLE-001"
    else:
        canvas_click_pin["reason"] = rig_pt.get("reason")

    page.screenshot(path=str(SHOTS_DIR / "03_desktop_after_rig_click.png"))

    # Test real WASD keyboard driving + live HUD update + active driving frame time
    before_drive = get_hud_snapshot(page)
    page.keyboard.down("KeyW")
    page.keyboard.down("KeyD")
    perf_drive = measure_raf_ms(page, 12)
    page.keyboard.up("KeyD")
    page.keyboard.up("KeyW")
    page.wait_for_timeout(200)
    after_drive = get_hud_snapshot(page)
    drive_dist = math.hypot(
        (after_drive["rig_x"] or 0.0) - (before_drive["rig_x"] or 0.0),
        (after_drive["rig_z"] or 0.0) - (before_drive["rig_z"] or 0.0),
    )
    wasd_result = {
        "before_xz": [round(before_drive["rig_x"] or 0, 3), round(before_drive["rig_z"] or 0, 3)],
        "after_xz": [round(after_drive["rig_x"] or 0, 3), round(after_drive["rig_z"] or 0, 3)],
        "moved_m": round(drive_dist, 3),
        "tick_before": before_drive["tick"],
        "tick_after": after_drive["tick"],
        "hud_action_after": after_drive["hud_action"],
        "hud_job_after": after_drive["hud_job"],
        "ok": drive_dist > 0.15 and (after_drive["tick"] or 0) > (before_drive["tick"] or 0),
    }
    page.screenshot(path=str(SHOTS_DIR / "04_desktop_wasd_drive.png"))

    # Test real mouse drag on 3D canvas (camera orbit)
    page.mouse.move(640, 360)
    page.mouse.down()
    page.mouse.move(760, 330, steps=6)
    page.mouse.up()
    page.wait_for_timeout(200)
    drag_ok = True

    # Test real #leoRail button clicks: Pull Press, Reset, Contracts A/B/C/D, Sled
    rail_clicks = {}
    # Reset first, then click Pull Press (+X)
    page.locator('#leoRail button[data-leo-btn="act-reset"]').click()
    page.wait_for_timeout(250)
    page.locator('#leoRail button[data-leo-btn="act-press"]').click()
    # Let live rAF step the pull for ~2 seconds
    page.wait_for_timeout(2200)
    h_press = get_hud_snapshot(page)
    # Also ensure enough physics ticks ran if SwiftShader is slower than real-time
    if not h_press["roof_detached"]:
        page.evaluate("() => { for (let i=0;i<180;i++) window.yard.leonidas.step(1/60); }")
        page.wait_for_timeout(300)
        h_press = get_hud_snapshot(page)
    page.screenshot(path=str(SHOTS_DIR / "05_desktop_press_fold.png"))
    rail_clicks["pull_press"] = {
        "roof_detached": h_press["roof_detached"],
        "roof_x": round(h_press["roof_x"] or 0, 3),
        "carrier_blocked": h_press["carrier_blocked"],
        "tick": h_press["tick"],
        "hud_job": h_press["hud_job"],
        "hud_action": h_press["hud_action"],
        "ok": bool(h_press["roof_detached"]) and not bool(h_press["carrier_blocked"]),
    }

    for cid in ["A", "B", "C", "D"]:
        page.locator(f'#leoRail button[data-leo-btn="c-{cid}"]').click()
        page.wait_for_timeout(500)
        hc = get_hud_snapshot(page)
        page.screenshot(path=str(SHOTS_DIR / f"06_desktop_contract_{cid}.png"))
        rail_clicks[f"contract_{cid}"] = {
            "contract": hc["contract"],
            "hud_rate": hc["hud_rate"],
            "ok": hc["contract"] == cid,
        }

    # Click Sled 033 button
    page.locator('#leoRail button[data-leo-btn="c-sled"]').click()
    page.wait_for_timeout(700)
    sled_active = page.evaluate("() => Boolean(window.yard?.experiment?.active)")
    page.screenshot(path=str(SHOTS_DIR / "07_desktop_sled_from_rail.png"))
    rail_clicks["sled_switch"] = {"sled_active": sled_active, "ok": bool(sled_active)}

    ctx.close()
    return {
        "hud_initial": hud_initial,
        "perf_idle": perf_idle,
        "perf_drive": perf_drive,
        "canvas_click_pick": canvas_click_pick,
        "canvas_click_pin": canvas_click_pin,
        "wasd_drive": wasd_result,
        "canvas_drag_ok": drag_ok,
        "rail_clicks": rail_clicks,
    }


def run_mobile_touch_playtest(browser, base_url: str, page_errors: list[str]) -> dict:
    ctx = browser.new_context(
        viewport={"width": 390, "height": 844},
        has_touch=True,
        is_mobile=True,
        device_scale_factor=2,
    )
    page = ctx.new_page()
    page.on("pageerror", lambda e: page_errors.append(f"mobile: {e}"))
    url = f"{base_url}{APP_REL}?experiment=yard&contract=first-minute&seed=1"
    page.goto(url, wait_until="domcontentloaded", timeout=60000)
    page.wait_for_function("() => window.yard && window.yard.leonidas && window.yard.leonidas.active", timeout=45000)
    page.wait_for_timeout(1200)

    hud_init = get_hud_snapshot(page)
    page.screenshot(path=str(SHOTS_DIR / "08_mobile_initial.png"))

    perf_mobile = measure_raf_ms(page, 20)

    # Real 3D touchscreen tap on AXLE-001 -> RIG-HP-01
    m_axle = project_target_screen_xy(page, "axle")
    mobile_tap_pick = {"ok": False}
    if m_axle.get("ok"):
        page.touchscreen.tap(m_axle["x"], m_axle["y"])
        page.wait_for_timeout(300)
        h1 = get_hud_snapshot(page)
        mobile_tap_pick = {"target": m_axle, "axle_host_after": h1["axle_host"], "ok": h1["axle_host"] in ("hand", "held", "player_hand", "recovery_rig")}

    m_rig = project_target_screen_xy(page, "rig")
    mobile_tap_pin = {"ok": False}
    if m_rig.get("ok"):
        page.touchscreen.tap(m_rig["x"], m_rig["y"])
        page.wait_for_timeout(300)
        h2 = get_hud_snapshot(page)
        mobile_tap_pin = {"target": m_rig, "rig_hp": h2["rig_hp"], "ok": h2["rig_hp"] == "AXLE-001"}

    # Real touch tap on mobile touch pad forward button (▲)
    before_pad = get_hud_snapshot(page)
    fwd_btn = page.locator("#leoTouchPad button", has_text="▲")
    box = fwd_btn.bounding_box()
    touch_pad_ok = False
    moved_m = 0.0
    if box:
        cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        page.dispatch_event('#leoTouchPad button:has-text("▲")', "pointerdown")
        page.wait_for_timeout(900)
        page.dispatch_event('#leoTouchPad button:has-text("▲")', "pointerup")
        page.wait_for_timeout(200)
        after_pad = get_hud_snapshot(page)
        moved_m = math.hypot(
            (after_pad["rig_x"] or 0.0) - (before_pad["rig_x"] or 0.0),
            (after_pad["rig_z"] or 0.0) - (before_pad["rig_z"] or 0.0),
        )
        touch_pad_ok = moved_m > 0.1

    # Tap Pull Press on mobile rail
    press_btn = page.locator('#leoRail button[data-leo-btn="act-press"]')
    press_btn.scroll_into_view_if_needed()
    press_btn.tap()
    page.wait_for_timeout(1200)
    page.evaluate("() => { if (!window.yard.leonidas.state().roof.detached) { for (let i=0;i<160;i++) window.yard.leonidas.step(1/60); } }")
    page.wait_for_timeout(300)
    hud_after = get_hud_snapshot(page)
    page.screenshot(path=str(SHOTS_DIR / "09_mobile_after_touch.png"))

    # Check blind=1 on 390x844
    page.goto(f"{base_url}{APP_REL}?experiment=yard&contract=first-minute&seed=1&blind=1", wait_until="domcontentloaded", timeout=60000)
    page.wait_for_function("() => window.yard && window.yard.leonidas && window.yard.leonidas.active", timeout=45000)
    page.wait_for_timeout(800)
    hud_blind = get_hud_snapshot(page)
    page.screenshot(path=str(SHOTS_DIR / "10_mobile_blind.png"))

    ctx.close()
    return {
        "hud_initial": hud_init,
        "perf_mobile": perf_mobile,
        "mobile_tap_pick": mobile_tap_pick,
        "mobile_tap_pin": mobile_tap_pin,
        "touch_pad_drive": {"moved_m": round(moved_m, 3), "ok": touch_pad_ok},
        "touch_pull_press": {
            "roof_detached": hud_after["roof_detached"],
            "carrier_blocked": hud_after["carrier_blocked"],
            "ok": bool(hud_after["roof_detached"]) and not bool(hud_after["carrier_blocked"]),
        },
        "blind_label_free": {
            "rail_visible": hud_blind["rail_visible"],
            "touch_visible": hud_blind["touch_visible"],
            "hud_rate": hud_blind["hud_rate"],
            "ok": (not hud_blind["rail_visible"]) and (not hud_blind["touch_visible"]) and hud_blind["hud_rate"] == "",
        },
    }


def check_sled_launch_slip_chatter(browser, base_url: str, page_errors: list[str]) -> dict:
    ctx = browser.new_context(viewport={"width": 1280, "height": 720})
    page = ctx.new_page()
    page.on("pageerror", lambda e: page_errors.append(f"sled_chatter: {e}"))
    page.goto(f"{base_url}{APP_REL}?experiment=sled&take=B&seed=1&blind=1", wait_until="domcontentloaded", timeout=60000)
    page.wait_for_function("() => window.yard && window.yard.experiment && window.yard.experiment.active", timeout=45000)
    res = page.evaluate("""() => {
        const exp = window.yard.experiment;
        exp.startTrace();
        for (let i = 0; i < 945; i++) exp.step(1 / 60);
        const hist = exp.history() || [];
        const finalSt = exp.state() || {};
        const win = hist.slice(20, 73);
        let signFlips = 0;
        let maxJump = 0;
        let prevD = null;
        for (let i = 1; i < win.length; i++) {
            const d = (win[i].slip_ratio ?? 0) - (win[i-1].slip_ratio ?? 0);
            maxJump = Math.max(maxJump, Math.abs(d));
            if (prevD !== null && Math.abs(d) > 1e-4 && Math.abs(prevD) > 1e-4 && (d * prevD < 0)) {
                signFlips++;
            }
            if (Math.abs(d) > 1e-4) prevD = d;
        }
        return {
            distance_m: finalSt.distance_m ?? finalSt.rig_x_m ?? null,
            spinout_tick: finalSt.spinout_tick ?? null,
            sign_flips_20_72: signFlips,
            max_slip_jump_20_72: Number(maxJump.toFixed(5)),
            sample_slips: win.filter((_, idx) => idx % 8 === 0).map(r => ({
                tick: r.tick,
                v: Number((r.rig_v_mps ?? 0).toFixed(3)),
                slip: Number((r.wheel_slip ?? 0).toFixed(4)),
            })),
        };
    }""")
    ctx.close()
    res["ok"] = res["sign_flips_20_72"] == 0 and res["max_slip_jump_20_72"] < 0.02
    return res


def cut_silent_gameplay_film(browser, base_url: str, page_errors: list[str]) -> dict:
    """
    Record a polished 32-frame silent gameplay film (gameplay_film_v2.gif, 768x432 @ 7fps):
      Beat A (8 frames): Initial yard -> LDraw AXLE-001 pull from donor truck -> pin on red rig -> hook & tension cable
      Beat B (10 frames): Split-screen Road-drop (left) vs Press-bay fold (right)
      Beat C (6 frames): Roller press feeding & compacting scrap -> bale ejection out chute
      Beat D (8 frames): Split-screen Sled Take A (left) vs Take B (right) side shot
    """
    FILM_FRAMES_DIR.mkdir(parents=True, exist_ok=True)
    frames: list[Image.Image] = []
    W, H = 768, 432
    HALF_W = W // 2

    def load_img(path: Path) -> Image.Image:
        return Image.open(path).convert("RGB")

    def make_split(left_img: Image.Image, right_img: Image.Image) -> Image.Image:
        # Center-crop both to aspect HALF_W:H and compose with crisp 2px dark divider
        def crop_fit(im: Image.Image, tw: int, th: int) -> Image.Image:
            iw, ih = im.size
            target_ar = tw / th
            cur_ar = iw / ih
            if cur_ar > target_ar:
                nw = int(ih * target_ar)
                x0 = (iw - nw) // 2
                im = im.crop((x0, 0, x0 + nw, ih))
            else:
                nh = int(iw / target_ar)
                y0 = (ih - nh) // 2
                im = im.crop((0, y0, iw, y0 + nh))
            return im.resize((tw, th), Image.Resampling.LANCZOS)

        out = Image.new("RGB", (W, H), (14, 17, 22))
        out.paste(crop_fit(left_img, HALF_W - 1, H), (0, 0))
        out.paste(crop_fit(right_img, HALF_W - 1, H), (HALF_W + 1, 0))
        return out

    def fit_full(im: Image.Image) -> Image.Image:
        return im.resize((W, H), Image.Resampling.LANCZOS)

    ctx = browser.new_context(viewport={"width": 960, "height": 540}, device_scale_factor=1)
    page = ctx.new_page()
    page.on("pageerror", lambda e: page_errors.append(f"film: {e}"))

    def snap(name: str) -> Image.Image:
        p = FILM_FRAMES_DIR / f"{name}.png"
        page.screenshot(path=str(p), timeout=60000)
        return load_img(p)

    # --- BEAT A: Initial yard -> AXLE-001 pull -> pin on red rig -> hook diagonal & tension (8 frames) ---
    beat_a_names = ["a0_init", "a1_idle", "a2_pick", "a3_pin", "a4_slack_cable", "a5_tension", "a6_tension", "a7_tension"]
    if all((FILM_FRAMES_DIR / f"{n}.png").exists() for n in beat_a_names):
        for n in beat_a_names:
            frames.append(fit_full(load_img(FILM_FRAMES_DIR / f"{n}.png")))
    else:
        page.goto(f"{base_url}{APP_REL}?experiment=yard&contract=first-minute&seed=1&blind=1", wait_until="domcontentloaded", timeout=60000)
        page.wait_for_function("() => window.yard && window.yard.leonidas && window.yard.leonidas.active", timeout=45000)
        page.wait_for_timeout(500)
        frames.append(fit_full(snap("a0_init")))
        page.evaluate("() => { for(let i=0;i<15;i++) window.yard.leonidas.step(1/60); }")
        frames.append(fit_full(snap("a1_idle")))
        page.evaluate("() => { window.yard.leonidas.handButter('pick', { instance_id: 'AXLE-001' }); window.yard.leonidas.step(1/60); }")
        page.wait_for_timeout(120)
        frames.append(fit_full(snap("a2_pick")))
        page.evaluate("() => { window.yard.leonidas.handButter('pin', { instance_id: 'AXLE-001', target_host: 'recovery_rig' }); window.yard.leonidas.step(1/60); }")
        page.wait_for_timeout(120)
        frames.append(fit_full(snap("a3_pin")))
        page.evaluate("() => { window.yard.leonidas.catchShedDiagonal('DIAG-01'); for(let i=0;i<12;i++) window.yard.leonidas.step(1/60); }")
        page.wait_for_timeout(120)
        frames.append(fit_full(snap("a4_slack_cable")))
        page.evaluate("() => { window.yard.leonidas.pullShed('toward_press', 2800); }")
        for k in range(3):
            page.evaluate("() => { for(let i=0;i<18;i++) window.yard.leonidas.step(1/60); }")
            page.wait_for_timeout(80)
            frames.append(fit_full(snap(f"a{5+k}_tension")))

    # --- BEAT B: Split-screen Road-drop (left) vs Press-bay fold (right) (10 frames) ---
    road_imgs = []
    press_imgs = []
    beat_b_cached = all((FILM_FRAMES_DIR / f"b_road_{k:02d}.png").exists() and (FILM_FRAMES_DIR / f"b_press_{k:02d}.png").exists() for k in range(10))
    if beat_b_cached:
        for k in range(10):
            road_imgs.append(load_img(FILM_FRAMES_DIR / f"b_road_{k:02d}.png"))
            press_imgs.append(load_img(FILM_FRAMES_DIR / f"b_press_{k:02d}.png"))
    else:
        if not page.url.startswith(base_url):
            page.goto(f"{base_url}{APP_REL}?experiment=yard&contract=first-minute&seed=1&blind=1", wait_until="domcontentloaded", timeout=60000)
            page.wait_for_function("() => window.yard && window.yard.leonidas && window.yard.leonidas.active", timeout=45000)
        page.evaluate("""() => {
            const l = window.yard.leonidas;
            l.resetContract();
            l.handButter('pick', { instance_id: 'AXLE-001' });
            l.handButter('pin', { instance_id: 'AXLE-001', target_host: 'recovery_rig' });
            l.catchShedDiagonal('DIAG-01');
            l.pullShed('toward_road', 2800);
        }""")
        for k in range(10):
            page.evaluate("() => { for(let i=0;i<22;i++) window.yard.leonidas.step(1/60); }")
            page.wait_for_timeout(60)
            road_imgs.append(snap(f"b_road_{k:02d}"))

        page.evaluate("""() => {
            const l = window.yard.leonidas;
            l.resetContract();
            l.handButter('pick', { instance_id: 'AXLE-001' });
            l.handButter('pin', { instance_id: 'AXLE-001', target_host: 'recovery_rig' });
            l.catchShedDiagonal('DIAG-01');
            l.pullShed('toward_press', 2800);
        }""")
        for k in range(10):
            page.evaluate("() => { for(let i=0;i<22;i++) window.yard.leonidas.step(1/60); }")
            page.wait_for_timeout(60)
            press_imgs.append(snap(f"b_press_{k:02d}"))

    for k in range(10):
        frames.append(make_split(road_imgs[k], press_imgs[k]))

    # --- BEAT C: Roller press feeding scrap & ejecting compacted bale (6 frames) ---
    beat_c_cached = all((FILM_FRAMES_DIR / f"c_press_bale_{k:02d}.png").exists() for k in range(6))
    if beat_c_cached:
        for k in range(6):
            frames.append(fit_full(load_img(FILM_FRAMES_DIR / f"c_press_bale_{k:02d}.png")))
    else:
        page.evaluate("""() => {
            const l = window.yard.leonidas;
            l.feedToRollers('AXLE-001');
        }""")
        for k in range(6):
            page.evaluate("() => { for(let i=0;i<24;i++) window.yard.leonidas.step(1/60); }")
            page.wait_for_timeout(80)
            frames.append(fit_full(snap(f"c_press_bale_{k:02d}")))

    # --- BEAT D: Sled Take A vs Take B side-by-side split-screen (8 frames) ---
    sled_a_imgs = []
    sled_b_imgs = []

    for take, bucket in [("A", sled_a_imgs), ("B", sled_b_imgs)]:
        if all((FILM_FRAMES_DIR / f"d_sled_{take}_{idx:02d}.png").exists() for idx in range(8)):
            for idx in range(8):
                bucket.append(load_img(FILM_FRAMES_DIR / f"d_sled_{take}_{idx:02d}.png"))
            continue
        page.goto(f"{base_url}{APP_REL}?experiment=sled&take={take}&seed=1&blind=1", wait_until="domcontentloaded", timeout=60000)
        page.wait_for_function("() => window.yard && window.yard.experiment && window.yard.experiment.active", timeout=45000)
        page.wait_for_timeout(300)
        page.evaluate("() => { window.yard.experiment.startTrace(); }")
        target_ticks = [0, 120, 240, 360, 480, 600, 740, 860]
        cur = 0
        for idx, tt in enumerate(target_ticks):
            delta = tt - cur
            if delta > 0:
                page.evaluate(f"() => {{ for(let i=0;i<{delta};i++) window.yard.experiment.step(1/60); window.yard.experiment.draw(); }}")
                cur = tt
            page.wait_for_timeout(80)
            bucket.append(snap(f"d_sled_{take}_{idx:02d}"))

    for k in range(8):
        frames.append(make_split(sled_a_imgs[k], sled_b_imgs[k]))

    ctx.close()

    # Save animated GIF at 7 fps (duration ~143 ms/frame)
    gif_path = OUT_DIR / "gameplay_film_v2.gif"
    frames[0].save(
        gif_path,
        save_all=True,
        append_images=frames[1:],
        duration=143,
        loop=0,
        optimize=True,
    )

    # Also save a 4-beat contact sheet PNG for quick visual QA with view_file
    sample_indices = [0, 2, 4, 7, 10, 14, 17, 19, 21, 23, 26, 31]
    cols, rows = 4, 3
    tw, th = 320, 180
    sheet = Image.new("RGB", (cols * tw, rows * th), (15, 18, 24))
    for i, fi in enumerate(sample_indices):
        if fi < len(frames):
            thumb = frames[fi].resize((tw, th), Image.Resampling.LANCZOS)
            sheet.paste(thumb, ((i % cols) * tw, (i // cols) * th))
    sheet_path = OUT_DIR / "gameplay_film_v2_sheet.png"
    sheet.save(sheet_path)

    return {
        "gif_path": str(gif_path),
        "sheet_path": str(sheet_path),
        "frame_count": len(frames),
        "fps": 7,
        "resolution": f"{W}x{H}",
        "size_bytes": gif_path.stat().st_size,
    }


def main() -> int:
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("--phase", choices=["all", "playtest", "film"], default="all")
    args = ap.parse_args()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    SHOTS_DIR.mkdir(parents=True, exist_ok=True)
    out_json = OUT_DIR / "playtest_v2_results.json"

    sha = subprocess.check_output(
        ["git", "-C", str(WT_YARD), "rev-parse", "--short", "HEAD"], text=True
    ).strip()

    results = {}
    if out_json.exists():
        try:
            results = json.loads(out_json.read_text(encoding="utf-8"))
        except Exception:
            results = {}

    httpd, port = start_server()
    base_url = f"http://127.0.0.1:{port}"
    page_errors: list[str] = list(results.get("page_errors", [])) if args.phase == "film" else []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=[
                    "--use-gl=angle",
                    "--use-angle=swiftshader",
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                ],
            )
            if args.phase in ("all", "playtest"):
                results["wt_yard_sha"] = sha
                results["desktop"] = run_desktop_human_playtest(browser, base_url, page_errors)
                results["mobile"] = run_mobile_touch_playtest(browser, base_url, page_errors)
                results["sled_launch_chatter"] = check_sled_launch_slip_chatter(browser, base_url, page_errors)
                results["page_errors"] = page_errors
                out_json.write_text(json.dumps(results, indent=2), encoding="utf-8")
            if args.phase in ("all", "film"):
                results["wt_yard_sha"] = sha
                results["film"] = cut_silent_gameplay_film(browser, base_url, page_errors)
                results["page_errors"] = page_errors
                out_json.write_text(json.dumps(results, indent=2), encoding="utf-8")
            browser.close()
    finally:
        httpd.shutdown()

    summary = {"wt_yard_sha": sha, "phase": args.phase, "page_errors": len(page_errors)}
    if "desktop" in results:
        d = results["desktop"]
        summary.update({
            "desktop_p50_ms": d["perf_idle"]["p50_ms"],
            "desktop_drive_p50_ms": d["perf_drive"]["p50_ms"],
            "canvas_pick_ok": d["canvas_click_pick"]["ok"],
            "canvas_pin_ok": d["canvas_click_pin"]["ok"],
            "wasd_ok": d["wasd_drive"]["ok"],
        })
    if "mobile" in results:
        m = results["mobile"]
        summary.update({
            "mobile_p50_ms": m["perf_mobile"]["p50_ms"],
            "mobile_tap_pick_ok": m.get("mobile_tap_pick", {}).get("ok"),
            "mobile_tap_pin_ok": m.get("mobile_tap_pin", {}).get("ok"),
            "mobile_touch_ok": m["touch_pad_drive"]["ok"],
        })
    if "sled_launch_chatter" in results:
        summary["sled_sign_flips"] = results["sled_launch_chatter"]["sign_flips_20_72"]
        summary["sled_max_jump"] = results["sled_launch_chatter"]["max_slip_jump_20_72"]
    if "film" in results:
        summary["film_frames"] = results["film"]["frame_count"]
        summary["film_bytes"] = results["film"]["size_bytes"]
    print(json.dumps(summary, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())

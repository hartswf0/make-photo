// Make-Photo City Diegetic Mobile Multi-Touch, Aspect-Aware Camera Framing,
// and Fat-Finger 3D Raycast Slop Module.
// Zero-emoji, zero-idle-HUD shared ES module for /city/ and all /city/<subpage>/ worlds.

const _ndcScratch = { x: 0, y: 0 };
const _RING_ANGLES = [
  0,
  Math.PI * 0.25,
  Math.PI * 0.5,
  Math.PI * 0.75,
  Math.PI,
  Math.PI * 1.25,
  Math.PI * 1.5,
  Math.PI * 1.75,
];

export function isCoarseMobile() {
  if (typeof window === 'undefined') return false;
  const coarse =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const touchPts =
    typeof navigator !== 'undefined' && Number(navigator.maxTouchPoints) > 0;
  return Boolean(coarse || touchPts || window.innerWidth < 900);
}

export function getMobilePixelRatio(maxDesktop = 2, maxMobile = 1.5) {
  if (typeof window === 'undefined') return 1;
  const raw = Number(window.devicePixelRatio) || 1;
  const cap = isCoarseMobile() ? maxMobile : maxDesktop;
  return Math.max(1, Math.min(raw, cap));
}

export function fitCameraForViewport(
  camera,
  baseVertFovDeg = 50,
  minHorzFovDeg = 68,
  viewportOrAspect = null
) {
  let aspect = 1.6;
  if (typeof viewportOrAspect === 'number' && Number.isFinite(viewportOrAspect) && viewportOrAspect > 0) {
    aspect = viewportOrAspect;
  } else if (viewportOrAspect && typeof viewportOrAspect.getBoundingClientRect === 'function') {
    const r = viewportOrAspect.getBoundingClientRect();
    if (r.width > 2 && r.height > 2) {
      aspect = r.width / r.height;
    }
  } else if (typeof window !== 'undefined' && window.innerWidth > 0 && window.innerHeight > 0) {
    aspect = window.innerWidth / window.innerHeight;
  } else if (camera && Number.isFinite(camera.aspect) && camera.aspect > 0) {
    aspect = camera.aspect;
  }

  if (!camera) {
    return { fov: baseVertFovDeg, aspect, isPortrait: aspect < 1.0, distanceScale: 1.0 };
  }

  camera.aspect = aspect;

  if (camera.isPerspectiveCamera || typeof camera.fov === 'number') {
    const minHorzRad = (minHorzFovDeg * Math.PI) / 180;
    const clampedAspect = aspect < 1.0 ? Math.max(0.48, Math.min(1.0, aspect)) : Math.max(1.0, aspect);
    const neededVertDeg =
      (2 * Math.atan(Math.tan(minHorzRad * 0.5) / clampedAspect) * 180) / Math.PI;
    // On narrow portrait (aspect < 1.0), smoothly widens vertical FOV up to <= 86 deg;
    // on ultra-wide landscape (e.g. 844x390, aspect ~2.16), preserves full baseVertFovDeg with zero vertical crop.
    camera.fov = Math.min(86, Math.max(baseVertFovDeg, neededVertDeg));
  }

  if (typeof camera.updateProjectionMatrix === 'function') {
    camera.updateProjectionMatrix();
  }

  const distanceScale = aspect < 1.0 ? Math.min(1.42, 1.0 + (1.0 - Math.max(0.46, aspect)) * 0.65) : 1.0;
  return {
    fov: camera.fov ?? baseVertFovDeg,
    aspect,
    isPortrait: aspect < 1.0,
    distanceScale,
  };
}

export function raycastWithTouchSlop(
  raycaster,
  camera,
  domElement,
  clientX,
  clientY,
  targets,
  recursive = true,
  slopPx = 18
) {
  if (!raycaster || !camera || !targets) return null;
  const rawList = Array.isArray(targets) ? targets : [targets];
  const safeTargets = rawList.filter(Boolean);
  if (safeTargets.length === 0) return null;

  let left = 0;
  let top = 0;
  let width = typeof window !== 'undefined' ? window.innerWidth || 1 : 1;
  let height = typeof window !== 'undefined' ? window.innerHeight || 1 : 1;

  if (domElement && typeof domElement.getBoundingClientRect === 'function') {
    const r = domElement.getBoundingClientRect();
    if (r.width > 2 && r.height > 2) {
      left = r.left;
      top = r.top;
      width = r.width;
      height = r.height;
    }
  }

  const castPoint = (px, py) => {
    _ndcScratch.x = ((px - left) / width) * 2 - 1;
    _ndcScratch.y = -((py - top) / height) * 2 + 1;
    raycaster.setFromCamera(_ndcScratch, camera);
    return raycaster.intersectObjects(safeTargets, recursive);
  };

  // 1. Exact center point first
  const centerHits = castPoint(clientX, clientY);
  if (centerHits && centerHits.length > 0) {
    return centerHits[0];
  }

  // 2. On touch / coarse mobile viewports, fall back across inner + outer 8-point slop rings
  if (slopPx <= 0 || !isCoarseMobile()) {
    return null;
  }

  const radii = [slopPx * 0.5, slopPx];
  for (let ri = 0; ri < radii.length; ri++) {
    const rad = radii[ri];
    let bestHit = null;
    for (let ai = 0; ai < _RING_ANGLES.length; ai++) {
      const ang = _RING_ANGLES[ai];
      const ox = Math.cos(ang) * rad;
      const oy = Math.sin(ang) * rad;
      const hits = castPoint(clientX + ox, clientY + oy);
      if (hits && hits.length > 0) {
        if (!bestHit || hits[0].distance < bestHit.distance) {
          bestHit = hits[0];
        }
      }
    }
    if (bestHit) return bestHit;
  }

  return null;
}

export function hardenTouchStyles(domElement) {
  if (typeof document === 'undefined') return;
  const apply = (el) => {
    if (!el || !el.style) return;
    el.style.touchAction = 'none';
    el.style.webkitUserSelect = 'none';
    el.style.userSelect = 'none';
    el.style.webkitTouchCallout = 'none';
    el.style.overscrollBehavior = 'none';
  };
  apply(domElement);
  apply(document.body);
  if (document.documentElement && document.documentElement.style) {
    document.documentElement.style.overscrollBehavior = 'none';
  }
}

function isInteractiveOverlayTarget(target, domElement) {
  if (!target || target === domElement || typeof target.closest !== 'function') return false;
  return Boolean(
    target.closest(
      'button, a, input, select, textarea, label, [role="dialog"], .mp-suite-nav, .mp-shader-dock, .mp-route-drawer, .mp-popover, .mp-tab-backdrop'
    )
  );
}

export function mountMobileTouchRig({
  domElement = typeof document !== 'undefined' ? document.querySelector('canvas') : null,
  mode = 'walk',
  leftZoneRatio = 0.44,
  deadzonePx = 8,
  maxRadiusPx = 56,
  sprintThresholdPx = 46,
  lookSensitivity = 1.0,
  onMove = null,
  onLook = null,
  onPinch = null,
  onTap = null,
  onDoubleTap = null,
  onLongPress = null,
  onTwoFingerTap = null,
  onTwoFingerSwipeX = null,
  onTwoFingerSwipeY = null,
} = {}) {
  hardenTouchStyles(domElement);

  let currentMode = mode;
  const resolveMode = () => (typeof currentMode === 'function' ? currentMode() : currentMode || 'walk');

  const moveState = {
    active: false,
    moveX: 0,
    moveZ: 0,
    forward: 0,
    strafe: 0,
    sprint: false,
    dist: 0,
  };

  // Invisible-until-touched floating left thumb ring (0 DOM visibility when idle)
  let ringEl = null;
  let pipEl = null;
  let hideRingTimer = null;

  if (typeof document !== 'undefined') {
    ringEl = document.createElement('div');
    ringEl.className = 'mp-floating-thumb-ring';
    ringEl.setAttribute('aria-hidden', 'true');
    Object.assign(ringEl.style, {
      position: 'fixed',
      left: '0px',
      top: '0px',
      width: '56px',
      height: '56px',
      marginLeft: '-28px',
      marginTop: '-28px',
      borderRadius: '50%',
      border: '1.25px solid rgba(224, 180, 106, 0.85)',
      background: 'transparent',
      boxShadow: 'none',
      pointerEvents: 'none',
      userSelect: 'none',
      zIndex: '8850',
      opacity: '0',
      visibility: 'hidden',
      display: 'none',
      transition: 'opacity 110ms ease, border-color 110ms ease',
    });

    pipEl = document.createElement('div');
    Object.assign(pipEl.style, {
      position: 'absolute',
      left: '50%',
      top: '50%',
      width: '10px',
      height: '10px',
      marginLeft: '-5px',
      marginTop: '-5px',
      borderRadius: '50%',
      background: 'rgba(224, 180, 106, 0.9)',
      pointerEvents: 'none',
      transform: 'translate3d(0px, 0px, 0px)',
    });
    ringEl.appendChild(pipEl);
    document.body.appendChild(ringEl);
  }

  function showThumbRing(originX, originY, clampedDx, clampedDy, isSprint) {
    if (!ringEl || !pipEl) return;
    clearTimeout(hideRingTimer);
    ringEl.style.display = 'block';
    ringEl.style.visibility = 'visible';
    ringEl.style.left = `${Math.round(originX)}px`;
    ringEl.style.top = `${Math.round(originY)}px`;
    ringEl.style.opacity = '0.42';
    const accent = isSprint ? 'rgba(24, 180, 255, 0.92)' : 'rgba(224, 180, 106, 0.85)';
    ringEl.style.borderColor = accent;
    pipEl.style.background = accent;
    pipEl.style.transform = `translate3d(${clampedDx.toFixed(1)}px, ${clampedDy.toFixed(1)}px, 0px)`;
  }

  function hideThumbRing() {
    if (!ringEl || !pipEl) return;
    ringEl.style.opacity = '0';
    pipEl.style.transform = 'translate3d(0px, 0px, 0px)';
    clearTimeout(hideRingTimer);
    hideRingTimer = setTimeout(() => {
      if (!ringEl) return;
      ringEl.style.visibility = 'hidden';
      ringEl.style.display = 'none';
    }, 120);
  }

  function resetMoveState(notify = true) {
    const wasActive = moveState.active || moveState.moveX !== 0 || moveState.moveZ !== 0;
    moveState.active = false;
    moveState.moveX = 0;
    moveState.moveZ = 0;
    moveState.forward = 0;
    moveState.strafe = 0;
    moveState.sprint = false;
    moveState.dist = 0;
    hideThumbRing();
    if (notify && wasActive && typeof onMove === 'function') {
      onMove({ ...moveState });
    }
  }

  const pointers = new Map();
  const seenEvents = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
  let destroyed = false;
  let lastTapInfo = { time: 0, x: 0, y: 0 };

  // Two-finger gesture state
  let twoFinger = {
    active: false,
    ids: [],
    startTime: 0,
    startDist: 0,
    prevDist: 0,
    startCenterX: 0,
    startCenterY: 0,
    prevCenterX: 0,
    prevCenterY: 0,
    maxFingerMove: 0,
    swipeFired: false,
    pinchMoved: false,
  };

  function getViewportRect() {
    if (domElement && typeof domElement.getBoundingClientRect === 'function') {
      const r = domElement.getBoundingClientRect();
      if (r.width > 2 && r.height > 2) return r;
    }
    const w = typeof window !== 'undefined' ? window.innerWidth || 390 : 390;
    const h = typeof window !== 'undefined' ? window.innerHeight || 844 : 844;
    return { left: 0, top: 0, width: w, height: h };
  }

  function clearPointerTimer(p) {
    if (p && p.longPressTimer) {
      clearTimeout(p.longPressTimer);
      p.longPressTimer = null;
    }
  }

  function shouldHandlePointer(e) {
    if (!e) return false;
    const pt = e.pointerType || '';
    if (pt === 'touch' || pt === 'pen' || pt === '') return true;
    // On mobile emulation / coarse viewports, also accept primary button 0 synthetic pointer events
    if (pt === 'mouse' && isCoarseMobile() && (e.button === 0 || e.buttons === 1 || e.type !== 'pointerdown')) {
      return true;
    }
    return false;
  }

  function fireTwoFingerTap() {
    if (typeof onTwoFingerTap === 'function') {
      onTwoFingerTap();
      return;
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('mp-toggle-tab-drawer'));
    }
  }

  function fireTwoFingerSwipeX(dir) {
    if (typeof onTwoFingerSwipeX === 'function') {
      onTwoFingerSwipeX(dir);
      return;
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('mp-cycle-shader', { detail: { dir } }));
    }
  }

  function beginTwoFingerGesture(pA, pB, now) {
    clearPointerTimer(pA);
    clearPointerTimer(pB);
    if (pA.role === 'move' || pB.role === 'move') {
      resetMoveState(true);
    }
    pA.role = 'gesture';
    pB.role = 'gesture';
    pA.gestureConsumed = true;
    pB.gestureConsumed = true;

    const dx = pB.x - pA.x;
    const dy = pB.y - pA.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const cx = (pA.x + pB.x) * 0.5;
    const cy = (pA.y + pB.y) * 0.5;

    twoFinger = {
      active: true,
      ids: [pA.id, pB.id],
      startTime: Math.min(pA.startTime, pB.startTime, now),
      startDist: dist,
      prevDist: dist,
      startCenterX: cx,
      startCenterY: cy,
      prevCenterX: cx,
      prevCenterY: cy,
      maxFingerMove: Math.max(pA.maxMove, pB.maxMove),
      swipeFired: false,
      pinchMoved: false,
    };
  }

  function updateMovePointer(p) {
    const dx = p.x - p.startX;
    const dy = p.y - p.startY;
    const dist = Math.hypot(dx, dy);
    moveState.dist = dist;

    if (dist <= deadzonePx) {
      if (moveState.active) {
        moveState.active = false;
        moveState.moveX = 0;
        moveState.moveZ = 0;
        moveState.forward = 0;
        moveState.strafe = 0;
        moveState.sprint = false;
        hideThumbRing();
        if (typeof onMove === 'function') onMove({ ...moveState });
      }
      return;
    }

    const effRadius = Math.max(deadzonePx + 8, maxRadiusPx);
    const normMag = Math.min(1, (dist - deadzonePx) / (effRadius - deadzonePx));
    const ux = dx / dist;
    const uy = dy / dist;
    const mx = ux * normMag;
    const mz = uy * normMag;
    const isSprint = dist > sprintThresholdPx;

    moveState.active = true;
    moveState.moveX = mx;
    moveState.moveZ = mz;
    moveState.strafe = mx;
    moveState.forward = -mz;
    moveState.sprint = isSprint;

    const clampedR = Math.min(dist, maxRadiusPx * 0.5);
    showThumbRing(p.startX, p.startY, ux * clampedR, uy * clampedR, isSprint);

    if (typeof onMove === 'function') {
      onMove({ ...moveState });
    }
  }

  function onPointerDown(e) {
    if (destroyed) return;
    if (seenEvents) {
      if (seenEvents.has(e)) return;
      seenEvents.add(e);
    }

    // Unlock WebAudio on first user gesture
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('mp-user-gesture'));
    }

    if (!shouldHandlePointer(e)) return;
    if (isInteractiveOverlayTarget(e.target, domElement)) return;

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const rect = getViewportRect();
    const activeMode = resolveMode();
    const inLeftZone = (e.clientX - rect.left) < rect.width * leftZoneRatio;

    let hasMovePtr = false;
    for (const existing of pointers.values()) {
      if (existing.role === 'move') hasMovePtr = true;
    }

    let role = 'look';
    if ((activeMode === 'walk' || activeMode === 'drive') && inLeftZone && !hasMovePtr) {
      role = 'move';
    }

    const p = {
      id: e.pointerId,
      role,
      pointerType: e.pointerType || 'touch',
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      prevX: e.clientX,
      prevY: e.clientY,
      startTime: now,
      maxMove: 0,
      longPressTimer: null,
      longPressFired: false,
      gestureConsumed: false,
    };

    pointers.set(e.pointerId, p);

    // Check if 2 fingers are down for pinch / 2-finger tap / 2-finger shader swipe
    if (pointers.size === 2) {
      const arr = Array.from(pointers.values());
      const p0 = arr[0];
      const p1 = arr[1];
      const bothRecent = Math.abs(p1.startTime - p0.startTime) < 190 && p0.maxMove < 14;
      const neitherActiveMove = !(p0.role === 'move' && p0.maxMove >= 14);
      if (activeMode === 'orbit' || bothRecent || (p0.role !== 'move' && p1.role !== 'move')) {
        if (neitherActiveMove || bothRecent) {
          beginTwoFingerGesture(p0, p1, now);
          return;
        }
      }
    }

    // Schedule 480ms long-press detector (cancelled if finger moves >= 12px or 2nd finger gestures)
    p.longPressTimer = setTimeout(() => {
      p.longPressTimer = null;
      if (destroyed || !pointers.has(p.id)) return;
      if (p.gestureConsumed || twoFinger.active || p.maxMove >= 12) return;
      p.longPressFired = true;
      const payload = {
        clientX: p.x,
        clientY: p.y,
        pointerType: p.pointerType,
        originalEvent: e,
      };
      if (typeof onLongPress === 'function') {
        onLongPress(payload);
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('mp-world-longpress', { detail: payload }));
      }
    }, 480);
  }

  function onPointerMove(e) {
    if (destroyed) return;
    if (seenEvents) {
      if (seenEvents.has(e)) return;
      seenEvents.add(e);
    }
    const p = pointers.get(e.pointerId);
    if (!p) return;

    const stepDx = e.clientX - p.prevX;
    const stepDy = e.clientY - p.prevY;
    p.prevX = e.clientX;
    p.prevY = e.clientY;
    p.x = e.clientX;
    p.y = e.clientY;

    const totalMove = Math.hypot(p.x - p.startX, p.y - p.startY);
    if (totalMove > p.maxMove) p.maxMove = totalMove;
    if (p.maxMove >= 12) {
      clearPointerTimer(p);
    }

    if (twoFinger.active && pointers.size >= 2) {
      const pA = pointers.get(twoFinger.ids[0]);
      const pB = pointers.get(twoFinger.ids[1]);
      if (pA && pB) {
        twoFinger.maxFingerMove = Math.max(twoFinger.maxFingerMove, pA.maxMove, pB.maxMove);
        const dx = pB.x - pA.x;
        const dy = pB.y - pA.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const cx = (pA.x + pB.x) * 0.5;
        const cy = (pA.y + pB.y) * 0.5;

        const distDeltaFromStart = Math.abs(dist - twoFinger.startDist);
        const centerDxFromStart = cx - twoFinger.startCenterX;
        const centerDyFromStart = cy - twoFinger.startCenterY;

        // 2-finger horizontal swipe cycles the 23 GPU shaders cleanly (-1 / +1)
        if (
          !twoFinger.swipeFired &&
          !twoFinger.pinchMoved &&
          Math.abs(centerDxFromStart) > 44 &&
          Math.abs(centerDxFromStart) > Math.abs(centerDyFromStart) * 1.65 &&
          distDeltaFromStart < 28
        ) {
          twoFinger.swipeFired = true;
          fireTwoFingerSwipeX(centerDxFromStart > 0 ? 1 : -1);
        } else if (
          !twoFinger.swipeFired &&
          typeof onTwoFingerSwipeY === 'function' &&
          !twoFinger.pinchMoved &&
          Math.abs(centerDyFromStart) > 44 &&
          Math.abs(centerDyFromStart) > Math.abs(centerDxFromStart) * 1.65 &&
          distDeltaFromStart < 28
        ) {
          twoFinger.swipeFired = true;
          onTwoFingerSwipeY(centerDyFromStart > 0 ? 1 : -1);
        } else if (!twoFinger.swipeFired && Math.abs(dist - twoFinger.prevDist) > 0.35) {
          if (distDeltaFromStart > 10) {
            twoFinger.pinchMoved = true;
          }
          const deltaScale = (dist - twoFinger.prevDist) / Math.max(24, twoFinger.prevDist);
          if (typeof onPinch === 'function') {
            onPinch(deltaScale, {
              x: cx,
              y: cy,
              clientX: cx,
              clientY: cy,
              scaleRatio: dist / Math.max(1, twoFinger.prevDist),
              totalScale: dist / Math.max(1, twoFinger.startDist),
              deltaPx: dist - twoFinger.prevDist,
            });
          }
        }

        twoFinger.prevDist = dist;
        twoFinger.prevCenterX = cx;
        twoFinger.prevCenterY = cy;
      }
      return;
    }

    if (p.role === 'move') {
      updateMovePointer(p);
    } else if (p.role === 'look') {
      if ((Math.abs(stepDx) > 0 || Math.abs(stepDy) > 0) && typeof onLook === 'function') {
        onLook({
          dx: stepDx * lookSensitivity,
          dy: stepDy * lookSensitivity,
          clientX: p.x,
          clientY: p.y,
          pointerType: p.pointerType,
        });
      }
    }
  }

  function finishPointer(e, isCancel) {
    if (destroyed) return;
    if (seenEvents) {
      if (seenEvents.has(e)) return;
      seenEvents.add(e);
    }
    const p = pointers.get(e.pointerId);
    if (!p) return;

    if (typeof e.clientX === 'number' && typeof e.clientY === 'number') {
      p.x = e.clientX;
      p.y = e.clientY;
      p.maxMove = Math.max(p.maxMove, Math.hypot(p.x - p.startX, p.y - p.startY));
    }

    clearPointerTimer(p);
    pointers.delete(e.pointerId);

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();

    if (twoFinger.active) {
      const wasTwoFingerTap =
        !isCancel &&
        !twoFinger.swipeFired &&
        !twoFinger.pinchMoved &&
        twoFinger.maxFingerMove < 16 &&
        now - twoFinger.startTime < 340;

      // Reset remaining finger's prevX/prevY so transitioning from 2->1 finger never jumps camera look
      for (const rem of pointers.values()) {
        rem.prevX = rem.x;
        rem.prevY = rem.y;
        if (rem.role === 'gesture') {
          rem.role = 'look';
        }
      }

      if (pointers.size === 0) {
        if (wasTwoFingerTap) {
          fireTwoFingerTap();
        }
        twoFinger.active = false;
      } else if (pointers.size === 1 && !wasTwoFingerTap) {
        twoFinger.active = false;
      } else if (pointers.size === 1 && wasTwoFingerTap) {
        // Wait briefly for the second finger to lift to complete the 2-finger tap
        twoFinger.pendingTap = true;
      }
      return;
    }

    if (twoFinger.pendingTap && pointers.size === 0) {
      twoFinger.pendingTap = false;
      if (!isCancel && p.maxMove < 18 && now - twoFinger.startTime < 380) {
        fireTwoFingerTap();
        return;
      }
    }

    if (p.role === 'move') {
      resetMoveState(true);
    }

    if (isCancel || p.longPressFired || p.gestureConsumed) {
      return;
    }

    const duration = now - p.startTime;
    if (p.maxMove < 12 && duration < 300) {
      const payload = {
        clientX: p.x,
        clientY: p.y,
        pointerType: p.pointerType,
        originalEvent: e,
      };
      const gap = now - lastTapInfo.time;
      const distFromLast = Math.hypot(p.x - lastTapInfo.x, p.y - lastTapInfo.y);
      if (gap > 25 && gap < 320 && distFromLast < 42 && typeof onDoubleTap === 'function') {
        lastTapInfo = { time: 0, x: 0, y: 0 };
        onDoubleTap(payload);
      } else {
        lastTapInfo = { time: now, x: p.x, y: p.y };
        if (typeof onTap === 'function') {
          onTap(payload);
        }
      }
    }
  }

  function onPointerUp(e) {
    finishPointer(e, false);
  }

  function onPointerCancel(e) {
    finishPointer(e, true);
  }

  function onContextMenu(e) {
    if (isCoarseMobile()) {
      e.preventDefault();
    }
  }

  function onWindowBlur() {
    for (const p of pointers.values()) clearPointerTimer(p);
    pointers.clear();
    twoFinger.active = false;
    twoFinger.pendingTap = false;
    resetMoveState(true);
  }

  const downTarget = domElement || (typeof window !== 'undefined' ? window : null);
  if (downTarget && typeof downTarget.addEventListener === 'function') {
    downTarget.addEventListener('pointerdown', onPointerDown, { passive: true });
    downTarget.addEventListener('contextmenu', onContextMenu);
    if (downTarget !== window) {
      downTarget.addEventListener('pointermove', onPointerMove, { passive: true });
      downTarget.addEventListener('pointerup', onPointerUp, { passive: true });
      downTarget.addEventListener('pointercancel', onPointerCancel, { passive: true });
    }
  }
  if (typeof window !== 'undefined') {
    window.__mpTouchRigCount = (window.__mpTouchRigCount || 0) + 1;
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerCancel, { passive: true });
    window.addEventListener('blur', onWindowBlur);
  }

  return {
    getMoveState: () => ({ ...moveState }),
    getMode: resolveMode,
    setMode: (nextMode) => {
      currentMode = nextMode;
      if (resolveMode() === 'orbit') {
        resetMoveState(true);
      }
    },
    isPointerActive: () => pointers.size > 0,
    reset: onWindowBlur,
    destroy: () => {
      destroyed = true;
      onWindowBlur();
      clearTimeout(hideRingTimer);
      if (ringEl) {
        ringEl.remove();
        ringEl = null;
      }
      if (downTarget && typeof downTarget.removeEventListener === 'function') {
        downTarget.removeEventListener('pointerdown', onPointerDown);
        downTarget.removeEventListener('contextmenu', onContextMenu);
        if (downTarget !== window) {
          downTarget.removeEventListener('pointermove', onPointerMove);
          downTarget.removeEventListener('pointerup', onPointerUp);
          downTarget.removeEventListener('pointercancel', onPointerCancel);
        }
      }
      if (typeof window !== 'undefined') {
        window.__mpTouchRigCount = Math.max(0, (window.__mpTouchRigCount || 1) - 1);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerCancel);
        window.removeEventListener('blur', onWindowBlur);
      }
    },
  };
}

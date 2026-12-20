/**
 * gamepad.mjs — Standard Xbox / PlayStation Gamepad controller support
 * via navigator.getGamepads().
 */

export function applyDeadzone(v, dz = 0.16) {
  if (!Number.isFinite(v) || Math.abs(v) < dz) return 0;
  return ((Math.abs(v) - dz) / (1 - dz)) * Math.sign(v);
}

export function createGamepadController({ camState, s, weapCtrl, el, showToast }) {
  let connected = false;
  const prevBtn = new Set();
  const isPressed = (gp, idx) => !!gp.buttons?.[idx]?.pressed || (gp.buttons?.[idx]?.value || 0) > 0.5;
  const edge = (gp, idx) => {
    const down = isPressed(gp, idx);
    const was = prevBtn.has(idx);
    if (down) prevBtn.add(idx); else prevBtn.delete(idx);
    return down && !was;
  };

  function poll(rawDt, gpOverride = null) {
    const pads = gpOverride ? [gpOverride] : globalThis.navigator?.getGamepads?.();
    const gp = pads ? [...pads].find(p => p && p.connected !== false) : null;
    if (!gp) {
      if (connected) {
        connected = false;
        prevBtn.clear();
        camState.padMove = null;
        camState.padFire = false;
        camState.padAlt = false;
        showToast?.("Gamepad disconnected");
      }
      return;
    }
    if (!connected) {
      connected = true;
      showToast?.(`Gamepad connected: ${(gp.id || "Controller").slice(0, 32)}`);
    }

    if (edge(gp, 9)) { // Start -> Pause Menu
      el("btnMenu")?.click();
      return;
    }
    if (camState.paused) return;

    // Left stick: movement
    const lx = applyDeadzone(gp.axes?.[0] || 0, 0.16);
    const ly = applyDeadzone(gp.axes?.[1] || 0, 0.16);
    camState.padMove = (lx || ly) ? { forward: -ly, right: lx } : null;
    camState.padJump = isPressed(gp, 0);
    camState.padCrouch = isPressed(gp, 1);

    // Right stick: look (yaw/pitch)
    const rx = applyDeadzone(gp.axes?.[2] || 0, 0.14);
    const ry = applyDeadzone(gp.axes?.[3] || 0, 0.14);
    if (rx || ry) {
      const sens = (camState.sensitivity || 1.0) * 2.4 * rawDt;
      const ySign = camState.invertY ? -1 : 1;
      camState.yaw -= rx * sens;
      camState.pitch = Math.max(-1.48, Math.min(1.48, camState.pitch - ry * sens * ySign));
    }

    // Triggers: RT (7) Fire, LT (6) Aim / Secondary
    const rt = isPressed(gp, 7);
    const lt = isPressed(gp, 6);
    const rtEdge = edge(gp, 7);
    const ltEdge = edge(gp, 6);
    camState.padFire = rt;
    camState.padAlt = lt;

    if (!s.zombies) {
      if (rtEdge) {
        if (s.onboard) weapCtrl?.fireTool?.(18, false);
        else weapCtrl?.fireTool?.();
      }
      if (ltEdge) {
        if (s.onboard) weapCtrl?.fireTool?.(28, false);
        else {
          const t = weapCtrl?.getActiveWeapon?.()?.tool;
          if (t === 4 || t === 5 || t === 10 || t === 11 || t === 12 || t === 13) weapCtrl?.fireTool?.(null, true);
          else weapCtrl?.fireTool?.(4, true);
        }
      }
    }

    // LB (4) / RB (5): weapon cycle in Sandbox, or swap in Zombies
    if (edge(gp, 4) && !s.zombies) {
      const idx = Math.max(0, (weapCtrl?.getActiveIdx?.() ?? 0) - 1);
      weapCtrl?.selectWeapon?.(idx);
    }
    if (edge(gp, 5) && !s.zombies) {
      const idx = (weapCtrl?.getActiveIdx?.() ?? 0) + 1;
      weapCtrl?.selectWeapon?.(idx);
    }
    if (edge(gp, 2)) { // X -> E (Use / Detonate)
      if (!s.zombies && !camState.fly) weapCtrl?.fireTool?.(4, true);
      camState.padUse = true;
    } else {
      camState.padUse = isPressed(gp, 2);
    }
    camState.padReload = isPressed(gp, 3); // Y -> Reload / Swap

    // D-Pad shortcuts
    if (edge(gp, 12)) el("btnFlashlight")?.click();
    if (edge(gp, 13)) weapCtrl?.cycleVariant?.();
    if (edge(gp, 14)) el("btnNight")?.click();
    if (edge(gp, 15)) el("btnMode")?.click();
  }

  return { poll };
}

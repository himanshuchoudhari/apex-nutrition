/*
 * Hangs the chosen charm (nimbu mirchi by default) from the top of every page.
 *
 * The canvas lives in a closed shadow root so page CSS can't touch it, and it
 * ignores the mouse (pointer-events: none) except while the cursor is right
 * over the charm — then it can be grabbed and flung.
 */
(() => {
  'use strict';

  if (window.top !== window || globalThis.__nimbuMirchiLoaded) return;
  globalThis.__nimbuMirchiLoaded = true;

  const Charm = globalThis.HangingCharm;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let settings = Object.assign({}, Charm.DEFAULTS);
  let host = null;
  let canvas = null;
  let charm = null;
  let hovering = false;
  let keepAlive = 0;

  const shouldShow = () =>
    settings.enabled && !(settings.disabledHosts || []).includes(location.hostname);

  function setHover(on) {
    if (on === hovering || !canvas) return;
    hovering = on;
    canvas.style.pointerEvents = on ? 'auto' : 'none';
    canvas.style.cursor = on ? 'grab' : '';
  }

  /* ---------- event handlers ---------- */

  function onPointerMove(e) {
    charm.pointerMove(e.clientX, e.clientY);
    if (!charm.isGrabbing()) setHover(charm.hitTest(e.clientX, e.clientY) >= 0);
  }

  function onPointerDown(e) {
    if (!charm.grab(e.clientX, e.clientY)) return;
    e.preventDefault();
    e.stopPropagation();
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
  }

  function onPointerUp() {
    if (!charm || !charm.isGrabbing()) return;
    charm.release();
    canvas.style.cursor = hovering ? 'grab' : '';
  }

  function onWheel(e) {
    charm.scrollImpulse(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY);
  }

  function onResize() {
    charm.setViewport(window.innerWidth, window.innerHeight);
  }

  function onMotionPref() {
    charm.setOptions({ reducedMotion: reducedMotion.matches });
  }

  /* ---------- mount / unmount ---------- */

  function mount() {
    if (charm) return;
    host = document.createElement('div');
    host.setAttribute('data-nimbu-mirchi-charm', '');
    host.style.cssText =
      'all:initial;position:fixed;top:0;left:0;width:0;height:0;overflow:visible;' +
      'z-index:2147483647;pointer-events:none;';
    const shadow = host.attachShadow({ mode: 'closed' });
    canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:fixed;display:block;pointer-events:none;touch-action:none;';
    shadow.appendChild(canvas);
    document.documentElement.appendChild(host);

    charm = new Charm(
      canvas,
      Object.assign({}, settings, {
        viewWidth: window.innerWidth,
        viewHeight: window.innerHeight,
        reducedMotion: reducedMotion.matches,
        trackWindow: true,
      })
    );

    window.addEventListener('pointermove', onPointerMove, { capture: true, passive: true });
    window.addEventListener('pointerup', onPointerUp, true);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('resize', onResize);
    reducedMotion.addEventListener('change', onMotionPref);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('lostpointercapture', onPointerUp);

    // Some single-page apps wipe nodes they don't own; hang it back up.
    keepAlive = window.setInterval(() => {
      if (host && !host.isConnected) document.documentElement.appendChild(host);
    }, 3000);

    charm.start();
  }

  function unmount() {
    if (!charm) return;
    window.removeEventListener('pointermove', onPointerMove, true);
    window.removeEventListener('pointerup', onPointerUp, true);
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('resize', onResize);
    reducedMotion.removeEventListener('change', onMotionPref);
    window.clearInterval(keepAlive);
    charm.stop();
    host.remove();
    host = canvas = charm = null;
    hovering = false;
  }

  function apply() {
    if (!shouldShow()) {
      unmount();
      return;
    }
    if (charm) charm.setOptions(settings);
    else mount();
  }

  /* ---------- settings & messages ---------- */

  try {
    chrome.storage.sync.get(Charm.DEFAULTS, (stored) => {
      settings = Object.assign({}, Charm.DEFAULTS, stored);
      apply();
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'sync') return;
      for (const [key, { newValue }] of Object.entries(changes)) {
        settings[key] = newValue === undefined ? Charm.DEFAULTS[key] : newValue;
      }
      apply();
    });

    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (!msg || typeof msg.type !== 'string') return;
      if (msg.type === 'nmc:swing') {
        if (charm) charm.swing();
        sendResponse({ ok: !!charm });
      } else if (msg.type === 'nmc:host') {
        sendResponse({ host: location.hostname });
      }
    });
  } catch (err) {
    // Extension was reloaded/removed while this page stayed open.
    unmount();
  }
})();

/*
 * Hangs the chosen charm (nimbu mirchi by default) from the top of every page.
 *
 * The canvas lives in a closed shadow root so page CSS can't touch it, inside
 * a popover shown in the browser's top layer, so it stays pinned to the
 * window even on pages whose own CSS (transforms, filters, z-index) would
 * otherwise drag a fixed element along with the scroll or bury it. It ignores
 * the mouse (pointer-events: none) except while the cursor is right over the
 * charm — then it can be grabbed and flung.
 */
(() => {
  'use strict';

  if (window.top !== window) return;
  // Injected again (extension updated, or the background page topped up a tab
  // that was already open)? Take the old copy down first.
  if (typeof globalThis.__nimbuMirchiTeardown === 'function') globalThis.__nimbuMirchiTeardown();

  const Charm = globalThis.HangingCharm;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let settings = Object.assign({}, Charm.DEFAULTS);
  let host = null;
  let canvas = null;
  let charm = null;
  let hovering = false;
  let keepAlive = null;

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
    if (orphaned()) return teardown();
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

  /** True once the extension was reloaded or removed under this copy. */
  const orphaned = () => {
    try {
      return !chrome.runtime.id;
    } catch (err) {
      return true;
    }
  };

  /**
   * Only one charm per page: take down any other copy's charm. It's marked
   * first, so that copy knows it was replaced (and bows out) rather than
   * removed by the page (and hangs itself back up) — copies never fight.
   */
  function removeOthers() {
    for (const el of document.querySelectorAll('[data-nimbu-mirchi-charm]')) {
      if (el === host) continue;
      el.setAttribute('data-nimbu-mirchi-replaced', '');
      el.remove();
    }
  }

  /** Attach the host (again) and lift it into the top layer. */
  function hang() {
    if (!host.isConnected) document.documentElement.appendChild(host);
    try {
      if (host.showPopover && !host.matches(':popover-open')) host.showPopover();
    } catch (err) {
      // Popover API unavailable: plain position:fixed still works on most pages.
    }
  }

  function mount() {
    if (charm) return;
    host = document.createElement('div');
    host.setAttribute('data-nimbu-mirchi-charm', '');
    host.setAttribute('popover', 'manual');
    host.style.cssText =
      'all:initial;display:block;position:fixed;inset:0 auto auto 0;width:0;height:0;margin:0;' +
      'padding:0;border:0;background:transparent;overflow:visible;z-index:2147483647;pointer-events:none;';
    const shadow = host.attachShadow({ mode: 'closed' });
    canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:fixed;display:block;pointer-events:none;touch-action:none;';
    shadow.appendChild(canvas);
    removeOthers();
    hang();

    charm = new Charm(
      canvas,
      Object.assign({}, settings, {
        viewWidth: window.innerWidth,
        viewHeight: window.innerHeight,
        reducedMotion: reducedMotion.matches,
        trackWindow: true,
        initialSwing: 0, // already hanging there, like on the last page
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

    // Some single-page apps wipe nodes they don't own; hang it straight back up.
    keepAlive = new MutationObserver(() => {
      if (!host) return;
      if (orphaned() || host.hasAttribute('data-nimbu-mirchi-replaced')) teardown();
      else if (!host.isConnected) hang();
      else removeOthers(); // e.g. an older version's copy putting its charm back
    });
    keepAlive.observe(document.documentElement, { childList: true });

    charm.start();
  }

  function unmount() {
    if (!charm) return;
    window.removeEventListener('pointermove', onPointerMove, true);
    window.removeEventListener('pointerup', onPointerUp, true);
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('resize', onResize);
    reducedMotion.removeEventListener('change', onMotionPref);
    keepAlive.disconnect();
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

  function onStorage(changes, area) {
    if (area !== 'sync') return;
    for (const [key, { newValue }] of Object.entries(changes)) {
      settings[key] = newValue === undefined ? Charm.DEFAULTS[key] : newValue;
    }
    apply();
  }

  function onMessage(msg, _sender, sendResponse) {
    if (!msg || typeof msg.type !== 'string') return;
    if (msg.type === 'nmc:swing') {
      if (charm) charm.swing();
      sendResponse({ ok: !!charm });
    } else if (msg.type === 'nmc:host') {
      sendResponse({ host: location.hostname });
    }
  }

  function teardown() {
    unmount();
    try {
      chrome.storage.onChanged.removeListener(onStorage);
      chrome.runtime.onMessage.removeListener(onMessage);
    } catch (err) {
      // This copy's extension context is already gone.
    }
  }
  globalThis.__nimbuMirchiTeardown = teardown;

  try {
    chrome.storage.sync.get(Charm.DEFAULTS, (stored) => {
      settings = Object.assign({}, Charm.DEFAULTS, stored);
      apply();
    });
    chrome.storage.onChanged.addListener(onStorage);
    chrome.runtime.onMessage.addListener(onMessage);
  } catch (err) {
    // Extension was reloaded/removed while this page stayed open.
    unmount();
  }
})();

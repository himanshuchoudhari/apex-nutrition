(() => {
  'use strict';

  const Charm = globalThis.NimbuMirchiCharm;
  const $ = (id) => document.getElementById(id);
  const hasChrome = typeof chrome !== 'undefined' && chrome.storage;

  let settings = Object.assign({}, Charm.DEFAULTS);
  let currentHost = null;
  let preview = null;

  /* ---------- storage ---------- */

  function load(cb) {
    if (!hasChrome) return cb();
    chrome.storage.sync.get(Charm.DEFAULTS, (stored) => {
      settings = Object.assign({}, Charm.DEFAULTS, stored);
      cb();
    });
  }

  // storage.sync allows ~120 writes/minute, so batch rapid slider changes.
  let pending = {};
  let flushTimer = 0;
  function flush() {
    if (hasChrome) chrome.storage.sync.set(pending);
    pending = {};
  }

  function save(patch) {
    Object.assign(settings, patch);
    Object.assign(pending, patch);
    clearTimeout(flushTimer);
    flushTimer = setTimeout(flush, 150);
    if (preview) preview.setOptions(previewOptions(patch));
    render();
  }

  /* ---------- active tab ---------- */

  function withActiveTab(fn) {
    if (!hasChrome || !chrome.tabs) return;
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs && tabs[0] && tabs[0].id != null) fn(tabs[0].id);
    });
  }

  function askHost() {
    withActiveTab((tabId) => {
      chrome.tabs.sendMessage(tabId, { type: 'nmc:host' }, (res) => {
        if (chrome.runtime.lastError || !res || !res.host) return;
        currentHost = res.host;
        render();
      });
    });
  }

  /* ---------- preview ---------- */

  function previewOptions(patch) {
    const out = Object.assign({}, patch);
    delete out.side; // the preview always hangs in the middle
    if ('threadLength' in out) out.threadLength = Math.min(out.threadLength, 60);
    return out;
  }

  function startPreview() {
    const box = $('preview');
    const canvas = $('previewCanvas');
    preview = new Charm(
      canvas,
      Object.assign({}, settings, previewOptions(settings), {
        forceSide: 'center',
        scaleMultiplier: 0.75,
        viewWidth: box.clientWidth,
        viewHeight: box.clientHeight,
        maxHeight: box.clientHeight - 6,
        reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      })
    );

    const local = (e) => {
      const r = box.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    box.addEventListener('pointermove', (e) => {
      const [x, y] = local(e);
      preview.pointerMove(x, y);
      if (!preview.isGrabbing()) canvas.style.cursor = preview.hitTest(x, y) >= 0 ? 'grab' : '';
    });
    box.addEventListener('pointerdown', (e) => {
      const [x, y] = local(e);
      if (!preview.grab(x, y)) return;
      box.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
      $('preview').querySelector('.hint').hidden = true;
    });
    const drop = () => {
      preview.release();
      canvas.style.cursor = '';
    };
    box.addEventListener('pointerup', drop);
    box.addEventListener('pointercancel', drop);
    preview.start();
  }

  /* ---------- UI ---------- */

  function render() {
    $('enabled').checked = settings.enabled;
    document.querySelectorAll('.seg').forEach((seg) => {
      const value = settings[seg.dataset.key];
      seg.querySelectorAll('button').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.value === value));
      });
    });
    $('threadLength').value = settings.threadLength;
    $('threadLengthOut').textContent = settings.threadLength;
    $('chilies').value = settings.chilies;
    $('chiliesOut').textContent = settings.chilies;
    $('breeze').checked = settings.breeze;
    $('nazarBead').checked = settings.nazarBead;

    const siteOff = $('siteOff');
    siteOff.disabled = !currentHost;
    $('siteRow').setAttribute('aria-disabled', String(!currentHost));
    $('siteName').textContent = currentHost || 'this site';
    siteOff.checked = !!currentHost && settings.disabledHosts.includes(currentHost);
  }

  function bind() {
    $('enabled').addEventListener('change', (e) => save({ enabled: e.target.checked }));
    $('breeze').addEventListener('change', (e) => save({ breeze: e.target.checked }));
    $('nazarBead').addEventListener('change', (e) => save({ nazarBead: e.target.checked }));

    document.querySelectorAll('.seg').forEach((seg) => {
      seg.addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        if (btn) save({ [seg.dataset.key]: btn.dataset.value });
      });
    });

    for (const id of ['threadLength', 'chilies']) {
      $(id).addEventListener('input', (e) => {
        $(id + 'Out').textContent = e.target.value;
        save({ [id]: Number(e.target.value) });
      });
    }

    $('siteOff').addEventListener('change', (e) => {
      if (!currentHost) return;
      const hosts = settings.disabledHosts.filter((h) => h !== currentHost);
      if (e.target.checked) hosts.push(currentHost);
      save({ disabledHosts: hosts });
    });

    $('swing').addEventListener('click', () => {
      if (preview) preview.swing();
      withActiveTab((tabId) => {
        chrome.tabs.sendMessage(tabId, { type: 'nmc:swing' }, () => void chrome.runtime.lastError);
      });
    });
  }

  load(() => {
    render();
    bind();
    startPreview();
    askHost();
  });
})();

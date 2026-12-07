(() => {
  'use strict';

  const Charm = globalThis.HangingCharm;
  const Types = Charm.types;
  const $ = (id) => document.getElementById(id);
  const hasChrome = typeof chrome !== 'undefined' && chrome.storage;
  const CHECKS = ['elastic', 'spin', 'nazarBead'];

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

  /* ---------- preview & thumbnails ---------- */

  function previewOptions(patch) {
    const out = Object.assign({}, patch);
    delete out.side; // the preview always hangs in the middle
    if ('threadLength' in out) out.threadLength = Math.min(out.threadLength, 50);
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
      if (e.target.closest('button')) return;
      const [x, y] = local(e);
      if (!preview.grab(x, y)) return;
      box.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
      box.querySelector('.hint').hidden = true;
    });
    const drop = () => {
      preview.release();
      canvas.style.cursor = '';
    };
    box.addEventListener('pointerup', drop);
    box.addEventListener('pointercancel', drop);
    preview.start();
  }

  function buildPicker() {
    const grid = $('picker');
    for (const id of Types.order) {
      const type = Types.types[id];
      const tile = document.createElement('button');
      tile.className = 'tile';
      tile.dataset.value = id;
      tile.title = type.label;
      const art = document.createElement('span');
      art.className = 'art';
      const canvas = document.createElement('canvas');
      art.appendChild(canvas);
      const name = document.createElement('span');
      name.textContent = type.short;
      tile.append(art, name);
      grid.appendChild(tile);
      // A still frame of the charm, drawn with the same engine.
      new Charm(canvas, {
        charm: id,
        count: 3,
        threadLength: 4,
        spin: false,
        forceSide: 'center',
        viewWidth: 48,
        viewHeight: 46,
        maxHeight: 44,
        initialSwing: 0,
      }).render();
    }
  }

  /* ---------- UI ---------- */

  function render() {
    $('enabled').checked = settings.enabled;
    document.querySelectorAll('[data-key]').forEach((group) => {
      const value = settings[group.dataset.key];
      group.querySelectorAll('button').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.value === value));
      });
    });
    $('threadLength').value = settings.threadLength;
    $('threadLengthOut').textContent = settings.threadLength;

    const repeat = !!(Types.types[settings.charm] || {}).repeat;
    $('count').value = settings.count;
    $('count').disabled = !repeat;
    $('countOut').textContent = repeat ? settings.count : '–';
    $('countRow').setAttribute('aria-disabled', String(!repeat));

    for (const id of CHECKS) $(id).checked = !!settings[id];
    $('nazarBead').disabled = settings.charm === 'nazar-beads';

    const siteOff = $('siteOff');
    siteOff.disabled = !currentHost;
    $('siteRow').setAttribute('aria-disabled', String(!currentHost));
    $('siteName').textContent = currentHost || 'this site';
    siteOff.checked = !!currentHost && settings.disabledHosts.includes(currentHost);
  }

  function bind() {
    $('enabled').addEventListener('change', (e) => save({ enabled: e.target.checked }));
    for (const id of CHECKS) $(id).addEventListener('change', (e) => save({ [id]: e.target.checked }));

    document.querySelectorAll('[data-key]').forEach((group) => {
      group.addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        if (btn) save({ [group.dataset.key]: btn.dataset.value });
      });
    });

    for (const id of ['threadLength', 'count']) {
      $(id).addEventListener('input', (e) => {
        $(id + 'Out').textContent = e.target.value;
        save({ [id]: Number(e.target.value) });
      });
    }

    document.querySelectorAll('.tabs button').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tabs button').forEach((t) => {
          const on = t === tab;
          t.setAttribute('aria-selected', String(on));
          $('tab-' + t.dataset.tab).hidden = !on;
        });
      });
    });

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
    buildPicker();
    render();
    bind();
    startPreview();
    askHost();
  });
})();

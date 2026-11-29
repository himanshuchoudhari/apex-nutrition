# Nimbu Mirchi Nazar Charm 🍋🌶️

A Chrome extension that hangs a traditional *nimbu-mirchi* (lemon and green chilli) nazar charm from the top of every page you visit. It's simulated as a real string, so it:

- **sways** gently in a breeze, with the occasional gust
- **jiggles** when you scroll
- **reacts** when your cursor brushes past it
- can be **grabbed and flung** with the mouse. Let go and it swings back like a pendulum.

The charm is a pinned black thread, seven green chillies (adjustable), a lemon at the bottom and a frayed tassel. You can also add a blue nazar bead 🧿.

## Install (unpacked)

1. Open `chrome://extensions` in Chrome (or any Chromium browser: Edge, Brave, Arc…).
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select this `nimbu-mirchi-charm` folder.
4. Open any regular web page. The charm will be hanging in the top-right corner.

Pin the extension from the puzzle-piece menu to reach its settings quickly.

## Settings (toolbar popup)

| Setting | What it does |
| --- | --- |
| On/off switch | Show or hide the charm everywhere |
| Hang on | Left, center or right edge of the window |
| Size | Small, medium or large |
| String | Length of the bare thread above the chillies |
| Mirchi | Number of chillies (3–9; 7 is traditional) |
| Gentle breeze | Constant soft sway. Turn it off and the charm only moves when disturbed |
| Nazar bead | Adds a blue evil-eye bead above the chillies |
| Hide on *site* | Hide the charm on the current site only |
| Give it a swing | Gives the charm on the current tab a big push |

The popup has a live preview you can drag around too. Settings sync through your Chrome account.

## How it works

- `charm.js` contains the physics and drawing. The charm is a Verlet rope: the thread segments resist stretching but go slack when pushed, like real string. Each chilli and the lemon is a rigid stick, and light bending constraints keep the chillies from folding onto each other. Everything is drawn on a `<canvas>`, so there are no image assets.
- `content.js` mounts the canvas in a closed shadow root at the maximum z-index. The canvas ignores the mouse (`pointer-events: none`) unless the cursor is right over the charm, so it never blocks clicks on the page. The canvas only covers the area the charm can reach, and the animation goes to sleep once it's still and the breeze is off.
- If your system asks for reduced motion (`prefers-reduced-motion`), the breeze is calmer and random gusts are off.
- The only permission it asks for is `storage`.

## Regenerating the icons

The icons are drawn with the same code as the charm:

```sh
NODE_PATH=$(npm root -g) node tools/render-icons.js   # needs Playwright + Chromium
```

*Buri nazar wale, tera muh kaala!*

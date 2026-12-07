# Nimbu Mirchi Nazar Charm 🍋🌶️

A Chrome extension that hangs a lucky charm from the top of every page you visit. It's simulated as a real string, so it:

- **sways** in the wind, with the occasional gust
- **jiggles** when you scroll
- **reacts** when your cursor brushes past it
- can be **grabbed and flung** with the mouse. Let go and it swings back like a pendulum.

## Charms

| Charm | What hangs on the string |
| --- | --- |
| 🍋 **Nimbu Mirchi** | The classic: green chillies with a lemon at the bottom (default) |
| 🧿 **Nazar Beads** | Blue evil-eye beads with gold spacers and a big nazar at the end |
| 🌼 **Genda Phool** | A string of orange and yellow marigolds ending in a mango leaf |
| 🔔 **Ghungroo Bells** | Brass ghungroo on red thread, with a temple bell whose clapper swings on its own |
| 🩴 **Hawai Chappal** | The truck-back classic. Spin it and you see the blue underside |
| 🎲 **Fuzzy Dice** | Two fuzzy dice, rear-view-mirror style. The back shows the opposite face |
| 🪩 **Disco Ball** | A mirror ball that turns and twinkles |
| 🦆 **Rubber Duck** | A rubber duck that turns to face the other way when the string twists |
| 🍒 **Y2K Cherry Charm** | Pastel beads, hearts and stars ending in a cherry pair, like a phone strap |
| 🪶 **Dreamcatcher** | A hoop with a web, plus feathers that drift slowly in the wind |

The **Count** slider sets how many pieces go on the charms that repeat (chillies, beads, flowers, bells). You can add a 🧿 nazar bead above any charm.

## Physics

Each feature takes only a few lines in `charm.js`:

| Option | Effect |
| --- | --- |
| Wind: Off / Gentle / Windy | Strength of the breeze and how often gusts come |
| Gravity: Moon / Earth / Jupiter | Floaty slow swings, normal, or heavy and quick |
| Elastic string | The thread stretches and bounces like a bungee |
| 3D spin | Swinging twists the string, so flat pieces turn round and show their back |

These are always on:
- Pieces bounce off the window edges and stay fully on screen.
- Light pieces such as feathers and leaves feel more air drag.
- Dragging the browser window around leaves the charm swinging behind.

## Install (unpacked)

1. Open `chrome://extensions` in Chrome (or any Chromium browser: Edge, Brave, Arc…).
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select this `nimbu-mirchi-charm` folder.
4. Open any regular web page. The charm will be hanging in the top-right corner.

Pin the extension from the puzzle-piece menu so the settings popup is one click away. The popup has a live preview you can drag, a **Swing it** button that also shoves the charm on the current tab, and a **Hide on this site** option. Settings sync through your Chrome account.

## How it works

- **`charms.js`** is the catalogue. Each charm is a short recipe that strings pieces onto the thread, plus a canvas drawing for each piece. To add a charm, add one entry to `types` (and a drawing if it needs a new piece).
- **`charm.js`** is the engine. The charm is a Verlet rope: thread segments resist stretching but go slack when pushed, pieces are rigid sticks, and light bending constraints keep them from folding. Everything is drawn on one `<canvas>`, so there are no image assets.
- **`content.js`** mounts the canvas in a closed shadow root at the maximum z-index. The canvas ignores the mouse (`pointer-events: none`) unless the cursor is right over the charm, so it never blocks clicks on the page. The canvas only covers the area the charm can reach, and the animation goes to sleep once the charm is still and the wind is off.
- If your system asks for reduced motion (`prefers-reduced-motion`), the wind is calmer and random gusts are off.
- The only permission it asks for is `storage`.

## Regenerating the icons

The icons are drawn with the same code as the charm:

```sh
NODE_PATH=$(npm root -g) node tools/render-icons.js   # needs Playwright + Chromium
```

*Buri nazar wale, tera muh kaala!*

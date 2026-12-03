# Lantern Squad · 灯火小队

A short, single-player island defense game built with HTML and Three.js.

## Play

Open `index.html` in a browser. No installation or internet connection is required.
For a phone or iPad on the same trusted Wi-Fi, run `手机同网试玩.command` on a Mac with Python 3 and open the address it prints. Stop sharing with Ctrl+C.

## Develop

Edit `src/game.js` for gameplay, `src/scene.js` for the island and characters, and `src/shell.html` or `src/style.css` for the interface. Run `node build.cjs` from the repository root to regenerate `index.html`. Track the rebuilt page alongside source changes so a fresh checkout is immediately playable.

Three.js 0.177.0 is included in `vendor/three` with its MIT license. The build needs Node.js but no package installation or network access.

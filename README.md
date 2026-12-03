# Lantern Squad: Firefly Watch

A short, single-player island defense game built with HTML and Three.js.

## Play

Open `index.html` in a browser. No installation or internet connection is required.

To play on a phone or iPad, connect it to the same trusted Wi-Fi network as your Mac. Double-click `Play-on-WiFi.command` on the Mac (requires Python 3), then open the displayed mobile address in your device's browser. Press Ctrl+C on the Mac to stop sharing.

## Develop

Edit `src/game.js` for gameplay, `src/scene.js` for the island and characters, and `src/shell.html` or `src/style.css` for the interface. Run `node build.cjs` from the repository root to regenerate `index.html`. Track the rebuilt page alongside source changes so a fresh checkout is immediately playable.

Three.js 0.177.0 is included in `vendor/three` with its MIT license. The build needs Node.js but no package installation or network access.

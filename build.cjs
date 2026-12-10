const fs = require('node:fs');
const path = require('node:path');

const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const embeddedArt = name => `url("data:image/jpeg;base64,${fs.readFileSync(path.join(__dirname, 'assets', name)).toString('base64')}")`;
const artwork = `:root{--cover-art:${embeddedArt('firefly-cover.jpg')};--card-atlas:${embeddedArt('card-atlas.jpg')};--card-fallback:hidden}\n`;
const engine = `/*! ${read('vendor/three/LICENSE')} */\nwindow.THREE=(()=>{const exports={};\n${read('vendor/three/three.cjs')}\nreturn exports;})();`.replace(/<\/script/gi, '<\\/script');
const output = read('src/shell.html')
  .replace('/*STYLE*/', () => artwork + read('src/style.css'))
  .replace('/*ENGINE*/', () => engine)
  .replace('/*GAME*/', () => ['scene.js', 'game.js', 'cards.js', 'player.js', 'replay.js', 'workshop.js', 'display.js', 'achievements.js'].map(name => read('src/' + name)).join('\n'));

fs.writeFileSync(path.join(__dirname, 'index.html'), output);

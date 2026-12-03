const fs = require('node:fs');
const path = require('node:path');

const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const engine = `/*! ${read('vendor/three/LICENSE')} */\nwindow.THREE=(()=>{const exports={};\n${read('vendor/three/three.cjs')}\nreturn exports;})();`.replace(/<\/script/gi, '<\\/script');
const output = read('src/shell.html')
  .replace('/*STYLE*/', () => read('src/style.css'))
  .replace('/*ENGINE*/', () => engine)
  .replace('/*GAME*/', () => read('src/scene.js') + '\n' + read('src/game.js'));

fs.writeFileSync(path.join(__dirname, 'index.html'), output);

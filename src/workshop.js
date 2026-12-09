const gearCatalog = {
  twin: { icon: '✦', name: 'Twin Lantern', cost: 5, effect: 'Fire a second bolt at a nearby enemy.' },
  ember: { icon: '🔥', name: 'Hot Wick', cost: 5, effect: 'Rabbit bolts deal +1 damage.' },
  quick: { icon: '⚡', name: 'Quick Fuse', cost: 4, effect: 'Rabbit bolts fire 25% faster.' },
  boots: { icon: '👢', name: 'Trail Boots', cost: 4, effect: 'Move 20% faster.' },
  magnet: { icon: '🧲', name: 'Spark Magnet', cost: 3, effect: 'Pick up sparks from farther away.' },
  ward: { icon: '🏮', name: 'Warm Hearth', cost: 3, effect: 'Restore 20% lantern light now. Future sparks heal it twice as much.' },
};
const runGear = new Set();
let sparkCoins = 0;
let workshopOffers = [];
let purchasedThisWave = false;

function resetWorkshop() {
  runGear.clear();
  sparkCoins = 0;
  workshopOffers = [];
  purchasedThisWave = false;
}

function prepareWorkshop() {
  sparkCoins += 3;
  purchasedThisWave = false;
  const offers = Object.keys(gearCatalog).filter(key => !runGear.has(key));
  shuffleCards(offers);
  workshopOffers = offers.slice(0, 3);
}

function workshopMarkup() {
  return `<section class="workshop" aria-label="Workshop">
    <div class="workshop-title"><strong>Workshop</strong><span id="shopCoins">◆ ${sparkCoins} sparks</span></div>
    <div class="gear-options">${workshopOffers.map(key => {
      const gear = gearCatalog[key];
      return `<button type="button" class="choice gear-choice" data-gear="${key}" ${gear.cost > sparkCoins ? 'disabled' : ''}>
        <span aria-hidden="true">${gear.icon}</span><span><b>${gear.name} · ${gear.cost} ◆</b><small>${gear.effect}</small></span>
      </button>`;
    }).join('')}</div><p id="shopMessage" role="status">Buy one upgrade, then choose a card.</p></section>`;
}

function buyGear(key) {
  if (mode !== 'pick' || purchasedThisWave || !workshopOffers.includes(key)) return;
  const gear = gearCatalog[key];
  if (sparkCoins < gear.cost) return;
  sparkCoins -= gear.cost;
  runGear.add(key);
  purchasedThisWave = true;
  if (key === 'ward') life = Math.min(100, life + 20);
  $('shopCoins').textContent = `◆ ${sparkCoins} sparks`;
  $('shopMessage').textContent = `${gear.name} equipped`;
  document.querySelectorAll('[data-gear]').forEach(button => {
    button.disabled = true;
    button.classList.toggle('equipped', button.dataset.gear === key);
  });
  choiceLeft = Math.max(5, choiceLeft);
  hud();
  noise(940, .15);
}

function fireRabbit(pos, moving) {
  const targets = nearest(pos, 3.85);
  const primary = targets[0];
  if (!primary) return;
  const damage = runGear.has('ember') ? 2 : 1;
  shoot(pos, primary, damage, '#ffe07c');
  if (runGear.has('twin')) shoot(pos, targets[1] || primary, damage, '#ffc87a');
  fireWait = runGear.has('quick') ? .77 / 1.25 : .77;
  if (!moving) avatar.rotation.y = Math.atan2(primary.obj.position.x - pos.x, primary.obj.position.z - pos.z);
}

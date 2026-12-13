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

function resetWorkshop() {
  runGear.clear();
  sparkCoins = 0;
  workshopOffers = [];
}

function openGearShop() {
  setMode('shop');
  sparkCoins += 3;
  const nextWave = currentWavePreview(phase + 1);
  const offers = Object.keys(gearCatalog).filter(key => !runGear.has(key));
  shuffleCards(offers);
  workshopOffers = offers.slice(0, 3);
  if (!workshopOffers.some(key => gearCatalog[key].cost <= sparkCoins)) {
    const affordable = offers.find(key => gearCatalog[key].cost <= sparkCoins);
    if (affordable) workshopOffers[2] = affordable;
  }
  showDialog(`<div class="pit-stop"><h2 id="modalTitle">Gear shop</h2>
    <div class="workshop-title"><strong>Spend sparks on gear for this run</strong><span>◆ ${sparkCoins} sparks</span></div>
    <div class="gear-options">${workshopOffers.map(key => {
      const gear = gearCatalog[key];
      return `<button type="button" class="choice gear-choice shop-choice" data-gear="${key}" aria-label="Buy ${gear.name} for ${gear.cost} sparks" ${gear.cost > sparkCoins ? 'disabled' : ''}>
        <span aria-hidden="true">${gear.icon}</span><span><b>${gear.name}</b><small>${gear.effect}</small></span>
        <span class="shop-price">Buy · ${gear.cost} ◆</span></button>`;
    }).join('')}</div><div class="shop-footer"><button type="button" class="secondary" id="skipShop">Skip shop</button><small>Next wave · ${nextWave.title}</small></div></div>`);
  $('dialog').scrollTop = 0;
  $('skipShop').onclick = () => advanceWave();
  document.querySelectorAll('[data-gear]').forEach(button => button.onclick = () => buyGear(button.dataset.gear));
  hud();
  noise(930, .22);
}

function buyGear(key) {
  if (mode !== 'shop' || !workshopOffers.includes(key)) return;
  const gear = gearCatalog[key];
  if (sparkCoins < gear.cost) return;
  sparkCoins -= gear.cost;
  runGear.add(key);
  if (key === 'ward') life = Math.min(100, life + 20);
  advanceWave(`${gear.name} equipped`);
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

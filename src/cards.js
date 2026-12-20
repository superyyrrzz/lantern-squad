const rallyCards = {
  bee: { name: 'Scout Bee', art: '🐝', cost: 2, text: 'Summon a bee. Two bees become a Queen.', play: summonBee },
  frost: { name: 'Frost Nova', art: '❄️', cost: 3, text: 'Freeze nearby enemies for 3s.', play: frostNova },
  lightning: { name: 'Chain Lightning', art: '⚡', cost: 3, text: 'Hit 5 nearby foes. Frozen foes go first and take 2× damage.', play: chainLightning },
  heal: { name: 'Healing Rain', art: '💧', cost: 2, text: 'Heal 1 heart and 16% lantern light. Armor your guardian.', play: healingRain },
  guardian: { name: 'Forest Guardian', art: '🐻', cost: 4, text: 'Summon a guardian to intercept nearby foes.', play: () => summonAlly('guardian', 14) },
  wolves: { name: 'Wolf Pack', art: '🐺', cost: 5, text: 'Summon three wolves to attack nearby foes.', play: () => { for (let count = 0; count < 3; count++) summonAlly('wolf', 10) } },
  mirror: { name: 'Mirror Magic', art: '🪞', cost: 3, text: 'Repeat the last card you played.', play: () => rallyCards[lastCard].play() },
  egg: { name: 'Mystery Egg', art: '🥚', cost: 2, text: 'Hatches in 5s. Cast Fireburst to hatch a dragon.', play: () => summonAlly('egg', 5) },
  fire: { name: 'Fireburst', art: '🔥', cost: 3, text: 'Burn nearby foes and hatch eggs into dragons.', play: fireburst },
  dragon: { name: 'Baby Dragon', art: '🐉', cost: 6, text: 'Summon a dragon that hits up to 3 foes per volley.', play: () => summonAlly('dragon', 13) },
};
const draftPools = {
  0: ['guardian', 'egg', 'bee', 'frost', 'lightning', 'heal'],
  2: ['dragon', 'wolves', 'mirror', 'fire', 'guardian'],
};
const hand = [], drawPile = [], discardPile = [], drafted = new Set();
const manaMax = 6, manaPerSecond = 0.35;
const manaCells = $('manaCells');
manaCells.innerHTML = Array.from({ length: manaMax }, () => '<i aria-hidden="true"></i>').join('');
const cardPreviewDuration = 3.5, cardFocusSpeed = 0.25, cardFocusCooldown = 7;
let mana = 3, lastCard = null;
let selectedCardSlot = null, cardPreviewLeft = 0, cardFocusRest = 0, cardFocusActive = false;

function shuffleCards(cards) {
  for (let index = cards.length - 1; index > 0; index--) {
    const pick = Math.floor(Math.random() * (index + 1));
    [cards[index], cards[pick]] = [cards[pick], cards[index]];
  }
}

function drawCard() {
  if (!drawPile.length) {
    drawPile.push(...discardPile.splice(0));
    shuffleCards(drawPile);
  }
  return drawPile.shift();
}

function resetCards() {
  mana = 3;
  lastCard = null;
  clearCardPreview();
  cardFocusRest = 0;
  drafted.clear();
  const deck = starterDecks[starterKey];
  hand.splice(0, hand.length, ...deck.opening);
  drawPile.splice(0, drawPile.length, ...deck.reserve);
  shuffleCards(drawPile);
  discardPile.length = 0;
  renderHand();
}

function renderHand() {
  for (const [slot, button] of [...$('hand').children].entries()) {
    const key = hand[slot];
    const card = rallyCards[key];
    const shownName = key === 'mirror' && lastCard ? `Mirror · ${rallyCards[lastCard].name}` : card.name;
    if (button.dataset.card === key && button.dataset.name === shownName) continue;
    button.dataset.card = key;
    button.dataset.name = shownName;
    button.innerHTML = `${cardPortrait(key, 'card-art')}<span class="card-price">${card.cost}</span><strong>${shownName}</strong><small>${card.text}</small>`;
  }
  const deckSize = hand.length + drawPile.length + discardPile.length;
  $('openDeck').textContent = `Deck · ${deckSize}`;
  $('openDeck').setAttribute('aria-label', `View deck, ${deckSize} cards`);
  renderDeckStrip();
  renderMana();
}

function cardPortrait(key, className = 'choice-art') {
  return `<span class="${className}" data-portrait="${key}" aria-hidden="true"><span>${rallyCards[key].art}</span></span>`;
}

function renderDeckStrip() {
  const counts = new Map();
  for (const key of [...hand, ...drawPile, ...discardPile]) counts.set(key, (counts.get(key) || 0) + 1);
  const strip = $('openDeckStrip');
  const entries = Object.keys(rallyCards).filter(key => counts.has(key));
  strip.innerHTML = entries.map(key => {
    const count = counts.get(key);
    const card = rallyCards[key];
    return `<span title="${card.name} ×${count}" aria-hidden="true">${card.art}${count > 1 ? `<small>×${count}</small>` : ''}</span>`;
  }).join('');
  strip.setAttribute('aria-label', `View deck. ${entries.map(key => `${counts.get(key)} ${rallyCards[key].name}`).join(', ')}`);
}

function openDeck(event) {
  if (mode !== 'run') return;
  const opener = event.currentTarget;
  const groups = [
    { label: 'In hand', cards: hand },
    { label: 'To draw', cards: drawPile },
    { label: 'Played', cards: discardPile },
  ];
  const deckSize = groups.reduce((total, group) => total + group.cards.length, 0);
  const rows = Object.entries(rallyCards).flatMap(([key, card]) => {
    const locations = groups.map(group => ({
      label: group.label,
      count: group.cards.filter(cardKey => cardKey === key).length,
    }));
    const copies = locations.reduce((total, location) => total + location.count, 0);
    if (copies === 0) return [];
    const summary = locations.filter(location => location.count > 0)
      .map(location => `${location.label} ×${location.count}`).join(' · ');
    return `<li><span class="deck-art" aria-hidden="true">${card.art}</span>
      <div><strong>${card.name} ×${copies}</strong><span class="deck-cost">${card.cost} mana</span>
      <small>${summary}</small><small>${card.text}</small></div></li>`;
  }).join('');
  setMode('deck');
  showDialog(`<div class="deck-heading"><h2 id="modalTitle">Your deck</h2><button type="button" class="secondary" id="closeDeck">Back to battle</button></div>
    <p>${deckSize} cards. Played cards shuffle back in when the draw pile runs out.</p>
    <ul class="deck-list">${rows}</ul>`);
  $('dialog').scrollTop = 0;
  $('closeDeck').onclick = () => closeDeck(opener);
}

function closeDeck(opener) {
  hideDialog();
  setMode('run');
  opener.focus({ preventScroll: true });
}

function readyCombo(key) {
  if (key === 'mirror') key = lastCard;
  if (key === 'bee' && helpers.some(ally => ally.kind === 'bee')) return 'Queen Bee';
  if (key === 'fire' && helpers.some(ally => ally.kind === 'egg')) return 'Baby Dragon';
  if (key === 'heal' && helpers.some(ally => ally.kind === 'guardian' && !ally.armor)) return 'Armored Guardian';
  if (key === 'lightning' && foes.some(foe => foe.freeze > 0 &&
    avatar.position.distanceToSquared(foe.obj.position) < lightningRange ** 2)) return 'Shatter';
  return '';
}

function renderMana() {
  manaCells.setAttribute('aria-label', `${Math.floor(mana)} of ${manaMax} mana`);
  [...manaCells.children].forEach((cell, index) => {
    const fill = clamp(mana - index, 0, 1);
    cell.style.setProperty('--mana-fill', `${fill * 100}%`);
    cell.toggleAttribute('data-full', fill === 1);
  });
  [...$('hand').children].forEach((button, slot) => {
    const key = hand[slot];
    const ready = canPlayCard(key);
    const combo = ready ? readyCombo(key) : '';
    button.dataset.ready = ready;
    button.toggleAttribute('data-combo', Boolean(combo));
    const label = `${button.dataset.name}, ${rallyCards[key].cost} mana. ${combo ? 'Combo ready: ' + combo + '. ' : ''}${rallyCards[key].text}`;
    if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
    button.setAttribute('aria-disabled', respawnLeft > 0);
  });
  updateCardStatus();
}

function canPlayCard(key) {
  return respawnLeft <= 0 && mana >= rallyCards[key].cost && (key !== 'mirror' || lastCard !== null);
}

function updateCardStatus() {
  const key = hand[selectedCardSlot];
  let status = 'Tap a card to preview';
  if (key) {
    if (key === 'mirror' && !lastCard) status = 'Play another card before Mirror Magic';
    else if (!canPlayCard(key)) status = `Need ${rallyCards[key].cost} mana`;
    else status = cardFocusActive ? 'Slow motion · Tap again to play' : 'Tap again to play';
  }
  if ($('cardStatus').textContent !== status) $('cardStatus').textContent = status;
}

function showCardPreview() {
  $('cardTray').dataset.focus = cardFocusActive;
  updateCardStatus();
  [...$('hand').children].forEach((button, slot) => {
    button.setAttribute('aria-pressed', slot === selectedCardSlot);
  });
}

function clearCardPreview() {
  stopCardFocus();
  selectedCardSlot = null;
  showCardPreview();
}

function stopCardFocus() {
  if (cardFocusActive) cardFocusRest = cardFocusCooldown;
  cardPreviewLeft = 0;
  cardFocusActive = false;
}

function chooseCard(slot) {
  if (mode !== 'run' || respawnLeft > 0) return;
  if (selectedCardSlot === slot) {
    playCard(slot);
    return;
  }
  selectedCardSlot = slot;
  if (cardFocusRest <= 0 && cardPreviewLeft <= 0 && canPlayCard(hand[slot])) {
    cardPreviewLeft = cardPreviewDuration;
    cardFocusActive = true;
    $('cardTray').style.setProperty('--preview-left', '100%');
  }
  showCardPreview();
}

function cardBattleDelta(dt) {
  const focused = cardFocusActive ? Math.min(dt, cardPreviewLeft) : 0;
  const battleTime = dt - focused * (1 - cardFocusSpeed);
  cardFocusRest = Math.max(0, cardFocusRest - battleTime);
  if (cardPreviewLeft > 0) {
    cardPreviewLeft = Math.max(0, cardPreviewLeft - dt);
    $('cardTray').style.setProperty('--preview-left', `${100 * cardPreviewLeft / cardPreviewDuration}%`);
    if (cardPreviewLeft === 0) {
      stopCardFocus();
      showCardPreview();
    }
  }
  return battleTime;
}

function playCard(slot) {
  if (mode !== 'run' || respawnLeft > 0) return;
  const key = hand[slot], card = rallyCards[key];
  if (key === 'mirror' && !lastCard) {
    say('Play another card before Mirror Magic.');
    return;
  }
  if (mana < card.cost) {
    say(`Need ${card.cost} mana for ${card.name}.`);
    return;
  }
  clearCardPreview();
  mana -= card.cost;
  hand[slot] = drawCard();
  discardPile.push(key);
  say(card.name);
  card.play();
  if (key !== 'mirror') lastCard = key;
  renderHand();
  noise(800, .15);
}

function makeAllyMark(color) {
  const mark = new THREE.Group();
  piece(mark, 'ring', color, 0, .06, 0, .48, .48, .48, Math.PI / 2, 0, 0, false);
  return mark;
}

function cardAlly(kind) {
  if (kind === 'bee' || kind === 'queen') {
    const bee = character('bee');
    bee.userData.kind = kind;
    if (kind === 'queen') {
      bee.scale.setScalar(1.45);
      piece(bee, 'gem', '#ffdf5e', 0, 1.24, 0, .13, .19, .13, 0, 0, .3);
    }
    return bee;
  }
  const obj = new THREE.Group();
  obj.userData.kind = kind;
  world.add(obj);
  if (kind === 'egg') {
    piece(obj, 'orb', '#ffd99f', 0, .35, 0, .28, .38, .28);
    obj.add(makeAllyMark('#ffd99f'));
    return obj;
  }
  const guardian = kind === 'guardian', dragon = kind === 'dragon';
  const tint = guardian ? '#995e43' : dragon ? '#66b088' : '#8999b0';
  const scale = guardian ? 1.1 : dragon ? .92 : .64;
  piece(obj, 'orb', tint, 0, .36, -.12, .34, .33, .43);
  piece(obj, 'orb', tint, 0, .65, .20, .29, .25, .27);
  piece(obj, 'orb', '#f3d0a0', 0, .58, .40, .14, .10, .09);
  for (const side of [-1, 1]) {
    piece(obj, 'cone', tint, side * .20, .92, .18, .10, guardian ? .20 : .32, .12, 0, 0, -side * .22);
    piece(obj, 'orb', '#232e35', side * .11, .69, .414, .035, .04, .023, 0, 0, 0, false);
    if (dragon) piece(obj, 'rock', '#d68462', side * .47, .62, -.19, .45, .08, .27, 0, 0, side * .45);
  }
  piece(obj, 'cone', tint, 0, .38, -.64, .14, .51, .14, -1.1);
  obj.scale.setScalar(scale);
  obj.add(makeAllyMark(tint));
  return obj;
}

function summonAlly(kind, duration) {
  const obj = cardAlly(kind);
  obj.position.copy(kind === 'guardian' ? new THREE.Vector3(0, 0, 0) : avatar.position);
  if (kind === 'guardian') obj.position.z = 1.65;
  helpers.push({ obj, kind, time: duration, wait: .2, angle: helpers.length * 2.4, armor: false });
  ring(obj.position, '#c6a9ff', 1.1, .4);
}

function summonBee() {
  const scout = helpers.findIndex(ally => ally.kind === 'bee');
  if (scout >= 0) {
    removeItem(helpers, scout);
    summonAlly('queen', 13);
    say('Combo! Queen Bee');
  } else {
    summonAlly('bee', 12);
  }
}

function frostNova() {
  ring(avatar.position, '#a9eaff', 4.4, .5);
  for (const foe of nearest(avatar.position, 4.4)) {
    if (foe.shield) continue;
    foe.freeze = 3;
    if (!foe.iceMark) {
      foe.iceMark = makeAllyMark('#a9eaff');
      foe.obj.add(foe.iceMark);
    }
  }
}

function isFrozen(foe, dt) {
  if (foe.freeze <= 0) return false;
  foe.freeze -= dt;
  if (foe.freeze <= 0) {
    foe.obj.remove(foe.iceMark);
    foe.iceMark = null;
  }
  return true;
}

const lightningRange = 5.2;
function chainLightning() {
  const nearby = nearest(avatar.position, lightningRange);
  const targets = nearby.filter(foe => foe.freeze > 0)
    .concat(nearby.filter(foe => foe.freeze <= 0)).slice(0, 5);
  if (targets.some(foe => foe.freeze > 0)) say('Combo! Shatter');
  ring(avatar.position, '#fff298', lightningRange, .32);
  for (const foe of targets) {
    if (mode !== 'run') break;
    ring(foe.obj.position, '#fff298', .75, .35);
    damage(foe, foe.freeze > 0 ? 8 : 4);
  }
}

function healingRain() {
  life = Math.min(100, life + 16);
  healRabbit(2);
  ring({ x: 0, z: 0 }, '#9ef5a3', 2.2, .55);
  for (const ally of helpers) {
    if (ally.kind !== 'guardian' || ally.armor) continue;
    ally.armor = true;
    ally.time += 5;
    ally.obj.add(makeAllyMark('#b5f9bd'));
    say('Combo! Armored Guardian');
  }
  hud();
}

function fireburst() {
  ring(avatar.position, '#ff8251', 4.4, .5);
  for (let index = helpers.length - 1; index >= 0; index--) {
    if (helpers[index].kind !== 'egg') continue;
    removeItem(helpers, index);
    summonAlly('dragon', 13);
    say('Combo! Baby Dragon');
  }
  for (const foe of nearest(avatar.position, 4.4)) {
    if (mode !== 'run') break;
    damage(foe, 5);
  }
}

function stepAllies(dt) {
  for (let index = helpers.length - 1; index >= 0; index--) {
    const ally = helpers[index], pos = avatar.position;
    ally.time -= dt;
    if (ally.time <= 0) {
      removeItem(helpers, index);
      if (ally.kind === 'egg') summonAlly(Math.random() < .5 ? 'wolf' : 'bee', 10);
      continue;
    }
    if (ally.kind === 'egg') continue;
    if (ally.kind !== 'guardian') {
      const orbit = ally.kind === 'wolf' ? 1.15 : .85;
      const angle = ally.angle + elapsed * 2;
      ally.obj.position.set(pos.x + orbit * Math.cos(angle), ally.kind === 'wolf' ? 0 : .2 + Math.sin(elapsed * 5) * .1, pos.z + orbit * Math.sin(angle));
    }
    ally.wait -= dt;
    if (ally.wait > 0) continue;
    const targets = nearest(ally.obj.position, ally.kind === 'wolf' ? 3 : 4.4);
    if (!targets.length) continue;
    const power = ally.kind === 'queen' || ally.kind === 'dragon' || ally.armor ? 2 : 1;
    for (const foe of targets.slice(0, ally.kind === 'dragon' ? 3 : 1)) shoot(ally.obj.position, foe, power, '#ffe699');
    ally.wait = ally.kind === 'dragon' ? .8 : .65;
  }
}

function draftOffer(waveIndex, nextWave, pickedCards) {
  const tip = nextWave.draftTips?.find(([key]) => !pickedCards.has(key));
  const preferred = [];
  if (tip) preferred.push(tip[0]);
  if (waveIndex === 2) preferred.push('dragon');
  if (waveIndex === 2 && pickedCards.has('egg')) preferred.push('fire');
  const pool = draftPools[waveIndex].filter(key => !pickedCards.has(key) && !preferred.includes(key));
  shuffleCards(pool);
  return { options: [...preferred, ...pool].slice(0, 3), tip };
}

function draft() {
  setMode('pick');
  choiceLeft = 18;
  const nextWave = currentWavePreview(phase + 1);
  const { options, tip } = draftOffer(phase, nextWave, drafted);
  choiceSet = options;
  const hint = tip ? `<br><small class="draft-tip">${rallyCards[tip[0]].name}: ${tip[1]}</small>` : '';
  showDialog(`<div class="pit-stop"><h2 id="modalTitle">Pick a free card</h2><section aria-label="Card draft">
    <p class="wave-preview"><strong>Next wave · ${nextWave.title}</strong><br>${nextWave.detail}${hint}</p>
    <div class="draft-timer">Auto-pick in <span id="autoPick">18</span>s</div>
    <div class="choices">${choiceSet.map(key => {
    const card = rallyCards[key];
    const recommendation = key === tip?.[0] ? '<small class="draft-recommended">Good for the next wave</small>' : '';
    return `<button class="choice" data-pick="${key}">${cardPortrait(key)}<span><b>${card.name} · ${card.cost} mana</b><small>${card.text}</small>${recommendation}</span></button>`;
  }).join('')}</div>
    </section></div>`);
  $('dialog').scrollTop = 0;
  document.querySelectorAll('[data-pick]').forEach(button => button.onclick = () => equip(button.dataset.pick));
  noise(930, .22);
}

function equip(key) {
  if (mode !== 'pick' || !choiceSet.includes(key)) return;
  drafted.add(key);
  drawPile.unshift(hand.pop());
  hand.push(key);
  advanceWave(`${rallyCards[key].name} drawn`);
}

function advanceWave(reward = '') {
  phase++;
  timeLeft = waves[phase];
  spawnWait = 1;
  charge = 0;
  mana = Math.max(mana, 3);
  hideDialog();
  setMode('run');
  renderHand();
  hud();
  const title = currentWavePreview(phase).title;
  say(reward ? `${title} · ${reward}` : title);
}

const oneTapLandscape = matchMedia('(orientation: landscape) and (max-height: 600px) and (any-pointer: coarse)');
[...$('hand').children].forEach((button, slot) => bindBattleTap(button, event => {
  if (event.pointerType === 'touch' && oneTapLandscape.matches) playCard(slot);
  else chooseCard(slot);
}));
$('openDeck').onclick = openDeck;
$('openDeckStrip').onclick = openDeck;

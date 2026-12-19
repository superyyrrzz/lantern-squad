const starterDecks = {
  swarm: {
    name: 'Swarm', description: 'Play two Scout Bees together to summon a Queen.',
    opening: ['bee', 'bee', 'heal'], reserve: ['bee', 'bee', 'frost', 'lightning', 'heal'],
  },
  storm: {
    name: 'Storm', description: 'Save 6 mana to freeze foes, then hit them with Lightning.',
    opening: ['frost', 'lightning', 'heal'], reserve: ['bee', 'frost', 'frost', 'lightning', 'heal'],
  },
  guardian: {
    name: 'Guardian', description: 'Summon a Guardian, then armor it with Healing Rain.',
    opening: ['guardian', 'heal', 'bee'], reserve: ['guardian', 'heal', 'heal', 'bee', 'frost'],
    requirement: 'Defeat the Mist King to unlock.',
  },
  hatchery: {
    name: 'Egg & Fire', description: 'Play a Mystery Egg, then hatch a dragon with Fireburst.',
    opening: ['egg', 'fire', 'heal'], reserve: ['egg', 'egg', 'fire', 'fire', 'bee'],
    requirement: 'Finish a run with Swarm, Storm, and Guardian to unlock.',
  },
};
const wavePatterns = {
  steady: {
    title: 'Steady advance', detail: 'Enemies arrive one at a time from around the grove.', interval: 2.35,
    draftTips: [['bee', 'A cheap ally keeps firing between arrivals.'], ['guardian', 'Intercept enemies as they reach the lantern.']],
  },
  runners: {
    title: 'Runner rush', detail: 'Fast enemies arrive in pairs from opposite sides.', interval: 3.8,
    draftTips: [['frost', 'Freeze fast runners before they reach the lantern.'], ['lightning', 'Hit several runners with one cast.']],
  },
  heavy: {
    title: 'Heavy march', detail: 'Tough, slow brutes can take several hits.', interval: 3.6,
    draftTips: [['lightning', 'Hit several brutes at once. Pair with Frost Nova for double damage.'], ['guardian', 'Intercept a brute while you deal with the others.']],
  },
};
let starterKey = 'swarm';
let runPatterns = [];
const completedDecks = new Set();
let wonRun = false;

try {
  const progress = JSON.parse(localStorage.getItem('lantern-progress')) || {};
  wonRun = progress.wonRun === true;
  if (Array.isArray(progress.completed)) {
    for (const key of progress.completed) {
      if (Object.hasOwn(starterDecks, key)) completedDecks.add(key);
    }
  }
} catch {}

function deckUnlocked(key) {
  if (key === 'guardian') return wonRun;
  if (key === 'hatchery') return ['swarm', 'storm', 'guardian'].every(deck => completedDecks.has(deck));
  return true;
}

function renderPersonalBest() {
  $('homeBest').textContent = best > 0 ? `Personal best · ${best} pts` : 'Complete a run to set a personal best';
}

function chooseStarter() {
  setMode('starter');
  const options = Object.entries(starterDecks).map(([key, deck]) => {
    const unlocked = deckUnlocked(key);
    const description = unlocked ? deck.description : deck.requirement;
    const crown = unlocked && patrols.winningDecks.has(key)
      ? ' <span role="img" aria-label="Defeated the Mist King with this deck">👑</span>' : '';
    return `<button type="button" class="choice starter-choice" data-starter="${key}" ${unlocked ? '' : 'disabled'}>
      ${unlocked ? cardPortrait(deck.opening[0]) : '<span aria-hidden="true">🔒</span>'}
      <span><b>${deck.name}${crown}</b><small>${description}</small></span></button>`;
  }).join('');
  showDialog(`<h2 id="modalTitle">Choose a starting deck</h2><p class="landscape-tip">↻ Turn your device sideways for two-thumb controls.</p><div class="choices">${options}</div>
    <button type="button" class="secondary starter-back" id="backFromStarter">Back to camp</button>`);
  $('dialog').scrollTop = 0;
  document.querySelectorAll('[data-starter]:enabled').forEach(button => {
    button.onclick = () => start(button.dataset.starter);
  });
  $('backFromStarter').onclick = closeStarter;
}

function closeStarter() {
  home();
  $('start').focus({ preventScroll: true });
}

function prepareRun(key) {
  starterKey = key;
  const previousOrder = runPatterns.join(',');
  runPatterns = Object.keys(wavePatterns);
  shuffleCards(runPatterns);
  if (runPatterns.join(',') === previousOrder) runPatterns.push(runPatterns.shift());
}

function currentWavePreview(index) {
  if (index === waves.length - 1) return { title: 'Mist King', detail: 'Save Pulse to break his shield and interrupt his slam.' };
  return wavePatterns[runPatterns[index]];
}

function spawnWaveGroup() {
  const pattern = currentWavePreview(phase);
  if (phase === waves.length - 1) {
    if (!bossSpawned) spawn('boss', -1.15, 5.4);
    else spawn(Math.random() < .36 ? 'fast' : 'mob');
    return 3.2;
  }
  const angle = Math.random() * tau;
  if (pattern === wavePatterns.runners) {
    spawn('fast', angle, 5.7);
    if (foes.length < 18) spawn('fast', angle + Math.PI, 5.7);
  } else if (pattern === wavePatterns.heavy) {
    spawn('brute', angle, 5.4);
  } else {
    spawn('mob', angle, 5.5);
  }
  return pattern.interval;
}

function recordRun(win) {
  const alreadyUnlocked = new Set(Object.keys(starterDecks).filter(deckUnlocked));
  completedDecks.add(starterKey);
  wonRun ||= win;
  const unlocked = Object.keys(starterDecks).filter(key => !alreadyUnlocked.has(key) && deckUnlocked(key));
  const newBest = score > best;
  best = Math.max(best, score);
  try {
    localStorage.setItem('lantern-best', best);
    localStorage.setItem('lantern-progress', JSON.stringify({ wonRun, completed: [...completedDecks] }));
  } catch {}
  renderPersonalBest();
  return { newBest, unlocked };
}

renderPersonalBest();

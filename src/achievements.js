const achievements = [
  { name: 'First Patrol', icon: '🌙', goal: 1, detail: 'Finish a run', value: () => patrols.runs },
  { name: 'Night Watch', icon: '🛡️', goal: 5, detail: 'Finish 5 runs', value: () => patrols.runs },
  { name: 'Grove Veteran', icon: '⭐', goal: 15, detail: 'Finish 15 runs', value: () => patrols.runs },
  { name: 'Crown Breaker', icon: '👑', goal: 1, detail: 'Defeat the Mist King', value: () => patrols.wins },
  { name: 'Dawn Keeper', icon: '☀️', goal: 5, detail: 'Win 5 runs', value: () => patrols.wins },
  { name: 'Squad Master', icon: '🏆', goal: 4, detail: 'Win with all 4 starting decks', value: () => patrols.winningDecks.size },
  { name: 'Spark Scout', icon: '💎', goal: 10, detail: 'Bank 10 sparks across runs', value: () => patrols.sparks },
  { name: 'Beacon Keeper', icon: '🏮', goal: 60, detail: 'Bank 60 sparks across runs', value: () => patrols.sparks },
  { name: 'Grove Defender', icon: '🎯', goal: 500, detail: 'Score 500 points in one run', value: () => best },
  { name: 'Firefly Champion', icon: '🌟', goal: 800, detail: 'Score 800 points in one run', value: () => best },
];

function savedCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

const patrols = { runs: completedDecks.size, wins: Number(wonRun), sparks: 0, winningDecks: new Set() };
try {
  const saved = JSON.parse(localStorage.getItem('lantern-achievements'));
  if (saved) {
    patrols.runs = Math.max(patrols.runs, savedCount(saved.runs));
    patrols.wins = Math.max(patrols.wins, savedCount(saved.wins));
    patrols.sparks = savedCount(saved.sparks);
    if (Array.isArray(saved.winningDecks)) {
      patrols.winningDecks = new Set(saved.winningDecks.filter(key => Object.hasOwn(starterDecks, key)));
    }
  }
} catch {}

let runBankedSparks = 0;
let earnedTrophies = new Set(achievements.filter(badge => badge.value() >= badge.goal));

function renderTrophyButton() {
  $('trophyButton').textContent = `🏆 Trophies ${earnedTrophies.size}/${achievements.length}`;
}

function recordPatrol(win) {
  patrols.runs++;
  patrols.sparks += runBankedSparks;
  if (win) {
    patrols.wins++;
    patrols.winningDecks.add(starterKey);
  }
  try {
    localStorage.setItem('lantern-achievements', JSON.stringify({
      ...patrols,
      winningDecks: [...patrols.winningDecks],
    }));
  } catch {}
  const unlocked = achievements.filter(badge => badge.value() >= badge.goal);
  const newlyEarned = unlocked.filter(badge => !earnedTrophies.has(badge));
  earnedTrophies = new Set(unlocked);
  renderTrophyButton();
  return newlyEarned;
}

function nextTrophyHint() {
  const next = achievements
    .filter(badge => !earnedTrophies.has(badge))
    .sort((first, second) => second.value() / second.goal - first.value() / first.goal)[0];
  if (!next) return '';
  return `<p class="tip">${next.icon} ${next.name} (${next.value()}/${next.goal}) · ${next.detail}</p>`;
}

function openTrophies() {
  setMode('trophies');
  showDialog(`<div class="deck-heading"><h2 id="modalTitle">Trophy shelf</h2><button type="button" class="secondary" id="closeTrophies">Back to camp</button></div>
    <p>${earnedTrophies.size} of ${achievements.length} earned</p>
    <ul class="trophy-list">${achievements.map(badge => {
      const progress = Math.min(badge.value(), badge.goal);
      const unlocked = progress === badge.goal;
      return `<li class="${unlocked ? 'earned' : ''}"><span class="trophy-icon" aria-hidden="true">${badge.icon}</span><div>
        <strong>${badge.name}</strong><small>${badge.detail}</small>
        <progress aria-label="${badge.name} progress" value="${progress}" max="${badge.goal}"></progress>
        <small>${unlocked ? 'Earned' : `${progress} / ${badge.goal}`}</small></div></li>`;
    }).join('')}</ul>`);
  $('dialog').scrollTop = 0;
  $('closeTrophies').onclick = () => {
    home();
    $('trophyButton').focus({ preventScroll: true });
  };
}

$('trophyButton').onclick = openTrophies;
renderTrophyButton();

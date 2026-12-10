const touchDisplay = matchMedia('(any-pointer: coarse)');
const fullscreenRoot = document.documentElement;

function fullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement;
}

function fullscreenAllowed() {
  return (document.fullscreenEnabled && typeof fullscreenRoot.requestFullscreen === 'function')
    || (document.webkitFullscreenEnabled && typeof fullscreenRoot.webkitRequestFullscreen === 'function');
}

function syncFullscreenControl() {
  const button = $('fullscreenToggle');
  if (!button) return;
  const active = Boolean(fullscreenElement());
  button.hidden = !active && !fullscreenAllowed();
  button.textContent = active ? 'Exit fullscreen' : 'Go fullscreen';
}

function handleFullscreenChange() {
  syncFullscreenControl();
  if (touchDisplay.matches && fullscreenElement() === fullscreenRoot) {
    lockLandscape();
  }
}

async function lockLandscape() {
  try {
    await screen.orientation?.lock?.('landscape');
  } catch {
    return;
  }
}

async function enterGameFullscreen() {
  if (fullscreenElement() || !fullscreenAllowed()) return;
  try {
    if (document.fullscreenEnabled && fullscreenRoot.requestFullscreen) {
      await fullscreenRoot.requestFullscreen();
    } else {
      await fullscreenRoot.webkitRequestFullscreen();
    }
  } catch {
    const status = $('fullscreenStatus');
    if (status) status.textContent = 'Fullscreen is unavailable in this browser.';
  }
}

async function toggleGameFullscreen() {
  if (!fullscreenElement()) {
    await enterGameFullscreen();
    return;
  }
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.webkitExitFullscreen();
  } catch {
    $('fullscreenStatus').textContent = 'Use your browser controls to exit fullscreen.';
  }
}

document.addEventListener('fullscreenchange', handleFullscreenChange);
document.addEventListener('webkitfullscreenchange', handleFullscreenChange);

$('start').onclick = () => {
  if (touchDisplay.matches) enterGameFullscreen();
  chooseStarter();
};

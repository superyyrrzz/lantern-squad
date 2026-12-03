const maxRabbitHealth = 6;
const rabbitProtectionTime = 1.5;
const rabbitRespawnTime = 3;
const slamRadius = 2.35;
const slamColor = '#ff635c';
let rabbitHealth = maxRabbitHealth;
let rabbitProtection = 0;
let respawnLeft = 0;

function resetRabbit() {
  rabbitHealth = maxRabbitHealth;
  rabbitProtection = 0;
  respawnLeft = 0;
  avatar.visible = true;
  heroMark.visible = true;
  heroMark.material = material('#ffe799', false);
  renderRabbitHealth();
}

function renderRabbitHealth() {
  const health = $('rabbitHealth');
  const label = respawnLeft > 0
    ? `Rabbit respawns in ${Math.ceil(respawnLeft)} seconds`
    : `Rabbit has ${rabbitHealth / 2} of 3 hearts`;
  health.setAttribute('aria-label', label);
  $('rabbitRespawn').textContent = respawnLeft > 0 ? `Back in ${Math.ceil(respawnLeft)}s` : '';
  [...$('rabbitHearts').children].forEach((heart, index) => {
    heart.dataset.fill = Math.max(0, Math.min(2, rabbitHealth - index * 2));
  });
}

function healRabbit(amount) {
  if (respawnLeft > 0) return;
  rabbitHealth = Math.min(maxRabbitHealth, rabbitHealth + amount);
  renderRabbitHealth();
}

function hurtRabbit(amount, source) {
  if (respawnLeft > 0 || rabbitProtection > 0) return false;
  rabbitHealth = Math.max(0, rabbitHealth - amount);
  ring(avatar.position, '#ff8d84', .84, .28);
  noise(185, .16, 'triangle', .065);
  if (rabbitHealth === 0) {
    respawnLeft = rabbitRespawnTime;
    avatar.visible = false;
    heroMark.visible = false;
    clearCardPreview();
    controlsOff();
    renderMana();
    say('Rabbit knocked out! Back in 3s.', rabbitRespawnTime);
  } else {
    rabbitProtection = rabbitProtectionTime;
    const offset = avatar.position.clone().sub(source);
    if (offset.lengthSq() < .001) offset.set(0, 0, 1);
    avatar.position.addScaledVector(offset.normalize(), .8);
    bound(avatar.position, 6.35);
    target = null;
    heroMark.material = material('#9de6ff', false);
    say(amount === 2 ? 'Mist King slam! −1 heart' : 'Ouch! −½ heart', 1.15);
  }
  hud();
  return true;
}

function stepRabbitStatus(dt) {
  if (rabbitProtection > 0) {
    rabbitProtection = Math.max(0, rabbitProtection - dt);
    if (rabbitProtection === 0) heroMark.material = material('#ffe799', false);
  }
  if (respawnLeft <= 0) return;
  respawnLeft = Math.max(0, respawnLeft - dt);
  if (respawnLeft > 0) return;
  resetRabbit();
  rabbitProtection = rabbitProtectionTime;
  heroMark.material = material('#9de6ff', false);
  avatar.position.set(0, 0, 1.45);
  controlsOff();
  hud();
  renderMana();
  say('Rabbit is back!', 1.5);
}

function checkRabbitContact() {
  if (respawnLeft > 0 || rabbitProtection > 0) return;
  for (const foe of foes) {
    if (foe.freeze > 0) continue;
    const radius = foe.kind === 'boss' ? .82 : .56;
    if (avatar.position.distanceToSquared(foe.obj.position) >= radius * radius) continue;
    hurtRabbit(1, foe.obj.position);
    return;
  }
}

function beginSlam(foe) {
  const center = foe.obj.position;
  foe.wind = 2;
  foe.ring = new THREE.Group();
  foe.ring.position.copy(center);
  piece(foe.ring, 'ring', slamColor, 0, .10, 0, slamRadius, slamRadius, slamRadius, Math.PI / 2, 0, 0, false);
  const fill = piece(foe.ring, 'disk', slamColor, 0, .07, 0, slamRadius, 1, slamRadius, 0, 0, 0, false);
  fill.material = new THREE.MeshBasicMaterial({ color: slamColor, transparent: true, opacity: .31, depthWrite: false });
  foe.ring.userData.fill = fill;
  world.add(foe.ring);
  say('Mist King slam! Leave the red circle or use Pulse.', 2);
}

function resolveSlam(foe) {
  const center = foe.ring.position.clone();
  discardTelegraph(foe);
  foe.skill = 8;
  life = Math.max(0, life - 12);
  ring(center, slamColor, slamRadius, .45);
  const hit = avatar.position.distanceToSquared(center) <= slamRadius * slamRadius && hurtRabbit(2, center);
  if (!hit) say('The lantern took a heavy hit!', 1.4);
}

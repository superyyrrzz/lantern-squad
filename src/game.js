const waves=[32,35,38,49], names=['Wave 1','Wave 2','Wave 3','Mist King'], keys=new Set(),foes=[],loot=[],shots=[],effects=[],helpers=[];let mode='home',phase=0,timeLeft=0,elapsed=0,life=100,score=0,kills=0,cargo=0,charge=0,spawnWait=0,fireWait=0,beat=0,choiceLeft=0,choiceSet=[],guideBack='',best=0,audioOn=false,audioCtx,stick=null,stickDir={x:0,z:0},target=null,toastTime=0,wall=0,bossSpawned=false;
try{best=Number(localStorage.getItem('lantern-best'))||0;audioOn=localStorage.getItem('lantern-sound')==='on'}catch{}function noise(note,length=.08,shape='sine',gain=.045){if(!audioOn)return;try{audioCtx||=new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});const tone=audioCtx.createOscillator(),vol=audioCtx.createGain();tone.type=shape;tone.frequency.setValueAtTime(note,audioCtx.currentTime);tone.frequency.exponentialRampToValueAtTime(note*.7,audioCtx.currentTime+length);vol.gain.setValueAtTime(gain,audioCtx.currentTime);vol.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+length);tone.connect(vol);vol.connect(audioCtx.destination);tone.start();tone.stop(audioCtx.currentTime+length)}catch{}}
function soundLabel(){$('audio').innerHTML=icon(audioOn?'sound':'mute');$('audio').ariaLabel=audioOn?'Turn sound off':'Turn sound on';$('audio').setAttribute('aria-pressed',audioOn)}soundLabel();$('audio').onclick=()=>{audioOn=!audioOn;soundLabel();try{localStorage.setItem('lantern-sound',audioOn?'on':'off')}catch{}noise(700,.12)};$('guide').innerHTML=icon('help');$('pauseBtn').innerHTML=icon('pause');document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
function controlsOff(){stick=null;target=null;stickDir={x:0,z:0};keys.clear();$('stick').classList.remove('active')}function setMode(next){clearCardPreview();mode=next;document.body.dataset.state=next==='help'&&guideBack==='home'?'home':next;controlsOff();fit()}function showDialog(content){$('modalContent').innerHTML=content;$('shade').hidden=false;document.querySelector('#dialog button')?.focus({preventScroll:true})}function hideDialog(){$('shade').hidden=true}function say(text,duration=2){$('notice').textContent=text;$('notice').classList.add('show');toastTime=duration}function renderSparks() {
  const meter = $('sparkSlots');
  meter.setAttribute('aria-label', `${cargo} of ${sparkCapacity} sparks carried. ${sparkCapacity - cargo} empty slots.`);
  [...meter.children].forEach((slot, index) => {
    slot.toggleAttribute('data-filled', index < cargo);
  });
  $('sparkPouch').toggleAttribute('data-full', cargo === sparkCapacity);
}

function hud() {
  renderRabbitHealth();
  renderSparks();
  $('fieldCoins').textContent = `◆ ${sparkCoins}`;
  $('fieldCoins').setAttribute('aria-label', `${sparkCoins} banked sparks`);
  $('waveName').textContent = names[phase];
  [...$('waveSteps').children].forEach((step, index) => {
    step.dataset.step = index < phase ? 'done' : index === phase ? 'current' : 'next';
  });
  $('clock').textContent = `00:${String(Math.ceil(Math.max(0, timeLeft))).padStart(2, '0')}`;
  $('healthValue').textContent = `${Math.ceil(life)}%`;
  $('hpBar').style.width = `${life}%`;
  $('points').textContent = score;
  const pulse = $('burst');
  pulse.disabled = respawnLeft > 0 || charge > 0;
  pulse.style.setProperty('--pulse-ready', `${100 * clamp(1 - charge / pulseCooldown, 0, 1)}%`);
  pulse.querySelector('span').textContent = charge > 0 ? `${Math.ceil(charge)}s` : 'Pulse';
  pulse.setAttribute('aria-label', charge > 0 ? `Pulse recharges in ${Math.ceil(charge)} seconds` : 'Cast Pulse');
  const boss = foes.find(foe => foe.kind === 'boss');
  const status = $('bossStatus');
  status.hidden = !boss;
  if (boss) {
    $('bossHealth').max = boss.max;
    $('bossHealth').value = Math.max(0, boss.hp);
    status.toggleAttribute('data-shielded', Boolean(boss.shield));
    $('bossState').textContent = boss.wind > 0 ? 'Slam incoming' : boss.shield ? 'Shielded' : `${Math.ceil(boss.hp / boss.max * 100)}%`;
  }
  $('hint').textContent = respawnLeft > 0 ? 'Allies are still fighting'
    : boss?.shield ? 'Break the shield with Pulse'
    : cargo === sparkCapacity ? 'Return for +2 mana'
    : cargo > 0 ? 'Return to the lantern'
    : '';
}

const sparkCapacity = 4;
const fullPouchMana = 2;
const sparkNotes = [659, 831, 988, 1319];

function collectSpark() {
  cargo++;
  renderSparks();
  healRabbit(1);
  const full = cargo === sparkCapacity;
  noise(sparkNotes[cargo - 1], full ? .32 : .12);
  if (full) ring(avatar.position, '#ffda54', 1.05, .36);
}

function bankSparks() {
  const delivered = cargo;
  const full = delivered === sparkCapacity;
  const manaRestored = full ? Math.min(fullPouchMana, manaMax - mana) : 0;
  sparkCoins += delivered;
  runBankedSparks += delivered;
  life = Math.min(100, life + delivered * (runGear.has('ward') ? 8 : 4));
  score += delivered * 3;
  charge = Math.max(0, charge - delivered * 1.7);
  mana += manaRestored;
  cargo = 0;
  const reward = manaRestored >= .1 ? ` · +${Number(manaRestored.toFixed(1))} mana` : '';
  say(`+${delivered} ◆ banked${reward}`, full ? 2 : 1);
  ring({ x: 0, z: 0 }, full ? '#c8aaff' : '#fee297', full ? 2.3 : 1.7, .45);
  noise(full ? 1350 : 1150, .16);
  hud();
  renderMana();
}
const pulseCooldown = 7;
$('sparkSlots').innerHTML = Array.from({ length: sparkCapacity }, () => icon('gem')).join('');
$('waveSteps').innerHTML = waves.map(() => '<i></i>').join('');
function help(){if(!['home','run','pause'].includes(mode))return;guideBack=mode;setMode('help');showDialog(`<div class="eyebrow">FIELD GUIDE</div><h2 id="modalTitle">How to play</h2><ol class="steps"><li><b>Drag to move.</b> Or tap where you want to go. Your rabbit automatically shoots the nearest enemy in range, even when facing away.</li><li><b>Collect gold sparks.</b> Each spark heals half a heart. Return sparks to heal the lantern, recharge Pulse, and buy an upgrade at the gear shop after wave 2. Bring back a full pouch to restore up to 2 mana.</li><li><b>Watch your hearts.</b> Touching enemies knocks you back and costs half a heart. Lose all three and you return to the lantern after 3 seconds.</li><li><b>Tap Pulse</b> to push back nearby enemies.</li><li><b>Play cards with mana.</b> Tap a card to preview it, then tap again to play. You get a short slow-motion window when focus is ready. Mana refills slowly, so save it for the right moment. Freeze foes, then hit them with Chain Lightning for double damage. Pick a new card between waves. Tap Deck to see every card you have.</li><li><b>Beat the Mist King.</b> Get close and use Pulse to break his purple shield. Leave the red circle to dodge his slam or use Pulse during the windup to cancel it for 20 bonus points. Defeat him before time runs out!</li></ol><p class="tip">Keyboard: Move with WASD or arrow keys. Press Space for Pulse or 1–3 to select and confirm cards.</p><button class="gold" id="backHelp">Got it</button>`);$('backHelp').onclick=()=>{if(guideBack==='pause')pauseScreen();else{hideDialog();setMode(guideBack);(guideBack==='home'?$('guide'):$('pauseBtn')).focus({preventScroll:true})}}}$('guide').onclick=help;
function pauseScreen(){setMode('pause');showDialog(`<div class="eyebrow">CAMPFIRE BREAK</div><h2 id="modalTitle">Game paused</h2><p>The timer and enemies will wait for you.</p><div class="actions"><button class="gold" id="resume">Resume</button><button type="button" class="secondary" id="fullscreenToggle" hidden>Go fullscreen</button><button class="secondary" id="leave">Back to camp</button></div><p id="fullscreenStatus" class="tip" role="status"></p>`);syncFullscreenControl();$('fullscreenToggle').onclick=toggleGameFullscreen;$('resume').onclick=()=>{hideDialog();setMode('run')};$('leave').onclick=home}$('pauseBtn').onclick=()=>{if(mode==='run')pauseScreen()};
function removeItem(list,index,key='obj'){world.remove(list[index][key]);list.splice(index,1)}function clean(){for(const list of [foes,loot,shots,effects,helpers])while(list.length){if(list===foes)discardTelegraph(list.at(-1));removeItem(list,list.length-1)}}function home(){clean();resetRabbit();hideDialog();setMode('home');avatar.position.set(-1.45,0,2.35);avatar.scale.setScalar(1);avatar.rotation.y=.23;for(const obj of decor)obj.visible=true;$('notice').classList.remove('show')}
function start(key=starterKey){if(!deckUnlocked(key))return;prepareRun(key);clean();hideDialog();for(const obj of decor)obj.visible=false;phase=0;timeLeft=waves[0];elapsed=0;life=100;score=kills=cargo=charge=0;spawnWait=1.5;fireWait=.1;beat=0;bossSpawned=false;resetRabbit();resetWorkshop();runBankedSparks=0;resetCards();avatar.position.set(0,0,2);avatar.scale.setScalar(1);setMode('run');spawnWait=spawnWaveGroup();hud();say(`${starterDecks[starterKey].name} · ${currentWavePreview(0).title}`,3.4);noise(740,.22)}
function spawn(kind,angle=Math.random()*tau,radius=6.35){const brute=kind==='brute';const obj=character(brute?'mob':kind);obj.position.set(Math.cos(angle)*radius,0,Math.sin(angle)*radius);const boss=kind==='boss',fast=kind==='fast';if(!boss)obj.scale.setScalar(brute?1.12:fast?.64:.78);const hp=boss?46:brute?7:fast?2:phase>0?4:3;foes.push({obj,kind,hp,max:hp,speed:boss?.28:brute?.30:fast?.75:.44+phase*.03,attack:.8,freeze:0,flash:0,wind:0,skill:6,angle:Math.random()*tau,ring:null});if(boss){const foe=foes.at(-1);foe.shield=piece(obj,'ring','#e0aeff',0,.52,0,.58,.58,.58,Math.PI/2,0,0,false);bossSpawned=true;say('Get close to the Mist King and tap Pulse!',4)}}
function addLoot(pos){if(loot.length>23)removeItem(loot,0);const obj=piece(world,'gem','#ffdb62',pos.x,.33,pos.z,.14,.23,.14,0,.2,0,false);loot.push({obj,time:18,phase:Math.random()*tau})}function ring(pos,color,size,duration){const obj=piece(world,'ring',color,pos.x,.085,pos.z,.1,.1,.1,Math.PI/2,0,0,false);effects.push({obj,size,time:duration,max:duration})}function discardTelegraph(foe){if(foe.ring){world.remove(foe.ring);foe.ring.userData.fill.material.dispose();foe.ring=null}foe.wind=0}function damage(foe,amount){if(!foes.includes(foe)||foe.shield)return;foe.hp-=amount;foe.flash=.17;if(foe.hp>0)return;discardTelegraph(foe);const pos=foe.obj.position;ring(pos,'#c8f3be',.55,.22);addLoot(pos);score+=foe.kind==='boss'?100:10;kills++;removeItem(foes,foes.indexOf(foe));noise(240,.07,'triangle',.018);if(foe.kind==='boss')end(true)}function nearest(pos,range){return foes.filter(foe=>foe.obj.position.distanceToSquared(pos)<range*range).sort((first,second)=>first.obj.position.distanceToSquared(pos)-second.obj.position.distanceToSquared(pos))}function shoot(source,foe,amount,color){const obj=piece(world,'orb',color,source.x,.55,source.z,.105,.1,.16,0,0,0,false);shots.push({obj,foe,amount,ttl:1.7});noise(560,.04,'sine',.012)}
function end(win){if(mode!=='run')return;setMode('end');if(win)score+=Math.ceil(life);const result=recordRun(win);const trophies=recordPatrol(win);showDialog(`<div class="eyebrow">${win?'DAWN BREAKS':'BACK TO CAMP'}</div><h2 id="modalTitle">${win?'You kept the light alive!':life<=0?'The lantern went out':'The Mist King escaped'}</h2><p>${win?'The Mist King is gone. Firefly Grove is safe again.':life<=0?'Bring gold sparks back to the lantern to keep it lit.':'Break the purple shield with Pulse, then stay in range and leave the red circle when he charges.'}</p><div class="stats">${score} <small>pts</small></div><p class="tip">Enemies cleared: ${kills} · Personal best: ${best}</p>${result.newBest?'<p class="result-reward">New personal best!</p>':''}${result.unlocked.length?`<p class="result-reward">Unlocked ${result.unlocked.map(key=>starterDecks[key].name).join(' and ')}</p>`:''}${trophies.length?`<p class="result-reward">🏆 Earned ${trophies.map(badge=>badge.name).join(' · ')}</p>`:nextTrophyHint()}<div class="actions"><button class="gold" id="again">Play again</button><button class="secondary" id="camp">Back to camp</button></div>`);$('again').onclick=chooseStarter;$('camp').onclick=home;noise(win?950:280,.32)}
function burst(){if(mode!=='run'||respawnLeft>0||charge>0)return;charge=pulseCooldown;const pos=avatar.position,range=3.15;ring(pos,'#ffe497',range,.43);ring(pos,'#a9ebce',range*.86,.34);noise(150,.28,'triangle',.1);for(const foe of [...foes]){if(mode!=='run')break;const fp=foe.obj.position,dist=Math.hypot(fp.x-pos.x,fp.z-pos.z);if(dist>range)continue;if(foe.shield){foe.obj.remove(foe.shield);foe.shield=null;say('Shield down! Stay close!',1.8);noise(1040,.28)}if(foe.wind){discardTelegraph(foe);foe.skill=7;score+=20;ring(fp,'#ffe497',1.6,.36);say('Slam stopped! +20 pts',1.6);noise(1250,.18)}const push=foe.kind==='boss'?.25:1.15;fp.x+=(fp.x-pos.x)/(dist||1)*push;fp.z+=(fp.z-pos.z)/(dist||1)*push;bound(fp,6.5);damage(foe,3)}hud()}
function bindBattleTap(button, activate) {
  let touch = null;
  let handledTouch = false;

  button.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch') {
      handledTouch = false;
      return;
    }
    if (mode !== 'run' || touch || button.disabled) return;
    handledTouch = true;
    touch = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    button.setPointerCapture(event.pointerId);
  });

  function movedTooFar(event) {
    return Math.hypot(event.clientX - touch.x, event.clientY - touch.y) > 14;
  }

  button.addEventListener('pointermove', event => {
    if (event.pointerId === touch?.id && movedTooFar(event)) touch.moved = true;
  });

  button.addEventListener('pointerup', event => {
    if (event.pointerId !== touch?.id) return;
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    const tapped = !touch.moved && !movedTooFar(event) && button.contains(hit);
    touch = null;
    if (tapped && mode === 'run' && !button.disabled) activate(event);
  });

  function cancelTouch(event) {
    if (event.pointerId === touch?.id) touch = null;
  }

  button.addEventListener('pointercancel', cancelTouch);
  button.addEventListener('lostpointercapture', cancelTouch);
  button.addEventListener('click', event => {
    if (event.pointerType === 'touch' || (handledTouch && event.detail > 0)) return;
    activate(event);
  });
}

bindBattleTap($('burst'), burst);
function bound(pos,radius){const distance=Math.hypot(pos.x,pos.z);if(distance>radius){pos.x*=radius/distance;pos.z*=radius/distance}}function gameStep(dt){stepRabbitStatus(dt);elapsed+=dt;timeLeft-=dt;mana=Math.min(manaMax,mana+dt*manaPerSecond);charge=Math.max(0,charge-dt);fireWait-=dt;spawnWait-=dt;const pos=avatar.position;let dx=stickDir.x+(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),dz=stickDir.z+(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);if(target&&!dx&&!dz){dx=target.x-pos.x;dz=target.z-pos.z;if(Math.hypot(dx,dz)<.11){target=null;dx=dz=0}}const speed=Math.hypot(dx,dz);if(speed&&respawnLeft<=0){const moveSpeed=runGear.has('boots')?3.84:3.2;pos.x+=dx/speed*dt*moveSpeed;pos.z+=dz/speed*dt*moveSpeed;avatar.rotation.y=Math.atan2(dx,dz)*.7;bound(pos,6.35)}avatar.userData.body.position.y=speed?Math.abs(Math.sin(elapsed*13))*.13:Math.sin(elapsed*4)*.025;
if(spawnWait<=0&&(foes.length<18||(phase===waves.length-1&&!bossSpawned))){spawnWait=spawnWaveGroup()*(.9+Math.random()*.2)}if(respawnLeft<=0&&fireWait<=0)fireRabbit(pos,speed>0);stepAllies(dt);
for(const foe of foes){const fp=foe.obj.position,dist=Math.hypot(fp.x,fp.z),boss=foe.kind==='boss';foe.flash=Math.max(0,foe.flash-dt);foe.obj.userData.body.position.y=Math.abs(Math.sin(elapsed*(boss?3:6)+foe.angle))*.075+foe.flash*.8;foe.obj.rotation.y=Math.atan2(-fp.x,-fp.z);if(isFrozen(foe,dt))continue;const guard=!boss&&helpers.find(ally=>ally.kind==='guardian'&&ally.obj.position.distanceToSquared(fp)<5.76);if(guard){const offset=guard.obj.position.clone().sub(fp);if(offset.lengthSq()>.25)fp.addScaledVector(offset.normalize(),dt*foe.speed);else guard.time-=dt*(guard.armor?.5:1);continue}if(foe.wind){foe.wind-=dt;if(foe.wind<=0)resolveSlam(foe);else foe.ring.userData.fill.material.opacity=.28+Math.sin(wall*12)*.10;continue}if(dist>.99){const step=dt*foe.speed;fp.x-=fp.x/dist*step;fp.z-=fp.z/dist*step}else{foe.attack-=dt;if(foe.attack<=0){life=Math.max(0,life-(boss||foe.kind==='brute'?3:2));foe.attack=1.9;ring({x:0,z:0},'#ffc48c',1.12,.24)}if(boss){foe.skill-=dt;if(foe.skill<=0)beginSlam(foe)}}}
if(life<=0){end(false);return}
checkRabbitContact();
for(let idx=shots.length-1;idx>=0;idx--){const shot=shots[idx];if(!foes.includes(shot.foe)||(shot.ttl-=dt)<=0){removeItem(shots,idx);continue}const aim=shot.foe.obj.position,proj=shot.obj.position,dx=aim.x-proj.x,dz=aim.z-proj.z,length=Math.hypot(dx,dz),step=dt*10;if(length<=step+.16){if(shot.foe.shield)ring(aim,'#dbaeff',.66,.15);damage(shot.foe,shot.amount);removeItem(shots,idx);if(mode!=='run')return}else{proj.x+=dx/length*step;proj.z+=dz/length*step;shot.obj.rotation.y=Math.atan2(dx,dz)}}for(let idx=loot.length-1;idx>=0;idx--){const drop=loot[idx],fp=drop.obj.position;drop.time-=dt;drop.obj.rotation.y+=dt*2;fp.y=.28+.1*Math.sin(elapsed*4+drop.phase);if(respawnLeft<=0&&Math.hypot(pos.x-fp.x,pos.z-fp.z)<(runGear.has('magnet')?1.65:.96)&&cargo<sparkCapacity){collectSpark();removeItem(loot,idx)}else if(drop.time<=0)removeItem(loot,idx)}if(respawnLeft<=0&&cargo&&Math.hypot(pos.x,pos.z)<1.6)bankSparks();if(life<=0){end(false);return}if(timeLeft<=0){if(phase===1)openGearShop();else if(phase<waves.length-1)draft();else end(false);return}beat-=dt;if(beat<=0){hud();renderMana();beat=.12}}
const ray=new THREE.Raycaster(),ground=new THREE.Plane(new THREE.Vector3(0,1,0),0);function pointAt(event){const box=stage.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((event.clientX-box.left)/box.width*2-1,1-(event.clientY-box.top)/box.height*2),camera);const hit=ray.ray.intersectPlane(ground,new THREE.Vector3());if(hit)bound(hit,6.35);return hit}const steerPad=$('steerPad');for(const area of [stage,steerPad]){area.addEventListener('pointerdown',event=>{if(mode!=='run'||respawnLeft>0||stick)return;event.preventDefault();area.setPointerCapture(event.pointerId);stick={id:event.pointerId,x:event.clientX,y:event.clientY,drag:false,pad:area===steerPad};target=null;const pad=$('stick');pad.style.left=`${stick.x}px`;pad.style.top=`${stick.y}px`;pad.firstElementChild.style.transform='none';pad.classList.add('active')});area.addEventListener('pointermove',event=>{if(!stick||stick.id!==event.pointerId)return;const dx=event.clientX-stick.x,dy=event.clientY-stick.y,dist=Math.hypot(dx,dy);if(dist>7)stick.drag=true;if(stick.drag){stickDir={x:dx/Math.max(20,dist),z:dy/Math.max(20,dist)};$('stick').firstElementChild.style.transform=`translate(${dx/Math.max(1,dist)*Math.min(24,dist)}px,${dy/Math.max(1,dist)*Math.min(24,dist)}px)`}});function pointerEnd(event){if(!stick||stick.id!==event.pointerId)return;if(!stick.drag&&!stick.pad&&event.type==='pointerup'){if(selectedCardSlot!==null)clearCardPreview();target=pointAt(event)}stick=null;stickDir={x:0,z:0};$('stick').classList.remove('active')}for(const action of ['pointerup','pointercancel','lostpointercapture'])area.addEventListener(action,pointerEnd)}document.addEventListener('keydown',event=>{if(mode==='run'){const key=event.key.toLowerCase();if(['1','2','3'].includes(key)){event.preventDefault();if(!event.repeat)chooseCard(Number(key)-1);return}if([' ','arrowleft','arrowright','arrowdown','arrowup','w','a','s','d','escape'].includes(key)){event.preventDefault();if(key===' ')burst();else if(key==='escape'){if(selectedCardSlot!==null)clearCardPreview();else pauseScreen()}else{keys.add(key);target=null}}}else if(event.key==='Escape'&&mode==='trophies'){event.preventDefault();$('closeTrophies').click()}else if(event.key==='Escape'&&mode==='starter'){event.preventDefault();closeStarter()}else if(event.key==='Escape'&&mode==='deck'){event.preventDefault();$('closeDeck').click()}else if(event.key==='Escape'&&mode==='pause')$('resume').click()});document.addEventListener('keyup',event=>keys.delete(event.key.toLowerCase()));document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='run')pauseScreen()});window.addEventListener('blur',()=>{if(mode==='run')pauseScreen()});
const vec=new THREE.Vector3();function flatRender(){const ctx=flat,width=ctx.canvas.width,height=ctx.canvas.height;function project(px,py,pz){vec.set(px,py,pz).project(camera);return [(vec.x+1)*width/2,(1-vec.y)*height/2]}function polygon(points,fill){ctx.beginPath();points.forEach(([px,py],idx)=>idx?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.closePath();ctx.fillStyle=fill;ctx.fill()}function label(pos,text,size){const [px,py]=project(pos.x,pos.y,pos.z);ctx.font=`${size*width/(camera.right-camera.left)}px system-ui`;ctx.textAlign='center';ctx.fillText(text,px,py)}function flatCircle(pos,size,color,fill){const [px,py]=project(pos.x,.11,pos.z),radius=size*width/(camera.right-camera.left);ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(px,py,radius,radius*.61,0,0,tau);if(fill){ctx.fillStyle=fill;ctx.fill()}ctx.stroke()}ctx.clearRect(0,0,width,height);const upper=edges.map(([px,pz])=>project(px,0,pz)),lower=edges.map(([px,pz])=>project(px*.82,-1.8,pz*.82));for(let idx=0;idx<sides;idx++){let next=(idx+1)%sides;polygon([upper[idx],upper[next],lower[next],lower[idx]],idx%2?'#435d60':'#546a68')}polygon(upper,'#789a76');if(rabbitProtection>0)flatCircle(avatar.position,.53,'#9de6ff');for(const [px,pz,sz] of [[-4,-3,1.8],[2,-5,2],[4,-3,2],[-5,1,1.3],[5,1,1.4]])label({x:px,y:0,z:pz},'🌲',sz);label({x:0,y:0,z:0},'🏮',2.5);for(const drop of loot)label(drop.obj.position,'🔶',.32);for(const obj of [...decor.filter(item=>item.visible),...foes.map(foe=>foe.obj),avatar,...helpers.map(item=>item.obj)].sort((a,b)=>a.position.z-b.position.z))if(obj.visible)label(obj.position,{bee:'🐝',queen:'👑',guardian:'🐻',wolf:'🐺',dragon:'🐉',egg:'🥚',rabbit:'🐇',mob:'👾',fast:'👻',boss:'👑'}[obj.userData.kind],obj.userData.kind==='boss'?1.5:1);for(const foe of foes){if(foe.shield)flatCircle(foe.obj.position,1,'#d5acff');if(foe.wind)flatCircle(foe.ring.position,slamRadius,slamColor,'#ff635c47')}for(const shot of shots)label(shot.obj.position,'✦',.4);for(const fx of effects){const [px,py]=project(fx.obj.position.x,.1,fx.obj.position.z);const radius=fx.obj.scale.x*width/(camera.right-camera.left);ctx.strokeStyle='#ffe8a0';ctx.beginPath();ctx.ellipse(px,py,radius,radius*.61,0,0,tau);ctx.stroke()}}
function positionSparkPouch() {
  const pouch = $('sparkPouch');
  pouch.hidden = !avatar.visible;
  if (pouch.hidden) return;
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  vec.copy(avatar.position);
  vec.y += 2;
  vec.project(camera);
  const center = (vec.x + 1) * width / 2;
  const left = clamp(center - pouch.offsetWidth / 2, 0, width - pouch.offsetWidth);
  const above = (1 - vec.y) * height / 2 - pouch.offsetHeight - 3;
  const top = above < 52 ? (1 - vec.copy(avatar.position).project(camera).y) * height / 2 + 12 : above;
  pouch.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px)`;
}
let last=performance.now();function frame(now){const dt=Math.min(.07,Math.max(0,(now-last)/1000));last=now;wall+=dt;if(mode==='run')gameStep(cardBattleDelta(dt));if(mode==='pick'&&!document.hidden){choiceLeft-=dt;$('autoPick').textContent=Math.max(0,Math.ceil(choiceLeft));if(choiceLeft<=0)equip(choiceSet[0])}if(mode==='home'){avatar.userData.body.position.y=Math.sin(wall*2.6)*.035;mascotBee.position.y=.34+Math.sin(wall*3)*.15;decor.forEach((obj,idx)=>obj.rotation.y=Math.sin(wall*.8+idx)*.16+(idx%2?-.4:.3))}if(['run','home'].includes(mode)){for(let idx=effects.length-1;idx>=0;idx--){const fx=effects[idx];fx.time-=dt;if(fx.time<=0)removeItem(effects,idx);else fx.obj.scale.setScalar(Math.max(.04,fx.size*(1-fx.time/fx.max)))}if(toastTime>0&&(toastTime-=dt)<=0)$('notice').classList.remove('show');heroMark.position.set(avatar.position.x,.06,avatar.position.z);heroMark.scale.setScalar((mode==='home'?.64:.48)+Math.sin(wall*3)*.025);halo.material.opacity=.48+Math.sin(wall*2.2)*.1;for(const mote of motes){mote.obj.position.y=mote.base+Math.sin(wall*.9+mote.phase)*.22;mote.obj.visible=Math.sin(wall*1.5+mote.phase)>-.72}}if(renderer)renderer.render(scene,camera);else{camera.updateMatrixWorld();flatRender()}if(mode==='run')positionSparkPouch();requestAnimationFrame(frame)}requestAnimationFrame(frame);

import * as THREE from '../vendor/three.module.min.js';
import { createTickBoomTextures } from './textures.js?v=3';
import { DaylightPostFX } from './postfx.js?v=3';
import { TickBoomAudio } from './audio.js?v=3';
import { BeachClubScene } from './beachclub.js?v=3';
import { PartyCharacters } from './characters.js?v=3';
import { PartyBomb } from './bomb.js?v=3';

const stageEl = document.getElementById('portrait-stage');
const glCanvas = document.getElementById('gl-canvas');
const fxCanvas = document.getElementById('fx-canvas');
const fxCtx = fxCanvas.getContext('2d');

const modeBtn = document.getElementById('mode-btn');
const modeLabel = document.getElementById('mode-label');
const scorePill = document.getElementById('score-pill');
const scoreVal = document.getElementById('score-val');
const soundBtn = document.getElementById('sound-btn');
const seatChips = [...document.querySelectorAll('.seat-chip')];
const fuseBar = document.getElementById('fuse-bar');
const cookBadge = document.getElementById('cook-badge');
const fuseFill = document.getElementById('fuse-fill');
const fuseStatus = document.getElementById('fuse-status');
const rewardLayer = document.getElementById('reward-layer');
const calloutEl = document.getElementById('callout');
const deflectBtn = document.getElementById('deflect-btn');
const coachText = document.getElementById('coach-text');
const fakeBtn = document.getElementById('fake-btn');
const passBtns = [...document.querySelectorAll('.pass-btn')];
const resultPanel = document.getElementById('result-panel');
const resultEmblem = document.getElementById('result-emblem');
const resultStars = [...document.querySelectorAll('.res-star')];
const resultTitle = document.getElementById('result-title');
const resultMvp = document.getElementById('result-mvp');
const resultSub = document.getElementById('result-sub');
const resScore = document.getElementById('res-score');
const resCook = document.getElementById('res-cook');
const resDeflects = document.getElementById('res-deflects');
const replayBtn = document.getElementById('replay-btn');

// -------- THREE.JS SETUP --------
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#2d84e4');

const camera = new THREE.PerspectiveCamera(44, 9 / 16, 0.1, 110);
const tex = createTickBoomTextures(renderer);
const audio = new TickBoomAudio();
const beach = new BeachClubScene(scene, tex);
const chars = new PartyCharacters(beach.root, tex);
const bomb = new PartyBomb(beach.root, tex, beach);
const postfx = new DaylightPostFX(renderer, 390, 694);
const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

// -------- CAMERA & GAME STATE --------
const cam = {
  angle: 0,           // 0 = facing North from South (YOU / P1), PI = facing South (P2 in 2P DUEL!)
  targetAngle: 0,
  dist: 10.6,
  height: 5.7,
  shake: 0,
  zoom: 0,
  focus: new THREE.Vector3(),
};

const state = {
  mode: '4p',         // '4p' (4P PARTY vs 3 AI) | '2p' (2P DUEL PASS & PLAY)
  phase: 'holding',   // 'holding' | 'flying' | 'boom' | 'ended'
  round: 1,
  holder: 0,
  fromIdx: 0,
  toIdx: 0,
  fuseMax: 9.0,
  fuseLeft: 9.0,
  holdTime: 0,
  cookMult: 1,        // 1 .. 5 daredevil multiplier while cooking!
  fakeUsed: false,
  deflectWindow: false,
  deflected: false,
  aiHoldTarget: 0.9,
  tickAccum: 0,
  score: 0,
  displayScore: 0,
  maxCook: 1,
  deflects: 0,
  clutches: 0,
  fakes: 0,
  hitStop: 0,
  fx: { gold: 0, cyan: 0, danger: 0, flash: 0 },
  swipe: { down: false, id: null, x0: 0, y0: 0 },
  resultAnim: { active: false, cur: 0, target: 0 },
  victoryFw: { left: 0, timer: 0 },
  timers: [],
};

const tmpV = new THREE.Vector3();
const popups = [];
const flyingStars = [];
const screenBursts = [];

let stageW = 390;
let stageH = 694;

function resize() {
  const rect = stageEl.getBoundingClientRect();
  stageW = Math.max(260, Math.round(rect.width));
  stageH = Math.max(380, Math.round(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setSize(stageW, stageH, false);
  postfx.resize(Math.round(stageW * dpr), Math.round(stageH * dpr));

  fxCanvas.width = Math.round(stageW * dpr);
  fxCanvas.height = Math.round(stageH * dpr);
  fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  camera.aspect = stageW / stageH;
  const narrow = Math.max(0, 0.56 - camera.aspect);
  cam.dist = 10.6 + narrow * 10.6;
  cam.height = 5.75 + narrow * 2.3;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// -------- JUICE & REWARD HELPERS --------
function worldToScreen(wx, wy, wz) {
  tmpV.set(wx, wy, wz).project(camera);
  return {
    x: (tmpV.x * 0.5 + 0.5) * stageW,
    y: (-tmpV.y * 0.5 + 0.5) * stageH,
  };
}

function addPopup(wx, wy, wz, text, color = '#ffe552', scale = 1) {
  const p = worldToScreen(wx, wy, wz);
  const padX = Math.min(stageW * 0.34, Math.max(76, text.length * 6.2 * scale));
  popups.push({
    x: Math.max(padX, Math.min(stageW - padX, p.x)),
    y: Math.max(122, Math.min(stageH - 122, p.y)),
    vy: -52,
    text,
    color,
    scale,
    life: 0,
    ttl: 1.0,
  });
}

function addScreenBurst(wx, wy, wz, color = '#ffe04d', maxR = 82) {
  const p = worldToScreen(wx, wy, wz);
  screenBursts.push({ x: p.x, y: p.y, color, maxR, t: 0 });
}

function spawnFlyingStars(wx, wy, wz, count = 10) {
  const start = worldToScreen(wx, wy, wz);
  const sRect = scorePill.getBoundingClientRect();
  const stRect = stageEl.getBoundingClientRect();
  const tx = sRect.left - stRect.left + sRect.width * 0.42;
  const ty = sRect.top - stRect.top + sRect.height * 0.5;
  for (let i = 0; i < count; i++) {
    flyingStars.push({
      x0: start.x + (Math.random() - 0.5) * 44,
      y0: start.y + (Math.random() - 0.5) * 28,
      cx: start.x + (Math.random() - 0.5) * 160,
      cy: Math.min(start.y, ty) - 42 - Math.random() * 68,
      tx,
      ty,
      t: -i * 0.034,
      dur: 0.46 + Math.random() * 0.14,
      idx: i,
    });
  }
}

function showRewardMedal(icon, title, sub, pts = '', cls = 'gold') {
  const el = document.createElement('div');
  el.className = `reward-medal ${cls}`;
  el.innerHTML =
    `<span class="rm-ico">${icon}</span>` +
    `<span class="rm-body"><span class="rm-title">${title}</span><span class="rm-sub">${sub}</span></span>` +
    (pts ? `<span class="rm-pts">${pts}</span>` : '');
  rewardLayer.appendChild(el);
  while (rewardLayer.children.length > 2) rewardLayer.removeChild(rewardLayer.firstChild);
  setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 1850);
}

let calloutTimer = null;
function showCallout(text, cls = 'gold') {
  calloutEl.textContent = text;
  calloutEl.className = cls;
  void calloutEl.offsetWidth;
  if (calloutTimer) clearTimeout(calloutTimer);
  calloutTimer = setTimeout(() => calloutEl.classList.add('hidden'), 1050);
}

function setCoach(msg) {
  if (coachText.textContent !== msg) coachText.textContent = msg;
}

function clearTimers() {
  state.timers.forEach((id) => clearTimeout(id));
  state.timers.length = 0;
}

function scheduleTimer(fn, ms) {
  const id = setTimeout(fn, ms);
  state.timers.push(id);
  return id;
}

function isHumanSeat(idx) {
  if (state.mode === '2p') return idx === 0 || idx === 2;
  return idx === 0;
}

function getSeatName(idx) {
  if (state.mode === '2p') return idx === 0 ? 'P1' : 'P2';
  return chars.getSeat(idx).spec.name;
}

function updateUI() {
  seatChips.forEach((el) => {
    const idx = Number(el.dataset.seat);
    const s = chars.getSeat(idx);
    const show = state.mode === '4p' || idx === 0 || idx === 2;
    el.classList.toggle('hidden', !show);
    el.querySelector('.s-name').textContent = getSeatName(idx);
    el.querySelector('.s-hp').textContent = s.lives > 0 ? '♥'.repeat(s.lives) : '✕';
    el.classList.toggle('holding', state.phase !== 'boom' && state.phase !== 'ended' && state.holder === idx);
    el.classList.toggle('out', s.lives <= 0);
  });

  const canAct = state.phase === 'holding' && isHumanSeat(state.holder);
  fakeBtn.disabled = !canAct || state.fakeUsed;

  passBtns.forEach((btn) => {
    const tIdx = Number(btn.dataset.target);
    if (state.mode === '2p') {
      // In 2P DUEL show a single giant crisp PASS button!
      if (tIdx === 2) {
        btn.classList.remove('hidden');
        const foe = state.holder === 0 ? 2 : 0;
        btn.textContent = `🔥 PASS TO ${getSeatName(foe)}!`;
        btn.disabled = !canAct;
      } else {
        btn.classList.add('hidden');
      }
    } else {
      btn.classList.remove('hidden');
      const s = chars.getSeat(tIdx);
      btn.textContent = tIdx === 1 ? '← LUNA' : tIdx === 2 ? '↑ KAI' : 'MAX →';
      btn.disabled = !canAct || !s.active || s.lives <= 0;
    }
  });
}

function updateFuseHUD() {
  const urgency = Math.max(0, Math.min(1, 1 - state.fuseLeft / state.fuseMax));
  fuseFill.style.width = `${Math.max(8, Math.round(urgency * 100))}%`;
  fuseBar.classList.toggle('hot', urgency > 0.68);

  const cooking = state.phase === 'holding' && isHumanSeat(state.holder);
  cookBadge.textContent = cooking ? `COOK ×${state.cookMult}` : `${getSeatName(state.holder)} HAS IT`;
  cookBadge.classList.toggle('spicy', cooking && state.cookMult >= 3);

  if (urgency < 0.45) fuseStatus.textContent = 'WARMING';
  else if (urgency < 0.78) fuseStatus.textContent = 'HOT!!';
  else fuseStatus.textContent = '??? BOOM!!';

  audio.setDanger(urgency);
}

// -------- MATCH & ROUND LIFECYCLE --------
function resetMatch() {
  clearTimers();
  chars.reset(state.mode);
  popups.length = 0;
  flyingStars.length = 0;
  screenBursts.length = 0;
  rewardLayer.innerHTML = '';
  calloutEl.classList.add('hidden');
  deflectBtn.classList.add('hidden');
  resultPanel.classList.add('hidden');
  scorePill.classList.remove('bump');
  resultStars.forEach((el) => el.classList.remove('lit'));

  state.round = 1;
  state.score = 0;
  state.displayScore = 0;
  state.maxCook = 1;
  state.deflects = 0;
  state.clutches = 0;
  state.fakes = 0;
  state.hitStop = 0;
  state.fx = { gold: 0, cyan: 0, danger: 0, flash: 0 };
  state.resultAnim.active = false;
  state.victoryFw.left = 0;
  cam.angle = 0;
  cam.targetAngle = 0;
  cam.zoom = 0;
  scoreVal.textContent = '0';

  startRound(0);
}

function startRound(starterIdx) {
  const alive = chars.getAliveSeats();
  if (alive.length <= 1) {
    finishMatch(alive.length ? alive[0].idx : 0);
    return;
  }

  let pick = starterIdx;
  if (!chars.getSeat(pick).active || chars.getSeat(pick).lives <= 0) {
    pick = alive[0].idx;
  }

  state.phase = 'holding';
  state.holder = pick;
  state.fuseMax = Math.max(5.8, 9.2 - (state.round - 1) * 0.45) + (Math.random() - 0.5) * 2.2;
  state.fuseLeft = state.fuseMax;
  state.holdTime = 0;
  state.cookMult = 1;
  state.fakeUsed = false;
  state.deflectWindow = false;
  state.deflected = false;
  state.tickAccum = 0;
  deflectBtn.classList.add('hidden');

  chars.setHolder(pick);
  bomb.setVisible(true);
  bomb.setPosition(chars.getBombHoldPos(pick));
  cam.targetAngle = state.mode === '2p' && pick === 2 ? Math.PI : 0;

  if (!isHumanSeat(pick)) {
    planAIHold();
  } else {
    setCoach('HOLD TO COOK ×5 — TAP OR SWIPE A RIVAL TO PASS!');
  }
  updateUI();
  updateFuseHUD();
}

function planAIHold() {
  // Smart fun AI hold time: cooks slightly when safe, panics quickly when fuse is hot!
  const urgency = 1 - state.fuseLeft / state.fuseMax;
  state.aiHoldTarget = urgency > 0.72
    ? 0.24 + Math.random() * 0.34
    : 0.58 + Math.random() * 0.75;
}

function executePass(fromIdx, toIdx, isCurve = false, isDeflect = false) {
  if (state.phase === 'boom' || state.phase === 'ended') return;
  const targetSeat = chars.getSeat(toIdx);
  if (!targetSeat || !targetSeat.active || targetSeat.lives <= 0) return;

  const humanThrower = isHumanSeat(fromIdx);
  const cookedMult = state.cookMult;
  const wasClutch = state.fuseLeft <= 1.45;
  const fromPos = bomb.pos.clone();
  const toPos = chars.getBombHoldPos(toIdx);

  state.phase = 'flying';
  state.fromIdx = fromIdx;
  state.toIdx = toIdx;
  state.deflectWindow = false;
  state.deflected = false;
  deflectBtn.classList.add('hidden');
  chars.setHolder(-1);
  chars.triggerThrow(fromIdx);

  // Curve throws & boomerang deflects shave thrilling time off the fuse!
  if (isCurve || isDeflect) {
    state.fuseLeft = Math.max(0.18, state.fuseLeft - 0.42);
  }

  const trailCol = isDeflect ? '#54f8ff' : (cookedMult >= 3 || wasClutch ? '#ff9824' : (isCurve ? '#ffe458' : '#ffffff'));
  audio.passWhoosh(isCurve || isDeflect, cookedMult);
  beach.spawnPassBurst(fromPos, trailCol, isDeflect || wasClutch || cookedMult >= 4);

  if (humanThrower && !isDeflect) {
    const base = isCurve ? 180 : 100;
    const pts = base * cookedMult + (wasClutch ? 400 : 0);
    state.score += pts;
    state.maxCook = Math.max(state.maxCook, cookedMult);
    if (wasClutch) state.clutches++;
    spawnFlyingStars(fromPos.x, fromPos.y, fromPos.z, wasClutch || cookedMult >= 4 ? 14 : 6);
    addScreenBurst(fromPos.x, fromPos.y, fromPos.z, trailCol, wasClutch ? 94 : 58);

    if (wasClutch) {
      state.hitStop = 0.052;
      state.fx.gold = 0.90;
      cam.shake = 0.34;
      beach.spawnFirework((Math.random() - 0.5) * 6, 4.2, -9.5);
      audio.fireworkPop();
      showCallout('CLUTCH COOK!!', 'gold');
      showRewardMedal('🔥', `LAST-SECOND ×${cookedMult} PASS!`, `DROPPED HOT ON ${getSeatName(toIdx)}!`, `+${pts}`, 'gold');
      addPopup(fromPos.x, fromPos.y + 0.5, fromPos.z, `🔥 CLUTCH! +${pts}`, '#ffe458', 1.24);
    } else if (cookedMult >= 3) {
      state.fx.gold = 0.65;
      showCallout(`COOKED ×${cookedMult}!!`, 'gold');
      showRewardMedal('⚡', `DAREDEVIL ×${cookedMult} PASS!`, isCurve ? 'FAST CURVEBALL SHAVED FUSE!' : 'ICE IN YOUR VEINS!', `+${pts}`, 'gold');
      addPopup(fromPos.x, fromPos.y + 0.5, fromPos.z, `×${cookedMult} COOK! +${pts}`, '#ffe458', 1.15);
    } else if (isCurve) {
      addPopup(fromPos.x, fromPos.y + 0.5, fromPos.z, `⚡ CURVE! +${pts}`, '#74f8ff', 1.1);
    } else {
      addPopup(fromPos.x, fromPos.y + 0.4, fromPos.z, `+${pts}`, '#ffffff', 0.95);
    }
  }

  // Enable thrilling REFLEX DEFLECT window when an AI fires a Curve Bomb toward YOU!
  if (state.mode === '4p' && toIdx === 0 && isCurve && !isDeflect) {
    state.deflectWindow = true;
    deflectBtn.classList.remove('hidden');
    setCoach('🛡️ INCOMING CURVE BOMB — TAP TO DEFLECT IT BACK!!');
  }

  bomb.launchFlight(fromPos, toPos, isCurve || isDeflect, trailCol, () => {
    if (state.phase !== 'flying') return;
    state.deflectWindow = false;
    deflectBtn.classList.add('hidden');
    audio.catchPlop();

    state.phase = 'holding';
    state.holder = toIdx;
    state.holdTime = 0;
    state.cookMult = 1;
    state.fakeUsed = false;
    chars.setHolder(toIdx);
    cam.targetAngle = state.mode === '2p' && toIdx === 2 ? Math.PI : 0;

    if (state.fuseLeft <= 0.08) {
      triggerDetonation(toIdx);
      return;
    }

    if (!isHumanSeat(toIdx)) {
      planAIHold();
      setCoach(`${getSeatName(toIdx)} HAS THE HOT BOMB — WATCH OUT!`);
    } else {
      setCoach(state.mode === '2p' ? `${getSeatName(toIdx)}: COOK ×5 OR PASS BEFORE BOOM!` : 'HOLD TO COOK ×5 — TAP OR SWIPE A RIVAL!');
    }
    updateUI();
  });

  updateUI();
}

function attemptDeflect() {
  if (state.phase !== 'flying' || !state.deflectWindow || state.deflected) return;
  state.deflected = true;
  state.deflectWindow = false;
  deflectBtn.classList.add('hidden');

  const sender = state.fromIdx;
  const p = bomb.pos.clone();
  state.deflects++;
  state.score += 500;
  state.hitStop = 0.055;
  state.fx.cyan = 0.92;
  cam.shake = 0.40;
  audio.deflectBoomerang();
  addScreenBurst(p.x, p.y, p.z, '#54f8ff', 98);
  spawnFlyingStars(p.x, p.y, p.z, 13);
  addPopup(p.x, p.y + 0.5, p.z, '🛡️ BOOMERANG! +500', '#74f8ff', 1.25);
  showCallout('DEFLECTED!!', 'cyan');
  showRewardMedal('🛡️', 'BOOMERANG DEFLECT!', `SMASHED RIGHT BACK AT ${getSeatName(sender)}!`, '+500', 'deflect');

  executePass(0, sender, true, true);
}

function triggerPumpFake() {
  if (state.phase !== 'holding' || !isHumanSeat(state.holder) || state.fakeUsed) return;
  state.fakeUsed = true;
  state.fakes++;
  state.score += 150;
  audio.fakeJuke();
  chars.triggerFake(state.holder);

  const rivals = chars.getAliveSeats().filter((s) => s.idx !== state.holder);
  if (rivals.length) {
    const baited = rivals[Math.floor(Math.random() * rivals.length)];
    chars.triggerBaitFlinch(baited.idx);
    const bp = chars.getBombHoldPos(baited.idx);
    addPopup(bp.x, bp.y + 0.6, bp.z, 'BAITED!!', '#ff92c2', 1.05);
  }
  const hp = bomb.pos.clone();
  spawnFlyingStars(hp.x, hp.y, hp.z, 5);
  showRewardMedal('🎭', 'PUMP FAKE JUKE!', 'RIVAL FLINCHED IN PANIC', '+150', 'fake');
  updateUI();
}

function triggerDetonation(victimIdx) {
  if (state.phase === 'boom' || state.phase === 'ended') return;
  state.phase = 'boom';
  state.deflectWindow = false;
  deflectBtn.classList.add('hidden');
  bomb.setVisible(false);
  chars.setHolder(-1);

  const vPos = chars.getBombHoldPos(victimIdx);
  const eliminated = chars.damageSeat(victimIdx);
  audio.kaboom();
  beach.spawnExplosion(vPos);
  addScreenBurst(vPos.x, vPos.y, vPos.z, '#ff4464', 112);

  state.hitStop = 0.068;
  state.fx.flash = 0.85;
  state.fx.danger = 0.90;
  cam.shake = 0.68;
  cam.zoom = 1.05;
  cam.focus.copy(vPos);

  const vName = getSeatName(victimIdx);
  showCallout('KA-BOOM!!', 'red');

  if (victimIdx !== 0 || state.mode === '2p') {
    const bonus = eliminated ? 800 : 400;
    state.score += bonus;
    spawnFlyingStars(vPos.x, vPos.y, vPos.z, 14);
    if (eliminated) {
      beach.spawnFirework((Math.random() - 0.5) * 5, 4.4, -9.5);
      audio.fireworkPop();
      showRewardMedal('💥', `${vName} ELIMINATED!!`, 'OUT OF THE BEACH PARTY!', `+${bonus}`, 'boom');
    } else {
      showRewardMedal('💥', `${vName} GOT BOMBED!`, 'LOST 1 HEART ♥', `+${bonus}`, 'boom');
    }
  } else {
    showRewardMedal('💥', 'OUCH! BOMBED!', eliminated ? 'KNOCKED OUT!' : '1 HEART LEFT — PASS FASTER!', '', 'boom');
  }

  updateUI();

  scheduleTimer(() => {
    const alive = chars.getAliveSeats();
    if (alive.length <= 1 || (state.mode === '4p' && chars.getSeat(0).lives <= 0)) {
      const winnerIdx = (state.mode === '4p' && chars.getSeat(0).lives <= 0)
        ? (alive[0] ? alive[0].idx : 1)
        : (alive[0] ? alive[0].idx : 0);
      finishMatch(winnerIdx);
      return;
    }
    state.round++;
    // Next round starts with the victim (if still alive) or next alive rival!
    const nextStarter = chars.getSeat(victimIdx).lives > 0 ? victimIdx : alive[0].idx;
    startRound(nextStarter);
  }, 1700);
}

function finishMatch(winnerIdx) {
  state.phase = 'ended';
  bomb.setVisible(false);
  deflectBtn.classList.add('hidden');
  clearTimers();

  const playerWon = state.mode === '4p' ? winnerIdx === 0 : true;
  audio.victory(playerWon);
  beach.confetti.burst(new THREE.Vector3(0, 2.0, 0), 125, 6.2);

  if (playerWon) {
    state.score += 1000;
    state.fx.gold = 0.92;
    state.victoryFw = { left: 4, timer: 0.05 };
  }

  const starsEarned = playerWon
    ? ((state.maxCook >= 3 || state.deflects >= 1 || state.clutches >= 1 || state.score >= 2400) ? 3 : 2)
    : (state.maxCook >= 3 || state.score >= 1200 ? 2 : 1);

  let mvpTitle = '🏆 BEACH PARTY SURVIVOR';
  if (!playerWon) mvpTitle = '💥 READY FOR REMATCH';
  else if (state.maxCook >= 4) mvpTitle = '🔥 DAREDEVIL COOK KING';
  else if (state.deflects >= 1) mvpTitle = '🛡️ BOOMERANG DEFLECT PRO';
  else if (state.clutches >= 1) mvpTitle = '⚡ LAST-SECOND CLUTCH';
  else if (state.fakes >= 1) mvpTitle = '🎭 PUMP-FAKE TRICKSTER';

  if (state.mode === '4p') {
    resultEmblem.textContent = playerWon ? '🏆' : '💥';
    resultTitle.textContent = playerWon ? 'PARTY CHAMP!' : `${getSeatName(winnerIdx)} WINS!`;
    resultSub.textContent = playerWon ? 'LAST SURVIVOR AT THE BEACH CLUB · +1000!' : 'COOK TO ×5 & DEFLECT CURVE BOMBS ON REMATCH!';
  } else {
    resultEmblem.textContent = '🏆';
    resultTitle.textContent = `${getSeatName(winnerIdx)} WINS!`;
    resultSub.textContent = `${getSeatName(winnerIdx)} OUT-COOKED THE OPPONENT!`;
  }

  resultMvp.textContent = mvpTitle;
  resCook.textContent = `×${state.maxCook}`;
  resDeflects.textContent = String(state.deflects);
  resScore.textContent = '0';
  state.resultAnim = { active: true, cur: 0, target: state.score };

  resultStars.forEach((el) => el.classList.remove('lit'));
  resultPanel.classList.remove('hidden');

  for (let i = 0; i < starsEarned; i++) {
    scheduleTimer(() => {
      resultStars[i].classList.add('lit');
      audio.starStamp(i);
    }, 250 + i * 240);
  }
}

// -------- POINTER TAP / DIRECTIONAL SWIPE / BUTTON CONTROLS --------
stageEl.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button') || state.phase === 'ended' || state.phase === 'boom') return;
  audio.ensure();
  audio.startMusic();

  if (state.phase === 'flying' && state.deflectWindow) {
    attemptDeflect();
    return;
  }
  if (state.phase !== 'holding' || !isHumanSeat(state.holder)) return;

  // Check instant tap directly on any alive rival's 3D figurine!
  const r = stageEl.getBoundingClientRect();
  ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(chars.getClickableProxies(state.holder), false);
  if (hits.length > 0) {
    executePass(state.holder, hits[0].object.userData.seatIdx, false, false);
    return;
  }

  state.swipe = { down: true, id: e.pointerId, x0: e.clientX, y0: e.clientY };
});

stageEl.addEventListener('pointerup', (e) => {
  if (!state.swipe.down || e.pointerId !== state.swipe.id) return;
  state.swipe.down = false;
  if (state.phase !== 'holding' || !isHumanSeat(state.holder)) return;

  const dx = e.clientX - state.swipe.x0;
  const dy = e.clientY - state.swipe.y0;
  const dist = Math.hypot(dx, dy);
  if (dist < 28) return;

  const isCurve = Math.abs(dx) > 95 || dist > 140;
  if (state.mode === '2p') {
    executePass(state.holder, state.holder === 0 ? 2 : 0, isCurve, false);
    return;
  }

  // Directional swipe targeting: Left -> LUNA (1), Up -> KAI (2), Right -> MAX (3) (with alive fallback!)
  let desired = 2;
  if (dx < -42 && Math.abs(dx) > Math.abs(dy) * 0.65) desired = 1;
  else if (dx > 42 && Math.abs(dx) > Math.abs(dy) * 0.65) desired = 3;

  const aliveRivals = chars.getAliveSeats().filter((s) => s.idx !== 0);
  if (!aliveRivals.length) return;
  const pick = (chars.getSeat(desired).active && chars.getSeat(desired).lives > 0) ? desired : aliveRivals[0].idx;
  executePass(0, pick, isCurve, false);
});

fakeBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  audio.ensure();
  audio.startMusic();
  triggerPumpFake();
});

passBtns.forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.ensure();
    audio.startMusic();
    if (state.phase !== 'holding' || !isHumanSeat(state.holder)) return;
    const tIdx = state.mode === '2p' ? (state.holder === 0 ? 2 : 0) : Number(btn.dataset.target);
    const spicyCurve = state.cookMult >= 3;
    executePass(state.holder, tIdx, spicyCurve, false);
  });
});

deflectBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  attemptDeflect();
});

modeBtn.addEventListener('click', () => {
  audio.ensure();
  state.mode = state.mode === '4p' ? '2p' : '4p';
  modeLabel.textContent = state.mode === '4p' ? '4P PARTY' : '2P DUEL';
  modeBtn.classList.toggle('p2', state.mode === '2p');
  resetMatch();
  showRewardMedal(
    state.mode === '2p' ? '🎉' : '🏖️',
    state.mode === '2p' ? '2P PASS & PLAY!' : '4P BEACH PARTY!',
    state.mode === '2p' ? 'CAMERA ORBITS 180° EVERY PASS' : 'OUT-COOK LUNA, KAI & MAX!',
    '',
    'gold'
  );
});

soundBtn.addEventListener('click', () => {
  audio.ensure();
  const muted = audio.toggleMute();
  soundBtn.innerHTML = muted
    ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>'
    : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg>';
  soundBtn.setAttribute('aria-pressed', String(!muted));
});

replayBtn.addEventListener('click', () => {
  audio.ensure();
  resetMatch();
});

// -------- 2D FX OVERLAY --------
function draw2DOverlay(dt) {
  fxCtx.clearRect(0, 0, stageW, stageH);

  // Live floating COOK ×N badge cleanly offset over the center table (never blocking KAI's face!)
  if (state.phase === 'holding' && isHumanSeat(state.holder) && state.cookMult >= 2) {
    const p = worldToScreen(bomb.pos.x, bomb.pos.y + 0.62, bomb.pos.z + 0.45);
    fxCtx.save();
    fxCtx.font = `900 ${17 + state.cookMult * 2}px "Trebuchet MS", system-ui, sans-serif`;
    fxCtx.textAlign = 'center';
    fxCtx.lineJoin = 'round';
    fxCtx.lineWidth = 5;
    fxCtx.strokeStyle = '#142b40';
    const txt = state.cookMult >= 5 ? '🔥 MAX ×5!!' : `COOK ×${state.cookMult}!`;
    fxCtx.strokeText(txt, p.x, Math.max(122, p.y));
    fxCtx.fillStyle = state.cookMult >= 4 ? '#ffe44d' : '#78faff';
    fxCtx.fillText(txt, p.x, Math.max(122, p.y));
    fxCtx.restore();
  }

  for (let i = screenBursts.length - 1; i >= 0; i--) {
    const b = screenBursts[i];
    b.t += dt * 2.6;
    if (b.t >= 1) { screenBursts.splice(i, 1); continue; }
    const ease = 1 - Math.pow(1 - b.t, 3);
    fxCtx.save();
    fxCtx.globalAlpha = (1 - b.t) * 0.85;
    fxCtx.strokeStyle = b.color;
    fxCtx.lineWidth = (1 - b.t) * 7 + 1.5;
    fxCtx.beginPath();
    fxCtx.arc(b.x, b.y, 10 + ease * b.maxR, 0, Math.PI * 2);
    fxCtx.stroke();
    fxCtx.restore();
  }

  for (let i = flyingStars.length - 1; i >= 0; i--) {
    const s = flyingStars[i];
    s.t += dt / s.dur;
    if (s.t < 0) continue;
    if (s.t >= 1) {
      flyingStars.splice(i, 1);
      audio.coinTick(s.idx);
      scorePill.classList.remove('bump');
      void scorePill.offsetWidth;
      scorePill.classList.add('bump');
      clearTimeout(scorePill._bt);
      scorePill._bt = setTimeout(() => scorePill.classList.remove('bump'), 230);
      continue;
    }
    const u = 1 - s.t;
    const x = u * u * s.x0 + 2 * u * s.t * s.cx + s.t * s.t * s.tx;
    const y = u * u * s.y0 + 2 * u * s.t * s.cy + s.t * s.t * s.ty;
    fxCtx.save();
    fxCtx.translate(x, y);
    fxCtx.rotate(s.t * 7);
    const sc = 0.85 + Math.sin(s.t * Math.PI) * 0.42;
    fxCtx.scale(sc, sc);
    fxCtx.fillStyle = '#ffe24d';
    fxCtx.strokeStyle = '#142b40';
    fxCtx.lineWidth = 2.2;
    fxCtx.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 === 0 ? 9 : 4.2;
      const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
      if (k === 0) fxCtx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else fxCtx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    fxCtx.closePath();
    fxCtx.fill();
    fxCtx.stroke();
    fxCtx.restore();
  }

  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i];
    p.life += dt;
    if (p.life >= p.ttl) { popups.splice(i, 1); continue; }
    const k = p.life / p.ttl;
    p.y += p.vy * dt * (1 - k * 0.55);
    const alpha = k > 0.72 ? (1 - k) / 0.28 : 1;
    const pop = k < 0.16 ? 0.68 + (k / 0.16) * 0.44 : 1.0;

    fxCtx.save();
    fxCtx.globalAlpha = Math.max(0, alpha);
    fxCtx.font = `900 ${Math.round(18 * p.scale * pop)}px "Trebuchet MS", system-ui, sans-serif`;
    fxCtx.textAlign = 'center';
    fxCtx.lineJoin = 'round';
    fxCtx.lineWidth = 5.5;
    fxCtx.strokeStyle = 'rgba(18, 40, 62, 0.96)';
    fxCtx.strokeText(p.text, p.x, p.y);
    fxCtx.fillStyle = p.color;
    fxCtx.fillText(p.text, p.x, p.y);
    fxCtx.restore();
  }
}

// -------- MAIN 60 FPS GAME & PHYSICS LOOP --------
let lastTime = performance.now();

function tick(now) {
  requestAnimationFrame(tick);
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (state.hitStop > 0) {
    state.hitStop = Math.max(0, state.hitStop - rawDt);
    postfx.render(scene, camera, state.fx, reducedMotion);
    draw2DOverlay(rawDt * 0.25);
    return;
  }

  const dt = rawDt;
  state.fx.gold = Math.max(0, state.fx.gold - dt * 1.15);
  state.fx.cyan = Math.max(0, state.fx.cyan - dt * 1.35);
  state.fx.danger = Math.max(0, state.fx.danger - dt * 1.25);
  state.fx.flash = Math.max(0, state.fx.flash - dt * 2.4);
  cam.shake = Math.max(0, cam.shake - dt * 1.85);
  cam.zoom = Math.max(0, cam.zoom - dt * 1.6);

  if (state.displayScore < state.score) {
    state.displayScore = Math.min(state.score, state.displayScore + Math.max(16, Math.ceil((state.score - state.displayScore) * dt * 14)));
    scoreVal.textContent = String(state.displayScore);
  }

  if (state.resultAnim.active) {
    const r = state.resultAnim;
    r.cur = Math.min(r.target, r.cur + Math.max(28, Math.ceil((r.target - r.cur) * dt * 7.5)));
    resScore.textContent = String(r.cur);
    if (r.cur >= r.target) r.active = false;
  }

  if (state.victoryFw.left > 0) {
    state.victoryFw.timer -= dt;
    if (state.victoryFw.timer <= 0) {
      state.victoryFw.left--;
      state.victoryFw.timer = 0.44;
      beach.spawnFirework((Math.random() - 0.5) * 6.5, 4.0 + Math.random() * 1.6, -9.5);
    }
  }

  // Live Bomb Fuse Countdown, Daredevil Cooking & Smart AI Rivals!
  if (state.phase === 'holding' || state.phase === 'flying') {
    const timeScale = state.deflectWindow ? 0.55 : 1.0; // Dramatic reflex slow-mo during deflect window!
    state.fuseLeft = Math.max(0, state.fuseLeft - dt * timeScale);
    const urgency = Math.max(0, Math.min(1, 1 - state.fuseLeft / state.fuseMax));

    // Accelerating Heartbeat Fuse Ticks!
    const tickInterval = Math.max(0.11, 0.55 - urgency * 0.44);
    state.tickAccum += dt;
    if (state.tickAccum >= tickInterval) {
      state.tickAccum = 0;
      audio.fuseTick(urgency);
    }
    if (urgency > 0.72) state.fx.danger = Math.max(state.fx.danger, (urgency - 0.72) * 1.9);

    if (state.phase === 'holding') {
      state.holdTime += dt;
      bomb.setPosition(chars.getBombHoldPos(state.holder));

      if (isHumanSeat(state.holder)) {
        // Daredevil Cooking climbs ×1 -> ×5 every 0.62s!
        const nextMult = Math.min(5, 1 + Math.floor(state.holdTime / 0.62));
        if (nextMult > state.cookMult) {
          state.cookMult = nextMult;
          audio.cookStep(nextMult);
          if (nextMult === 5) showCallout('MAX COOK ×5!!', 'gold');
        }
      } else if (state.holdTime >= state.aiHoldTarget) {
        // AI picks another alive target cleanly!
        const others = chars.getAliveSeats().filter((s) => s.idx !== state.holder);
        if (others.length) {
          const target = others[Math.floor(Math.random() * others.length)];
          const tryCurve = target.idx === 0 && Math.random() < 0.46;
          executePass(state.holder, target.idx, tryCurve, false);
        }
      }

      if (state.fuseLeft <= 0 && state.phase === 'holding') {
        triggerDetonation(state.holder);
      }
    }
    updateFuseHUD();
  }

  const fuseFrac = Math.max(0, state.fuseLeft / state.fuseMax);
  const urgency = 1 - fuseFrac;
  const canPassFrom = state.phase === 'holding' && isHumanSeat(state.holder) ? state.holder : -1;

  bomb.update(dt * (state.deflectWindow ? 0.55 : 1.0), fuseFrac, state.cookMult, canPassFrom >= 0);
  chars.update(dt, bomb.visible ? bomb.pos : null, urgency, canPassFrom);
  beach.update(dt, camera);

  // Smooth Camera Orbit (rotates 180° in 2P DUEL!) + Dramatic Boom Zoom-Punch & Shake!
  cam.angle += (cam.targetAngle - cam.angle) * Math.min(1, dt * 5.2);
  const sx = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake * 0.40 : 0;
  const sy = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake * 0.30 : 0;
  const effDist = cam.dist - cam.zoom * 1.1;
  camera.position.set(
    Math.sin(cam.angle) * effDist + sx + cam.focus.x * cam.zoom * 0.16,
    cam.height - cam.zoom * 0.42 + sy,
    Math.cos(cam.angle) * effDist + cam.focus.z * cam.zoom * 0.16
  );
  camera.lookAt(
    cam.focus.x * cam.zoom * 0.22,
    0.35,
    -Math.cos(cam.angle) * 0.45 + cam.focus.z * cam.zoom * 0.22
  );

  postfx.render(scene, camera, state.fx, reducedMotion);
  draw2DOverlay(dt);
}

resetMatch();
requestAnimationFrame(tick);

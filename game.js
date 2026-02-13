// Ullswater Swim Club - A Lake District Swimming Game
// ===================================================

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// --- Constants ---
const GAME_W = 240;
const GAME_H = 400;
let scale = 1;

function resize() {
  const wRatio = window.innerWidth / GAME_W;
  const hRatio = window.innerHeight / GAME_H;
  scale = Math.min(wRatio, hRatio);
  canvas.width = GAME_W * scale;
  canvas.height = GAME_H * scale;
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resize);
resize();

// --- Color Palette (Lake District / Ceramic inspired) ---
const C = {
  sky:        '#87CEEB',
  skyTop:     '#5B9BD5',
  mountain1:  '#4A6741',
  mountain2:  '#3D5A3A',
  mountain3:  '#6B8E6B',
  hillGreen:  '#5D8A5D',
  lakeLight:  '#5F8FA8',
  lakeMid:    '#4A7A93',
  lakeDark:   '#3A6A83',
  lakeDeep:   '#2A5A73',
  white:      '#FFFFFF',
  cream:      '#FFF8E7',
  orange:     '#E8824A',
  orangeDark: '#C06A3A',
  pink:       '#E88A9A',
  pinkDark:   '#C07080',
  skin:       '#F5D0B0',
  hair:       '#E8E8E8',
  glasses:    '#4A4A6A',
  wetsuit:    '#2A2A3A',
  wetsuitH:   '#3A3A5A',
  goose:      '#D4D4D4',
  gooseBeak:  '#E8A020',
  gooseDark:  '#8A8A8A',
  swan:       '#FAFAFA',
  swanBeak:   '#E87020',
  daffodil:   '#FFE040',
  daffCenter: '#FF9800',
  daffStem:   '#4A8A30',
  deer:       '#A06830',
  deerLight:  '#C08848',
  steamer:    '#F0E8D8',
  steamerDk:  '#8A7A6A',
  steamerRed: '#C04040',
  cloud:      '#F8F8FF',
  cloudShade: '#E0E4F0',
  stone:      '#9A9A8A',
  stoneDk:    '#7A7A6A',
  wellHigh:   '#40C040',
  wellMid:    '#C0C040',
  wellLow:    '#C04040',
  uiDark:     '#1A1A2E',
  uiBg:       '#2A2A4E',
  uiText:     '#F0E8D8',
  uiGold:     '#FFD700',
  waterfall:  '#B0D8F0',
};

// --- Audio System (Web Audio API synthesis) ---
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
let audioEnabled = false;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  audioEnabled = true;
}

function playTone(freq, duration, type = 'sine', vol = 0.1, detune = 0) {
  if (!audioEnabled || !audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  osc.detune.value = detune;
  gain.gain.setValueAtTime(vol, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function playNoise(duration, vol = 0.05) {
  if (!audioEnabled || !audioCtx) return;
  const bufferSize = audioCtx.sampleRate * duration;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1);
  }
  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  const gain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 800;
  filter.Q.value = 0.5;
  gain.gain.setValueAtTime(vol, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  source.start();
}

const SFX = {
  splash() {
    playNoise(0.3, 0.08);
    playTone(200, 0.15, 'sine', 0.05);
    playTone(150, 0.2, 'sine', 0.03);
  },
  dive() {
    playTone(400, 0.15, 'sine', 0.06);
    playTone(200, 0.25, 'sine', 0.04);
    playNoise(0.2, 0.06);
  },
  surface() {
    playTone(200, 0.1, 'sine', 0.05);
    playTone(400, 0.2, 'sine', 0.06);
    playNoise(0.15, 0.05);
  },
  honk() {
    playTone(280, 0.15, 'sawtooth', 0.06);
    setTimeout(() => playTone(320, 0.2, 'sawtooth', 0.06), 100);
  },
  swanTrumpet() {
    playTone(440, 0.3, 'sawtooth', 0.07);
    setTimeout(() => playTone(520, 0.25, 'sawtooth', 0.06), 200);
    setTimeout(() => playTone(600, 0.3, 'sawtooth', 0.05), 400);
  },
  steamerHorn() {
    playTone(120, 1.2, 'sawtooth', 0.04);
    playTone(180, 1.0, 'sawtooth', 0.03);
  },
  squelch() {
    playNoise(0.15, 0.04);
    playTone(100, 0.1, 'sine', 0.04);
  },
  shiver() {
    for (let i = 0; i < 4; i++) {
      setTimeout(() => playTone(800 + Math.random() * 200, 0.08, 'sine', 0.03), i * 120);
    }
  },
  success() {
    playTone(523, 0.15, 'square', 0.06);
    setTimeout(() => playTone(659, 0.15, 'square', 0.06), 150);
    setTimeout(() => playTone(784, 0.25, 'square', 0.06), 300);
  },
  fail() {
    playTone(330, 0.2, 'square', 0.06);
    setTimeout(() => playTone(262, 0.3, 'square', 0.06), 200);
  },
  wind() {
    playNoise(2.0, 0.015);
  },
  waterfall() {
    playNoise(3.0, 0.02);
  },
  birds() {
    const f = 1200 + Math.random() * 800;
    playTone(f, 0.08, 'sine', 0.03);
    setTimeout(() => playTone(f * 1.2, 0.06, 'sine', 0.02), 100);
    setTimeout(() => playTone(f * 0.9, 0.1, 'sine', 0.03), 200);
  },
  wetsuitOn() {
    for (let i = 0; i < 3; i++) {
      setTimeout(() => { playNoise(0.1, 0.03); playTone(100 + i * 50, 0.1, 'sine', 0.03); }, i * 150);
    }
  },
  wellnessUp() {
    playTone(600, 0.1, 'sine', 0.04);
    setTimeout(() => playTone(800, 0.15, 'sine', 0.04), 100);
  },
  menuSelect() {
    playTone(600, 0.1, 'square', 0.05);
  }
};

// --- Pixel Art Drawing Helpers ---
function drawPixelRect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x * scale), Math.round(y * scale), Math.round(w * scale), Math.round(h * scale));
}

function drawPixel(x, y, s, color) {
  drawPixelRect(x, y, s, s, color);
}

// --- Sprite Drawing Functions ---
// All sprites drawn procedurally at pixel level

function drawMountains(scrollX) {
  // Layer 1 - far mountains (Helvellyn etc)
  const mts = [
    { x: -20, h: 80, w: 120 },
    { x: 60, h: 95, w: 100 },
    { x: 140, h: 70, w: 90 },
    { x: 200, h: 85, w: 110 },
    { x: 290, h: 75, w: 100 },
  ];
  for (const mt of mts) {
    const bx = ((mt.x - scrollX * 0.05) % 360 + 360) % 360 - 60;
    drawMountainShape(bx, 100, mt.w, mt.h, C.mountain2, C.mountain3);
  }
  // Layer 2 - closer fells
  const fells = [
    { x: 0, h: 55, w: 80 },
    { x: 90, h: 50, w: 70 },
    { x: 180, h: 60, w: 90 },
    { x: 270, h: 45, w: 75 },
  ];
  for (const f of fells) {
    const bx = ((f.x - scrollX * 0.1) % 340 + 340) % 340 - 50;
    drawMountainShape(bx, 115, f.w, f.h, C.mountain1, C.hillGreen);
  }
}

function drawMountainShape(x, baseY, w, h, c1, c2) {
  const peakX = x + w * 0.45;
  const peakY = baseY - h;
  for (let row = 0; row < h; row++) {
    const progress = row / h;
    const halfW = (w / 2) * progress;
    const ry = peakY + row;
    const color = row < 8 ? C.white : (progress < 0.5 ? c2 : c1);
    drawPixelRect(peakX - halfW, ry, halfW * 2, 1, color);
  }
}

function drawCloud(x, y, size) {
  const s = size;
  drawPixelRect(x, y, s * 6, s * 2, C.cloud);
  drawPixelRect(x + s, y - s, s * 4, s, C.cloud);
  drawPixelRect(x + s * 2, y - s * 2, s * 2, s, C.cloud);
  // shade
  drawPixelRect(x, y + s, s * 6, s, C.cloudShade);
}

function drawLake(waterY, time, scrollX) {
  // Water gradient
  const waterH = GAME_H - waterY;
  const bands = [
    { frac: 0, color: C.lakeLight },
    { frac: 0.2, color: C.lakeMid },
    { frac: 0.5, color: C.lakeDark },
    { frac: 0.8, color: C.lakeDeep },
  ];
  for (let y = 0; y < waterH; y++) {
    const frac = y / waterH;
    let color = C.lakeDeep;
    for (let i = 0; i < bands.length - 1; i++) {
      if (frac >= bands[i].frac && frac < bands[i + 1].frac) {
        color = bands[i].color;
        break;
      }
    }
    drawPixelRect(0, waterY + y, GAME_W, 1, color);
  }
  // Ripples
  for (let i = 0; i < 8; i++) {
    const rx = ((i * 37 + scrollX * 0.3 + time * 0.02) % GAME_W);
    const ry = waterY + 3 + i * 12 + Math.sin(time * 0.003 + i) * 2;
    const rw = 8 + Math.sin(time * 0.005 + i * 2) * 3;
    ctx.globalAlpha = 0.3;
    drawPixelRect(rx - rw / 2, ry, rw, 1, C.white);
    ctx.globalAlpha = 1;
  }
}

function drawShoreline(scrollX, waterY) {
  // Green shore at top of water
  drawPixelRect(0, waterY - 4, GAME_W, 4, C.hillGreen);
  drawPixelRect(0, waterY - 6, GAME_W, 2, '#6BA86B');
  // Stone walls
  for (let i = 0; i < 6; i++) {
    const wx = ((i * 55 - scrollX * 0.15) % 350 + 350) % 350 - 20;
    for (let s = 0; s < 4; s++) {
      drawPixelRect(wx + s * 5, waterY - 9, 4, 3, s % 2 === 0 ? C.stone : C.stoneDk);
    }
  }
}

function drawDaffodils(scrollX, waterY) {
  for (let i = 0; i < 8; i++) {
    const dx = ((i * 38 + 10 - scrollX * 0.15) % 300 + 300) % 300 - 20;
    const dy = waterY - 12;
    // stem
    drawPixelRect(dx, dy, 1, 6, C.daffStem);
    // flower
    drawPixelRect(dx - 1, dy - 2, 3, 3, C.daffodil);
    drawPixel(dx, dy - 1, 1, C.daffCenter);
  }
}

function drawDeer(scrollX, waterY, time) {
  const deerX = ((180 - scrollX * 0.08 + Math.sin(time * 0.0005) * 20) % 300 + 300) % 300 - 30;
  const deerY = waterY - 30;
  if (deerX < -20 || deerX > GAME_W + 20) return false;
  // body
  drawPixelRect(deerX, deerY, 10, 6, C.deer);
  drawPixelRect(deerX + 1, deerY - 1, 8, 1, C.deerLight);
  // head
  drawPixelRect(deerX + 9, deerY - 3, 4, 4, C.deer);
  drawPixelRect(deerX + 10, deerY - 2, 2, 2, C.deerLight);
  // antlers
  drawPixelRect(deerX + 10, deerY - 5, 1, 2, C.deer);
  drawPixelRect(deerX + 12, deerY - 5, 1, 2, C.deer);
  drawPixelRect(deerX + 9, deerY - 6, 1, 1, C.deer);
  drawPixelRect(deerX + 13, deerY - 6, 1, 1, C.deer);
  // legs
  const legOff = Math.sin(time * 0.005) > 0 ? 1 : 0;
  drawPixelRect(deerX + 1, deerY + 6, 2, 4 + legOff, C.deer);
  drawPixelRect(deerX + 7, deerY + 6, 2, 4 - legOff, C.deer);
  // eye
  drawPixel(deerX + 12, deerY - 2, 1, '#1A1A1A');
  // white rump
  drawPixelRect(deerX, deerY + 1, 2, 3, C.cream);
  return true;
}

function drawSwimmer(x, y, hasWetsuit, diving, frame, facingRight) {
  const p = 1; // pixel size
  const dir = facingRight ? 1 : -1;
  const ox = facingRight ? 0 : 10;

  if (diving) {
    // Diving pose - more horizontal, arms forward
    const bodyColor = hasWetsuit ? C.wetsuit : C.pink;
    const highlightColor = hasWetsuit ? C.wetsuitH : C.pinkDark;
    // body (horizontal)
    drawPixelRect(x + 1, y + 2, 8, 4, bodyColor);
    drawPixelRect(x + 2, y + 3, 6, 2, highlightColor);
    // head
    drawPixelRect(x + (facingRight ? 8 : 0), y, 3, 4, C.skin);
    // hair
    drawPixelRect(x + (facingRight ? 8 : 0), y, 3, 1, C.hair);
    // glasses
    drawPixelRect(x + (facingRight ? 9 : 1), y + 1, 2, 1, C.glasses);
    // arms forward
    const armX = facingRight ? x + 10 : x - 2;
    drawPixelRect(armX, y + 2 + (frame % 2), 2, 1, C.skin);
    // bubbles
    if (frame % 8 < 4) {
      ctx.globalAlpha = 0.6;
      drawPixel(x + 5, y - 1 - (frame % 3), 1, C.white);
      drawPixel(x + 7, y - 2 - (frame % 4), 1, C.white);
      ctx.globalAlpha = 1;
    }
  } else {
    // Swimming pose
    const bodyColor = hasWetsuit ? C.wetsuit : C.pink;
    const capColor = hasWetsuit ? C.orange : C.pink;
    // Swimming cap
    drawPixelRect(x + 3, y, 5, 3, capColor);
    // Head/face
    drawPixelRect(x + 3, y + 2, 5, 3, C.skin);
    // Hair peeking out
    drawPixelRect(x + 3, y, 5, 1, C.hair);
    drawPixelRect(x + 2, y + 1, 1, 1, C.hair);
    // Glasses
    drawPixelRect(x + 4, y + 2, 3, 1, C.glasses);
    // Eye
    drawPixel(x + 5, y + 2, 1, '#1A1A1A');
    if (facingRight) drawPixel(x + 6, y + 2, 1, '#1A1A1A');
    else drawPixel(x + 4, y + 2, 1, '#1A1A1A');
    // Smile
    drawPixelRect(x + 5, y + 4, 2, 1, '#C08080');
    // Body in water
    drawPixelRect(x + 2, y + 5, 7, 3, bodyColor);
    if (hasWetsuit) {
      drawPixelRect(x + 3, y + 5, 5, 2, C.wetsuitH);
    }
    // Arms - swimming animation
    const armPhase = frame % 16;
    const leftArmY = y + 5 + Math.round(Math.sin(armPhase * Math.PI / 8) * 2);
    const rightArmY = y + 5 + Math.round(Math.sin((armPhase + 8) * Math.PI / 8) * 2);
    drawPixelRect(x, leftArmY, 2, 1, C.skin);
    drawPixelRect(x + 9, rightArmY, 2, 1, C.skin);
    // Splash effect
    if (frame % 4 < 2) {
      ctx.globalAlpha = 0.5;
      drawPixel(x - 1, y + 5, 1, C.white);
      drawPixel(x + 11, y + 6, 1, C.white);
      ctx.globalAlpha = 1;
    }
  }
}

function drawGoose(x, y, frame, warning) {
  // Flying goose
  const wingUp = frame % 12 < 6;
  // Body
  drawPixelRect(x + 2, y + 4, 8, 4, C.goose);
  drawPixelRect(x + 3, y + 5, 6, 2, C.gooseDark);
  // Head & neck
  drawPixelRect(x + 9, y + 2, 3, 3, C.goose);
  drawPixelRect(x + 8, y + 3, 1, 2, C.goose);
  // Beak
  drawPixelRect(x + 12, y + 3, 2, 1, C.gooseBeak);
  // Eye
  drawPixel(x + 10, y + 2, 1, '#1A1A1A');
  // Wings
  if (wingUp) {
    drawPixelRect(x + 3, y, 5, 3, C.goose);
    drawPixelRect(x + 4, y - 1, 3, 1, C.gooseDark);
  } else {
    drawPixelRect(x + 3, y + 7, 5, 2, C.goose);
    drawPixelRect(x + 4, y + 8, 3, 1, C.gooseDark);
  }
  // Tail
  drawPixelRect(x, y + 3, 2, 2, C.gooseDark);
  // Warning indicator
  if (warning) {
    ctx.globalAlpha = 0.5 + Math.sin(frame * 0.3) * 0.3;
    drawPixelRect(x + 4, y - 5, 5, 4, '#FF0000');
    drawPixelRect(x + 5, y - 4, 3, 2, C.white);
    // "!" mark
    drawPixelRect(x + 6, y - 4, 1, 1, '#FF0000');
    ctx.globalAlpha = 1;
  }
}

function drawSwan(x, y, frame) {
  // Majestic swan on water
  const bob = Math.sin(frame * 0.05) * 1;
  const sy = y + bob;
  // Body
  drawPixelRect(x + 2, sy + 4, 12, 6, C.swan);
  drawPixelRect(x + 3, sy + 5, 10, 4, '#F0F0F0');
  // Elegant neck (S-curve)
  drawPixelRect(x + 13, sy + 2, 2, 3, C.swan);
  drawPixelRect(x + 14, sy, 2, 3, C.swan);
  drawPixelRect(x + 15, sy - 2, 2, 3, C.swan);
  // Head
  drawPixelRect(x + 15, sy - 4, 3, 3, C.swan);
  // Beak
  drawPixelRect(x + 18, sy - 3, 2, 1, C.swanBeak);
  // Black face detail
  drawPixel(x + 17, sy - 4, 1, '#1A1A1A');
  // Eye
  drawPixel(x + 16, sy - 3, 1, '#1A1A1A');
  // Wings (raised elegantly)
  drawPixelRect(x + 4, sy + 2, 8, 3, C.swan);
  drawPixelRect(x + 5, sy + 1, 5, 1, '#F0F0F0');
  // Tail
  drawPixelRect(x, sy + 3, 3, 3, C.swan);
  drawPixelRect(x - 1, sy + 2, 2, 2, '#F0F0F0');
  // Water reflection
  ctx.globalAlpha = 0.2;
  drawPixelRect(x + 2, sy + 10, 12, 3, C.swan);
  ctx.globalAlpha = 1;
}

function drawSteamer(x, y, frame) {
  const bob = Math.sin(frame * 0.03) * 1;
  const sy = y + bob;
  // Hull
  drawPixelRect(x, sy + 8, 30, 6, C.steamerDk);
  drawPixelRect(x + 1, sy + 9, 28, 4, '#6A6050');
  // Deck
  drawPixelRect(x + 2, sy + 2, 26, 6, C.steamer);
  drawPixelRect(x + 3, sy + 3, 24, 4, '#E8E0D0');
  // Windows
  for (let i = 0; i < 5; i++) {
    drawPixelRect(x + 5 + i * 4, sy + 4, 2, 2, '#4A6A8A');
  }
  // Funnel
  drawPixelRect(x + 12, sy - 2, 4, 4, C.steamerRed);
  drawPixelRect(x + 13, sy - 3, 2, 1, '#2A2A2A');
  // Smoke
  if (frame % 20 < 10) {
    ctx.globalAlpha = 0.3;
    drawPixelRect(x + 12 - (frame % 30) * 0.3, sy - 6, 3, 2, '#AAA');
    drawPixelRect(x + 10 - (frame % 30) * 0.3, sy - 8, 4, 2, '#BBB');
    ctx.globalAlpha = 1;
  }
  // Flag
  drawPixelRect(x + 26, sy, 1, 4, '#4A4A4A');
  drawPixelRect(x + 27, sy, 3, 2, C.steamerRed);
  // Wake
  ctx.globalAlpha = 0.3;
  drawPixelRect(x + 30, sy + 10, 8, 1, C.white);
  drawPixelRect(x + 32, sy + 12, 6, 1, C.white);
  ctx.globalAlpha = 1;
}

function drawWaterfall(scrollX, waterY) {
  const wx = ((200 - scrollX * 0.06) % 350 + 350) % 350 - 30;
  if (wx < -20 || wx > GAME_W + 20) return false;
  // Rock face
  drawPixelRect(wx, waterY - 45, 8, 45, C.stoneDk);
  drawPixelRect(wx + 1, waterY - 43, 6, 43, C.stone);
  // Water
  ctx.globalAlpha = 0.7;
  drawPixelRect(wx + 2, waterY - 40, 4, 40, C.waterfall);
  drawPixelRect(wx + 3, waterY - 38, 2, 38, C.white);
  ctx.globalAlpha = 1;
  // Splash at base
  ctx.globalAlpha = 0.5;
  drawPixelRect(wx, waterY - 2, 8, 2, C.white);
  ctx.globalAlpha = 1;
  return true;
}

function drawWellnessBarometer(wellness, x, y, height) {
  const w = 10;
  // Outer frame
  drawPixelRect(x - 1, y - 1, w + 2, height + 2, C.uiDark);
  // Background
  drawPixelRect(x, y, w, height, '#2A3A4A');
  // Fill
  const fillH = Math.round((wellness / 100) * height);
  const fillY = y + height - fillH;
  // Gradient fill based on wellness level
  for (let i = 0; i < fillH; i++) {
    const frac = i / height;
    let r, g, b;
    if (frac < 0.33) {
      r = 192; g = 64 + frac * 3 * 128; b = 64;
    } else if (frac < 0.66) {
      r = 192 - (frac - 0.33) * 3 * 128; g = 192; b = 64;
    } else {
      r = 64; g = 192; b = 64 + (frac - 0.66) * 3 * 128;
    }
    drawPixelRect(x + 1, fillY + fillH - i - 1, w - 2, 1,
      `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`);
  }
  // Markers
  for (let i = 0; i <= 4; i++) {
    const my = y + Math.round(i * height / 4);
    drawPixelRect(x, my, 2, 1, C.white);
    drawPixelRect(x + w - 2, my, 2, 1, C.white);
  }
  // Bulb at bottom (thermometer style)
  drawPixelRect(x - 1, y + height, w + 2, 6, C.uiDark);
  const bulbColor = wellness > 66 ? C.wellHigh : wellness > 33 ? C.wellMid : C.wellLow;
  drawPixelRect(x, y + height + 1, w, 4, bulbColor);
  // Label
  drawSmallText('W', x + 2, y - 8, C.uiText);
}

// --- Tiny Font Renderer ---
const FONT = {
  'A': [0x4,0xA,0xE,0xA,0xA], 'B': [0xC,0xA,0xC,0xA,0xC], 'C': [0x6,0x8,0x8,0x8,0x6],
  'D': [0xC,0xA,0xA,0xA,0xC], 'E': [0xE,0x8,0xC,0x8,0xE], 'F': [0xE,0x8,0xC,0x8,0x8],
  'G': [0x6,0x8,0xE,0xA,0x6], 'H': [0xA,0xA,0xE,0xA,0xA], 'I': [0xE,0x4,0x4,0x4,0xE],
  'J': [0x2,0x2,0x2,0xA,0x4], 'K': [0xA,0xA,0xC,0xA,0xA], 'L': [0x8,0x8,0x8,0x8,0xE],
  'M': [0xA,0xE,0xE,0xA,0xA], 'N': [0xA,0xE,0xE,0xE,0xA], 'O': [0x4,0xA,0xA,0xA,0x4],
  'P': [0xC,0xA,0xC,0x8,0x8], 'Q': [0x4,0xA,0xA,0xE,0x6], 'R': [0xC,0xA,0xC,0xA,0xA],
  'S': [0x6,0x8,0x4,0x2,0xC], 'T': [0xE,0x4,0x4,0x4,0x4], 'U': [0xA,0xA,0xA,0xA,0x4],
  'V': [0xA,0xA,0xA,0xA,0x4], 'W': [0xA,0xA,0xE,0xE,0xA], 'X': [0xA,0xA,0x4,0xA,0xA],
  'Y': [0xA,0xA,0x4,0x4,0x4], 'Z': [0xE,0x2,0x4,0x8,0xE],
  '0': [0x4,0xA,0xA,0xA,0x4], '1': [0x4,0xC,0x4,0x4,0xE], '2': [0xC,0x2,0x4,0x8,0xE],
  '3': [0xC,0x2,0x4,0x2,0xC], '4': [0xA,0xA,0xE,0x2,0x2], '5': [0xE,0x8,0xC,0x2,0xC],
  '6': [0x6,0x8,0xE,0xA,0x4], '7': [0xE,0x2,0x4,0x4,0x4], '8': [0x4,0xA,0x4,0xA,0x4],
  '9': [0x4,0xA,0xE,0x2,0xC],
  ' ': [0,0,0,0,0], ':': [0,0x4,0,0x4,0], '.': [0,0,0,0,0x4],
  '-': [0,0,0xE,0,0], '!': [0x4,0x4,0x4,0,0x4], '?': [0xC,0x2,0x4,0,0x4],
  '+': [0,0x4,0xE,0x4,0], '\'': [0x4,0x4,0,0,0], ',': [0,0,0,0x4,0x8],
  '/': [0x2,0x2,0x4,0x8,0x8],
};

function drawSmallText(text, x, y, color, pxSize = 1) {
  let cx = x;
  for (const ch of text.toUpperCase()) {
    const glyph = FONT[ch];
    if (glyph) {
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 4; col++) {
          if (glyph[row] & (8 >> col)) {
            drawPixel(cx + col * pxSize, y + row * pxSize, pxSize, color);
          }
        }
      }
    }
    cx += 5 * pxSize;
  }
}

function textWidth(text, pxSize = 1) {
  return text.length * 5 * pxSize;
}

function drawCenteredText(text, y, color, pxSize = 1) {
  const w = textWidth(text, pxSize);
  drawSmallText(text, Math.round((GAME_W - w) / 2), y, color, pxSize);
}

// Larger font for titles using the small font scaled up
function drawTitle(text, y, color) {
  drawCenteredText(text, y, color, 3);
}

// --- Game State ---
const STATE = {
  TITLE: 'title',
  SELECT: 'select',
  WETSUIT: 'wetsuit',
  PLAYING: 'playing',
  SWAN: 'swan',
  GAMEOVER: 'gameover',
};

let gameState = STATE.TITLE;
let stateTimer = 0;
let globalFrame = 0;

// Player
let player = {
  x: GAME_W / 2 - 5,
  y: 180,
  hasWetsuit: true,
  diving: false,
  diveTimer: 0,
  facingRight: true,
  frame: 0,
  coldTimer: 0,
  maxCold: 600, // 10 seconds without wetsuit
  speed: 0.8,
  vx: 0,
  vy: 0,
};

// World
let world = {
  scrollX: 0,
  waterY: 135,
  time: 0,
};

// Geese
let geese = [];
let geeseAvoided = 0;
let nextGooseTimer = 0;
let gooseInterval = 300; // frames between geese
let gooseSpeed = 0.6;

// Swan
let swan = null;
let swanTimer = 0;
let swanAppearScore = 15; // appear after this many geese

// Steamer
let steamer = null;
let steamerTimer = 0;

// Environmental elements
let clouds = [];
let ambientTimer = 0;

// Wellness
let wellness = 50;
let wellnessDisplay = 50;
let wellnessReasons = []; // visual popups

// Input
let input = { left: false, right: false, up: false, down: false, tap: false, tapX: 0, tapY: 0 };
let touchActive = {};

// Score
let score = 0;
let highScore = parseInt(localStorage.getItem('ullswater_high') || '0');

// --- Input Handling ---
function getQuadrant(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const x = (clientX - rect.left) / rect.width;
  const y = (clientY - rect.top) / rect.height;
  if (y < 0.5) {
    return x < 0.5 ? 'topleft' : 'topright';
  } else {
    return x < 0.5 ? 'bottomleft' : 'bottomright';
  }
}

function setInputFromQuadrant(q, pressed) {
  switch (q) {
    case 'topleft': input.left = pressed; break;
    case 'topright': input.right = pressed; break;
    case 'bottomleft': input.down = pressed; break;
    case 'bottomright': input.up = pressed; break;
  }
}

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  initAudio();
  for (const t of e.changedTouches) {
    const q = getQuadrant(t.clientX, t.clientY);
    touchActive[t.identifier] = q;
    setInputFromQuadrant(q, true);
    input.tap = true;
    const rect = canvas.getBoundingClientRect();
    input.tapX = (t.clientX - rect.left) / rect.width * GAME_W;
    input.tapY = (t.clientY - rect.top) / rect.height * GAME_H;
  }
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    const oldQ = touchActive[t.identifier];
    const newQ = getQuadrant(t.clientX, t.clientY);
    if (oldQ !== newQ) {
      if (oldQ) setInputFromQuadrant(oldQ, false);
      touchActive[t.identifier] = newQ;
      setInputFromQuadrant(newQ, true);
    }
  }
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    const q = touchActive[t.identifier];
    if (q) setInputFromQuadrant(q, false);
    delete touchActive[t.identifier];
  }
}, { passive: false });

canvas.addEventListener('touchcancel', (e) => {
  for (const t of e.changedTouches) {
    const q = touchActive[t.identifier];
    if (q) setInputFromQuadrant(q, false);
    delete touchActive[t.identifier];
  }
});

// Keyboard support for desktop testing
const keyMap = {
  'ArrowLeft': 'left', 'a': 'left',
  'ArrowRight': 'right', 'd': 'right',
  'ArrowUp': 'up', 'w': 'up',
  'ArrowDown': 'down', 's': 'down',
};

document.addEventListener('keydown', (e) => {
  initAudio();
  const k = keyMap[e.key];
  if (k) { input[k] = true; e.preventDefault(); }
  if (e.key === ' ' || e.key === 'Enter') {
    input.tap = true;
    input.tapX = GAME_W / 2;
    input.tapY = GAME_H / 2;
    e.preventDefault();
  }
});

document.addEventListener('keyup', (e) => {
  const k = keyMap[e.key];
  if (k) { input[k] = false; e.preventDefault(); }
});

// Mouse support for desktop
canvas.addEventListener('mousedown', (e) => {
  initAudio();
  const q = getQuadrant(e.clientX, e.clientY);
  setInputFromQuadrant(q, true);
  touchActive['mouse'] = q;
  input.tap = true;
  const rect = canvas.getBoundingClientRect();
  input.tapX = (e.clientX - rect.left) / rect.width * GAME_W;
  input.tapY = (e.clientY - rect.top) / rect.height * GAME_H;
});

canvas.addEventListener('mouseup', (e) => {
  const q = touchActive['mouse'];
  if (q) setInputFromQuadrant(q, false);
  delete touchActive['mouse'];
});

// --- Initialize Clouds ---
function initClouds() {
  clouds = [];
  for (let i = 0; i < 5; i++) {
    clouds.push({
      x: Math.random() * GAME_W,
      y: 10 + Math.random() * 40,
      size: 2 + Math.random() * 2,
      speed: 0.02 + Math.random() * 0.03,
    });
  }
}
initClouds();

// --- Game Logic ---
function resetGame(withWetsuit) {
  player.x = GAME_W / 2 - 5;
  player.y = world.waterY + 10;
  player.hasWetsuit = withWetsuit;
  player.diving = false;
  player.diveTimer = 0;
  player.facingRight = true;
  player.frame = 0;
  player.coldTimer = 0;
  player.vx = 0;
  player.vy = 0;
  geese = [];
  geeseAvoided = 0;
  nextGooseTimer = 120;
  gooseInterval = 300;
  gooseSpeed = 0.6;
  swan = null;
  swanTimer = 0;
  steamer = null;
  steamerTimer = 300;
  wellness = 50;
  wellnessDisplay = 50;
  wellnessReasons = [];
  score = 0;
  world.scrollX = 0;
  ambientTimer = 0;
}

function spawnGoose() {
  const fromRight = Math.random() > 0.5;
  const g = {
    x: fromRight ? GAME_W + 16 : -16,
    y: world.waterY - 15 - Math.random() * 25,
    speed: (gooseSpeed + Math.random() * 0.3) * (fromRight ? -1 : 1),
    warning: true,
    warningTimer: 60,
    passed: false,
    active: true,
  };
  geese.push(g);
  if (g.warningTimer > 0) {
    SFX.honk();
  }
}

function spawnSteamer() {
  steamer = {
    x: GAME_W + 40,
    y: world.waterY + 30,
    speed: -0.2,
    hornPlayed: false,
  };
}

function addWellnessPopup(text, x, y, positive) {
  wellnessReasons.push({
    text,
    x, y,
    timer: 60,
    positive,
  });
}

function updateWellness(delta, reason, x, y) {
  wellness = Math.max(0, Math.min(100, wellness + delta));
  if (reason) {
    addWellnessPopup((delta > 0 ? '+' : '') + reason, x || GAME_W / 2, y || 60, delta > 0);
  }
}

function checkCollision(ax, ay, aw, ah, bx, by, bw, bh) {
  // Forgiving hitboxes - shrink by 30%
  const margin = 0.3;
  const amx = aw * margin, amy = ah * margin;
  const bmx = bw * margin, bmy = bh * margin;
  return ax + amx < bx + bw - bmx &&
         ax + aw - amx > bx + bmx &&
         ay + amy < by + bh - bmy &&
         ay + ah - amy > by + bmy;
}

// --- Update Functions ---
function updateTitle() {
  stateTimer++;
  // Animate background
  world.time++;
  world.scrollX += 0.2;
  // Update clouds
  for (const c of clouds) {
    c.x += c.speed;
    if (c.x > GAME_W + 20) c.x = -30;
  }
  if (input.tap) {
    input.tap = false;
    gameState = STATE.SELECT;
    stateTimer = 0;
    SFX.menuSelect();
  }
}

function updateSelect() {
  stateTimer++;
  world.time++;
  world.scrollX += 0.2;
  for (const c of clouds) {
    c.x += c.speed;
    if (c.x > GAME_W + 20) c.x = -30;
  }
  if (input.tap) {
    input.tap = false;
    // Top half = wetsuit, bottom half = no wetsuit
    if (input.tapY < GAME_H / 2) {
      resetGame(true);
      gameState = STATE.WETSUIT;
      stateTimer = 0;
      SFX.wetsuitOn();
    } else {
      resetGame(false);
      gameState = STATE.PLAYING;
      stateTimer = 0;
      SFX.splash();
    }
  }
}

function updateWetsuit() {
  stateTimer++;
  world.time++;
  if (stateTimer > 90) {
    gameState = STATE.PLAYING;
    stateTimer = 0;
    SFX.splash();
  }
}

function updatePlaying() {
  stateTimer++;
  world.time++;
  player.frame++;

  // Player movement
  const moveSpeed = player.hasWetsuit ? 1.0 : 0.8;
  const minY = world.waterY + 2;
  const maxY = world.waterY + 60;
  const divingMinY = world.waterY + 15;

  if (input.left) {
    player.vx = -moveSpeed;
    player.facingRight = false;
  } else if (input.right) {
    player.vx = moveSpeed;
    player.facingRight = true;
  } else {
    player.vx *= 0.9;
  }

  if (input.down && !player.diving) {
    player.diving = true;
    player.diveTimer = 0;
    SFX.dive();
  }
  if (input.up && player.diving) {
    player.diving = false;
    SFX.surface();
  }

  if (player.diving) {
    player.diveTimer++;
    if (player.vy > -0.5) player.vy += 0.1;
    player.y = Math.min(maxY, player.y + Math.abs(player.vy) * 0.5);
    if (player.y < divingMinY) player.y = divingMinY;
    // Auto-surface after a while
    if (player.diveTimer > 120) {
      player.diving = false;
      SFX.surface();
    }
  } else {
    // Float near surface
    const targetY = minY;
    player.y += (targetY - player.y) * 0.05;
    player.vy = 0;
  }

  if (input.up && !player.diving) {
    player.y = Math.max(minY, player.y - 0.3);
  }

  player.x += player.vx;
  player.x = Math.max(5, Math.min(GAME_W - 15, player.x));

  // Scroll world
  world.scrollX += 0.3 + Math.abs(player.vx) * 0.5;

  // Cold timer (without wetsuit)
  if (!player.hasWetsuit) {
    player.coldTimer++;
    if (player.coldTimer % 120 === 0) {
      updateWellness(-3, 'COLD!', player.x, player.y - 10);
      SFX.shiver();
    }
    if (player.coldTimer >= player.maxCold) {
      // Too cold, must exit!
      triggerGameOver('TOO COLD!');
      return;
    }
  }

  // Clouds
  for (const c of clouds) {
    c.x += c.speed;
    if (c.x > GAME_W + 20) c.x = -30;
  }

  // Spawn geese
  nextGooseTimer--;
  if (nextGooseTimer <= 0) {
    spawnGoose();
    nextGooseTimer = gooseInterval - Math.min(geeseAvoided * 5, 150);
    nextGooseTimer = Math.max(80, nextGooseTimer);
  }

  // Difficulty scaling
  gooseSpeed = 0.6 + geeseAvoided * 0.02;
  gooseSpeed = Math.min(gooseSpeed, 1.5);

  // Update geese
  for (const g of geese) {
    if (!g.active) continue;
    if (g.warningTimer > 0) {
      g.warningTimer--;
      g.warning = g.warningTimer > 0;
    }
    g.x += g.speed;

    // Check if goose passed player
    if (!g.passed) {
      const gooseCenter = g.x + 7;
      if ((g.speed < 0 && gooseCenter < player.x) || (g.speed > 0 && gooseCenter > player.x + 10)) {
        // Check if player wasn't hit
        if (!player.diving) {
          const hit = checkCollision(player.x, player.y, 11, 8, g.x, g.y, 14, 8);
          if (hit) {
            triggerGameOver('GOOSED!');
            return;
          }
        }
        g.passed = true;
        geeseAvoided++;
        score = geeseAvoided;

        if (player.diving) {
          updateWellness(3, 'NICE DUCK!', player.x, player.y - 10);
          SFX.success();
        } else {
          updateWellness(1, 'AVOIDED', player.x, player.y - 10);
        }
      }
    }

    // Collision check while goose is near
    if (!g.passed && !player.diving) {
      const hit = checkCollision(player.x, player.y, 11, 8, g.x, g.y, 14, 8);
      if (hit) {
        triggerGameOver('GOOSED!');
        return;
      }
    }

    // Remove offscreen
    if (g.x < -30 || g.x > GAME_W + 30) {
      g.active = false;
    }
  }
  geese = geese.filter(g => g.active);

  // Check goose near player for wellness (flying peacefully not too close)
  for (const g of geese) {
    const dist = Math.abs(g.x + 7 - (player.x + 5));
    if (dist > 40 && dist < 100 && !g.passed) {
      if (world.time % 60 === 0) {
        updateWellness(1, 'GEESE', player.x, player.y - 10);
      }
    }
  }

  // Swan appearance
  swanTimer++;
  if (geeseAvoided >= swanAppearScore && !swan) {
    swan = {
      x: GAME_W + 20,
      y: world.waterY + 5,
      speed: -0.3,
      triggered: false,
    };
    SFX.swanTrumpet();
  }

  if (swan) {
    swan.x += swan.speed;
    if (swan.x < GAME_W * 0.4 && !swan.triggered) {
      swan.triggered = true;
      gameState = STATE.SWAN;
      stateTimer = 0;
    }
  }

  // Steamer
  steamerTimer--;
  if (steamerTimer <= 0 && !steamer) {
    spawnSteamer();
    steamerTimer = 600 + Math.random() * 400;
  }
  if (steamer) {
    steamer.x += steamer.speed;
    if (!steamer.hornPlayed && steamer.x < GAME_W) {
      steamer.hornPlayed = true;
      SFX.steamerHorn();
      updateWellness(5, 'STEAMER!', GAME_W / 2, world.waterY + 25);
    }
    if (steamer.x < -50) {
      steamer = null;
    }
  }

  // Ambient wellness
  ambientTimer++;
  if (ambientTimer % 180 === 0) {
    // Mountains in view
    updateWellness(2, 'MOUNTAINS', GAME_W / 2, 30);
  }
  if (ambientTimer % 240 === 0) {
    // Calm swimming
    if (Math.abs(player.vx) < 0.3 && !player.diving) {
      updateWellness(3, 'CALM', player.x, player.y - 10);
    }
  }
  if (ambientTimer % 300 === 0) {
    updateWellness(1, 'CLOUDS', GAME_W / 2, 20);
    SFX.wind();
  }
  if (ambientTimer % 420 === 0) {
    SFX.birds();
  }
  if (ambientTimer % 500 === 0) {
    SFX.waterfall();
  }

  // Frantic movement decreases wellness
  if (Math.abs(player.vx) > 0.7) {
    if (world.time % 30 === 0) {
      updateWellness(-1, '', player.x, player.y);
    }
  }

  // Update wellness display smoothly
  wellnessDisplay += (wellness - wellnessDisplay) * 0.05;

  // Update popups
  for (const r of wellnessReasons) {
    r.timer--;
    r.y -= 0.3;
  }
  wellnessReasons = wellnessReasons.filter(r => r.timer > 0);

  input.tap = false;
}

function updateSwan() {
  stateTimer++;
  world.time++;
  player.frame++;

  // Move player toward shore
  if (stateTimer > 60) {
    player.y -= 0.3;
    player.x += (GAME_W / 2 - player.x) * 0.02;
  }

  // Swan continues approaching
  if (swan) {
    swan.x += swan.speed * 0.5;
  }

  if (stateTimer > 180) {
    gameState = STATE.GAMEOVER;
    stateTimer = 0;
    score = geeseAvoided;
    if (score > highScore) {
      highScore = score;
      localStorage.setItem('ullswater_high', String(highScore));
    }
    SFX.success();
  }
}

function triggerGameOver(reason) {
  gameState = STATE.GAMEOVER;
  stateTimer = 0;
  score = geeseAvoided;
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('ullswater_high', String(highScore));
  }
  SFX.fail();
  player.gameOverReason = reason;
}

function updateGameOver() {
  stateTimer++;
  world.time++;
  for (const c of clouds) {
    c.x += c.speed;
    if (c.x > GAME_W + 20) c.x = -30;
  }
  if (input.tap && stateTimer > 60) {
    input.tap = false;
    gameState = STATE.SELECT;
    stateTimer = 0;
    SFX.menuSelect();
  }
}

// --- Draw Functions ---
function drawBackground() {
  // Sky gradient
  for (let y = 0; y < world.waterY; y++) {
    const frac = y / world.waterY;
    const r = Math.round(91 + (135 - 91) * frac);
    const g = Math.round(155 + (206 - 155) * frac);
    const b = Math.round(213 + (235 - 213) * frac);
    drawPixelRect(0, y, GAME_W, 1, `rgb(${r},${g},${b})`);
  }
  // Mountains
  drawMountains(world.scrollX);
  // Shoreline
  drawShoreline(world.scrollX, world.waterY);
  // Daffodils
  drawDaffodils(world.scrollX, world.waterY);
  // Clouds
  for (const c of clouds) {
    drawCloud(c.x, c.y, c.size);
  }
  // Waterfall
  drawWaterfall(world.scrollX, world.waterY);
  // Deer
  drawDeer(world.scrollX, world.waterY, world.time);
  // Lake
  drawLake(world.waterY, world.time, world.scrollX);
}

function drawTitleScreen() {
  drawBackground();

  // Title panel
  const panelY = 100;
  ctx.globalAlpha = 0.85;
  drawPixelRect(20, panelY, GAME_W - 40, 130, C.uiBg);
  ctx.globalAlpha = 1;
  drawPixelRect(20, panelY, GAME_W - 40, 2, C.uiGold);
  drawPixelRect(20, panelY + 128, GAME_W - 40, 2, C.uiGold);

  // Title
  drawCenteredText('ULLSWATER', panelY + 12, C.uiGold, 3);
  drawCenteredText('SWIM CLUB', panelY + 38, C.uiGold, 2);

  // Animated swimmer
  const swimX = 95 + Math.sin(world.time * 0.03) * 20;
  drawSwimmer(swimX, panelY + 65, true, false, Math.floor(world.time / 2), true);

  // Instructions
  drawCenteredText('TAP TO START', panelY + 90, C.uiText, 1);

  // Lake info
  drawCenteredText('7 MILES LONG', panelY + 105, C.lakeLight, 1);
  drawCenteredText('63 METRES DEEP', panelY + 115, C.lakeLight, 1);

  // High score
  if (highScore > 0) {
    drawCenteredText('BEST: ' + highScore, panelY + 140, C.uiGold, 1);
  }

  // Version
  drawSmallText('LAKE DISTRICT', 5, GAME_H - 8, C.lakeLight, 1);
}

function drawSelectScreen() {
  drawBackground();

  ctx.globalAlpha = 0.85;
  drawPixelRect(15, 70, GAME_W - 30, 260, C.uiBg);
  ctx.globalAlpha = 1;
  drawPixelRect(15, 70, GAME_W - 30, 2, C.uiGold);

  drawCenteredText('CHOOSE YOUR', 82, C.uiText, 2);
  drawCenteredText('SWIMMER', 100, C.uiText, 2);

  // Wetsuit option (top)
  drawPixelRect(30, 125, GAME_W - 60, 80, '#3A3A5A');
  drawPixelRect(30, 125, GAME_W - 60, 2, C.orange);
  drawCenteredText('WITH WETSUIT', 132, C.orange, 1);
  drawSwimmer(GAME_W / 2 - 5, 150, true, false, Math.floor(world.time / 2), true);
  drawCenteredText('PROTECTED', 175, C.uiText, 1);
  drawCenteredText('EASIER MODE', 185, C.hillGreen, 1);

  // No wetsuit option (bottom)
  drawPixelRect(30, 215, GAME_W - 60, 80, '#3A3A5A');
  drawPixelRect(30, 215, GAME_W - 60, 2, C.pink);
  drawCenteredText('WITHOUT WETSUIT', 222, C.pink, 1);
  drawSwimmer(GAME_W / 2 - 5, 240, false, false, Math.floor(world.time / 2), true);
  drawCenteredText('COLD! LIMITED TIME', 265, C.uiText, 1);
  drawCenteredText('BRAVE MODE', 275, C.wellLow, 1);

  drawCenteredText('TAP TOP OR BOTTOM', 310, C.uiGold, 1);
}

function drawWetsuitScreen() {
  drawBackground();

  ctx.globalAlpha = 0.85;
  drawPixelRect(40, 140, GAME_W - 80, 60, C.uiBg);
  ctx.globalAlpha = 1;

  const dots = '.'.repeat(Math.floor(stateTimer / 15) % 4);
  drawCenteredText('PUTTING ON', 152, C.uiText, 2);
  drawCenteredText('WETSUIT' + dots, 170, C.orange, 2);

  // Squelch animation
  drawSwimmer(GAME_W / 2 - 5, 210, true, false, stateTimer, true);
  if (stateTimer % 20 < 10) {
    SFX.squelch();
  }
}

function drawPlayingScreen() {
  drawBackground();

  // Steamer
  if (steamer) {
    drawSteamer(steamer.x, steamer.y, world.time);
  }

  // Swan
  if (swan) {
    drawSwan(swan.x, swan.y, world.time);
  }

  // Player
  drawSwimmer(player.x, player.y, player.hasWetsuit, player.diving, player.frame, player.facingRight);

  // Geese
  for (const g of geese) {
    drawGoose(g.x, g.y, world.time, g.warning);
  }

  // UI Overlay
  // Score
  drawPixelRect(0, 0, GAME_W, 14, 'rgba(26,26,46,0.7)');
  drawSmallText('GEESE: ' + geeseAvoided, 4, 4, C.uiText, 1);

  // Wellness barometer
  drawWellnessBarometer(wellnessDisplay, GAME_W - 16, 20, 80);

  // Cold timer (without wetsuit)
  if (!player.hasWetsuit) {
    const coldFrac = 1 - player.coldTimer / player.maxCold;
    const barW = 40;
    drawPixelRect(GAME_W / 2 - barW / 2, 2, barW, 4, '#2A2A4A');
    const coldColor = coldFrac > 0.5 ? '#40A0E0' : coldFrac > 0.25 ? '#E0A040' : '#E04040';
    drawPixelRect(GAME_W / 2 - barW / 2, 2, Math.round(barW * coldFrac), 4, coldColor);
    drawSmallText('WARMTH', GAME_W / 2 - 14, 8, C.uiText, 1);
  }

  // Wellness popups
  for (const r of wellnessReasons) {
    if (!r.text) continue;
    const alpha = Math.min(1, r.timer / 20);
    ctx.globalAlpha = alpha;
    const color = r.positive ? C.wellHigh : C.wellLow;
    drawSmallText(r.text, r.x - textWidth(r.text) / 2, r.y, color, 1);
    ctx.globalAlpha = 1;
  }

  // Controls hint (first few seconds)
  if (stateTimer < 300) {
    const alpha = Math.max(0, 1 - stateTimer / 300);
    ctx.globalAlpha = alpha * 0.7;
    // Quadrant labels
    drawPixelRect(0, GAME_H / 2, GAME_W, 1, C.uiText);
    drawPixelRect(GAME_W / 2, 0, 1, GAME_H, C.uiText);
    ctx.globalAlpha = alpha * 0.5;
    drawSmallText('LEFT', 15, GAME_H * 0.25, C.uiText, 1);
    drawSmallText('RIGHT', GAME_W * 0.65, GAME_H * 0.25, C.uiText, 1);
    drawSmallText('DIVE', 15, GAME_H * 0.75, C.uiText, 1);
    drawSmallText('SURFACE', GAME_W * 0.6, GAME_H * 0.75, C.uiText, 1);
    ctx.globalAlpha = 1;
  }

  // Dive indicator
  if (player.diving) {
    drawSmallText('DIVING', player.x - 5, player.y - 8, C.waterfall, 1);
  }

  // Swan warning
  if (swan && !swan.triggered) {
    if (world.time % 30 < 15) {
      drawCenteredText('! SWAN APPROACHING !', world.waterY - 5, C.swanBeak, 1);
    }
  }
}

function drawSwanScreen() {
  drawBackground();

  if (steamer) drawSteamer(steamer.x, steamer.y, world.time);
  if (swan) drawSwan(swan.x, swan.y, world.time);
  drawSwimmer(player.x, player.y, player.hasWetsuit, false, player.frame, player.facingRight);

  // Message
  ctx.globalAlpha = 0.85;
  drawPixelRect(30, 80, GAME_W - 60, 40, C.uiBg);
  ctx.globalAlpha = 1;
  drawCenteredText('SWAN SPOTTED!', 88, C.swanBeak, 2);
  drawCenteredText('EVERYONE OUT!', 105, C.uiText, 1);
}

function drawGameOverScreen() {
  drawBackground();

  ctx.globalAlpha = 0.85;
  drawPixelRect(15, 60, GAME_W - 30, 260, C.uiBg);
  ctx.globalAlpha = 1;
  drawPixelRect(15, 60, GAME_W - 30, 2, C.uiGold);

  // Reason
  const reason = player.gameOverReason || 'SWIM COMPLETE!';
  const isWin = !player.gameOverReason || reason === 'SWIM COMPLETE!';

  if (isWin) {
    drawCenteredText('LOVELY SWIM!', 72, C.wellHigh, 2);
  } else {
    drawCenteredText(reason, 72, C.wellLow, 2);
  }

  // Score
  drawCenteredText('GEESE AVOIDED', 100, C.uiText, 1);
  drawCenteredText(String(score), 115, C.uiGold, 3);

  // Wellness
  drawCenteredText('WELLNESS', 150, C.uiText, 1);
  const wellnessLabel = wellness > 75 ? 'PEAK BLISS' : wellness > 50 ? 'QUITE WELL' : wellness > 25 ? 'A BIT FRAZZLED' : 'STRESSED OUT';
  const wellnessColor = wellness > 75 ? C.wellHigh : wellness > 50 ? C.wellMid : C.wellLow;
  drawCenteredText(wellnessLabel, 165, wellnessColor, 2);
  drawCenteredText(Math.round(wellness) + '/100', 185, wellnessColor, 1);

  // Wellness bar
  drawPixelRect(40, 198, GAME_W - 80, 8, '#2A3A4A');
  const barW = Math.round((GAME_W - 84) * wellness / 100);
  drawPixelRect(42, 200, barW, 4, wellnessColor);

  // High score
  if (score >= highScore && score > 0) {
    drawCenteredText('NEW BEST!', 215, C.uiGold, 2);
  } else {
    drawCenteredText('BEST: ' + highScore, 220, C.uiText, 1);
  }

  // Lake facts
  const facts = [
    'ULLSWATER, LAKE DISTRICT',
    'HOME OF WORDSWORTH\'S DAFFODILS',
    'HELVELLYN WATCHES OVER ALL',
    'SWIM SAFE, SWIM HAPPY',
  ];
  const factIdx = Math.floor(world.time / 180) % facts.length;
  drawCenteredText(facts[factIdx], 245, C.lakeLight, 1);

  // Swimmer
  drawSwimmer(GAME_W / 2 - 5, 260, player.hasWetsuit, false, Math.floor(world.time / 2), true);

  if (stateTimer > 60) {
    if (world.time % 40 < 25) {
      drawCenteredText('TAP TO PLAY AGAIN', 295, C.uiGold, 1);
    }
  }
}

// --- Main Game Loop ---
function update() {
  switch (gameState) {
    case STATE.TITLE: updateTitle(); break;
    case STATE.SELECT: updateSelect(); break;
    case STATE.WETSUIT: updateWetsuit(); break;
    case STATE.PLAYING: updatePlaying(); break;
    case STATE.SWAN: updateSwan(); break;
    case STATE.GAMEOVER: updateGameOver(); break;
  }
  globalFrame++;
}

function draw() {
  // Clear
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Save and scale
  ctx.save();
  // We draw at virtual resolution and scale manually via drawPixelRect

  switch (gameState) {
    case STATE.TITLE: drawTitleScreen(); break;
    case STATE.SELECT: drawSelectScreen(); break;
    case STATE.WETSUIT: drawWetsuitScreen(); break;
    case STATE.PLAYING: drawPlayingScreen(); break;
    case STATE.SWAN: drawSwanScreen(); break;
    case STATE.GAMEOVER: drawGameOverScreen(); break;
  }

  ctx.restore();
}

function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

// Start
gameLoop();

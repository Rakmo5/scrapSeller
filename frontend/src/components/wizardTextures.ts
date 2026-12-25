import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export interface TexturePack {
  brickMap: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  brownstoneMap: THREE.CanvasTexture;
  brownstoneBump: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  roofMap: THREE.CanvasTexture;
  roofBump: THREE.CanvasTexture;
  sidewalkMap: THREE.CanvasTexture;
  sidewalkBump: THREE.CanvasTexture;
  vishantiWindowMap: THREE.CanvasTexture;
  tallGlassMap: THREE.CanvasTexture;
  sanctumPlaqueMap: THREE.CanvasTexture;
  sanctumRugMap: THREE.CanvasTexture;
  spiderRedMap: THREE.CanvasTexture;
  eldritchMandalaMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createWizardTextures(): TexturePack {
  const rand = seededRand(17704);

  // 1. Greenwich Village Warm Aged Red-Brick Masonry (color + bump)
  const [brickC, bCtx] = makeCanvas(512, 512);
  const [brickBC, bbCtx] = makeCanvas(512, 512);
  bCtx.fillStyle = '#332421';
  bCtx.fillRect(0, 0, 512, 512);
  bbCtx.fillStyle = '#222222';
  bbCtx.fillRect(0, 0, 512, 512);

  const brickRows = 16;
  const bH = 512 / brickRows;
  for (let r = 0; r < brickRows; r++) {
    const y = r * bH;
    const cols = 8;
    const bW = 512 / cols;
    const off = (r % 2) * (bW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * bW + off;
      const tone = rand();
      const red = Math.floor(104 + tone * 34);
      const green = Math.floor(48 + tone * 18);
      const blue = Math.floor(40 + tone * 14);
      bCtx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
      bCtx.fillRect(x + 2, y + 2, bW - 4, bH - 4);

      bCtx.fillStyle = 'rgba(255, 225, 200, 0.08)';
      bCtx.fillRect(x + 2, y + 2, bW - 4, 2);

      const bv = 145 + Math.floor(rand() * 75);
      bbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bbCtx.fillRect(x + 2, y + 2, bW - 4, bH - 4);
    }
  }

  // 2. Beaux-Arts Carved Brownstone / Limestone Ashlar Blocks (pilasters, base, pediments)
  const [stoneC, sCtx] = makeCanvas(512, 512);
  const [stoneBC, sbCtx] = makeCanvas(512, 512);
  sCtx.fillStyle = '#47362b';
  sCtx.fillRect(0, 0, 512, 512);
  sbCtx.fillStyle = '#202020';
  sbCtx.fillRect(0, 0, 512, 512);

  for (let r = 0; r < 6; r++) {
    const rh = 512 / 6;
    const y = r * rh;
    const cols = 3;
    const cw = 512 / cols;
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off;
      const shade = 92 + Math.floor(rand() * 24);
      sCtx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.78)}, ${Math.floor(shade * 0.64)})`;
      sCtx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
      sCtx.fillStyle = 'rgba(255, 236, 210, 0.14)';
      sCtx.fillRect(x + 3, y + 3, cw - 6, 4);

      const bv = 160 + Math.floor(rand() * 65);
      sbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      sbCtx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
    }
  }

  // 3. Dark Polished Mahogany Wood Panels (double doors, staircase, wall wainscoting)
  const [woodC, wCtx] = makeCanvas(512, 512);
  const [woodBC, wbCtx] = makeCanvas(512, 512);
  wCtx.fillStyle = '#361a11';
  wCtx.fillRect(0, 0, 512, 512);
  wbCtx.fillStyle = '#808080';
  wbCtx.fillRect(0, 0, 512, 512);

  const planks = 6;
  const pW = 512 / planks;
  for (let p = 0; p < planks; p++) {
    const px = p * pW;
    const shift = (rand() - 0.5) * 14;
    wCtx.fillStyle = `rgb(${68 + shift}, ${33 + shift * 0.6}, ${21 + shift * 0.4})`;
    wCtx.fillRect(px + 2, 0, pW - 4, 512);
    for (let g = 0; g < 30; g++) {
      const gx = px + 5 + rand() * (pW - 10);
      wCtx.strokeStyle = rand() > 0.5 ? 'rgba(22, 8, 5, 0.3)' : 'rgba(138, 72, 42, 0.2)';
      wCtx.lineWidth = 1.4;
      wCtx.beginPath();
      wCtx.moveTo(gx, 0);
      wCtx.bezierCurveTo(gx + 5, 170, gx - 5, 340, gx, 512);
      wCtx.stroke();
    }
    wCtx.fillStyle = '#180a06';
    wCtx.fillRect(px, 0, 3, 512);
    wbCtx.fillStyle = '#1a1a1a';
    wbCtx.fillRect(px, 0, 4, 512);
  }

  // 4. Mansard Dark Slate Roof Shingles with subtle snow dusting along ridges
  const [roofC, rCtx] = makeCanvas(512, 512);
  const [roofBC, rbCtx] = makeCanvas(512, 512);
  rCtx.fillStyle = '#191d28';
  rCtx.fillRect(0, 0, 512, 512);
  rbCtx.fillStyle = '#242424';
  rbCtx.fillRect(0, 0, 512, 512);

  for (let sr = 0; sr < 12; sr++) {
    const sh = 512 / 12;
    const sy = sr * sh;
    const sw = 512 / 8;
    const off = (sr % 2) * (sw * 0.5);
    for (let sc = -1; sc <= 8; sc++) {
      const sx = sc * sw + off;
      const v = Math.floor(rand() * 20);
      rCtx.fillStyle = `rgb(${28 + v}, ${34 + v}, ${46 + v})`;
      rCtx.fillRect(sx + 2, sy + 2, sw - 4, sh - 3);
      // Light winter frost rim along shingle edge
      rCtx.fillStyle = 'rgba(215, 228, 245, 0.14)';
      rCtx.fillRect(sx + 2, sy + sh - 5, sw - 4, 3);

      const bv = 150 + Math.floor(rand() * 65);
      rbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      rbCtx.fillRect(sx + 2, sy + 2, sw - 4, sh - 3);
    }
  }

  // 5. Winter NYC Flagstone Sidewalk + Cobble Curb
  const [sideC, swCtx] = makeCanvas(512, 512);
  const [sideBC, swbCtx] = makeCanvas(512, 512);
  swCtx.fillStyle = '#232836';
  swCtx.fillRect(0, 0, 512, 512);
  swbCtx.fillStyle = '#242424';
  swbCtx.fillRect(0, 0, 512, 512);

  for (let gy = 0; gy < 4; gy++) {
    for (let gx = 0; gx < 4; gx++) {
      const fx = gx * 128;
      const fy = gy * 128;
      const tone = 56 + Math.floor(rand() * 22);
      swCtx.fillStyle = `rgb(${tone}, ${tone + 4}, ${tone + 12})`;
      swCtx.fillRect(fx + 3, fy + 3, 122, 122);
      // Subtle winter snow drifts in slab corners
      swCtx.fillStyle = 'rgba(226, 236, 248, 0.22)';
      swCtx.beginPath();
      swCtx.arc(fx + 10, fy + 10, 14 + rand() * 14, 0, Math.PI * 2);
      swCtx.fill();

      swbCtx.fillStyle = '#b4b4b4';
      swbCtx.fillRect(fx + 3, fy + 3, 122, 122);
    }
  }

  // 6. Signature "Window of the Worlds" (Seal of the Vishanti) Circular Oculus Window
  const [vishC, vCtx] = makeCanvas(512, 512);
  const vGrad = vCtx.createRadialGradient(256, 256, 20, 256, 256, 250);
  vGrad.addColorStop(0, '#fef08a');
  vGrad.addColorStop(0.55, '#f59e0b');
  vGrad.addColorStop(0.88, '#9a3412');
  vGrad.addColorStop(1, '#29150b');
  vCtx.fillStyle = vGrad;
  vCtx.fillRect(0, 0, 512, 512);

  // Iconic intersecting 4-arc Seal of the Vishanti brass lattice
  vCtx.strokeStyle = '#140f0c';
  vCtx.lineWidth = 14;
  vCtx.beginPath();
  vCtx.arc(256, 256, 236, 0, Math.PI * 2);
  vCtx.stroke();
  vCtx.lineWidth = 10;
  vCtx.beginPath();
  vCtx.arc(256, 256, 178, 0, Math.PI * 2);
  vCtx.stroke();
  vCtx.beginPath();
  vCtx.arc(256, 256, 62, 0, Math.PI * 2);
  vCtx.stroke();

  // Four sweeping curved diamond arcs meeting at center
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const cx = 256 + Math.cos(a) * 188;
    const cy = 256 + Math.sin(a) * 188;
    vCtx.beginPath();
    vCtx.arc(cx, cy, 188, a + Math.PI * 0.68, a + Math.PI * 1.32);
    vCtx.stroke();
  }
  // Diagonal crosshairs inside core
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    vCtx.beginPath();
    vCtx.moveTo(256 + Math.cos(a) * 62, 256 + Math.sin(a) * 62);
    vCtx.lineTo(256 + Math.cos(a) * 236, 256 + Math.sin(a) * 236);
    vCtx.stroke();
  }

  // 7. Tall Arched Stained/Warm Sanctuary Mullioned Window
  const [tgC, tgCtx] = makeCanvas(256, 512);
  const tGrad = tgCtx.createLinearGradient(0, 0, 0, 512);
  tGrad.addColorStop(0, '#fde68a');
  tGrad.addColorStop(0.6, '#d97706');
  tGrad.addColorStop(1, '#7c2d12');
  tgCtx.fillStyle = tGrad;
  tgCtx.fillRect(0, 0, 256, 512);
  tgCtx.strokeStyle = '#1f1612';
  tgCtx.lineWidth = 10;
  tgCtx.strokeRect(5, 5, 246, 502);
  for (let y = 96; y < 512; y += 96) {
    tgCtx.beginPath();
    tgCtx.moveTo(0, y);
    tgCtx.lineTo(256, y);
    tgCtx.stroke();
  }
  tgCtx.beginPath();
  tgCtx.moveTo(128, 0);
  tgCtx.lineTo(128, 512);
  tgCtx.stroke();

  // 8. 177A Bleecker St · Sanctum Sanctorum Brass & Mahogany Door Crest
  const [plqC, pqCtx] = makeCanvas(512, 192);
  pqCtx.fillStyle = '#24120c';
  pqCtx.fillRect(0, 0, 512, 192);
  pqCtx.strokeStyle = '#f59e0b';
  pqCtx.lineWidth = 10;
  pqCtx.strokeRect(10, 10, 492, 172);
  pqCtx.fillStyle = '#fef3c7';
  pqCtx.font = 'bold 34px Georgia, serif';
  pqCtx.textAlign = 'center';
  pqCtx.fillText('177A BLEECKER STREET', 256, 70);
  pqCtx.fillStyle = '#fb923c';
  pqCtx.font = '600 22px system-ui, sans-serif';
  pqCtx.fillText('SANCTUM SANCTORUM  ✦  KNOCK TO ENTER', 256, 128);

  // 9. Rich Sanctum Rotunda Crimson & Gold Persian Rug
  const [rugC, rgCtx] = makeCanvas(512, 512);
  rgCtx.fillStyle = '#4a121b';
  rgCtx.fillRect(0, 0, 512, 512);
  rgCtx.strokeStyle = '#d97706';
  rgCtx.lineWidth = 20;
  rgCtx.strokeRect(18, 18, 476, 476);
  rgCtx.strokeStyle = '#f59e0b';
  rgCtx.lineWidth = 4;
  rgCtx.strokeRect(44, 44, 424, 424);
  rgCtx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
  rgCtx.lineWidth = 4;
  rgCtx.beginPath();
  rgCtx.arc(256, 256, 128, 0, Math.PI * 2);
  rgCtx.stroke();

  // 10. Iconic Crimson Spider-Suit Webbed Mesh Texture
  const [spC, spCtx] = makeCanvas(256, 256);
  spCtx.fillStyle = '#c81e24';
  spCtx.fillRect(0, 0, 256, 256);
  // Subtle micro-hex tech weave
  spCtx.fillStyle = 'rgba(255, 130, 130, 0.1)';
  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      spCtx.fillRect(x + ((y / 8) % 2) * 4, y, 2, 2);
    }
  }
  // Crisp black Spider-Man web grid lines
  spCtx.strokeStyle = '#111115';
  spCtx.lineWidth = 2.4;
  for (let x = 0; x <= 256; x += 32) {
    spCtx.beginPath();
    spCtx.moveTo(x, 0);
    spCtx.lineTo(x, 256);
    spCtx.stroke();
  }
  for (let y = 0; y <= 256; y += 32) {
    spCtx.beginPath();
    spCtx.moveTo(0, y);
    spCtx.quadraticCurveTo(128, y + 7, 256, y);
    spCtx.stroke();
  }

  // 11. Transparent Glowing Golden Eldritch Mandala Ring Texture
  const [elC, elCtx] = makeCanvas(512, 512);
  elCtx.clearRect(0, 0, 512, 512);
  elCtx.strokeStyle = '#ffb72b';
  elCtx.shadowColor = '#f97316';
  elCtx.shadowBlur = 12;
  elCtx.lineWidth = 6;
  elCtx.beginPath();
  elCtx.arc(256, 256, 224, 0, Math.PI * 2);
  elCtx.stroke();
  elCtx.lineWidth = 4;
  elCtx.beginPath();
  elCtx.arc(256, 256, 178, 0, Math.PI * 2);
  elCtx.stroke();
  elCtx.beginPath();
  elCtx.arc(256, 256, 108, 0, Math.PI * 2);
  elCtx.stroke();
  // Intersecting mystic squares inside mandala
  elCtx.save();
  elCtx.translate(256, 256);
  elCtx.strokeRect(-124, -124, 248, 248);
  elCtx.rotate(Math.PI / 4);
  elCtx.strokeRect(-124, -124, 248, 248);
  elCtx.restore();
  // Outer rune ticks
  for (let a = 0; a < 24; a++) {
    const ang = (a * Math.PI * 2) / 24;
    elCtx.beginPath();
    elCtx.moveTo(256 + Math.cos(ang) * 184, 256 + Math.sin(ang) * 184);
    elCtx.lineTo(256 + Math.cos(ang) * 218, 256 + Math.sin(ang) * 218);
    elCtx.stroke();
  }

  const brickMap = finalizeTexture(brickC, 3, 2, true);
  const brickBump = finalizeTexture(brickBC, 3, 2, false);
  const brownstoneMap = finalizeTexture(stoneC, 2, 2, true);
  const brownstoneBump = finalizeTexture(stoneBC, 2, 2, false);
  const woodMap = finalizeTexture(woodC, 2, 2, true);
  const woodBump = finalizeTexture(woodBC, 2, 2, false);
  const roofMap = finalizeTexture(roofC, 4, 2, true);
  const roofBump = finalizeTexture(roofBC, 4, 2, false);
  const sidewalkMap = finalizeTexture(sideC, 7, 7, true);
  const sidewalkBump = finalizeTexture(sideBC, 7, 7, false);
  const vishantiWindowMap = finalizeTexture(vishC, 1, 1, true);
  const tallGlassMap = finalizeTexture(tgC, 1, 1, true);
  const sanctumPlaqueMap = finalizeTexture(plqC, 1, 1, true);
  const sanctumRugMap = finalizeTexture(rugC, 1, 1, true);
  const spiderRedMap = finalizeTexture(spC, 2, 2, true);
  const eldritchMandalaMap = finalizeTexture(elC, 1, 1, true);

  return {
    brickMap,
    brickBump,
    brownstoneMap,
    brownstoneBump,
    woodMap,
    woodBump,
    roofMap,
    roofBump,
    sidewalkMap,
    sidewalkBump,
    vishantiWindowMap,
    tallGlassMap,
    sanctumPlaqueMap,
    sanctumRugMap,
    spiderRedMap,
    eldritchMandalaMap,
    dispose: () => {
      [
        brickMap,
        brickBump,
        brownstoneMap,
        brownstoneBump,
        woodMap,
        woodBump,
        roofMap,
        roofBump,
        sidewalkMap,
        sidewalkBump,
        vishantiWindowMap,
        tallGlassMap,
        sanctumPlaqueMap,
        sanctumRugMap,
        spiderRedMap,
        eldritchMandalaMap,
      ].forEach((t) => t.dispose());
    },
  };
}

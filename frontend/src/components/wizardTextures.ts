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
  stoneMap: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  plasterMap: THREE.CanvasTexture;
  plasterBump: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  roofMap: THREE.CanvasTexture;
  roofBump: THREE.CanvasTexture;
  cobbleMap: THREE.CanvasTexture;
  cobbleBump: THREE.CanvasTexture;
  stainedGlassMap: THREE.CanvasTexture;
  doorCrestMap: THREE.CanvasTexture;
  rugMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createWizardTextures(): TexturePack {
  const rand = seededRand(4219);

  // 1. Stone masonry (color + bump)
  const [stoneC, sCtx] = makeCanvas(512, 512);
  const [stoneBC, sbCtx] = makeCanvas(512, 512);
  sCtx.fillStyle = '#25293a';
  sCtx.fillRect(0, 0, 512, 512);
  sbCtx.fillStyle = '#1a1a1a';
  sbCtx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 4 + (r % 2);
    const colW = 512 / cols;
    const offset = (r % 2) * (colW * 0.45);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const gap = 4;
      const shade = 44 + Math.floor(rand() * 28);
      const blue = shade + 14 + Math.floor(rand() * 12);
      const green = shade + 4 + Math.floor(rand() * 8);
      sCtx.fillStyle = `rgb(${shade}, ${green}, ${blue})`;
      sCtx.fillRect(x + gap, y + gap, colW - gap * 2, rowH - gap * 2);

      // Subtle highlight bevel on top-left of stone
      sCtx.fillStyle = 'rgba(180, 195, 235, 0.14)';
      sCtx.fillRect(x + gap, y + gap, colW - gap * 2, 4);
      sCtx.fillRect(x + gap, y + gap, 4, rowH - gap * 2);

      // Subtle moss/weathering speckles
      for (let i = 0; i < 18; i++) {
        const px = x + gap + rand() * (colW - gap * 2);
        const py = y + gap + rand() * (rowH - gap * 2);
        const sz = 2 + rand() * 5;
        sCtx.fillStyle = rand() > 0.72 ? 'rgba(42, 74, 68, 0.18)' : 'rgba(15, 18, 28, 0.15)';
        sCtx.fillRect(px, py, sz, sz * 0.8);
      }

      const bVal = 155 + Math.floor(rand() * 70);
      sbCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      sbCtx.fillRect(x + gap, y + gap, colW - gap * 2, rowH - gap * 2);
    }
  }

  // 2. Warm Aged Stucco/Plaster for Upper Half-Timbered Manor Walls
  const [plasterC, pCtx] = makeCanvas(512, 512);
  const [plasterBC, pbCtx] = makeCanvas(512, 512);
  pCtx.fillStyle = '#d9ccb4';
  pCtx.fillRect(0, 0, 512, 512);
  pbCtx.fillStyle = '#888888';
  pbCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) {
    const px = rand() * 512;
    const py = rand() * 512;
    const r = 1 + rand() * 6;
    const warm = 195 + Math.floor(rand() * 34);
    pCtx.fillStyle = `rgba(${warm}, ${warm - 15}, ${warm - 36}, 0.25)`;
    pCtx.beginPath();
    pCtx.arc(px, py, r, 0, Math.PI * 2);
    pCtx.fill();

    const bv = 110 + Math.floor(rand() * 48);
    pbCtx.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.35)`;
    pbCtx.beginPath();
    pbCtx.arc(px, py, r, 0, Math.PI * 2);
    pbCtx.fill();
  }

  // 3. Rich Oak Wood Grain (beams, floorboards, carved door)
  const [woodC, wCtx] = makeCanvas(512, 512);
  const [woodBC, wbCtx] = makeCanvas(512, 512);
  wCtx.fillStyle = '#4a2f1d';
  wCtx.fillRect(0, 0, 512, 512);
  wbCtx.fillStyle = '#7c7c7c';
  wbCtx.fillRect(0, 0, 512, 512);

  const planks = 6;
  const plankW = 512 / planks;
  for (let p = 0; p < planks; p++) {
    const px = p * plankW;
    const tone = (rand() - 0.5) * 18;
    wCtx.fillStyle = `rgb(${78 + tone}, ${48 + tone * 0.7}, ${29 + tone * 0.4})`;
    wCtx.fillRect(px + 2, 0, plankW - 4, 512);

    // Grain streaks
    for (let g = 0; g < 36; g++) {
      const gx = px + 4 + rand() * (plankW - 8);
      wCtx.strokeStyle = rand() > 0.5 ? 'rgba(32, 18, 10, 0.28)' : 'rgba(130, 88, 52, 0.18)';
      wCtx.lineWidth = 1 + rand() * 1.8;
      wCtx.beginPath();
      wCtx.moveTo(gx, 0);
      wCtx.bezierCurveTo(
        gx + (rand() - 0.5) * 10,
        170,
        gx + (rand() - 0.5) * 10,
        340,
        gx + (rand() - 0.5) * 6,
        512
      );
      wCtx.stroke();

      wbCtx.strokeStyle = rand() > 0.5 ? 'rgba(40,40,40,0.4)' : 'rgba(180,180,180,0.25)';
      wbCtx.lineWidth = 1.4;
      wbCtx.beginPath();
      wbCtx.moveTo(gx, 0);
      wbCtx.lineTo(gx, 512);
      wbCtx.stroke();
    }

    // Plank seam
    wCtx.fillStyle = '#20120a';
    wCtx.fillRect(px, 0, 3, 512);
    wbCtx.fillStyle = '#181818';
    wbCtx.fillRect(px, 0, 4, 512);
  }

  // 4. Slate / Midnight Shingle Roof Tiles
  const [roofC, rCtx] = makeCanvas(512, 512);
  const [roofBC, rbCtx] = makeCanvas(512, 512);
  rCtx.fillStyle = '#1c1836';
  rCtx.fillRect(0, 0, 512, 512);
  rbCtx.fillStyle = '#222222';
  rbCtx.fillRect(0, 0, 512, 512);

  const shingleRows = 10;
  const shH = 512 / shingleRows;
  for (let sr = 0; sr < shingleRows; sr++) {
    const sy = sr * shH;
    const scols = 8;
    const shW = 512 / scols;
    const off = (sr % 2) * (shW * 0.5);
    for (let sc = -1; sc <= scols; sc++) {
      const sx = sc * shW + off;
      const v = Math.floor(rand() * 24);
      rCtx.fillStyle = `rgb(${32 + v}, ${28 + v}, ${62 + v * 1.4})`;
      rCtx.beginPath();
      rCtx.moveTo(sx + 2, sy);
      rCtx.lineTo(sx + shW - 2, sy);
      rCtx.lineTo(sx + shW - 2, sy + shH * 0.68);
      rCtx.quadraticCurveTo(sx + shW * 0.5, sy + shH + 4, sx + 2, sy + shH * 0.68);
      rCtx.closePath();
      rCtx.fill();

      rCtx.strokeStyle = 'rgba(130, 140, 220, 0.16)';
      rCtx.lineWidth = 1.5;
      rCtx.stroke();

      const bv = 135 + Math.floor(rand() * 80);
      rbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      rbCtx.beginPath();
      rbCtx.moveTo(sx + 2, sy);
      rbCtx.lineTo(sx + shW - 2, sy);
      rbCtx.lineTo(sx + shW - 2, sy + shH * 0.68);
      rbCtx.quadraticCurveTo(sx + shW * 0.5, sy + shH + 4, sx + 2, sy + shH * 0.68);
      rbCtx.closePath();
      rbCtx.fill();
    }
  }

  // 5. Courtyard Cobblestone
  const [cobbleC, cCtx] = makeCanvas(512, 512);
  const [cobbleBC, cbCtx] = makeCanvas(512, 512);
  cCtx.fillStyle = '#1b202b';
  cCtx.fillRect(0, 0, 512, 512);
  cbCtx.fillStyle = '#1f1f1f';
  cbCtx.fillRect(0, 0, 512, 512);

  for (let gy = 0; gy < 12; gy++) {
    for (let gx = 0; gx < 12; gx++) {
      const cx = (gx + 0.5 + (gy % 2) * 0.35 + (rand() - 0.5) * 0.18) * (512 / 12);
      const cy = (gy + 0.5 + (rand() - 0.5) * 0.18) * (512 / 12);
      const rx = 14 + rand() * 5;
      const ry = 11 + rand() * 5;
      const base = 48 + Math.floor(rand() * 28);
      cCtx.fillStyle = `rgb(${base}, ${base + 6}, ${base + 16})`;
      cCtx.beginPath();
      cCtx.ellipse(cx, cy, rx, ry, rand() * 0.5, 0, Math.PI * 2);
      cCtx.fill();

      const bv = 150 + Math.floor(rand() * 75);
      cbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      cbCtx.beginPath();
      cbCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      cbCtx.fill();
    }
  }

  // 6. Stained Glass Arcane Window Texture
  const [glassC, gCtx] = makeCanvas(256, 512);
  const grad = gCtx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#5a3df0');
  grad.addColorStop(0.45, '#f59e0b');
  grad.addColorStop(1, '#22d3ee');
  gCtx.fillStyle = grad;
  gCtx.fillRect(0, 0, 256, 512);
  // Lead caming lattice + arcane rose rosette
  gCtx.strokeStyle = '#151520';
  gCtx.lineWidth = 7;
  for (let y = 64; y < 512; y += 64) {
    gCtx.beginPath();
    gCtx.moveTo(0, y);
    gCtx.lineTo(256, y);
    gCtx.stroke();
  }
  gCtx.beginPath();
  gCtx.moveTo(128, 0);
  gCtx.lineTo(128, 512);
  gCtx.stroke();
  // Top rosette circle
  gCtx.fillStyle = 'rgba(255, 226, 128, 0.9)';
  gCtx.beginPath();
  gCtx.arc(128, 120, 48, 0, Math.PI * 2);
  gCtx.fill();
  gCtx.stroke();
  gCtx.strokeStyle = '#151520';
  for (let a = 0; a < 8; a++) {
    const ang = (a * Math.PI) / 4;
    gCtx.beginPath();
    gCtx.moveTo(128, 120);
    gCtx.lineTo(128 + Math.cos(ang) * 48, 120 + Math.sin(ang) * 48);
    gCtx.stroke();
  }

  // 7. Ornate "scrapSeller Wizard" Carved Brass & Wood Door Sign
  const [signC, sgCtx] = makeCanvas(512, 192);
  const woodGrad = sgCtx.createLinearGradient(0, 0, 0, 192);
  woodGrad.addColorStop(0, '#2a1810');
  woodGrad.addColorStop(0.5, '#3b2216');
  woodGrad.addColorStop(1, '#23130c');
  sgCtx.fillStyle = woodGrad;
  sgCtx.fillRect(0, 0, 512, 192);
  sgCtx.strokeStyle = '#eab308';
  sgCtx.lineWidth = 10;
  sgCtx.strokeRect(10, 10, 492, 172);
  sgCtx.strokeStyle = '#facc15';
  sgCtx.lineWidth = 2.5;
  sgCtx.strokeRect(20, 20, 472, 152);
  sgCtx.fillStyle = '#fef3c7';
  sgCtx.font = 'bold 42px Georgia, serif';
  sgCtx.textAlign = 'center';
  sgCtx.textBaseline = 'middle';
  sgCtx.fillText('scrapSeller Wizard', 256, 76);
  sgCtx.fillStyle = '#38bdf8';
  sgCtx.font = '600 22px system-ui, sans-serif';
  sgCtx.fillText('ARCANE MODULE FORGE  ✦  ENTER', 256, 132);

  // 8. Grand Hall Arcane Carpet / Rug
  const [rugC, rgCtx] = makeCanvas(512, 512);
  rgCtx.fillStyle = '#31124a';
  rgCtx.fillRect(0, 0, 512, 512);
  rgCtx.strokeStyle = '#d97706';
  rgCtx.lineWidth = 18;
  rgCtx.strokeRect(16, 16, 480, 480);
  rgCtx.strokeStyle = '#f59e0b';
  rgCtx.lineWidth = 4;
  rgCtx.strokeRect(38, 38, 436, 436);
  // Central compass / rune circle
  rgCtx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
  rgCtx.lineWidth = 4;
  rgCtx.beginPath();
  rgCtx.arc(256, 256, 135, 0, Math.PI * 2);
  rgCtx.stroke();
  rgCtx.beginPath();
  rgCtx.arc(256, 256, 98, 0, Math.PI * 2);
  rgCtx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    rgCtx.beginPath();
    rgCtx.moveTo(256 + Math.cos(a) * 98, 256 + Math.sin(a) * 98);
    rgCtx.lineTo(256 + Math.cos(a) * 135, 256 + Math.sin(a) * 135);
    rgCtx.stroke();
  }

  const stoneMap = finalizeTexture(stoneC, 3, 2, true);
  const stoneBump = finalizeTexture(stoneBC, 3, 2, false);
  const plasterMap = finalizeTexture(plasterC, 2, 1, true);
  const plasterBump = finalizeTexture(plasterBC, 2, 1, false);
  const woodMap = finalizeTexture(woodC, 2, 2, true);
  const woodBump = finalizeTexture(woodBC, 2, 2, false);
  const roofMap = finalizeTexture(roofC, 4, 3, true);
  const roofBump = finalizeTexture(roofBC, 4, 3, false);
  const cobbleMap = finalizeTexture(cobbleC, 8, 8, true);
  const cobbleBump = finalizeTexture(cobbleBC, 8, 8, false);
  const stainedGlassMap = finalizeTexture(glassC, 1, 1, true);
  const doorCrestMap = finalizeTexture(signC, 1, 1, true);
  const rugMap = finalizeTexture(rugC, 1, 1, true);

  return {
    stoneMap,
    stoneBump,
    plasterMap,
    plasterBump,
    woodMap,
    woodBump,
    roofMap,
    roofBump,
    cobbleMap,
    cobbleBump,
    stainedGlassMap,
    doorCrestMap,
    rugMap,
    dispose: () => {
      [
        stoneMap,
        stoneBump,
        plasterMap,
        plasterBump,
        woodMap,
        woodBump,
        roofMap,
        roofBump,
        cobbleMap,
        cobbleBump,
        stainedGlassMap,
        doorCrestMap,
        rugMap,
      ].forEach((t) => t.dispose());
    },
  };
}

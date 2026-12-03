import * as THREE from 'three';
import { INITIAL_CANDIDATES, type RoommateCandidate } from '../data/apartmentData';

export interface ProceduralTextureSet {
  oakFloorColor: THREE.CanvasTexture;
  oakFloorRoughness: THREE.CanvasTexture;
  oakFloorBump: THREE.CanvasTexture;
  oakFurniture: THREE.CanvasTexture;
  plasterWall: THREE.CanvasTexture;
  plasterBump: THREE.CanvasTexture;
  sageCabinet: THREE.CanvasTexture;
  terrazzo: THREE.CanvasTexture;
  terracottaFabric: THREE.CanvasTexture;
  linenFabric: THREE.CanvasTexture;
  wovenRug: THREE.CanvasTexture;
  balconyTile: THREE.CanvasTexture;
  dustParticle: THREE.CanvasTexture;
  roommateCards: Record<string, THREE.CanvasTexture>;
  skyline: THREE.Texture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create 2D canvas context');
  return [canvas, ctx];
}

function seededNoise(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function configureRepeat(
  tex: THREE.CanvasTexture,
  repX: number,
  repY: number,
  isColor = true
): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createRoommatePortraitCardTexture(cand: RoommateCandidate, idx: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 680);

  // Warm paper card base
  ctx.fillStyle = '#FBF8F2';
  ctx.fillRect(0, 0, 512, 680);

  // Subtle tactile paper grain
  for (let i = 0; i < 1600; i++) {
    const gx = ((i * 73) % 512);
    const gy = ((i * 139) % 680);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(28, 25, 23, 0.03)' : 'rgba(200, 109, 81, 0.025)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Card hairline inner frame
  ctx.strokeStyle = 'rgba(28, 25, 23, 0.16)';
  ctx.lineWidth = 3;
  drawRoundRect(ctx, 18, 18, 476, 644, 24);
  ctx.stroke();

  // Sunlit editorial portrait backdrop box
  const boxX = 36;
  const boxY = 36;
  const boxW = 440;
  const boxH = 385;
  ctx.save();
  drawRoundRect(ctx, boxX, boxY, boxW, boxH, 20);
  ctx.clip();

  const bgGrad = ctx.createLinearGradient(boxX, boxY, boxX + boxW, boxY + boxH);
  bgGrad.addColorStop(0, '#F4EAD9');
  bgGrad.addColorStop(0.55, '#E9D6BE');
  bgGrad.addColorStop(1, '#DFC3A6');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(boxX, boxY, boxW, boxH);

  // Warm late-afternoon sun arch behind portrait
  const sunGrad = ctx.createRadialGradient(256, 210, 20, 256, 210, 210);
  sunGrad.addColorStop(0, 'rgba(255, 232, 186, 0.92)');
  sunGrad.addColorStop(0.6, 'rgba(232, 178, 126, 0.35)');
  sunGrad.addColorStop(1, 'rgba(232, 178, 126, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(boxX, boxY, boxW, boxH);

  // Architectural window shadow slant
  ctx.fillStyle = 'rgba(28, 25, 23, 0.05)';
  ctx.beginPath();
  ctx.moveTo(boxX, boxY);
  ctx.lineTo(boxX + 140, boxY);
  ctx.lineTo(boxX + 60, boxY + boxH);
  ctx.lineTo(boxX, boxY + boxH);
  ctx.closePath();
  ctx.fill();

  // Stylized warm editorial roommate portrait
  const cx = 256;
  const skinTone = idx === 0 ? '#C98E6B' : idx === 1 ? '#BD7F5B' : '#B57956';
  const skinShadow = idx === 0 ? '#AD7352' : idx === 1 ? '#A16646' : '#965F41';
  const outfitColor = cand.accentColor;

  // Shoulders / garment
  ctx.fillStyle = outfitColor;
  ctx.beginPath();
  ctx.moveTo(cx - 135, 425);
  ctx.bezierCurveTo(cx - 125, 315, cx - 72, 295, cx, 295);
  ctx.bezierCurveTo(cx + 72, 295, cx + 125, 315, cx + 135, 425);
  ctx.closePath();
  ctx.fill();

  // Collar / knit detail
  ctx.fillStyle = '#F7F1E6';
  ctx.beginPath();
  ctx.ellipse(cx, 304, 38, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Neck
  ctx.fillStyle = skinShadow;
  ctx.fillRect(cx - 21, 255, 42, 52);

  // Back hair for Meera (idx === 1)
  if (idx === 1) {
    ctx.fillStyle = '#231D1A';
    ctx.beginPath();
    ctx.ellipse(cx, 200, 74, 92, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head
  ctx.fillStyle = skinTone;
  ctx.beginPath();
  ctx.ellipse(cx, 198, 56, 68, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm facial shading & expression
  ctx.strokeStyle = '#3B2820';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  // Eyes
  ctx.fillStyle = '#241B17';
  ctx.beginPath();
  ctx.arc(cx - 20, 196, 4.2, 0, Math.PI * 2);
  ctx.arc(cx + 20, 196, 4.2, 0, Math.PI * 2);
  ctx.fill();
  // Eyebrows
  ctx.beginPath();
  ctx.moveTo(cx - 31, 182);
  ctx.quadraticCurveTo(cx - 20, 177, cx - 10, 182);
  ctx.moveTo(cx + 10, 182);
  ctx.quadraticCurveTo(cx + 20, 177, cx + 31, 182);
  ctx.stroke();
  // Subtle warm smile
  ctx.beginPath();
  ctx.arc(cx, 218, 15, 0.2, Math.PI - 0.2);
  ctx.stroke();

  // Distinct roommate signature styling
  ctx.fillStyle = '#1E1A17';
  if (idx === 0) {
    // Aarav: wavy textured hair + round architectural glasses
    ctx.beginPath();
    ctx.arc(cx, 168, 58, Math.PI, 0);
    ctx.quadraticCurveTo(cx + 50, 134, cx + 8, 132);
    ctx.quadraticCurveTo(cx - 46, 128, cx - 58, 168);
    ctx.fill();
    ctx.strokeStyle = '#1C1917';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(cx - 20, 196, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 20, 196, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 7, 196);
    ctx.lineTo(cx + 7, 196);
    ctx.stroke();
  } else if (idx === 1) {
    // Meera: sleek side-parted hair + gold hoop accents
    ctx.beginPath();
    ctx.arc(cx, 174, 59, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#C99D5B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx - 56, 224, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 56, 224, 9, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Kabir: clean fade + warm brass/charcoal studio headphones around neck
    ctx.beginPath();
    ctx.arc(cx, 172, 57, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#23201E';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(cx, 286, 48, 0.25, Math.PI - 0.25);
    ctx.stroke();
    ctx.fillStyle = '#C99D5B';
    ctx.fillRect(cx - 52, 294, 18, 28);
    ctx.fillRect(cx + 34, 294, 18, 28);
  }

  ctx.restore();

  // Compatibility Badge top-right inside portrait frame
  drawRoundRect(ctx, 314, 52, 146, 44, 22);
  ctx.fillStyle = '#C86D51';
  ctx.fill();
  ctx.fillStyle = '#FBF8F2';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${cand.matchScore}% Match`, 387, 74);

  // Roommate Name, Age & Area (serif + clean sans)
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#1C1917';
  ctx.font = '400 36px "Instrument Serif", Georgia, serif';
  ctx.fillText(cand.shortLabel, 36, 474);

  ctx.fillStyle = '#5C534A';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${cand.role} · ${cand.schedule}`, 36, 512);

  // Divider hairline
  ctx.strokeStyle = 'rgba(28, 25, 23, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(36, 536);
  ctx.lineTo(476, 536);
  ctx.stroke();

  // 3 Lifestyle Vibe Tags along bottom
  let tagX = 36;
  const tagY = 562;
  ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
  cand.vibeTags.slice(0, 3).forEach((tag) => {
    const textW = ctx.measureText(tag).width;
    const pillW = textW + 26;
    drawRoundRect(ctx, tagX, tagY, pillW, 38, 19);
    ctx.fillStyle = '#F3ECE0';
    ctx.fill();
    ctx.strokeStyle = 'rgba(28, 25, 23, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#1C1917';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, tagX + 13, tagY + 19);
    tagX += pillW + 10;
  });

  // Subtle interactive prompt footer
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#C86D51';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText('TAP PORTRAIT TO INSPECT VIBE ->', 36, 636);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function createApartmentTextures(): ProceduralTextureSet {
  const rand = seededNoise(40219);
  const disposables: THREE.Texture[] = [];

  // 1. Natural Oak Plank Flooring (Color + Roughness + Bump)
  const [oakC, oakCtx] = makeCanvas(512, 512);
  const [oakR, oakRCtx] = makeCanvas(512, 512);
  const [oakB, oakBCtx] = makeCanvas(512, 512);

  const plankRows = 8;
  const plankH = 512 / plankRows;
  for (let row = 0; row < plankRows; row++) {
    const offset = (row % 3) * 145 + rand() * 40;
    const cols = 3;
    const plankW = 512 / 2;
    for (let c = -1; c < cols; c++) {
      const x = c * plankW + (offset % plankW);
      const y = row * plankH;
      const toneShift = (rand() - 0.5) * 18;
      const r = Math.round(186 + toneShift);
      const g = Math.round(138 + toneShift * 0.78);
      const b = Math.round(92 + toneShift * 0.55);

      oakCtx.fillStyle = `rgb(${r},${g},${b})`;
      oakCtx.fillRect(x, y, plankW, plankH);

      const roughBase = Math.round(122 + (rand() - 0.5) * 32);
      oakRCtx.fillStyle = `rgb(${roughBase},${roughBase},${roughBase})`;
      oakRCtx.fillRect(x, y, plankW, plankH);

      oakBCtx.fillStyle = 'rgb(142,142,142)';
      oakBCtx.fillRect(x, y, plankW, plankH);

      // Subtle wood grain fibers
      for (let gLine = 0; gLine < 26; gLine++) {
        const gy = y + rand() * plankH;
        const alpha = 0.04 + rand() * 0.07;
        oakCtx.strokeStyle = rand() > 0.5 ? `rgba(98, 62, 34, ${alpha})` : `rgba(222, 182, 134, ${alpha})`;
        oakCtx.lineWidth = 0.8 + rand() * 1.4;
        oakCtx.beginPath();
        oakCtx.moveTo(x, gy);
        oakCtx.bezierCurveTo(
          x + plankW * 0.33,
          gy + (rand() - 0.5) * 5,
          x + plankW * 0.66,
          gy + (rand() - 0.5) * 5,
          x + plankW,
          gy
        );
        oakCtx.stroke();

        oakBCtx.strokeStyle = `rgba(110,110,110,${alpha * 1.2})`;
        oakBCtx.lineWidth = 1;
        oakBCtx.beginPath();
        oakBCtx.moveTo(x, gy);
        oakBCtx.lineTo(x + plankW, gy);
        oakBCtx.stroke();
      }

      // Plank seams
      oakCtx.strokeStyle = 'rgba(72, 46, 25, 0.55)';
      oakCtx.lineWidth = 2;
      oakCtx.strokeRect(x + 0.5, y + 0.5, plankW - 1, plankH - 1);

      oakBCtx.strokeStyle = 'rgb(45,45,45)';
      oakBCtx.lineWidth = 2;
      oakBCtx.strokeRect(x + 0.5, y + 0.5, plankW - 1, plankH - 1);
    }
  }

  const oakFloorColor = configureRepeat(new THREE.CanvasTexture(oakC), 5.5, 8.5, true);
  const oakFloorRoughness = configureRepeat(new THREE.CanvasTexture(oakR), 5.5, 8.5, false);
  const oakFloorBump = configureRepeat(new THREE.CanvasTexture(oakB), 5.5, 8.5, false);
  disposables.push(oakFloorColor, oakFloorRoughness, oakFloorBump);

  // 2. Furniture Oak
  const [oakFurnC, oakFurnCtx] = makeCanvas(256, 256);
  oakFurnCtx.fillStyle = '#B48352';
  oakFurnCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    const y = rand() * 256;
    oakFurnCtx.strokeStyle = rand() > 0.45 ? 'rgba(92,56,28,0.12)' : 'rgba(225,188,142,0.11)';
    oakFurnCtx.lineWidth = 1 + rand() * 1.5;
    oakFurnCtx.beginPath();
    oakFurnCtx.moveTo(0, y);
    oakFurnCtx.bezierCurveTo(85, y + (rand() - 0.5) * 8, 170, y + (rand() - 0.5) * 8, 256, y);
    oakFurnCtx.stroke();
  }
  const oakFurniture = configureRepeat(new THREE.CanvasTexture(oakFurnC), 1, 1, true);
  disposables.push(oakFurniture);

  // 3. Warm Off-White Limewash Plaster Walls
  const [plasterC, plasterCtx] = makeCanvas(512, 512);
  const [plasterBC, plasterBCtx] = makeCanvas(512, 512);
  plasterCtx.fillStyle = '#F2ECE1';
  plasterCtx.fillRect(0, 0, 512, 512);
  plasterBCtx.fillStyle = 'rgb(128,128,128)';
  plasterBCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 320; i++) {
    const cx = rand() * 512;
    const cy = rand() * 512;
    const rad = 18 + rand() * 48;
    const grad = plasterCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    const warm = rand() > 0.5;
    grad.addColorStop(0, warm ? 'rgba(232, 222, 206, 0.14)' : 'rgba(250, 246, 239, 0.14)');
    grad.addColorStop(1, 'rgba(242, 236, 225, 0)');
    plasterCtx.fillStyle = grad;
    plasterCtx.beginPath();
    plasterCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    plasterCtx.fill();

    const bGrad = plasterBCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    const tone = warm ? 116 : 140;
    bGrad.addColorStop(0, `rgba(${tone},${tone},${tone},0.22)`);
    bGrad.addColorStop(1, 'rgba(128,128,128,0)');
    plasterBCtx.fillStyle = bGrad;
    plasterBCtx.beginPath();
    plasterBCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    plasterBCtx.fill();
  }
  const plasterWall = configureRepeat(new THREE.CanvasTexture(plasterC), 3, 2, true);
  const plasterBump = configureRepeat(new THREE.CanvasTexture(plasterBC), 3, 2, false);
  disposables.push(plasterWall, plasterBump);

  // 4. Matte Sage Kitchen Cabinetry
  const [sageC, sageCtx] = makeCanvas(256, 256);
  sageCtx.fillStyle = '#6E7F68';
  sageCtx.fillRect(0, 0, 256, 256);
  sageCtx.strokeStyle = 'rgba(42, 54, 40, 0.25)';
  sageCtx.lineWidth = 4;
  sageCtx.strokeRect(10, 10, 236, 236);
  sageCtx.strokeStyle = 'rgba(240, 245, 235, 0.12)';
  sageCtx.lineWidth = 2;
  sageCtx.strokeRect(14, 14, 228, 228);
  const sageCabinet = configureRepeat(new THREE.CanvasTexture(sageC), 2, 1, true);
  disposables.push(sageCabinet);

  // 5. Warm Terrazzo / Travertine Countertop
  const [terC, terCtx] = makeCanvas(512, 512);
  terCtx.fillStyle = '#EDE6DA';
  terCtx.fillRect(0, 0, 512, 512);
  const chipPalette = ['#C8B9A6', '#9F8A76', '#C45D3E', '#727D6D', '#D9CEBF', '#4B453F'];
  for (let i = 0; i < 650; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 1.5 + rand() * 5.5;
    terCtx.fillStyle = chipPalette[Math.floor(rand() * chipPalette.length)];
    terCtx.globalAlpha = 0.35 + rand() * 0.45;
    terCtx.beginPath();
    terCtx.moveTo(x, y);
    for (let v = 1; v <= 5; v++) {
      const a = (v / 5) * Math.PI * 2;
      terCtx.lineTo(x + Math.cos(a) * r * (0.6 + rand() * 0.5), y + Math.sin(a) * r * (0.6 + rand() * 0.5));
    }
    terCtx.closePath();
    terCtx.fill();
  }
  terCtx.globalAlpha = 1;
  const terrazzo = configureRepeat(new THREE.CanvasTexture(terC), 2.5, 1.5, true);
  disposables.push(terrazzo);

  // 6. Terracotta & Warm Linen Weave Fabrics
  const makeFabric = (baseHex: string, threadA: string, threadB: string) => {
    const [fc, fctx] = makeCanvas(256, 256);
    fctx.fillStyle = baseHex;
    fctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 256; i += 4) {
      fctx.fillStyle = threadA;
      fctx.fillRect(i, 0, 1.5, 256);
      fctx.fillStyle = threadB;
      fctx.fillRect(0, i, 256, 1.5);
    }
    return configureRepeat(new THREE.CanvasTexture(fc), 4, 4, true);
  };
  const terracottaFabric = makeFabric('#C45D3E', 'rgba(130,45,24,0.16)', 'rgba(232,140,104,0.14)');
  const linenFabric = makeFabric('#E7DFD2', 'rgba(182,168,148,0.15)', 'rgba(255,252,245,0.22)');
  disposables.push(terracottaFabric, linenFabric);

  // 7. Artisanal Hand-Tufted Geometric Woven Rug
  const [rugC, rugCtx] = makeCanvas(768, 512);
  rugCtx.fillStyle = '#E8DFCF';
  rugCtx.fillRect(0, 0, 768, 512);
  // Subtle yarn tufts
  for (let y = 0; y < 512; y += 3) {
    for (let x = 0; x < 768; x += 6) {
      if (rand() > 0.4) {
        rugCtx.fillStyle = rand() > 0.5 ? 'rgba(210,198,178,0.35)' : 'rgba(252,248,240,0.35)';
        rugCtx.fillRect(x, y, 4, 2);
      }
    }
  }
  // Bauhaus terracotta + charcoal organic arches & borders
  rugCtx.strokeStyle = '#2B2622';
  rugCtx.lineWidth = 6;
  rugCtx.strokeRect(36, 36, 696, 440);

  rugCtx.fillStyle = '#C45D3E';
  rugCtx.beginPath();
  rugCtx.arc(240, 270, 128, Math.PI, 0);
  rugCtx.lineTo(368, 390);
  rugCtx.lineTo(112, 390);
  rugCtx.closePath();
  rugCtx.fill();

  rugCtx.fillStyle = '#D7C4A8';
  rugCtx.beginPath();
  rugCtx.arc(510, 210, 110, 0, Math.PI * 2);
  rugCtx.fill();

  rugCtx.strokeStyle = '#2A2521';
  rugCtx.lineWidth = 8;
  rugCtx.beginPath();
  rugCtx.moveTo(410, 110);
  rugCtx.lineTo(410, 405);
  rugCtx.stroke();

  // Woven edge fringe bands
  for (let y = 14; y < 498; y += 8) {
    rugCtx.fillStyle = '#DED3C0';
    rugCtx.fillRect(4, y, 22, 4);
    rugCtx.fillRect(742, y, 22, 4);
  }
  const wovenRug = new THREE.CanvasTexture(rugC);
  wovenRug.colorSpace = THREE.SRGBColorSpace;
  wovenRug.anisotropy = 8;
  disposables.push(wovenRug);

  // 8. Warm Balcony Terracotta Tiles
  const [tileC, tileCtx] = makeCanvas(512, 512);
  tileCtx.fillStyle = '#BA7352';
  tileCtx.fillRect(0, 0, 512, 512);
  const tileSize = 128;
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const shift = (rand() - 0.5) * 18;
      tileCtx.fillStyle = `rgb(${Math.round(184 + shift)}, ${Math.round(115 + shift * 0.7)}, ${Math.round(82 + shift * 0.5)})`;
      tileCtx.fillRect(tx * tileSize + 3, ty * tileSize + 3, tileSize - 6, tileSize - 6);
    }
  }
  const balconyTile = configureRepeat(new THREE.CanvasTexture(tileC), 4, 3, true);
  disposables.push(balconyTile);

  // 9. Soft Dust Mote Glow Sprite
  const [dustC, dustCtx] = makeCanvas(64, 64);
  const dGrad = dustCtx.createRadialGradient(32, 32, 1, 32, 32, 30);
  dGrad.addColorStop(0, 'rgba(255, 240, 200, 1)');
  dGrad.addColorStop(0.35, 'rgba(255, 220, 155, 0.55)');
  dGrad.addColorStop(1, 'rgba(255, 210, 130, 0)');
  dustCtx.fillStyle = dGrad;
  dustCtx.fillRect(0, 0, 64, 64);
  const dustParticle = new THREE.CanvasTexture(dustC);
  disposables.push(dustParticle);

  // 10. Roommate Portrait Cards + Photorealistic Golden-Hour Skyline
  const loader = new THREE.TextureLoader();

  const roommateCards: Record<string, THREE.CanvasTexture> = {};
  INITIAL_CANDIDATES.forEach((cand, idx) => {
    const cardTex = createRoommatePortraitCardTexture(cand, idx);
    roommateCards[cand.id] = cardTex;
    disposables.push(cardTex);
  });

  const skyline = loader.load('/assets/skyline-golden-hour.jpg', (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
  });
  skyline.colorSpace = THREE.SRGBColorSpace;
  disposables.push(skyline);

  return {
    oakFloorColor,
    oakFloorRoughness,
    oakFloorBump,
    oakFurniture,
    plasterWall,
    plasterBump,
    sageCabinet,
    terrazzo,
    terracottaFabric,
    linenFabric,
    wovenRug,
    balconyTile,
    dustParticle,
    roommateCards,
    skyline,
    dispose: () => {
      disposables.forEach((t) => t.dispose());
    },
  };
}

import * as THREE from 'three';
import { CharacterId } from '../types/game';

export interface CharacterTextureSet {
  skinMap: THREE.CanvasTexture;
  skinBump: THREE.CanvasTexture;
  faceMap: THREE.CanvasTexture;
  blouseMap: THREE.CanvasTexture;
  skirtMap: THREE.CanvasTexture;
  clothBump: THREE.CanvasTexture;
  leatherMap: THREE.CanvasTexture;
  hairMap: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  scarfMap: THREE.CanvasTexture;
  beadBandMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

export function createCharacterTextures(
  characterId: CharacterId,
  maxAnisotropy: number
): CharacterTextureSet {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Realistic Skin Texture (organic pores, warm subsurface variation, subtle forest grime)
  const [skinC, sCtx] = makeCanvas(512, 512);
  sCtx.fillStyle = characterId === 'iara' ? '#a6714d' : '#945f3d';
  sCtx.fillRect(0, 0, 512, 512);

  const [skinBumpC, sbCtx] = makeCanvas(256, 256);
  sbCtx.fillStyle = '#808080';
  sbCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 3.5;
    sCtx.fillStyle =
      Math.random() > 0.5
        ? 'rgba(122, 74, 46, 0.14)'
        : 'rgba(184, 130, 92, 0.1)';
    sCtx.beginPath();
    sCtx.arc(x, y, r, 0, Math.PI * 2);
    sCtx.fill();
  }

  for (let i = 0; i < 1800; i++) {
    const v = 118 + Math.floor(Math.random() * 20);
    sbCtx.fillStyle = `rgb(${v},${v},${v})`;
    sbCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  const skinMap = new THREE.CanvasTexture(skinC);
  skinMap.colorSpace = THREE.SRGBColorSpace;
  skinMap.anisotropy = aniso;

  const skinBump = new THREE.CanvasTexture(skinBumpC);
  skinBump.anisotropy = aniso;

  // 2. Detailed Face Albedo Texture aligned to Three.js SphereGeometry (+Z front is u = 0.25 => x = 128!)
  const [faceC, fCtx] = makeCanvas(512, 512);
  fCtx.fillStyle = characterId === 'iara' ? '#a8734f' : '#96613f';
  fCtx.fillRect(0, 0, 512, 512);

  // Subtle pore & warm skin mottling
  for (let i = 0; i < 1600; i++) {
    fCtx.fillStyle =
      Math.random() > 0.5
        ? 'rgba(126, 76, 48, 0.1)'
        : 'rgba(188, 138, 100, 0.08)';
    fCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  const faceCenterX = 128; // u = 0.25 (+Z forward in SphereGeometry)

  // Soft cheekbone warmth & eye socket depth
  const cheekL = fCtx.createRadialGradient(faceCenterX - 28, 285, 4, faceCenterX - 28, 285, 34);
  cheekL.addColorStop(0, 'rgba(124, 66, 42, 0.22)');
  cheekL.addColorStop(1, 'rgba(124, 66, 42, 0)');
  fCtx.fillStyle = cheekL;
  fCtx.fillRect(faceCenterX - 70, 240, 80, 90);

  const cheekR = fCtx.createRadialGradient(faceCenterX + 28, 285, 4, faceCenterX + 28, 285, 34);
  cheekR.addColorStop(0, 'rgba(124, 66, 42, 0.22)');
  cheekR.addColorStop(1, 'rgba(124, 66, 42, 0)');
  fCtx.fillStyle = cheekR;
  fCtx.fillRect(faceCenterX - 10, 240, 80, 90);

  // Soft natural nose bridge shading (no hard rectangular seam)
  const noseShade = fCtx.createRadialGradient(faceCenterX, 260, 2, faceCenterX, 260, 26);
  noseShade.addColorStop(0, 'rgba(84, 48, 28, 0.14)');
  noseShade.addColorStop(1, 'rgba(84, 48, 28, 0)');
  fCtx.fillStyle = noseShade;
  fCtx.fillRect(faceCenterX - 30, 230, 60, 60);

  if (characterId === 'taina') {
    // Authentic dark geometric jenipapo facial markings from Tainá's portrait (aligned at x = 128!)
    fCtx.strokeStyle = 'rgba(18, 20, 24, 0.88)';
    fCtx.lineWidth = 2.6;

    // Cheek zigzag bands (left & right cheeks)
    [faceCenterX - 46, faceCenterX + 16].forEach((sx) => {
      fCtx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const px = sx + i * 7.5;
        const py = 278 + (i % 2 === 0 ? -4.5 : 4.5);
        if (i === 0) fCtx.moveTo(px, py);
        else fCtx.lineTo(px, py);
      }
      fCtx.stroke();
      // Parallel upper/lower thin framing lines on cheeks
      fCtx.lineWidth = 1.4;
      fCtx.beginPath();
      fCtx.moveTo(sx, 270);
      fCtx.lineTo(sx + 30, 270);
      fCtx.moveTo(sx, 286);
      fCtx.lineTo(sx + 30, 286);
      fCtx.stroke();
      fCtx.lineWidth = 2.6;
    });

    // Forehead vertical dashes between eyebrows
    for (let dx = -10; dx <= 10; dx += 6.5) {
      fCtx.beginPath();
      fCtx.moveTo(faceCenterX + dx, 198);
      fCtx.lineTo(faceCenterX + dx, 214);
      fCtx.stroke();
    }

    // Vertical chin bars
    for (let dx = -12; dx <= 12; dx += 6) {
      fCtx.beginPath();
      fCtx.moveTo(faceCenterX + dx, 352);
      fCtx.lineTo(faceCenterX + dx, 376);
      fCtx.stroke();
    }
  }

  const faceMap = new THREE.CanvasTexture(faceC);
  faceMap.colorSpace = THREE.SRGBColorSpace;
  faceMap.anisotropy = aniso;

  // 3. Woven Garment Textures
  const [blouseC, blCtx] = makeCanvas(512, 512);
  blCtx.fillStyle = characterId === 'iara' ? '#1f3342' : '#241e19';
  blCtx.fillRect(0, 0, 512, 512);

  const [clothBumpC, cbCtx] = makeCanvas(256, 256);
  cbCtx.fillStyle = '#808080';
  cbCtx.fillRect(0, 0, 256, 256);

  blCtx.strokeStyle =
    characterId === 'iara'
      ? 'rgba(54, 80, 98, 0.34)'
      : 'rgba(58, 45, 34, 0.32)';
  blCtx.lineWidth = 1;
  for (let i = 0; i < 512; i += 4) {
    blCtx.beginPath();
    blCtx.moveTo(i, 0);
    blCtx.lineTo(i, 512);
    blCtx.stroke();
    blCtx.beginPath();
    blCtx.moveTo(0, i);
    blCtx.lineTo(512, i);
    blCtx.stroke();
  }
  for (let i = 0; i < 256; i += 3) {
    cbCtx.fillStyle = i % 2 === 0 ? '#969696' : '#6c6c6c';
    cbCtx.fillRect(i, 0, 1, 256);
    cbCtx.fillRect(0, i, 256, 1);
  }

  if (characterId === 'taina') {
    // Portrait-inspired dark jenipapo geometric woven pattern across tunic
    blCtx.strokeStyle = 'rgba(130, 102, 72, 0.55)';
    blCtx.lineWidth = 3;
    for (let y = 40; y <= 460; y += 64) {
      blCtx.beginPath();
      for (let x = 0; x <= 512; x += 28) {
        const py = y + ((x / 28) % 2 === 0 ? -10 : 10);
        if (x === 0) blCtx.moveTo(x, py);
        else blCtx.lineTo(x, py);
      }
      blCtx.stroke();
    }
    // Dark diamond motifs
    blCtx.strokeStyle = 'rgba(14, 12, 10, 0.65)';
    blCtx.lineWidth = 4;
    for (let y = 72; y <= 440; y += 92) {
      for (let x = 24; x < 512; x += 64) {
        blCtx.beginPath();
        blCtx.moveTo(x, y - 16);
        blCtx.lineTo(x + 16, y);
        blCtx.lineTo(x, y + 16);
        blCtx.lineTo(x - 16, y);
        blCtx.closePath();
        blCtx.stroke();
      }
    }
  } else {
    // Mud & rain patina on lower torso of Iara's rugged slate-indigo linen blouse
    const mudGrad = blCtx.createLinearGradient(0, 310, 0, 512);
    mudGrad.addColorStop(0, 'rgba(66, 44, 28, 0)');
    mudGrad.addColorStop(1, 'rgba(66, 44, 28, 0.62)');
    blCtx.fillStyle = mudGrad;
    blCtx.fillRect(0, 310, 512, 202);
  }

  const blouseMap = new THREE.CanvasTexture(blouseC);
  blouseMap.colorSpace = THREE.SRGBColorSpace;
  blouseMap.wrapS = blouseMap.wrapT = THREE.RepeatWrapping;
  blouseMap.anisotropy = aniso;

  const clothBump = new THREE.CanvasTexture(clothBumpC);
  clothBump.wrapS = clothBump.wrapT = THREE.RepeatWrapping;
  clothBump.repeat.set(3, 3);

  // 4. Lower Garment / Skirt
  const [skirtC, skCtx] = makeCanvas(512, 512);
  skCtx.fillStyle = characterId === 'iara' ? '#161614' : '#261e17';
  skCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 512; i += 8) {
    skCtx.fillStyle = 'rgba(0,0,0,0.16)';
    skCtx.fillRect(i, 0, 3, 512);
  }
  if (characterId === 'taina') {
    skCtx.strokeStyle = 'rgba(138, 108, 76, 0.48)';
    skCtx.lineWidth = 4;
    for (let y = 120; y <= 400; y += 90) {
      skCtx.beginPath();
      for (let x = 0; x <= 512; x += 32) {
        const py = y + ((x / 32) % 2 === 0 ? -12 : 12);
        if (x === 0) skCtx.moveTo(x, py);
        else skCtx.lineTo(x, py);
      }
      skCtx.stroke();
    }
  }
  const hemMud = skCtx.createLinearGradient(0, 320, 0, 512);
  hemMud.addColorStop(0, 'rgba(48, 34, 22, 0)');
  hemMud.addColorStop(1, 'rgba(48, 34, 22, 0.72)');
  skCtx.fillStyle = hemMud;
  skCtx.fillRect(0, 320, 512, 192);

  const skirtMap = new THREE.CanvasTexture(skirtC);
  skirtMap.colorSpace = THREE.SRGBColorSpace;
  skirtMap.anisotropy = aniso;

  // 5. Worn Stitched Leather Texture
  const [leatherC, lCtx] = makeCanvas(256, 256);
  lCtx.fillStyle = '#3d2514';
  lCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    lCtx.fillStyle =
      Math.random() > 0.5 ? 'rgba(84, 52, 28, 0.25)' : 'rgba(22, 12, 6, 0.25)';
    lCtx.fillRect(Math.random() * 256, Math.random() * 256, 4, 2);
  }
  const leatherMap = new THREE.CanvasTexture(leatherC);
  leatherMap.colorSpace = THREE.SRGBColorSpace;
  leatherMap.anisotropy = aniso;

  // 6. Textured Dark Braided Hair
  const [hairC, hCtx] = makeCanvas(256, 256);
  hCtx.fillStyle = '#120f0e';
  hCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 3) {
    hCtx.fillStyle = i % 6 === 0 ? '#241c18' : '#0b0908';
    hCtx.fillRect(i, 0, 2, 256);
  }
  const hairMap = new THREE.CanvasTexture(hairC);
  hairMap.colorSpace = THREE.SRGBColorSpace;

  // 7. Carved Hardwood Bow / Staff Texture
  const [woodC, wCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#5a381d';
  wCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 120; i++) {
    wCtx.fillStyle = 'rgba(34, 18, 8, 0.32)';
    wCtx.fillRect(Math.random() * 256, 0, 2 + Math.random() * 3, 256);
  }
  const woodMap = new THREE.CanvasTexture(woodC);
  woodMap.colorSpace = THREE.SRGBColorSpace;

  // 8. Iara's Striped Patterned Earthy Scarf / Tainá's Jute Strap Texture
  const [scarfC, scCtx] = makeCanvas(256, 256);
  scCtx.fillStyle = characterId === 'iara' ? '#7b5f48' : '#806444';
  scCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    scCtx.fillStyle = y % 32 === 0 ? '#3e2d22' : '#9c8369';
    scCtx.fillRect(0, y, 256, 6);
  }
  const scarfMap = new THREE.CanvasTexture(scarfC);
  scarfMap.colorSpace = THREE.SRGBColorSpace;

  // 9. Tainá's Colorful Beaded Armband & Bracelet Pattern
  const [beadC, bCtx] = makeCanvas(256, 128);
  bCtx.fillStyle = '#181410';
  bCtx.fillRect(0, 0, 256, 128);
  const beadColors = ['#c93b2b', '#e0a938', '#3388a8', '#e6dfd1'];
  for (let x = 0; x < 256; x += 12) {
    for (let y = 0; y < 128; y += 16) {
      bCtx.fillStyle = beadColors[((x / 12 + y / 16) | 0) % beadColors.length];
      bCtx.beginPath();
      bCtx.arc(x + 6, y + 8, 4.5, 0, Math.PI * 2);
      bCtx.fill();
    }
  }
  const beadBandMap = new THREE.CanvasTexture(beadC);
  beadBandMap.colorSpace = THREE.SRGBColorSpace;

  return {
    skinMap,
    skinBump,
    faceMap,
    blouseMap,
    skirtMap,
    clothBump,
    leatherMap,
    hairMap,
    woodMap,
    scarfMap,
    beadBandMap,
    dispose: () => {
      skinMap.dispose();
      skinBump.dispose();
      faceMap.dispose();
      blouseMap.dispose();
      skirtMap.dispose();
      clothBump.dispose();
      leatherMap.dispose();
      hairMap.dispose();
      woodMap.dispose();
      scarfMap.dispose();
      beadBandMap.dispose();
    },
  };
}

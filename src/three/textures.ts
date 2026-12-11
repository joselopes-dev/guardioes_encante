import * as THREE from 'three';

export interface ProceduralTextureSet {
  groundMap: THREE.CanvasTexture;
  groundBump: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  foliageMap: THREE.CanvasTexture;
  thatchMap: THREE.CanvasTexture;
  waterMap: THREE.CanvasTexture;
  mistSprite: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  fireflySprite: THREE.CanvasTexture;
  dispose: () => void;
}

function createCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const anisotropy = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Wet Amazon earth, moss & fallen leaf-litter texture
  const [groundCanvas, gCtx] = createCanvas(512);
  gCtx.fillStyle = '#241d15';
  gCtx.fillRect(0, 0, 512, 512);

  const [groundBumpCanvas, gbCtx] = createCanvas(512);
  gbCtx.fillStyle = '#707070';
  gbCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4800; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 5;
    const moss = Math.random() > 0.62;
    gCtx.fillStyle = moss
      ? `rgba(${32 + Math.floor(Math.random() * 24)}, ${52 + Math.floor(Math.random() * 32)}, ${24 + Math.floor(Math.random() * 14)}, 0.42)`
      : `rgba(${42 + Math.floor(Math.random() * 28)}, ${30 + Math.floor(Math.random() * 18)}, ${20 + Math.floor(Math.random() * 12)}, 0.5)`;
    gCtx.beginPath();
    gCtx.arc(x, y, r, 0, Math.PI * 2);
    gCtx.fill();

    const bumpVal = 85 + Math.floor(Math.random() * 110);
    gbCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
    gbCtx.fillRect(x, y, r, r);
  }

  // Fallen leaf flecks
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    gCtx.save();
    gCtx.translate(x, y);
    gCtx.rotate(Math.random() * Math.PI);
    gCtx.fillStyle = Math.random() > 0.5 ? '#3b2c19' : '#2a3a1e';
    gCtx.fillRect(-4, -1.5, 8, 3);
    gCtx.restore();
  }

  const groundMap = new THREE.CanvasTexture(groundCanvas);
  groundMap.colorSpace = THREE.SRGBColorSpace;
  groundMap.wrapS = groundMap.wrapT = THREE.RepeatWrapping;
  groundMap.repeat.set(16, 16);
  groundMap.anisotropy = anisotropy;

  const groundBump = new THREE.CanvasTexture(groundBumpCanvas);
  groundBump.wrapS = groundBump.wrapT = THREE.RepeatWrapping;
  groundBump.repeat.set(16, 16);
  groundBump.anisotropy = anisotropy;

  // 2. Tree bark texture (deep vertical furrows + moss patches)
  const [barkCanvas, bCtx] = createCanvas(256);
  bCtx.fillStyle = '#33281e';
  bCtx.fillRect(0, 0, 256, 256);

  const [barkBumpCanvas, bbCtx] = createCanvas(256);
  bbCtx.fillStyle = '#808080';
  bbCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 256;
    const w = 1 + Math.random() * 4;
    const shade = 26 + Math.floor(Math.random() * 34);
    bCtx.fillStyle = `rgb(${shade + 12}, ${shade + 4}, ${shade - 4})`;
    bCtx.fillRect(x, 0, w, 256);

    const bShade = 40 + Math.floor(Math.random() * 170);
    bbCtx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
    bbCtx.fillRect(x, 0, w, 256);
  }
  // Lichen & moss streaks
  for (let i = 0; i < 80; i++) {
    bCtx.fillStyle = 'rgba(46, 74, 38, 0.38)';
    bCtx.beginPath();
    bCtx.ellipse(
      Math.random() * 256,
      Math.random() * 256,
      5 + Math.random() * 14,
      10 + Math.random() * 28,
      0,
      0,
      Math.PI * 2
    );
    bCtx.fill();
  }

  const barkMap = new THREE.CanvasTexture(barkCanvas);
  barkMap.colorSpace = THREE.SRGBColorSpace;
  barkMap.wrapS = barkMap.wrapT = THREE.RepeatWrapping;
  barkMap.repeat.set(2, 4);
  barkMap.anisotropy = anisotropy;

  const barkBump = new THREE.CanvasTexture(barkBumpCanvas);
  barkBump.wrapS = barkBump.wrapT = THREE.RepeatWrapping;
  barkBump.repeat.set(2, 4);
  barkBump.anisotropy = anisotropy;

  // 3. Dense rainforest foliage texture
  const [folCanvas, fCtx] = createCanvas(256);
  fCtx.fillStyle = '#1d3622';
  fCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const g = 45 + Math.floor(Math.random() * 55);
    const r = Math.floor(g * 0.45);
    const b = Math.floor(g * 0.4);
    fCtx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.72)`;
    fCtx.beginPath();
    fCtx.ellipse(
      Math.random() * 256,
      Math.random() * 256,
      4 + Math.random() * 10,
      2 + Math.random() * 5,
      Math.random() * Math.PI,
      0,
      Math.PI * 2
    );
    fCtx.fill();
  }
  const foliageMap = new THREE.CanvasTexture(folCanvas);
  foliageMap.colorSpace = THREE.SRGBColorSpace;
  foliageMap.wrapS = foliageMap.wrapT = THREE.RepeatWrapping;
  foliageMap.anisotropy = anisotropy;

  // 4. Palm-thatch roof texture
  const [thatchCanvas, tCtx] = createCanvas(256);
  tCtx.fillStyle = '#4c3a22';
  tCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 600; i++) {
    const y = Math.random() * 256;
    const x = Math.random() * 256;
    const tone = 55 + Math.floor(Math.random() * 48);
    tCtx.strokeStyle = `rgb(${tone + 20}, ${tone}, ${Math.floor(tone * 0.55)})`;
    tCtx.lineWidth = 1.5;
    tCtx.beginPath();
    tCtx.moveTo(x, y);
    tCtx.lineTo(x + (Math.random() - 0.5) * 14, y + 18 + Math.random() * 20);
    tCtx.stroke();
  }
  const thatchMap = new THREE.CanvasTexture(thatchCanvas);
  thatchMap.colorSpace = THREE.SRGBColorSpace;
  thatchMap.wrapS = thatchMap.wrapT = THREE.RepeatWrapping;
  thatchMap.repeat.set(3, 3);
  thatchMap.anisotropy = anisotropy;

  // 5. Turbid Amazon creek water texture
  const [waterCanvas, wCtx] = createCanvas(256);
  wCtx.fillStyle = '#1e2c22';
  wCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 320; i++) {
    wCtx.fillStyle = 'rgba(56, 78, 58, 0.25)';
    wCtx.beginPath();
    wCtx.ellipse(
      Math.random() * 256,
      Math.random() * 256,
      12 + Math.random() * 28,
      2 + Math.random() * 5,
      0.15,
      0,
      Math.PI * 2
    );
    wCtx.fill();
  }
  const waterMap = new THREE.CanvasTexture(waterCanvas);
  waterMap.colorSpace = THREE.SRGBColorSpace;
  waterMap.wrapS = waterMap.wrapT = THREE.RepeatWrapping;
  waterMap.repeat.set(4, 12);

  // 6. Soft radial mist sprite
  const [mistCanvas, mCtx] = createCanvas(128);
  const mGrad = mCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  mGrad.addColorStop(0, 'rgba(182, 204, 188, 0.36)');
  mGrad.addColorStop(0.5, 'rgba(146, 174, 154, 0.14)');
  mGrad.addColorStop(1, 'rgba(146, 174, 154, 0)');
  mCtx.fillStyle = mGrad;
  mCtx.fillRect(0, 0, 128, 128);
  const mistSprite = new THREE.CanvasTexture(mistCanvas);
  mistSprite.colorSpace = THREE.SRGBColorSpace;

  // 7. Contact shadow radial blob
  const [shadowCanvas, sCtx] = createCanvas(128);
  const sGrad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  sGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  sGrad.addColorStop(0.6, 'rgba(0, 0, 0, 0.28)');
  sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  // 8. Soft circular point-sprite glow for fireflies and rain (zero square WebGL quads)
  const [ffCanvas, ffCtx] = createCanvas(64);
  const ffGrad = ffCtx.createRadialGradient(32, 32, 1, 32, 32, 30);
  ffGrad.addColorStop(0, 'rgba(255, 255, 240, 1)');
  ffGrad.addColorStop(0.35, 'rgba(245, 238, 175, 0.55)');
  ffGrad.addColorStop(1, 'rgba(245, 238, 175, 0)');
  ffCtx.fillStyle = ffGrad;
  ffCtx.fillRect(0, 0, 64, 64);
  const fireflySprite = new THREE.CanvasTexture(ffCanvas);
  fireflySprite.colorSpace = THREE.SRGBColorSpace;

  return {
    groundMap,
    groundBump,
    barkMap,
    barkBump,
    foliageMap,
    thatchMap,
    waterMap,
    mistSprite,
    contactShadow,
    fireflySprite,
    dispose: () => {
      groundMap.dispose();
      groundBump.dispose();
      barkMap.dispose();
      barkBump.dispose();
      foliageMap.dispose();
      thatchMap.dispose();
      waterMap.dispose();
      mistSprite.dispose();
      contactShadow.dispose();
      fireflySprite.dispose();
    },
  };
}

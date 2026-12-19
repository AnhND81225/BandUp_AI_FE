import * as THREE from "three";

export type MascotEmotion =
  "neutral" | "happy" | "thinking" | "surprised" | "focused" | "celebrate" | "sad";

export interface MascotRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  leftForearmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  rightForearmPivot: THREE.Group;
  eyeTrackGroup: THREE.Group;
  leftEyePill: THREE.Mesh;
  rightEyePill: THREE.Mesh;
  leftEyeHappy: THREE.Mesh;
  rightEyeHappy: THREE.Mesh;
  leftEyeRing: THREE.Mesh;
  rightEyeRing: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouthSmile: THREE.Mesh;
  mouthOpen: THREE.Mesh;
  mouthThink: THREE.Mesh;
  mouthFrown: THREE.Mesh;
  leftCheek: THREE.Mesh;
  rightCheek: THREE.Mesh;
  leftEyeGlow: THREE.Sprite;
  rightEyeGlow: THREE.Sprite;
  sparkleGroup: THREE.Group;
  sparkles: THREE.Mesh[];
  eyeMaterial: THREE.MeshStandardMaterial;
  cheekMaterial: THREE.MeshBasicMaterial;
  sparkleMaterial: THREE.MeshStandardMaterial;
  eyeHaloMaterial: THREE.SpriteMaterial;
  shadowMesh: THREE.Mesh;
  shadowMaterial: THREE.MeshBasicMaterial;
  dispose: () => void;
}

function createCeramicTorsoTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, "#f8fafc");
    grad.addColorStop(0.55, "#f2f5f9");
    grad.addColorStop(1, "#e8edf4");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 1800; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const a = 0.015 + Math.random() * 0.02;
      ctx.fillStyle = i % 2 === 0 ? `rgba(11,29,58,${a})` : `rgba(255,255,255,${a})`;
      ctx.fillRect(x, y, 1.5, 1.5);
    }

    ctx.strokeStyle = "rgba(11, 29, 58, 0.14)";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.moveTo(size * 0.41, size * 0.12);
    ctx.bezierCurveTo(
      size * 0.37,
      size * 0.34,
      size * 0.355,
      size * 0.62,
      size * 0.38,
      size * 0.85,
    );
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(size * 0.59, size * 0.12);
    ctx.bezierCurveTo(
      size * 0.63,
      size * 0.34,
      size * 0.645,
      size * 0.62,
      size * 0.62,
      size * 0.85,
    );
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(size * 0.415, size * 0.12);
    ctx.bezierCurveTo(
      size * 0.375,
      size * 0.34,
      size * 0.36,
      size * 0.62,
      size * 0.385,
      size * 0.85,
    );
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(size * 0.585, size * 0.12);
    ctx.bezierCurveTo(
      size * 0.625,
      size * 0.34,
      size * 0.64,
      size * 0.62,
      size * 0.615,
      size * 0.85,
    );
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createRadialGlowTexture(innerHex: string, midRgba: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.04,
      size / 2,
      size / 2,
      size * 0.5,
    );
    grad.addColorStop(0, innerHex);
    grad.addColorStop(0.38, midRgba);
    grad.addColorStop(1, "rgba(95, 248, 238, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.06,
      size / 2,
      size / 2,
      size * 0.48,
    );
    grad.addColorStop(0, "rgba(11, 29, 58, 0.28)");
    grad.addColorStop(0.45, "rgba(11, 29, 58, 0.13)");
    grad.addColorStop(0.75, "rgba(30, 64, 120, 0.04)");
    grad.addColorStop(1, "rgba(30, 64, 120, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSquircleHeadGeometry(rx: number, ry: number, rz: number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 56, 42);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const power = 0.72;
  const signedPow = (v: number, p: number) => Math.sign(v) * Math.pow(Math.abs(v), p);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    let sx = signedPow(x, power) * rx;
    let sy = signedPow(y, power) * ry;
    let sz = signedPow(z, power) * rz;

    if (z > 0) {
      sz *= 0.92;
      const cheek = 1 - 0.04 * Math.abs(y);
      sx *= cheek;
    } else {
      sz *= 1.02;
    }

    pos.setXYZ(i, sx, sy, sz);
  }

  geo.computeVertexNormals();
  return geo;
}

function createSmoothVisorGeometry(
  halfW: number,
  halfH: number,
  cornerR: number,
  curveX: number,
  curveY: number,
  rimDrop: number,
  segX = 40,
  segY = 28,
): THREE.BufferGeometry {
  // Parametric rounded-rectangle dome with dense interior grid -> silky smooth reflections
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const innerW = Math.max(0.01, halfW - cornerR);
  const innerH = Math.max(0.01, halfH - cornerR);

  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY;
    const ny = v * 2 - 1; // -1..1
    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const nx = u * 2 - 1; // -1..1

      // Map square grid onto rounded-rectangle area smoothly (radial clamp to corner circle)
      const px = nx * halfW;
      const py = ny * halfH;
      const qx = Math.abs(px) - innerW;
      const qy = Math.abs(py) - innerH;

      let x = px;
      let y = py;
      let edgeT = 0; // 0 inside, 1 right at perimeter

      if (qx > 0 && qy > 0) {
        const d = Math.hypot(qx, qy);
        if (d > cornerR) {
          const s = cornerR / d;
          x = Math.sign(px) * (innerW + qx * s);
          y = Math.sign(py) * (innerH + qy * s);
          edgeT = 1;
        } else {
          edgeT = Math.max(0, (d - cornerR * 0.72) / (cornerR * 0.28));
        }
      } else {
        const edgeDist = Math.max(
          (Math.abs(x) - (halfW - cornerR * 0.28)) / (cornerR * 0.28),
          (Math.abs(y) - (halfH - cornerR * 0.28)) / (cornerR * 0.28),
        );
        edgeT = THREE.MathUtils.clamp(edgeDist, 0, 1);
      }

      // Smooth curved pillow dome + gentle tucked lip at outer edge
      const domeZ = -curveX * x * x - curveY * y * y;
      const lipZ = -rimDrop * edgeT * edgeT;
      positions.push(x, y, domeZ + lipZ);
      uvs.push(u, v);
    }
  }

  const row = segX + 1;
  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * row + ix;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildMascotRig(maxAnisotropy: number): MascotRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    t.anisotropy = Math.min(8, maxAnisotropy);
    textures.push(t);
    return t;
  };

  // Textures
  const torsoTex = trackTex(createCeramicTorsoTexture());
  const eyeGlowTex = trackTex(
    createRadialGlowTexture("rgba(15, 208, 204, 0.72)", "rgba(8, 178, 178, 0.24)"),
  );
  const shadowTex = trackTex(createContactShadowTexture());

  // PBR Materials
  const ceramicWhite = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f5f7fb"),
      roughness: 0.28,
      metalness: 0.03,
      clearcoat: 0.34,
      clearcoatRoughness: 0.24,
      envMapIntensity: 0.92,
    }),
  );

  const ceramicTorsoMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#ffffff"),
      map: torsoTex,
      roughness: 0.3,
      metalness: 0.03,
      clearcoat: 0.32,
      clearcoatRoughness: 0.25,
      envMapIntensity: 0.92,
    }),
  );

  const periwinkleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#7087df"),
      roughness: 0.6,
      metalness: 0.06,
      envMapIntensity: 0.72,
    }),
  );

  const jointDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1d2f54"),
      roughness: 0.56,
      metalness: 0.14,
    }),
  );

  const visorGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#071630"),
      emissive: new THREE.Color("#061229"),
      emissiveIntensity: 0.14,
      roughness: 0.12,
      metalness: 0.08,
      clearcoat: 0.92,
      clearcoatRoughness: 0.11,
      reflectivity: 0.72,
      envMapIntensity: 0.78,
    }),
  );

  const visorBezelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#cfd8e6"),
      roughness: 0.45,
      metalness: 0.06,
    }),
  );

  const eyeMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#0ed6d0"),
      emissive: new THREE.Color("#07b8b2"),
      emissiveIntensity: 0.92,
      roughness: 0.18,
      metalness: 0.0,
      toneMapped: true,
    }),
  );

  const cheekMaterial = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#f472a0"),
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );

  const sparkleMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#38e8df"),
      emissive: new THREE.Color("#19cfc7"),
      emissiveIntensity: 0.95,
      roughness: 0.2,
      metalness: 0.08,
      transparent: true,
      opacity: 0,
    }),
  );

  const eyeHaloMaterial = trackMat(
    new THREE.SpriteMaterial({
      map: eyeGlowTex,
      color: new THREE.Color("#0fd4cf"),
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.NormalBlending,
    }),
  );

  const shadowMaterial = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    }),
  );

  // Root hierarchy
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Soft ground contact shadow
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(1.75, 1.3));
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMaterial);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(0, 0.008, 0.02);
  root.add(shadowMesh);

  // --- TORSO ---
  const torsoPts = [
    new THREE.Vector2(0.0, 0.41),
    new THREE.Vector2(0.18, 0.42),
    new THREE.Vector2(0.32, 0.46),
    new THREE.Vector2(0.41, 0.56),
    new THREE.Vector2(0.455, 0.71),
    new THREE.Vector2(0.46, 0.87),
    new THREE.Vector2(0.43, 1.03),
    new THREE.Vector2(0.355, 1.15),
    new THREE.Vector2(0.245, 1.225),
    new THREE.Vector2(0.0, 1.235),
  ];
  const torsoGeo = trackGeo(new THREE.LatheGeometry(torsoPts, 44, -Math.PI, Math.PI * 2));
  const torsoMesh = new THREE.Mesh(torsoGeo, ceramicTorsoMat);
  torsoMesh.scale.set(1.0, 1.0, 0.87);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  bodyGroup.add(torsoMesh);

  // --- NECK / COLLAR ---
  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.195, 0.23, 0.13, 32));
  const neckMesh = new THREE.Mesh(neckGeo, periwinkleMat);
  neckMesh.position.set(0, 1.255, 0);
  bodyGroup.add(neckMesh);

  const collarRingGeo = trackGeo(new THREE.TorusGeometry(0.215, 0.028, 14, 36));
  const collarRing = new THREE.Mesh(collarRingGeo, periwinkleMat);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.set(0, 1.225, 0);
  bodyGroup.add(collarRing);

  // --- LEGS & FEET ---
  const buildLeg = (side: -1 | 1) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.225, 0, 0);

    const hipGeo = trackGeo(new THREE.SphereGeometry(0.132, 24, 20));
    const hipMesh = new THREE.Mesh(hipGeo, periwinkleMat);
    hipMesh.position.set(0, 0.48, 0);
    legGroup.add(hipMesh);

    const legPts = [
      new THREE.Vector2(0.0, 0.12),
      new THREE.Vector2(0.115, 0.12),
      new THREE.Vector2(0.128, 0.2),
      new THREE.Vector2(0.138, 0.35),
      new THREE.Vector2(0.145, 0.45),
      new THREE.Vector2(0.11, 0.48),
      new THREE.Vector2(0.0, 0.48),
    ];
    const legGeo = trackGeo(new THREE.LatheGeometry(legPts, 28));
    const legMesh = new THREE.Mesh(legGeo, ceramicWhite);
    legMesh.castShadow = true;
    legMesh.receiveShadow = true;
    legGroup.add(legMesh);

    const ankleSeamGeo = trackGeo(new THREE.TorusGeometry(0.124, 0.008, 10, 28));
    const ankleSeam = new THREE.Mesh(ankleSeamGeo, visorBezelMat);
    ankleSeam.rotation.x = Math.PI / 2;
    ankleSeam.position.set(0, 0.155, 0);
    legGroup.add(ankleSeam);

    const shoeGeo = trackGeo(new THREE.SphereGeometry(0.148, 28, 20));
    const shoeMesh = new THREE.Mesh(shoeGeo, ceramicWhite);
    shoeMesh.scale.set(0.98, 0.56, 1.28);
    shoeMesh.position.set(side * 0.015, 0.082, 0.052);
    shoeMesh.castShadow = true;
    shoeMesh.receiveShadow = true;
    legGroup.add(shoeMesh);

    const soleGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.122, 0.02, 24));
    const soleMesh = new THREE.Mesh(soleGeo, visorBezelMat);
    soleMesh.scale.set(1.0, 1.0, 1.32);
    soleMesh.position.set(side * 0.015, 0.014, 0.052);
    legGroup.add(soleMesh);

    return legGroup;
  };
  bodyGroup.add(buildLeg(-1));
  bodyGroup.add(buildLeg(1));

  // --- ARMS ---
  const buildArm = (side: -1 | 1) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.43, 1.055, 0.0);

    const shoulderGeo = trackGeo(new THREE.SphereGeometry(0.118, 24, 20));
    const shoulderMesh = new THREE.Mesh(shoulderGeo, periwinkleMat);
    shoulderPivot.add(shoulderMesh);

    const upperArmGeo = trackGeo(new THREE.CapsuleGeometry(0.108, 0.2, 12, 24));
    const upperArm = new THREE.Mesh(upperArmGeo, ceramicWhite);
    upperArm.position.set(side * 0.055, -0.17, 0.01);
    upperArm.rotation.z = side * 0.18;
    upperArm.castShadow = true;
    shoulderPivot.add(upperArm);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(side * 0.09, -0.32, 0.02);
    shoulderPivot.add(forearmPivot);

    const forearmGeo = trackGeo(new THREE.CapsuleGeometry(0.102, 0.18, 12, 24));
    const forearm = new THREE.Mesh(forearmGeo, ceramicWhite);
    forearm.position.set(side * 0.018, -0.125, 0.022);
    forearm.rotation.z = side * 0.04;
    forearm.rotation.x = -0.16;
    forearm.castShadow = true;
    forearmPivot.add(forearm);

    const handGroup = new THREE.Group();
    handGroup.position.set(side * 0.024, -0.275, 0.055);
    forearmPivot.add(handGroup);

    const palmGeo = trackGeo(new THREE.SphereGeometry(0.092, 22, 18));
    const palmMesh = new THREE.Mesh(palmGeo, ceramicWhite);
    palmMesh.scale.set(0.84, 1.02, 0.94);
    handGroup.add(palmMesh);

    const thumbGeo = trackGeo(new THREE.CapsuleGeometry(0.026, 0.045, 6, 12));
    const thumbMesh = new THREE.Mesh(thumbGeo, ceramicWhite);
    thumbMesh.position.set(-side * 0.052, -0.025, 0.052);
    thumbMesh.rotation.z = side * 0.55;
    thumbMesh.rotation.x = -0.35;
    handGroup.add(thumbMesh);

    [-0.022, 0.024].forEach((fz, idx) => {
      const fGeo = trackGeo(new THREE.CapsuleGeometry(0.023, 0.042, 6, 12));
      const fMesh = new THREE.Mesh(fGeo, ceramicWhite);
      fMesh.position.set(-side * 0.015, -0.085, fz);
      fMesh.rotation.z = -side * (0.28 + idx * 0.05);
      handGroup.add(fMesh);
    });

    const cuffGeo = trackGeo(new THREE.TorusGeometry(0.086, 0.008, 8, 22));
    const cuffMesh = new THREE.Mesh(cuffGeo, visorBezelMat);
    cuffMesh.rotation.x = Math.PI / 2 - 0.16;
    cuffMesh.position.set(side * 0.022, -0.21, 0.04);
    forearmPivot.add(cuffMesh);

    return { shoulderPivot, forearmPivot };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  leftArm.shoulderPivot.rotation.z = -0.14;
  rightArm.shoulderPivot.rotation.z = 0.14;
  bodyGroup.add(leftArm.shoulderPivot);
  bodyGroup.add(rightArm.shoulderPivot);

  // --- HEAD GROUP ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.29, 0.0);
  bodyGroup.add(headGroup);

  const headCenterY = 0.44;

  const headGeo = trackGeo(createSquircleHeadGeometry(0.625, 0.47, 0.455));
  const headMesh = new THREE.Mesh(headGeo, ceramicWhite);
  headMesh.position.set(0, headCenterY, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Smooth bezel rim hugging front helmet face (zero vertical seams)
  const bezelGeo = trackGeo(
    createSmoothVisorGeometry(0.492, 0.335, 0.125, 0.19, 0.16, 0.045, 36, 26),
  );
  const bezelMesh = new THREE.Mesh(bezelGeo, visorBezelMat);
  bezelMesh.position.set(0, headCenterY - 0.008, 0.422);
  headGroup.add(bezelMesh);

  // Silky-smooth curved dark-navy visor glass dome
  const visorGeo = trackGeo(
    createSmoothVisorGeometry(0.462, 0.305, 0.112, 0.19, 0.16, 0.04, 42, 30),
  );
  const visorMesh = new THREE.Mesh(visorGeo, visorGlassMat);
  visorMesh.position.set(0, headCenterY - 0.008, 0.432);
  headGroup.add(visorMesh);

  // --- EXPRESSIVE OLED FACE GROUP ---
  const eyeTrackGroup = new THREE.Group();
  eyeTrackGroup.position.set(0, headCenterY - 0.008, 0.44);
  headGroup.add(eyeTrackGroup);

  const eyeOffsetX = 0.2;

  // 1. Pill eyes (neutral / thinking / focused) — vivid deep cyan/blue
  const eyePillGeo = trackGeo(new THREE.CapsuleGeometry(0.054, 0.095, 10, 20));
  const leftEyePill = new THREE.Mesh(eyePillGeo, eyeMaterial);
  leftEyePill.position.set(-eyeOffsetX, 0, -0.002);
  leftEyePill.rotation.y = -0.08;
  leftEyePill.scale.set(1.0, 1.0, 0.3);
  eyeTrackGroup.add(leftEyePill);

  const rightEyePill = new THREE.Mesh(eyePillGeo, eyeMaterial);
  rightEyePill.position.set(eyeOffsetX, 0, -0.002);
  rightEyePill.rotation.y = 0.08;
  rightEyePill.scale.set(1.0, 1.0, 0.3);
  eyeTrackGroup.add(rightEyePill);

  // 2. Happy inverted-U arcs (happy / celebrate / click wave)
  const happyArcGeo = trackGeo(new THREE.TorusGeometry(0.072, 0.023, 12, 24, Math.PI));
  const leftEyeHappy = new THREE.Mesh(happyArcGeo, eyeMaterial);
  leftEyeHappy.position.set(-eyeOffsetX, -0.018, 0.0);
  leftEyeHappy.rotation.y = -0.08;
  leftEyeHappy.scale.set(0.001, 0.001, 0.34);
  leftEyeHappy.visible = false;
  eyeTrackGroup.add(leftEyeHappy);

  const rightEyeHappy = new THREE.Mesh(happyArcGeo, eyeMaterial);
  rightEyeHappy.position.set(eyeOffsetX, -0.018, 0.0);
  rightEyeHappy.rotation.y = 0.08;
  rightEyeHappy.scale.set(0.001, 0.001, 0.34);
  rightEyeHappy.visible = false;
  eyeTrackGroup.add(rightEyeHappy);

  // 3. Surprised wide O rings
  const ringEyeGeo = trackGeo(new THREE.TorusGeometry(0.066, 0.021, 12, 28));
  const leftEyeRing = new THREE.Mesh(ringEyeGeo, eyeMaterial);
  leftEyeRing.position.set(-eyeOffsetX, 0.01, 0.0);
  leftEyeRing.rotation.y = -0.08;
  leftEyeRing.scale.set(0.001, 0.001, 0.34);
  leftEyeRing.visible = false;
  eyeTrackGroup.add(leftEyeRing);

  const rightEyeRing = new THREE.Mesh(ringEyeGeo, eyeMaterial);
  rightEyeRing.position.set(eyeOffsetX, 0.01, 0.0);
  rightEyeRing.rotation.y = 0.08;
  rightEyeRing.scale.set(0.001, 0.001, 0.34);
  rightEyeRing.visible = false;
  eyeTrackGroup.add(rightEyeRing);

  // 4. Subtle expressive brow bars (for focused & thinking)
  const browGeo = trackGeo(new THREE.CapsuleGeometry(0.015, 0.1, 6, 12));
  const leftBrow = new THREE.Mesh(browGeo, eyeMaterial);
  leftBrow.position.set(-eyeOffsetX, 0.125, -0.002);
  leftBrow.rotation.set(0, -0.08, Math.PI / 2);
  leftBrow.scale.set(0.001, 0.001, 0.32);
  leftBrow.visible = false;
  eyeTrackGroup.add(leftBrow);

  const rightBrow = new THREE.Mesh(browGeo, eyeMaterial);
  rightBrow.position.set(eyeOffsetX, 0.125, -0.002);
  rightBrow.rotation.set(0, 0.08, Math.PI / 2);
  rightBrow.scale.set(0.001, 0.001, 0.32);
  rightBrow.visible = false;
  eyeTrackGroup.add(rightBrow);

  // 5. Cute OLED mouths
  const smileGeo = trackGeo(new THREE.TorusGeometry(0.064, 0.014, 10, 24, Math.PI));
  const mouthSmile = new THREE.Mesh(smileGeo, eyeMaterial);
  mouthSmile.position.set(0, -0.098, 0.006);
  mouthSmile.rotation.z = Math.PI;
  mouthSmile.scale.set(0.001, 0.001, 0.36);
  mouthSmile.visible = false;
  eyeTrackGroup.add(mouthSmile);

  const openMouthGeo = trackGeo(new THREE.TorusGeometry(0.036, 0.013, 10, 24));
  const mouthOpen = new THREE.Mesh(openMouthGeo, eyeMaterial);
  mouthOpen.position.set(0, -0.118, 0.006);
  mouthOpen.scale.set(0.001, 0.001, 0.36);
  mouthOpen.visible = false;
  eyeTrackGroup.add(mouthOpen);

  const thinkMouthGeo = trackGeo(new THREE.CapsuleGeometry(0.012, 0.056, 6, 12));
  const mouthThink = new THREE.Mesh(thinkMouthGeo, eyeMaterial);
  mouthThink.position.set(0.025, -0.114, 0.006);
  mouthThink.rotation.z = Math.PI / 2 + 0.14;
  mouthThink.scale.set(0.001, 0.001, 0.34);
  mouthThink.visible = false;
  eyeTrackGroup.add(mouthThink);

  // Gentle sad frown arc (inverted U)
  const frownGeo = trackGeo(new THREE.TorusGeometry(0.058, 0.014, 10, 24, Math.PI));
  const mouthFrown = new THREE.Mesh(frownGeo, eyeMaterial);
  mouthFrown.position.set(0, -0.148, 0.006);
  mouthFrown.scale.set(0.001, 0.001, 0.36);
  mouthFrown.visible = false;
  eyeTrackGroup.add(mouthFrown);

  // 6. Subtle rosy blush cheeks (happy / celebrate)
  const cheekGeo = trackGeo(new THREE.CircleGeometry(0.05, 24));
  const leftCheek = new THREE.Mesh(cheekGeo, cheekMaterial);
  leftCheek.position.set(-0.295, -0.095, -0.016);
  leftCheek.rotation.y = -0.15;
  leftCheek.scale.set(1.22, 0.62, 1);
  eyeTrackGroup.add(leftCheek);

  const rightCheek = new THREE.Mesh(cheekGeo, cheekMaterial);
  rightCheek.position.set(0.295, -0.095, -0.016);
  rightCheek.rotation.y = 0.15;
  rightCheek.scale.set(1.22, 0.62, 1);
  eyeTrackGroup.add(rightCheek);

  // 7. Delicate tight cyan rim glow behind eyes (NO white washout!)
  const leftEyeGlow = new THREE.Sprite(eyeHaloMaterial);
  leftEyeGlow.position.set(-eyeOffsetX, 0, -0.01);
  leftEyeGlow.scale.set(0.18, 0.22, 1);
  eyeTrackGroup.add(leftEyeGlow);

  const rightEyeGlow = new THREE.Sprite(eyeHaloMaterial);
  rightEyeGlow.position.set(eyeOffsetX, 0, -0.01);
  rightEyeGlow.scale.set(0.18, 0.22, 1);
  eyeTrackGroup.add(rightEyeGlow);

  // --- PERIWINKLE DOME EAR CUPS ---
  const earPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.185, 0.0),
    new THREE.Vector2(0.188, 0.032),
    new THREE.Vector2(0.165, 0.075),
    new THREE.Vector2(0.115, 0.11),
    new THREE.Vector2(0.048, 0.125),
    new THREE.Vector2(0.0, 0.128),
  ];
  const earGeo = trackGeo(new THREE.LatheGeometry(earPts, 32));
  const earRimGeo = trackGeo(new THREE.TorusGeometry(0.184, 0.014, 12, 32));

  ([-1, 1] as const).forEach((side) => {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.592, headCenterY + 0.015, -0.02);
    earGroup.rotation.z = side === 1 ? -Math.PI / 2 : Math.PI / 2;

    const rim = new THREE.Mesh(earRimGeo, jointDarkMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.008;
    earGroup.add(rim);

    const earCup = new THREE.Mesh(earGeo, periwinkleMat);
    earCup.castShadow = true;
    earGroup.add(earCup);

    headGroup.add(earGroup);
  });

  // --- CELEBRATION SPARKLE DIAMONDS AROUND HEAD ---
  const sparkleGroup = new THREE.Group();
  sparkleGroup.position.set(0, headCenterY + 0.18, 0.05);
  headGroup.add(sparkleGroup);

  const sparkleGeo = trackGeo(new THREE.OctahedronGeometry(0.052, 0));
  const sparkles: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const mesh = new THREE.Mesh(sparkleGeo, sparkleMaterial);
    mesh.visible = false;
    sparkleGroup.add(mesh);
    sparkles.push(mesh);
  }

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return {
    root,
    bodyGroup,
    headGroup,
    leftArmPivot: leftArm.shoulderPivot,
    leftForearmPivot: leftArm.forearmPivot,
    rightArmPivot: rightArm.shoulderPivot,
    rightForearmPivot: rightArm.forearmPivot,
    eyeTrackGroup,
    leftEyePill,
    rightEyePill,
    leftEyeHappy,
    rightEyeHappy,
    leftEyeRing,
    rightEyeRing,
    leftBrow,
    rightBrow,
    mouthSmile,
    mouthOpen,
    mouthThink,
    mouthFrown,
    leftCheek,
    rightCheek,
    leftEyeGlow,
    rightEyeGlow,
    sparkleGroup,
    sparkles,
    eyeMaterial,
    cheekMaterial,
    sparkleMaterial,
    eyeHaloMaterial,
    shadowMesh,
    shadowMaterial,
    dispose,
  };
}

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildMascotRig, type MascotEmotion } from "../three/buildMascotRig";
const ASSETS = { mascot: "/study/bandup_mascot_cutout.png" };

export type { MascotEmotion };
export type MascotVariant = "hero" | "card" | "avatar";

interface Mascot3DProps {
  variant?: MascotVariant;
  emotion?: MascotEmotion;
  autoCycle?: boolean;
  className?: string;
  ariaLabel?: string;
  onMascotClick?: () => void;
}

const AUTO_EMOTION_SEQUENCE: MascotEmotion[] = [
  "neutral",
  "happy",
  "thinking",
  "focused",
  "surprised",
  "celebrate",
];

const isSoftwareGl = (() => {
  if (typeof document === "undefined") return false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

const FRAMING: Record<
  MascotVariant,
  { camPos: [number, number, number]; target: [number, number, number]; fov: number }
> = {
  hero: {
    camPos: [0, 1.24, 4.18],
    target: [0, 1.1, 0],
    fov: 34,
  },
  card: {
    camPos: [0, 1.22, 4.28],
    target: [0, 1.09, 0],
    fov: 34,
  },
  avatar: {
    camPos: [0, 1.72, 2.02],
    target: [0, 1.69, 0.05],
    fov: 36,
  },
};

// Rich saturated OLED colors (keeps crisp contrast on deep navy visor with zero white washout)
const EMOTION_COLORS: Record<
  MascotEmotion,
  { eye: THREE.Color; emissive: THREE.Color; halo: THREE.Color; intensity: number }
> = {
  neutral: {
    eye: new THREE.Color("#14d8d2"),
    emissive: new THREE.Color("#09b6b0"),
    halo: new THREE.Color("#0fd4cf"),
    intensity: 0.9,
  },
  happy: {
    eye: new THREE.Color("#15e2c6"),
    emissive: new THREE.Color("#0abf9f"),
    halo: new THREE.Color("#13d9bd"),
    intensity: 0.98,
  },
  thinking: {
    eye: new THREE.Color("#5a98ff"),
    emissive: new THREE.Color("#2f6ef5"),
    halo: new THREE.Color("#4a88ff"),
    intensity: 0.92,
  },
  surprised: {
    eye: new THREE.Color("#22d9f2"),
    emissive: new THREE.Color("#0ab2cc"),
    halo: new THREE.Color("#18cbe6"),
    intensity: 1.0,
  },
  focused: {
    eye: new THREE.Color("#3e85ff"),
    emissive: new THREE.Color("#2161e8"),
    halo: new THREE.Color("#367bf5"),
    intensity: 0.94,
  },
  celebrate: {
    eye: new THREE.Color("#1ae6c4"),
    emissive: new THREE.Color("#0ac7a8"),
    halo: new THREE.Color("#14dbba"),
    intensity: 1.05,
  },
  sad: {
    eye: new THREE.Color("#5a86d6"),
    emissive: new THREE.Color("#3b65b8"),
    halo: new THREE.Color("#5a86d6"),
    intensity: 0.78,
  },
};

export function Mascot3D({
  variant = "hero",
  emotion,
  autoCycle = true,
  className = "",
  ariaLabel = "BandUp AI 3D mascot",
  onMascotClick,
}: Mascot3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const emotionRef = useRef<MascotEmotion | undefined>(emotion);
  const autoCycleRef = useRef<boolean>(autoCycle);
  const triggerWaveRef = useRef<() => void>(() => {});
  const [webglFailed, setWebglFailed] = useState(false);

  // Sync latest emotion/autoCycle props into refs without tearing down WebGL context
  useEffect(() => {
    emotionRef.current = emotion;
    autoCycleRef.current = autoCycle;
  }, [emotion, autoCycle]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = false;

    const initW = Math.max(1, container.clientWidth);
    const initH = Math.max(1, container.clientHeight);
    renderer.setSize(initW, initH, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const frameCfg = FRAMING[variant];
    const camera = new THREE.PerspectiveCamera(frameCfg.fov, initW / initH, 0.1, 20);
    camera.position.set(frameCfg.camPos[0], frameCfg.camPos[1], frameCfg.camPos[2]);
    camera.lookAt(frameCfg.target[0], frameCfg.target[1], frameCfg.target[2]);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0xd9f2ff, 0xbfd0ea, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.55);
    keyLight.position.set(3.2, 4.6, 4.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbbe6ff, 0.65);
    fillLight.position.set(-3.4, 2.2, 2.6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x78f5ec, 0.85);
    rimLight.position.set(-1.5, 3.2, -3.5);
    scene.add(rimLight);

    const rig = buildMascotRig(renderer.capabilities.getMaxAnisotropy());
    rig.shadowMesh.visible = variant !== "avatar";
    scene.add(rig.root);

    rig.root.rotation.y = variant === "hero" ? -0.1 : variant === "card" ? -0.06 : 0;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Mutable animation weights (zero React re-renders)
    const pointer = { x: 0, y: 0 };
    const headRot = { x: 0, y: 0, z: 0 };
    const bodyRotY = { v: 0 };
    const eyeShift = { x: 0, y: 0 };
    const w = {
      happy: 0,
      thinking: 0,
      surprised: 0,
      focused: 0,
      celebrate: 0,
      sad: 0,
      leftArmZ: -0.14,
      leftArmX: 0,
      leftForearmZ: 0,
      leftForearmX: 0,
      rightArmZ: 0.14,
      rightArmX: 0,
      rightForearmZ: 0,
    };

    let isHovered = false;
    let waveTimer = -1;
    const waveDuration = 1.48;

    let blinkCountdown = 1.9 + Math.random() * 2.2;
    let blinkPhase = -1;
    let doubleBlinkQueued = false;

    // Automatic emotion cycling state (runs seamlessly with zero React re-renders)
    let autoIndex = variant === "card" ? 1 : 0;
    let autoTimer = 3.2 + Math.random() * 1.4;

    const triggerWave = () => {
      waveTimer = 0;
    };
    triggerWaveRef.current = triggerWave;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.42;
      const spanX = Math.max(260, window.innerWidth * 0.45);
      const spanY = Math.max(220, window.innerHeight * 0.42);
      pointer.x = THREE.MathUtils.clamp((e.clientX - cx) / spanX, -1, 1);
      pointer.y = THREE.MathUtils.clamp((e.clientY - cy) / spanY, -1, 1);
    };

    const onPointerEnter = () => {
      isHovered = true;
    };
    const onPointerLeave = () => {
      isHovered = false;
    };
    const onWindowBlur = () => {
      pointer.x = 0;
      pointer.y = 0;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("blur", onWindowBlur);
    container.addEventListener("pointerenter", onPointerEnter);
    container.addEventListener("pointerleave", onPointerLeave);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const width = Math.max(1, Math.round(entry.contentRect.width));
      const height = Math.max(1, Math.round(entry.contentRect.height));
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    });
    resizeObserver.observe(container);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== "function") {
        frameId = window.setTimeout(cb, 90);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    const tick = (now?: number) => {
      if (disposed) return;
      const tNow = now ?? performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (tNow - lastTime) / 1000));
      lastTime = tNow;
      elapsed += dt;

      // Determine active mood: explicit prop overrides, otherwise automatic gentle cycle
      let mood: MascotEmotion = emotionRef.current ?? AUTO_EMOTION_SEQUENCE[autoIndex];
      if (!emotionRef.current && autoCycleRef.current && !prefersReduced) {
        autoTimer -= dt;
        if (autoTimer <= 0) {
          autoIndex = (autoIndex + 1) % AUTO_EMOTION_SEQUENCE.length;
          mood = AUTO_EMOTION_SEQUENCE[autoIndex];
          autoTimer =
            mood === "neutral" ? 3.2 : mood === "celebrate" ? 3.0 : 3.4 + Math.random() * 1.1;
        }
      }

      // Wave impulse on click/tap
      let waveWeight = 0;
      let waveOsc = 0;
      let hopY = 0;

      if (waveTimer >= 0) {
        waveTimer += dt;
        const p = waveTimer / waveDuration;
        if (p >= 1) {
          waveTimer = -1;
        } else {
          const rampUp = THREE.MathUtils.smoothstep(p, 0.0, 0.18);
          const rampDown = 1 - THREE.MathUtils.smoothstep(p, 0.76, 1.0);
          waveWeight = rampUp * rampDown;
          waveOsc = Math.sin(waveTimer * 15.5) * waveWeight;
          hopY = Math.max(0, Math.sin(Math.min(1, p / 0.34) * Math.PI)) * 0.11;
        }
      }

      // Smoothly blend emotion weights
      const targetHappy = mood === "happy" || waveWeight > 0.25 ? 1 : 0;
      const targetThink = mood === "thinking" && waveWeight < 0.25 ? 1 : 0;
      const targetSurprise = mood === "surprised" && waveWeight < 0.25 ? 1 : 0;
      const targetFocus = mood === "focused" && waveWeight < 0.25 ? 1 : 0;
      const targetCelebrate = mood === "celebrate" ? 1 : 0;
      const targetSad = mood === "sad" && waveWeight < 0.25 ? 1 : 0;

      w.happy = THREE.MathUtils.damp(w.happy, targetHappy, 8.5, dt);
      w.thinking = THREE.MathUtils.damp(w.thinking, targetThink, 7.5, dt);
      w.surprised = THREE.MathUtils.damp(w.surprised, targetSurprise, 10, dt);
      w.focused = THREE.MathUtils.damp(w.focused, targetFocus, 8.5, dt);
      w.celebrate = THREE.MathUtils.damp(w.celebrate, targetCelebrate, 7.5, dt);
      w.sad = THREE.MathUtils.damp(w.sad, targetSad, 7.5, dt);

      const happyArcW = Math.max(w.happy, w.celebrate);

      // Smooth color transitions
      const colorTarget = EMOTION_COLORS[waveWeight > 0.25 && mood === "neutral" ? "happy" : mood];
      const colorLerp = 1 - Math.exp(-6.5 * dt);
      rig.eyeMaterial.color.lerp(colorTarget.eye, colorLerp);
      rig.eyeMaterial.emissive.lerp(colorTarget.emissive, colorLerp);
      rig.eyeHaloMaterial.color.lerp(colorTarget.halo, colorLerp);

      // Idle float + celebrate / surprised bounce
      const bobAmp = variant === "avatar" ? 0.018 : 0.046;
      const celebrateBounce = prefersReduced
        ? 0
        : Math.abs(Math.sin(elapsed * 5.2)) * 0.085 * w.celebrate;
      const surpriseHop = w.surprised * 0.055;
      const floatY = prefersReduced ? 0 : Math.sin(elapsed * 2.0) * bobAmp + bobAmp * 0.4;
      rig.bodyGroup.position.y = floatY + hopY + celebrateBounce + surpriseHop;

      if (rig.shadowMesh.visible) {
        const heightNorm = THREE.MathUtils.clamp(rig.bodyGroup.position.y / 0.2, 0, 1);
        const s = 1 - heightNorm * 0.22;
        rig.shadowMesh.scale.set(s, s, 1);
        rig.shadowMaterial.opacity = 0.78 - heightNorm * 0.28;
      }

      // Head rotation: cursor tracking + emotion attitude
      const trackScale = variant === "avatar" ? 0.85 : 1.0;
      const targetHeadY = pointer.x * 0.34 * trackScale + w.thinking * 0.14;
      const targetHeadX =
        pointer.y * 0.2 * trackScale -
        w.happy * 0.04 -
        w.celebrate * 0.07 -
        w.surprised * 0.09 -
        w.thinking * 0.1 +
        w.focused * 0.06 +
        w.sad * 0.16;
      const targetHeadZ =
        (prefersReduced ? 0 : Math.sin(elapsed * 1.15) * 0.022) +
        waveWeight * -0.1 +
        w.thinking * -0.16 +
        w.happy * 0.04 +
        w.sad * (prefersReduced ? 0.08 : 0.08 + Math.sin(elapsed * 1.8) * 0.03) +
        (prefersReduced ? 0 : Math.sin(elapsed * 4.2) * 0.06 * w.celebrate);

      headRot.y = THREE.MathUtils.damp(headRot.y, targetHeadY, 7.5, dt);
      headRot.x = THREE.MathUtils.damp(headRot.x, targetHeadX, 7.5, dt);
      headRot.z = THREE.MathUtils.damp(headRot.z, targetHeadZ, 7.5, dt);
      rig.headGroup.rotation.set(headRot.x, headRot.y, headRot.z);

      bodyRotY.v = THREE.MathUtils.damp(bodyRotY.v, pointer.x * 0.11 * trackScale, 5.2, dt);
      rig.bodyGroup.rotation.y = bodyRotY.v;
      rig.bodyGroup.rotation.z =
        (prefersReduced ? 0 : Math.sin(elapsed * 1.05) * 0.014) +
        (prefersReduced ? 0 : Math.sin(elapsed * 3.8) * 0.03 * w.celebrate);

      // Eyes shift inside visor (thinking looks slightly up-right, sad lowers slightly)
      const targetEyeX = pointer.x * 0.044 + w.thinking * 0.048;
      const targetEyeY = -pointer.y * 0.024 + w.thinking * 0.048 - w.sad * 0.038;
      eyeShift.x = THREE.MathUtils.damp(eyeShift.x, targetEyeX, 9.5, dt);
      eyeShift.y = THREE.MathUtils.damp(eyeShift.y, targetEyeY, 9.5, dt);
      rig.eyeTrackGroup.position.x = eyeShift.x;
      rig.eyeTrackGroup.position.y = 0.435 + eyeShift.y;

      // Natural blinking (paused during happy arcs & surprised)
      let blinkClose = 0;
      if (!prefersReduced && happyArcW < 0.25 && w.surprised < 0.25) {
        if (blinkPhase < 0) {
          blinkCountdown -= dt;
          if (blinkCountdown <= 0) {
            blinkPhase = 0;
            doubleBlinkQueued = Math.random() < 0.24;
          }
        } else {
          blinkPhase += dt / 0.16;
          if (blinkPhase >= 1) {
            blinkPhase = -1;
            blinkCountdown = doubleBlinkQueued ? 0.12 : 2.6 + Math.random() * 2.5;
            doubleBlinkQueued = false;
          } else {
            blinkClose = Math.sin(blinkPhase * Math.PI);
          }
        }
      }

      // --- FACIAL FEATURE BLENDING ---
      const pillPresence = THREE.MathUtils.clamp(1 - happyArcW - w.surprised, 0, 1);
      const hoverBoost = isHovered ? 1.08 : 1.0;

      // Pill eyes (morph smoothly for neutral / thinking / focused / sad)
      const pillScaleY = Math.max(
        0.001,
        (1 - blinkClose * 0.9) * pillPresence * (1 - w.focused * 0.34 - w.sad * 0.24) * hoverBoost,
      );
      const pillScaleX = Math.max(
        0.001,
        pillPresence * (1 + blinkClose * 0.12 + w.focused * 0.24 + w.sad * 0.08),
      );
      const showPill = pillPresence > 0.03;
      rig.leftEyePill.visible = showPill;
      rig.rightEyePill.visible = showPill;
      rig.leftEyePill.scale.set(pillScaleX, pillScaleY * (1 - w.thinking * 0.12), 0.38);
      rig.rightEyePill.scale.set(pillScaleX, pillScaleY * (1 + w.thinking * 0.08), 0.38);
      rig.leftEyePill.rotation.z = -w.focused * 0.08 + w.sad * 0.22;
      rig.rightEyePill.rotation.z = w.focused * 0.08 - w.sad * 0.22;

      // Happy inverted-U arcs
      const showHappy = happyArcW > 0.03;
      rig.leftEyeHappy.visible = showHappy;
      rig.rightEyeHappy.visible = showHappy;
      const hs = Math.max(0.001, happyArcW * 1.08);
      rig.leftEyeHappy.scale.set(hs, hs, 0.42);
      rig.rightEyeHappy.scale.set(hs, hs, 0.42);

      // Surprised wide rings
      const showRing = w.surprised > 0.03;
      rig.leftEyeRing.visible = showRing;
      rig.rightEyeRing.visible = showRing;
      const rs = Math.max(
        0.001,
        w.surprised * (1.06 + (prefersReduced ? 0 : Math.sin(elapsed * 8) * 0.03)),
      );
      rig.leftEyeRing.scale.set(rs, rs, 0.45);
      rig.rightEyeRing.scale.set(rs, rs, 0.45);

      // Expressive brow bars (focused = determined inward slope, thinking = curious tilt, sad = worried outward droop)
      const browPresence = Math.max(w.focused, w.thinking, w.sad);
      const showBrow = browPresence > 0.05;
      rig.leftBrow.visible = showBrow;
      rig.rightBrow.visible = showBrow;
      if (showBrow) {
        const bs = Math.max(0.001, browPresence);
        rig.leftBrow.scale.set(bs, bs, 0.4);
        rig.rightBrow.scale.set(bs, bs, 0.4);
        rig.leftBrow.position.y = 0.115 + w.thinking * 0.025 - w.focused * 0.02 + w.sad * 0.015;
        rig.rightBrow.position.y = 0.115 + w.thinking * 0.045 - w.focused * 0.02 + w.sad * 0.015;
        rig.leftBrow.rotation.z = Math.PI / 2 - w.focused * 0.28 + w.thinking * 0.1 + w.sad * 0.34;
        rig.rightBrow.rotation.z =
          Math.PI / 2 + w.focused * 0.28 - w.thinking * 0.22 - w.sad * 0.34;
      }

      // Mouth shapes
      const showSmile = happyArcW > 0.05;
      rig.mouthSmile.visible = showSmile;
      if (showSmile) {
        const ms = Math.max(0.001, happyArcW * (0.88 + w.celebrate * 0.26));
        rig.mouthSmile.scale.set(ms, ms * 0.85, 0.45);
      }

      const showOpen = w.surprised > 0.05;
      rig.mouthOpen.visible = showOpen;
      if (showOpen) {
        const os = Math.max(0.001, w.surprised);
        rig.mouthOpen.scale.set(os, os * 1.08, 0.45);
      }

      const showThinkMouth = w.thinking > 0.05;
      rig.mouthThink.visible = showThinkMouth;
      if (showThinkMouth) {
        const ts = Math.max(0.001, w.thinking);
        rig.mouthThink.scale.set(ts, ts, 0.42);
      }

      const showFrown = w.sad > 0.05;
      rig.mouthFrown.visible = showFrown;
      if (showFrown) {
        const fs = Math.max(0.001, w.sad * 0.96);
        rig.mouthFrown.scale.set(fs, fs * 0.88, 0.36);
      }

      // Rosy blush cheeks (subtle & crisp)
      const blushOpacity = THREE.MathUtils.clamp(happyArcW * 0.42 + w.surprised * 0.14, 0, 0.46);
      rig.cheekMaterial.opacity = blushOpacity;
      rig.leftCheek.visible = blushOpacity > 0.02;
      rig.rightCheek.visible = blushOpacity > 0.02;

      // Subtle tight cyan rim glow behind eyes (NO giant white blob!)
      const glowScale = 0.165 + happyArcW * 0.03 + w.surprised * 0.035 - blinkClose * 0.08;
      rig.leftEyeGlow.scale.set(glowScale, glowScale * 1.18, 1);
      rig.rightEyeGlow.scale.set(glowScale, glowScale * 1.18, 1);
      rig.eyeMaterial.emissiveIntensity = colorTarget.intensity + (isHovered ? 0.08 : 0);
      rig.eyeHaloMaterial.opacity =
        0.13 + happyArcW * 0.05 + w.surprised * 0.04 - blinkClose * 0.09;

      // Celebration sparkles orbiting head
      const sparkleVisible = w.celebrate > 0.04;
      rig.sparkleMaterial.opacity = w.celebrate * 0.92;
      rig.sparkles.forEach((sp, i) => {
        sp.visible = sparkleVisible;
        if (!sparkleVisible) return;
        const angle = (i / rig.sparkles.length) * Math.PI * 2 + elapsed * 1.6;
        const radius = 0.78 + Math.sin(elapsed * 3.5 + i * 1.4) * 0.09;
        const yOff = 0.08 + Math.sin(elapsed * 4.2 + i * 1.9) * 0.22;
        sp.position.set(Math.cos(angle) * radius, yOff, Math.sin(angle) * 0.28);
        const pulse = (0.65 + Math.sin(elapsed * 6.5 + i * 1.7) * 0.35) * w.celebrate;
        sp.scale.setScalar(Math.max(0.01, pulse));
        sp.rotation.y = elapsed * 2.8 + i;
        sp.rotation.z = elapsed * 1.9;
      });

      // --- ARM POSES PER EMOTION ---
      const armBreath = prefersReduced ? 0 : Math.sin(elapsed * 2.0 - 0.5) * 0.035;
      const cheerWave = prefersReduced ? 0 : Math.sin(elapsed * 9.5) * 0.22;

      let tgtLZ = -0.14 - armBreath;
      let tgtLX = Math.sin(elapsed * 1.6) * 0.025;
      let tgtLFZ = 0;
      let tgtLFX = 0;

      let tgtRZ = 0.14 + armBreath;
      let tgtRX = Math.sin(elapsed * 1.6) * 0.025;
      let tgtRFZ = 0;

      // Thinking: left hand rises gently toward chin
      if (w.thinking > 0.01) {
        tgtLZ = THREE.MathUtils.lerp(tgtLZ, -0.68, w.thinking);
        tgtLX = THREE.MathUtils.lerp(tgtLX, -0.95, w.thinking);
        tgtLFZ = THREE.MathUtils.lerp(tgtLFZ, -0.78, w.thinking);
        tgtLFX = THREE.MathUtils.lerp(tgtLFX, -0.45, w.thinking);
      }

      // Surprised: arms perk outward slightly
      if (w.surprised > 0.01) {
        tgtLZ = THREE.MathUtils.lerp(tgtLZ, -0.52, w.surprised);
        tgtRZ = THREE.MathUtils.lerp(tgtRZ, 0.52, w.surprised);
        tgtLX = THREE.MathUtils.lerp(tgtLX, -0.22, w.surprised);
        tgtRX = THREE.MathUtils.lerp(tgtRX, -0.22, w.surprised);
      }

      // Focused: composed posture slightly tucked
      if (w.focused > 0.01) {
        tgtLX = THREE.MathUtils.lerp(tgtLX, -0.18, w.focused);
        tgtRX = THREE.MathUtils.lerp(tgtRX, -0.18, w.focused);
      }

      // Sad: arms softly droop closer to sides
      if (w.sad > 0.01) {
        tgtLZ = THREE.MathUtils.lerp(tgtLZ, -0.05, w.sad);
        tgtRZ = THREE.MathUtils.lerp(tgtRZ, 0.05, w.sad);
        tgtLX = THREE.MathUtils.lerp(tgtLX, 0.08, w.sad);
        tgtRX = THREE.MathUtils.lerp(tgtRX, 0.08, w.sad);
      }

      // Celebrate: BOTH arms raised cheering!
      if (w.celebrate > 0.01) {
        tgtLZ = THREE.MathUtils.lerp(tgtLZ, -2.25 - cheerWave, w.celebrate);
        tgtLX = THREE.MathUtils.lerp(tgtLX, -0.25, w.celebrate);
        tgtRZ = THREE.MathUtils.lerp(tgtRZ, 2.25 + cheerWave, w.celebrate);
        tgtRX = THREE.MathUtils.lerp(tgtRX, -0.25, w.celebrate);
        tgtRFZ = THREE.MathUtils.lerp(tgtRFZ, cheerWave * 0.9, w.celebrate);
        tgtLFZ = THREE.MathUtils.lerp(tgtLFZ, -cheerWave * 0.9, w.celebrate);
      }

      // Click wave overrides right arm cheerfully
      if (waveWeight > 0.01) {
        tgtRZ = THREE.MathUtils.lerp(tgtRZ, 2.15 + waveOsc * 0.28, waveWeight);
        tgtRX = THREE.MathUtils.lerp(tgtRX, -0.24, waveWeight);
        tgtRFZ = THREE.MathUtils.lerp(tgtRFZ, waveOsc * 0.34 + 0.1, waveWeight);
      }

      w.leftArmZ = THREE.MathUtils.damp(w.leftArmZ, tgtLZ, 8, dt);
      w.leftArmX = THREE.MathUtils.damp(w.leftArmX, tgtLX, 8, dt);
      w.leftForearmZ = THREE.MathUtils.damp(w.leftForearmZ, tgtLFZ, 8, dt);
      w.leftForearmX = THREE.MathUtils.damp(w.leftForearmX, tgtLFX, 8, dt);
      w.rightArmZ = THREE.MathUtils.damp(w.rightArmZ, tgtRZ, 8, dt);
      w.rightArmX = THREE.MathUtils.damp(w.rightArmX, tgtRX, 8, dt);
      w.rightForearmZ = THREE.MathUtils.damp(w.rightForearmZ, tgtRFZ, 8, dt);

      rig.leftArmPivot.rotation.set(w.leftArmX, 0, w.leftArmZ);
      rig.leftForearmPivot.rotation.set(w.leftForearmX, 0, w.leftForearmZ);
      rig.rightArmPivot.rotation.set(w.rightArmX, 0, w.rightArmZ);
      rig.rightForearmPivot.rotation.set(0, 0, w.rightForearmZ);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(() => tick());
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("blur", onWindowBlur);
      container.removeEventListener("pointerenter", onPointerEnter);
      container.removeEventListener("pointerleave", onPointerLeave);
      rig.dispose();
      envTarget.dispose();
      scene.environment = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [variant]);

  const handleActivate = () => {
    triggerWaveRef.current();
    onMascotClick?.();
  };

  if (webglFailed) {
    return (
      <img
        src={ASSETS.mascot}
        alt={ariaLabel}
        referrerPolicy="no-referrer"
        className={`select-none object-contain ${className}`}
      />
    );
  }

  return (
    <div
      ref={mountRef}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      onClick={handleActivate}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleActivate();
        }
      }}
      className={`cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5b7cf0]/60 ${
        variant === "avatar" ? "rounded-full" : "rounded-3xl"
      } ${className}`}
    />
  );
}

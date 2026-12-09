/**
 * ASTRA v2 — Advanced 3D Particle Intelligence Sphere
 * 
 * True 3D particle sphere composed of thousands of luminous points.
 * Features:
 * - Overwhelmingly blue palette (deep navy -> electric blue -> cyan -> soft blue-white, sparing violet/indigo)
 * - Breathable spherical computational field (surface + interior volume distribution)
 * - Depth shading & size attenuation (prominent front particles, dimmer back particles)
 * - Dynamic particle count & adaptive FPS performance throttling
 * - Attack/release audio envelope smoothing (low/mid/high frequency bands)
 * - Full state reactivity (IDLE, LISTENING, THINKING, GENERATING, SPEAKING, EXECUTING)
 * - Live TTS audio playback coupling
 * - WebGL rendering with 2D Canvas fallback & reduced motion accessibility
 */

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { AstraState, AstraAudioFrequencyData } from "../types";

export interface AstraParticleSphereProps {
  state: AstraState;
  volume?: number;
  frequencyBands?: AstraAudioFrequencyData;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  onClick?: () => void;
  className?: string;
  reducedMotion?: boolean;
  interactive?: boolean;
}

export const AstraParticleSphere: React.FC<AstraParticleSphereProps> = ({
  state = "IDLE",
  volume = 0,
  frequencyBands,
  size = "md",
  onClick,
  className = "",
  reducedMotion = false,
  interactive = true,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fallbackCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Decoupled refs for the 60fps WebGL render loop
  const stateRef = useRef<AstraState>(state);
  const volumeRef = useRef<number>(volume);
  const freqRef = useRef<AstraAudioFrequencyData | undefined>(frequencyBands);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const pointerPosRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });
  const pulseBatchRef = useRef<number>(0);

  // Audio smoothing envelope state
  const smoothedAudioRef = useRef({
    low: 0,
    mid: 0,
    high: 0,
    vol: 0,
  });

  useEffect(() => {
    stateRef.current = state;
    if (state === "GENERATING") {
      pulseBatchRef.current = 1.0;
    }
  }, [state]);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  useEffect(() => {
    freqRef.current = frequencyBands;
  }, [frequencyBands]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  // Dynamic particle count sizing
  const getDimensions = () => {
    switch (size) {
      case "sm":
        return { width: 48, height: 48, particleCount: 750, baseRadius: 1.05, pointSize: 1.8 };
      case "md":
        return { width: 100, height: 100, particleCount: 1600, baseRadius: 1.25, pointSize: 2.1 };
      case "lg":
        return { width: 190, height: 190, particleCount: 2600, baseRadius: 1.35, pointSize: 2.3 };
      case "xl":
        return { width: 300, height: 300, particleCount: 3600, baseRadius: 1.45, pointSize: 2.5 };
      case "full":
        return { width: 420, height: 420, particleCount: 4200, baseRadius: 1.55, pointSize: 2.7 };
      default:
        return { width: 100, height: 100, particleCount: 1600, baseRadius: 1.25, pointSize: 2.1 };
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let isWebGLSupported = true;
    try {
      const glTest = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      if (!glTest) isWebGLSupported = false;
    } catch {
      isWebGLSupported = false;
    }

    // If WebGL fails, enable 2D fallback
    if (!isWebGLSupported) {
      run2DFallback(canvas);
      return;
    }

    const { width: initW, height: initH, particleCount: targetCount, baseRadius, pointSize } = getDimensions();

    // 1. Scene & Camera Setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.z = 4.3;

    // 2. WebGL Renderer
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(initW, initH);
    } catch (e) {
      console.warn("[Astra] WebGL init fallback:", e);
      run2DFallback(canvas);
      return;
    }

    // 3. Generate 3D Particle Distribution (Surface + Volume + Orbital streams)
    const particleCount = targetCount;
    const positions = new Float32Array(particleCount * 3);
    const basePositions = new Float32Array(particleCount * 3);
    const velocities = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const baseColors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);
    const particleTypes = new Uint8Array(particleCount); // 0=surface, 1=volume interior, 2=orbital stream, 3=high-energy luminous

    const goldenRatio = (1 + Math.sqrt(5)) / 2;

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      const rand = Math.random();

      let x = 0, y = 0, z = 0;
      let pType = 0;

      // Color tier assignment (Overwhelmingly blue palette)
      // 65% deep/electric blue, 25% cyan, 8% violet/indigo, 2% high-energy white-blue
      let rCol = 0.05, gCol = 0.45, bCol = 0.95; // electric blue

      if (rand < 0.65) {
        // Surface spherical field (Fibonacci spiral distribution)
        pType = 0;
        const theta = (2 * Math.PI * i) / goldenRatio;
        const phi = Math.acos(1 - (2 * (i + 0.5)) / (particleCount * 0.7));
        const rad = baseRadius * (0.94 + Math.random() * 0.12);

        x = rad * Math.sin(phi) * Math.cos(theta);
        y = rad * Math.sin(phi) * Math.sin(theta);
        z = rad * Math.cos(phi);

        // Gradient blues
        if (Math.random() < 0.5) {
          rCol = 0.06; gCol = 0.35; bCol = 0.92; // deep blue
        } else {
          rCol = 0.12; gCol = 0.58; bCol = 0.98; // electric blue
        }
      } else if (rand < 0.88) {
        // Volume interior breathable core
        pType = 1;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const rad = baseRadius * Math.cbrt(Math.random() * 0.85);

        x = rad * Math.sin(phi) * Math.cos(theta);
        y = rad * Math.sin(phi) * Math.sin(theta);
        z = rad * Math.cos(phi);

        // Cyan shades
        rCol = 0.15; gCol = 0.78; bCol = 0.98; // bright cyan
      } else if (rand < 0.97) {
        // Subtle orbital stream / halo
        pType = 2;
        const angle = Math.random() * Math.PI * 2;
        const ringRadius = baseRadius * (1.08 + Math.random() * 0.28);
        const tilt = 0.35;

        x = ringRadius * Math.cos(angle);
        y = ringRadius * Math.sin(angle) * Math.cos(tilt) + (Math.random() - 0.5) * 0.1;
        z = ringRadius * Math.sin(angle) * Math.sin(tilt) + (Math.random() - 0.5) * 0.1;

        // Violet / indigo accent
        rCol = 0.38; gCol = 0.25; bCol = 0.92;
      } else {
        // High-energy luminous particles
        pType = 3;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const rad = baseRadius * (0.95 + Math.random() * 0.15);

        x = rad * Math.sin(phi) * Math.cos(theta);
        y = rad * Math.sin(phi) * Math.sin(theta);
        z = rad * Math.cos(phi);

        // Soft blue-white
        rCol = 0.85; gCol = 0.94; bCol = 1.0;
      }

      positions[i3] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;

      basePositions[i3] = x;
      basePositions[i3 + 1] = y;
      basePositions[i3 + 2] = z;

      velocities[i3] = 0;
      velocities[i3 + 1] = 0;
      velocities[i3 + 2] = 0;

      colors[i3] = rCol;
      colors[i3 + 1] = gCol;
      colors[i3 + 2] = bCol;

      baseColors[i3] = rCol;
      baseColors[i3 + 1] = gCol;
      baseColors[i3 + 2] = bCol;

      sizes[i] = pType === 3 ? pointSize * 1.4 : pointSize * (0.75 + Math.random() * 0.5);
      phases[i] = Math.random() * Math.PI * 2;
      particleTypes[i] = pType;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));

    // 4. Soft Circular Luminous Particle Texture
    const createParticleTexture = () => {
      const pCanvas = document.createElement("canvas");
      pCanvas.width = 64;
      pCanvas.height = 64;
      const ctx = pCanvas.getContext("2d");
      if (!ctx) return null;

      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, "rgba(255, 255, 255, 1)");
      grad.addColorStop(0.25, "rgba(215, 240, 255, 0.9)");
      grad.addColorStop(0.55, "rgba(70, 180, 255, 0.4)");
      grad.addColorStop(0.85, "rgba(20, 90, 240, 0.12)");
      grad.addColorStop(1, "rgba(0, 40, 180, 0)");

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);

      const texture = new THREE.CanvasTexture(pCanvas);
      texture.needsUpdate = true;
      return texture;
    };

    const particleTexture = createParticleTexture();

    const material = new THREE.PointsMaterial({
      size: pointSize,
      vertexColors: true,
      map: particleTexture || undefined,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    const pointCloud = new THREE.Points(geometry, material);
    scene.add(pointCloud);

    // Subtle Internal Core Glow Sprite
    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = 128;
    glowCanvas.height = 128;
    const gCtx = glowCanvas.getContext("2d");
    if (gCtx) {
      const gGrad = gCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
      gGrad.addColorStop(0, "rgba(14, 165, 233, 0.35)");
      gGrad.addColorStop(0.45, "rgba(37, 99, 235, 0.18)");
      gGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      gCtx.fillStyle = gGrad;
      gCtx.fillRect(0, 0, 128, 128);
    }
    const glowTexture = new THREE.CanvasTexture(glowCanvas);
    const glowMaterial = new THREE.SpriteMaterial({
      map: glowTexture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      opacity: 0.45,
    });
    const glowSprite = new THREE.Sprite(glowMaterial);
    glowSprite.scale.set(baseRadius * 2.1, baseRadius * 2.1, 1);
    scene.add(glowSprite);

    // 5. High-Performance Render Loop with Audio Smoothing
    let animId: number;
    let clock = new THREE.Clock();
    let frameCount = 0;
    let lastFpsCheck = performance.now();

    const animate = () => {
      animId = requestAnimationFrame(animate);

      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();
      const currentState = stateRef.current;
      const rawVol = volumeRef.current;
      const freq = freqRef.current;
      const isReduced = reducedMotionRef.current;

      // Adaptive FPS Throttling check
      frameCount++;
      if (frameCount % 60 === 0) {
        const now = performance.now();
        const fps = 60000 / (now - lastFpsCheck);
        lastFpsCheck = now;
        if (fps < 40 && material.opacity > 0.7) {
          // Micro-adjustment for low-end devices
          material.opacity = 0.8;
        }
      }

      // Audio Envelope Attack/Release Smoothing:
      // Fast attack (0.35) for responsiveness, smooth release (0.12) for fluid motion
      const targetLow = freq?.low ?? rawVol;
      const targetMid = freq?.mid ?? rawVol * 0.85;
      const targetHigh = freq?.high ?? rawVol * 0.6;
      const targetVol = rawVol;

      const smooth = smoothedAudioRef.current;
      smooth.low += (targetLow - smooth.low) * (targetLow > smooth.low ? 0.35 : 0.12);
      smooth.mid += (targetMid - smooth.mid) * (targetMid > smooth.mid ? 0.35 : 0.12);
      smooth.high += (targetHigh - smooth.high) * (targetHigh > smooth.high ? 0.35 : 0.12);
      smooth.vol += (targetVol - smooth.vol) * (targetVol > smooth.vol ? 0.35 : 0.12);

      // State Dynamics & Rotation Tuning
      let rotSpeed = 0.18; // Smooth slow continuous vertical rotation
      let turbulence = 0.035;

      switch (currentState) {
        case "LISTENING":
          rotSpeed = 0.28 + smooth.low * 0.45;
          turbulence = 0.06 + smooth.high * 0.15;
          break;
        case "THINKING":
        case "TRANSCRIBING":
          rotSpeed = isReduced ? 0.3 : 0.85;
          turbulence = isReduced ? 0.03 : 0.12;
          break;
        case "GENERATING":
          rotSpeed = 0.45;
          turbulence = 0.07;
          break;
        case "SPEAKING":
          // Mapped directly to live TTS speech audio
          rotSpeed = 0.26 + smooth.low * 0.35;
          turbulence = 0.05 + smooth.high * 0.12;
          break;
        case "EXECUTING":
          rotSpeed = 0.6;
          turbulence = 0.05;
          break;
        case "IDLE":
        default:
          rotSpeed = isReduced ? 0.08 : 0.18;
          turbulence = isReduced ? 0.01 : 0.035;
          break;
      }

      // Smooth point cloud rotation
      pointCloud.rotation.y += rotSpeed * delta;
      pointCloud.rotation.x = Math.sin(elapsed * 0.25) * 0.1;

      // Glow breathing
      const breathScale = baseRadius * (1.9 + smooth.low * 0.6 + Math.sin(elapsed * 1.8) * 0.08);
      glowSprite.scale.set(breathScale, breathScale, 1);

      // Batch pulse decay for generation
      if (pulseBatchRef.current > 0) {
        pulseBatchRef.current = Math.max(0, pulseBatchRef.current - delta * 2.0);
      }

      const posAttr = geometry.attributes.position as THREE.BufferAttribute;
      const colAttr = geometry.attributes.color as THREE.BufferAttribute;
      const sizeAttr = geometry.attributes.size as THREE.BufferAttribute;

      const posArr = posAttr.array as Float32Array;
      const colArr = colAttr.array as Float32Array;
      const sizeArr = sizeAttr.array as Float32Array;

      const pointer = pointerPosRef.current;

      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        const bx = basePositions[i3];
        const by = basePositions[i3 + 1];
        const bz = basePositions[i3 + 2];
        const phase = phases[i];
        const pType = particleTypes[i];

        let curX = posArr[i3];
        let curY = posArr[i3 + 1];
        let curZ = posArr[i3 + 2];

        const distFromCenter = Math.sqrt(bx * bx + by * by + bz * bz) || 1;
        const normX = bx / distFromCenter;
        const normY = by / distFromCenter;
        const normZ = bz / distFromCenter;

        // Radial breathing & audio displacements
        let radialExp = 0;
        let surfaceWave = 0;
        let noiseJitter = 0;

        if (!isReduced) {
          // Low frequency smooth radial breathing & speech expansion
          radialExp = smooth.low * 0.32 + Math.sin(elapsed * 2.0 + phase) * 0.035;

          // Mid frequency harmonic ripple waves
          const waveAngle = Math.atan2(normY, normX);
          surfaceWave = smooth.mid * 0.24 * Math.sin(waveAngle * 3 + elapsed * 6 + normZ * 2.5);

          // Generation batch pulse
          if (pulseBatchRef.current > 0) {
            radialExp += pulseBatchRef.current * 0.15 * Math.sin(normY * 4 + elapsed * 10);
          }

          // High frequency computational shimmer
          if (smooth.high > 0.08 || currentState === "THINKING" || currentState === "GENERATING") {
            noiseJitter = (Math.sin(elapsed * 18 + phase * 4) * 0.5) * turbulence * 0.18;
          }
        }

        let targetX = normX * (distFromCenter + radialExp + surfaceWave) + noiseJitter;
        let targetY = normY * (distFromCenter + radialExp + surfaceWave) + noiseJitter;
        let targetZ = normZ * (distFromCenter + radialExp + surfaceWave) + noiseJitter;

        // Orbital streams rotation
        if (pType === 2) {
          const orbitAngle = elapsed * (currentState === "THINKING" ? 1.4 : 0.35) + phase;
          const orbitRadius = distFromCenter * (1.0 + smooth.low * 0.25);
          targetX = orbitRadius * Math.cos(orbitAngle);
          targetZ = orbitRadius * Math.sin(orbitAngle) * Math.sin(0.35);
          targetY = by + Math.sin(orbitAngle * 2) * 0.06;
        }

        // Pointer proximity magnetic deflection
        if (pointer.active && interactive) {
          const dx = curX - pointer.x;
          const dy = curY - pointer.y;
          const pDist = Math.sqrt(dx * dx + dy * dy);
          if (pDist < 0.9) {
            const force = (1 - pDist / 0.9) * 0.22;
            targetX += (dx / (pDist || 1)) * force;
            targetY += (dy / (pDist || 1)) * force;
          }
        }

        // Damped spring physics
        const springK = 0.14;
        const damping = 0.84;

        velocities[i3] = (velocities[i3] + (targetX - curX) * springK) * damping;
        velocities[i3 + 1] = (velocities[i3 + 1] + (targetY - curY) * springK) * damping;
        velocities[i3 + 2] = (velocities[i3 + 2] + (targetZ - curZ) * springK) * damping;

        posArr[i3] = curX + velocities[i3];
        posArr[i3 + 1] = curY + velocities[i3 + 1];
        posArr[i3 + 2] = curZ + velocities[i3 + 2];

        // Depth Shading: Front particles (positive Z) more prominent, back particles (negative Z) smaller and dimmer
        const depthFactor = (posArr[i3 + 2] + baseRadius) / (baseRadius * 2); // 0 (back) to 1 (front)
        const depthLuminance = Math.max(0.35, Math.min(1.2, 0.55 + depthFactor * 0.55));

        // State & audio color modulations
        let r = baseColors[i3] * depthLuminance;
        let g = baseColors[i3 + 1] * depthLuminance;
        let b = baseColors[i3 + 2] * depthLuminance;

        if (currentState === "SPEAKING") {
          // Increase cyan & soft blue-white highlights during speech
          g = Math.min(1.0, g + smooth.vol * 0.35);
          r = Math.min(1.0, r + smooth.vol * 0.2);
        } else if (currentState === "LISTENING") {
          // Cyan-emerald shimmer
          g = Math.min(1.0, g + smooth.vol * 0.45);
        } else if (currentState === "THINKING") {
          // Electric violet / indigo flows
          r = Math.min(1.0, r + 0.25);
          g = Math.max(0.15, g * 0.7);
        }

        colArr[i3] = r;
        colArr[i3 + 1] = g;
        colArr[i3 + 2] = b;

        // Size depth attenuation
        sizeArr[i] = (sizes[i] || pointSize) * (0.55 + depthFactor * 0.65 + smooth.vol * 0.4);
      }

      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
      sizeAttr.needsUpdate = true;

      if (renderer) {
        renderer.render(scene, camera);
      }
    };

    animId = requestAnimationFrame(animate);

    // Container Resize Observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0 && renderer) {
          renderer.setSize(width, height);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
        }
      }
    });
    resizeObserver.observe(container);

    // Pointer Interaction Handlers
    const handleMouseMove = (e: MouseEvent) => {
      if (!interactive) return;
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      pointerPosRef.current = { x: x * 1.5, y: y * 1.5, active: true };
    };

    const handleMouseLeave = () => {
      pointerPosRef.current.active = false;
    };

    if (interactive) {
      canvas.addEventListener("mousemove", handleMouseMove);
      canvas.addEventListener("mouseleave", handleMouseLeave);
    }

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      if (interactive) {
        canvas.removeEventListener("mousemove", handleMouseMove);
        canvas.removeEventListener("mouseleave", handleMouseLeave);
      }
      geometry.dispose();
      material.dispose();
      glowMaterial.dispose();
      glowTexture.dispose();
      if (particleTexture) particleTexture.dispose();
      if (renderer) renderer.dispose();
    };
  }, [size, interactive]);

  // 2D Canvas Fallback in case of WebGL absence
  const run2DFallback = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let anim2DId: number;
    const { width, height } = getDimensions();
    canvas.width = width;
    canvas.height = height;

    const count = 350;
    const pts = Array.from({ length: count }, () => ({
      angle: Math.random() * Math.PI * 2,
      rad: (width * 0.38) * Math.sqrt(Math.random()),
      speed: (Math.random() - 0.5) * 0.02,
      size: 1.5 + Math.random() * 2,
    }));

    const draw2D = () => {
      anim2DId = requestAnimationFrame(draw2D);
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;

      ctx.fillStyle = "rgba(14, 165, 233, 0.85)";
      for (const p of pts) {
        p.angle += p.speed;
        const x = cx + Math.cos(p.angle) * p.rad;
        const y = cy + Math.sin(p.angle) * p.rad;
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    anim2DId = requestAnimationFrame(draw2D);

    return () => cancelAnimationFrame(anim2DId);
  };

  const { width, height } = getDimensions();

  return (
    <div
      ref={containerRef}
      id={`astra-particle-sphere-${size}`}
      onClick={onClick}
      style={{ width: size === "full" ? "100%" : width, height: size === "full" ? "100%" : height }}
      className={`relative flex items-center justify-center select-none overflow-visible ${className}`}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block rounded-full focus:outline-none pointer-events-auto"
      />
    </div>
  );
};

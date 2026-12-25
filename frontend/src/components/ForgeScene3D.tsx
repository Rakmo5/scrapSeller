import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface ForgeScene3DProps {
  status: 'idle' | 'queued' | 'running' | 'completed' | 'failed';
  progressPct: number;
  hasSource: boolean;
  hasTarget: boolean;
  outputFileCount: number;
}

export function ForgeScene3D({
  status,
  progressPct,
  hasSource,
  hasTarget,
  outputFileCount,
}: ForgeScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ status, progressPct, hasSource, hasTarget, outputFileCount });
  stateRef.current = { status, progressPct, hasSource, hasTarget, outputFileCount };
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(220, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 8.2);
    camera.lookAt(0, 0, 0);

    // Lighting
    scene.add(new THREE.AmbientLight(0x8bb8ff, 0.9));
    const cyanLight = new THREE.PointLight(0x38bdf8, 4.5, 25);
    cyanLight.position.set(0, 2.5, 3.5);
    scene.add(cyanLight);

    const violetLight = new THREE.PointLight(0x818cf8, 3.5, 25);
    violetLight.position.set(-4, -1.5, 2);
    scene.add(violetLight);

    const emeraldLight = new THREE.PointLight(0x22c55e, 3.0, 20);
    emeraldLight.position.set(4, 1.5, 2.5);
    scene.add(emeraldLight);

    // Subtle spatial floor grid
    const grid = new THREE.GridHelper(16, 24, 0x1e3a5f, 0x111b2e);
    grid.position.y = -1.65;
    scene.add(grid);

    // 1. LEFT: Source Repo Wireframe Sphere
    const sourceGroup = new THREE.Group();
    sourceGroup.position.set(-3.1, 0, 0);
    const srcGeo = new THREE.IcosahedronGeometry(0.95, 1);
    const srcWire = new THREE.Mesh(
      srcGeo,
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.72 }),
    );
    const srcInner = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.52, 0),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.7, roughness: 0.25, metalness: 0.8 }),
    );
    sourceGroup.add(srcWire, srcInner);
    scene.add(sourceGroup);

    // 2. CENTER: AI Extractor Crystalline Core + Gyroscope Rings
    const coreGroup = new THREE.Group();
    const coreCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.88, 0),
      new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x4f46e5,
        emissiveIntensity: 0.85,
        roughness: 0.12,
        metalness: 0.85,
        transparent: true,
        opacity: 0.92,
      }),
    );
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.35, 0.032, 16, 80),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7, metalness: 0.9, roughness: 0.2 }),
    );
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.62, 0.025, 16, 80),
      new THREE.MeshStandardMaterial({ color: 0x818cf8, emissive: 0x4f46e5, emissiveIntensity: 0.6, metalness: 0.9, roughness: 0.2 }),
    );
    ring2.rotation.x = Math.PI / 3;
    coreGroup.add(coreCrystal, ring1, ring2);
    scene.add(coreGroup);

    // 3. RIGHT: Isolated Module Cube + Optional Target Alignment Ring
    const moduleGroup = new THREE.Group();
    moduleGroup.position.set(3.1, 0, 0);
    const modCube = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 1.22, 1.22),
      new THREE.MeshStandardMaterial({
        color: 0x6366f1,
        emissive: 0x1e1b4b,
        emissiveIntensity: 0.7,
        roughness: 0.18,
        metalness: 0.85,
        transparent: true,
        opacity: 0.88,
      }),
    );
    const modCage = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 1.36, 1.36),
      new THREE.MeshBasicMaterial({ color: 0x94a3b8, wireframe: true, transparent: true, opacity: 0.55 }),
    );
    const targetRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.035, 12, 64),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.9 }),
    );
    targetRing.rotation.x = Math.PI / 2.2;
    targetRing.visible = false;
    moduleGroup.add(modCube, modCage, targetRing);
    scene.add(moduleGroup);

    // 4. Data Stream Particles flowing Left -> Center -> Right
    const PARTICLE_COUNT = 90;
    const pPositions = new Float32Array(PARTICLE_COUNT * 3);
    const pProgress = new Float32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      pProgress[i] = Math.random();
      pPositions[i * 3] = -3.1 + pProgress[i] * 6.2;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 0.6;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 0.6;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.09, transparent: true, opacity: 0.85 });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Mouse parallax & drag interaction
    let targetRotX = 0.08;
    let targetRotY = 0;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (isDragging) {
        targetRotY += (e.clientX - lastX) * 0.008;
        targetRotX = Math.max(-0.5, Math.min(0.6, targetRotX + (e.clientY - lastY) * 0.006));
        lastX = e.clientX;
        lastY = e.clientY;
      } else {
        const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 0.45;
        const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 0.25;
        targetRotY = nx;
        targetRotX = 0.08 + ny;
      }
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(220, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;
      const st = stateRef.current;

      const isActive = st.status === 'queued' || st.status === 'running';
      const isDone = st.status === 'completed';
      const speed = isActive ? 2.6 + (st.progressPct / 100) * 2.4 : isDone ? 1.15 : 0.75;

      // Smooth camera orbit from pointer
      camera.position.x += (Math.sin(targetRotY) * 8.2 - camera.position.x) * 0.06;
      camera.position.y += (1.35 + targetRotX * 2.2 - camera.position.y) * 0.06;
      camera.lookAt(0, 0, 0);

      // Source Sphere animation
      sourceGroup.rotation.y += dt * 0.45 * speed;
      sourceGroup.rotation.x += dt * 0.22 * speed;
      sourceGroup.position.y = Math.sin(t * 1.4) * 0.1;
      (srcWire.material as THREE.MeshBasicMaterial).opacity = st.hasSource || isActive ? 0.92 : 0.45;

      // Core Crystal + Gyroscope
      coreCrystal.rotation.y -= dt * 0.9 * speed;
      coreCrystal.rotation.z = Math.sin(t * 1.2) * 0.2;
      ring1.rotation.x += dt * 0.8 * speed;
      ring1.rotation.y += dt * 0.5 * speed;
      ring2.rotation.y -= dt * 0.9 * speed;
      ring2.rotation.z += dt * 0.4 * speed;
      coreGroup.position.y = Math.sin(t * 1.8 + 1) * 0.12;

      // Extracted Module Cube
      moduleGroup.rotation.y += dt * (isDone ? 0.85 : 0.45) * speed;
      moduleGroup.rotation.x = Math.sin(t * 1.1) * 0.15;
      moduleGroup.position.y = Math.sin(t * 1.5 + 2) * 0.1;
      targetRing.visible = st.hasTarget;
      targetRing.rotation.z += dt * 1.1;

      const cubeMat = modCube.material as THREE.MeshStandardMaterial;
      if (isDone) {
        cubeMat.color.setHex(0x22c55e);
        cubeMat.emissive.setHex(0x15803d);
        cubeMat.emissiveIntensity = 1.1;
        pMat.color.setHex(0x4ade80);
      } else if (st.status === 'failed') {
        cubeMat.color.setHex(0xef4444);
        cubeMat.emissive.setHex(0x991b1b);
        pMat.color.setHex(0xf87171);
      } else if (isActive) {
        cubeMat.color.setHex(0x38bdf8);
        cubeMat.emissive.setHex(0x0284c7);
        cubeMat.emissiveIntensity = 1.0;
        pMat.color.setHex(0x38bdf8);
      } else {
        cubeMat.color.setHex(0x6366f1);
        cubeMat.emissive.setHex(0x1e1b4b);
        cubeMat.emissiveIntensity = 0.7;
        pMat.color.setHex(0x818cf8);
      }

      // Stream particles from source (-3.1) -> core (0) -> module (+3.1)
      const posAttr = pGeo.getAttribute('position') as THREE.BufferAttribute;
      const flowSpeed = isActive ? 0.75 : isDone ? 0.45 : 0.22;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        pProgress[i] = (pProgress[i] + dt * flowSpeed) % 1.0;
        const x = -3.1 + pProgress[i] * 6.2;
        const arch = Math.sin(pProgress[i] * Math.PI) * 0.45;
        const phase = i * 0.7 + t * 3.0;
        posAttr.setXYZ(
          i,
          x,
          Math.sin(phase) * 0.22 + arch * (i % 2 === 0 ? 1 : -0.4),
          Math.cos(phase) * 0.22,
        );
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="forge-fallback">
        <img src="/assets/hero-forge.png" alt="scrapSellerAI 3D Forge" />
      </div>
    );
  }

  return <div ref={mountRef} className="forge-canvas-wrap" title="Drag or move cursor to orbit 3D Forge" />;
}

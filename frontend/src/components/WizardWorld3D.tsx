import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export type WizardStage = 'exterior' | 'hall_request' | 'hall_byok' | 'casting' | 'complete';

interface WizardWorld3DProps {
  stage: WizardStage;
  progressPct: number;
  onDoorClick: () => void;
}

function createDoorSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  // Dark carved plaque background
  ctx.fillStyle = '#14192b';
  ctx.fillRect(0, 0, 512, 192);

  // Brass / arcane border
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 172);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 472, 152);

  // Title text
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('scrapSeller Wizard', 256, 82);

  ctx.fillStyle = '#7dd3fc';
  ctx.font = '600 20px Inter, sans-serif';
  ctx.fillText('✦ CLICK DOOR TO ENTER ✦', 256, 136);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function WizardWorld3D({ stage, progressPct, onDoorClick }: WizardWorld3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<WizardStage>(stage);
  const progressRef = useRef<number>(progressPct);
  const onDoorClickRef = useRef(onDoorClick);
  stageRef.current = stage;
  progressRef.current = progressPct;
  onDoorClickRef.current = onDoorClick;

  const [doorHovered, setDoorHovered] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglFailed(true);
      return;
    }

    const w = Math.max(320, container.clientWidth);
    const h = Math.max(320, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060913);
    scene.fog = new THREE.FogExp2(0x060913, 0.028);

    const camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 150);
    camera.position.set(2.4, 2.5, 13.5);

    // ── Lighting ─────────────────────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0x6d83b8, 0.9));
    const moonLight = new THREE.DirectionalLight(0x93c5fd, 1.3);
    moonLight.position.set(8, 16, 12);
    scene.add(moonLight);

    const porchGlow = new THREE.PointLight(0xf59e0b, 4.5, 14);
    porchGlow.position.set(0, 2.7, 4.2);
    scene.add(porchGlow);

    const hallWarmLight = new THREE.PointLight(0xfbbf24, 5.5, 22);
    hallWarmLight.position.set(0, 5.2, -7.5);
    scene.add(hallWarmLight);

    const orbLight = new THREE.PointLight(0x38bdf8, 6.0, 18);
    orbLight.position.set(0, 2.3, -8.0);
    scene.add(orbLight);

    // ── Ground, Cobblestone Path & Starry Arcane Sky ─────────────────────────────
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({ color: 0x0b1120, roughness: 0.95 }),
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    const pathMat = new THREE.MeshStandardMaterial({ color: 0x1f293d, roughness: 0.85 });
    for (let i = 0; i < 10; i++) {
      const stone = new THREE.Mesh(new THREE.BoxGeometry(2.1 - (i % 2) * 0.25, 0.08, 0.72), pathMat);
      stone.position.set((i % 2 === 0 ? -0.06 : 0.06), 0.04, 11.2 - i * 0.92);
      scene.add(stone);
    }

    // Floating fireflies / arcane motes
    const MOTE_COUNT = 180;
    const motePos = new Float32Array(MOTE_COUNT * 3);
    for (let i = 0; i < MOTE_COUNT; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 28;
      motePos[i * 3 + 1] = 0.4 + Math.random() * 9.5;
      motePos[i * 3 + 2] = 14 - Math.random() * 30;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.09, transparent: true, opacity: 0.78 }),
    );
    scene.add(motes);

    // ── 1. WIZARD'S HOUSE EXTERIOR (z from +2.5 to -2.5) ─────────────────────────
    const houseGroup = new THREE.Group();
    scene.add(houseGroup);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const timberMat = new THREE.MeshStandardMaterial({ color: 0x3b271c, roughness: 0.8 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.7 });
    const windowGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
    });

    // Left wall, right wall, upper front facade (leaving doorway cutout open!)
    const leftFrontWall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.4, 0.5), stoneMat);
    leftFrontWall.position.set(-2.7, 2.2, 2.2);
    const rightFrontWall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.4, 0.5), stoneMat);
    rightFrontWall.position.set(2.7, 2.2, 2.2);
    const topFrontWall = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 0.5), stoneMat);
    topFrontWall.position.set(0, 3.75, 2.2);
    houseGroup.add(leftFrontWall, rightFrontWall, topFrontWall);

    // Side walls extending backward to enclose the Grand Hall
    const leftHallWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.2, 16), stoneMat);
    leftHallWall.position.set(-4.3, 2.6, -5.5);
    const rightHallWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.2, 16), stoneMat);
    rightHallWall.position.set(4.3, 2.6, -5.5);
    const backHallWall = new THREE.Mesh(new THREE.BoxGeometry(9.2, 5.8, 0.5), stoneMat);
    backHallWall.position.set(0, 2.9, -13.3);
    const hallFloor = new THREE.Mesh(
      new THREE.BoxGeometry(9.0, 0.14, 16),
      new THREE.MeshStandardMaterial({ color: 0x131b2e, roughness: 0.7 }),
    );
    hallFloor.position.set(0, 0.07, -5.5);
    houseGroup.add(leftHallWall, rightHallWall, backHallWall, hallFloor);

    // Steep Wizard Roof + Arcane Spire Tower
    const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(6.4, 4.2, 4), roofMat);
    mainRoof.position.set(0, 6.4, -0.8);
    mainRoof.rotation.y = Math.PI / 4;
    houseGroup.add(mainRoof);

    const sideTower = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.55, 6.2, 12), stoneMat);
    sideTower.position.set(-3.6, 3.1, 0.6);
    const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3.1, 12), roofMat);
    towerRoof.position.set(-3.6, 7.6, 0.6);
    const towerOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.5 }),
    );
    towerOrb.position.set(-3.6, 9.5, 0.6);
    houseGroup.add(sideTower, towerRoof, towerOrb);

    // Glowing front arched windows
    for (const wx of [-2.6, 2.6]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.35, 0.12), windowGlowMat);
      win.position.set(wx, 2.4, 2.46);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.52, 0.08), timberMat);
      frame.position.set(wx, 2.4, 2.42);
      houseGroup.add(frame, win);
    }

    // Porch Lanterns flanking the doorway
    for (const lx of [-1.45, 1.45]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.6, 0.14), timberMat);
      post.position.set(lx, 1.3, 2.65);
      const lantern = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.2, 0),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 2.0 }),
      );
      lantern.position.set(lx, 2.75, 2.65);
      houseGroup.add(post, lantern);
    }

    // ── INTERACTIVE HINGED OAK DOOR WITH "scrapSeller Wizard" PLAQUE ─────────────
    const doorFrameMat = new THREE.MeshStandardMaterial({
      color: 0x78350f,
      emissive: 0x000000,
      roughness: 0.6,
    });
    const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.22, 0.62), doorFrameMat);
    doorFrameTop.position.set(0, 3.12, 2.22);
    houseGroup.add(doorFrameTop);

    const doorPivot = new THREE.Group();
    doorPivot.position.set(-1.1, 0, 2.22); // hinged at left jamb
    houseGroup.add(doorPivot);

    const doorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 3.05, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.65, metalness: 0.15 }),
    );
    doorMesh.position.set(1.1, 1.525, 0);
    doorMesh.name = 'wizard_door';
    doorPivot.add(doorMesh);

    const doorKnob = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.7, metalness: 0.9, roughness: 0.2 }),
    );
    doorKnob.position.set(1.92, 1.45, 0.14);
    doorKnob.name = 'wizard_door';
    doorPivot.add(doorKnob);

    const signPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.78, 0.66),
      new THREE.MeshBasicMaterial({ map: createDoorSignTexture() }),
    );
    signPlaque.position.set(1.1, 2.28, 0.11);
    signPlaque.name = 'wizard_door';
    doorPivot.add(signPlaque);

    // Glowing arcane outline around the door when hovered
    const doorOutline = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 3.14, 0.06),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.35 }),
    );
    doorOutline.position.set(1.1, 1.55, 0.12);
    doorOutline.name = 'wizard_door';
    doorPivot.add(doorOutline);

    // ── 2. TECHY HUMAN AVATAR WITH GLASSES (standing outside at z=6.6) ─────────
    const humanGroup = new THREE.Group();
    humanGroup.position.set(-0.65, 0, 6.6);
    scene.add(humanGroup);

    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const hoodieMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.6 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.8 });
    const glassesFrameMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.6, metalness: 0.8 });

    // Legs
    for (const lx of [-0.15, 0.15]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.78, 10), pantsMat);
      leg.position.set(lx, 0.39, 0);
      humanGroup.add(leg);
    }
    // Hoodie torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.82, 12), hoodieMat);
    torso.position.set(0, 1.18, 0);
    const hoodieGlow = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.025, 8, 24), trimMat);
    hoodieGlow.rotation.x = Math.PI / 2;
    hoodieGlow.position.set(0, 1.56, 0);
    humanGroup.add(torso, hoodieGlow);

    // Arms + glowing mini-laptop in hand
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.66, 10), hoodieMat);
    leftArm.position.set(-0.38, 1.18, 0);
    leftArm.rotation.z = 0.2;
    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.66, 10), hoodieMat);
    rightArm.position.set(0.36, 1.18, 0.12);
    rightArm.rotation.x = -0.6;
    const laptop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.24), trimMat);
    laptop.position.set(0.34, 1.05, 0.36);
    humanGroup.add(leftArm, rightArm, laptop);

    // Head + Hair + GLASSES
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.82, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 20), skinMat);
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat,
    );
    hair.position.y = 0.03;
    // Glasses rims facing -Z (toward the wizard house) and +Z readable from camera
    for (const gx of [-0.09, 0.09]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.015, 8, 20), glassesFrameMat);
      rim.position.set(gx, 0.02, -0.24);
      headGroup.add(rim);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.016, 0.02), glassesFrameMat);
    bridge.position.set(0, 0.02, -0.24);
    headGroup.add(head, hair, bridge);
    humanGroup.add(headGroup);

    // ── 3. INSIDE THE WIZARD'S GRAND HALL (z around -7.5 to -11) ────────────────
    const hallGroup = new THREE.Group();
    scene.add(hallGroup);

    // Stone pillars + floating spellbooks along hall walls
    for (const px of [-3.6, 3.6]) {
      for (const pz of [-2.5, -6.5, -10.5]) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 5.0, 10), stoneMat);
        pillar.position.set(px, 2.5, pz);
        hallGroup.add(pillar);
      }
      // Bookshelves
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.2, 2.4), timberMat);
      shelf.position.set(px > 0 ? 3.85 : -3.85, 1.65, -8.5);
      hallGroup.add(shelf);
    }

    // Arcane Pedestal + Glowing Scrying Orb at (0, 0, -7.8)
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.78, 1.25, 12), stoneMat);
    pedestal.position.set(0, 0.625, -7.8);
    hallGroup.add(pedestal);

    const orbGroup = new THREE.Group();
    orbGroup.position.set(0, 2.05, -7.8);
    hallGroup.add(orbGroup);

    const orbMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.2,
      roughness: 0.1,
      metalness: 0.85,
      transparent: true,
      opacity: 0.9,
    });
    const scryingOrb = new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 32), orbMat);
    const orbRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.03, 12, 64),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.9 }),
    );
    const orbRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.025, 12, 64),
      new THREE.MeshStandardMaterial({ color: 0x818cf8, emissive: 0x4f46e5, emissiveIntensity: 0.8 }),
    );
    orbRing2.rotation.x = Math.PI / 3;

    // Completed floating Module Cube inside/replacing orb
    const forgedCube = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.95, 0.95),
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x15803d,
        emissiveIntensity: 1.1,
        metalness: 0.85,
        roughness: 0.15,
      }),
    );
    forgedCube.visible = false;
    orbGroup.add(scryingOrb, orbRing1, orbRing2, forgedCube);

    // 3D scrapSeller Wizard standing behind/right of the pedestal at (-1.55, 0, -9.2)
    const wizardGroup = new THREE.Group();
    wizardGroup.position.set(-1.55, 0, -9.2);
    wizardGroup.rotation.y = 0.25;
    hallGroup.add(wizardGroup);

    const robeMat = new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.65 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.6 });
    const beardMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });

    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.65, 14), robeMat);
    robe.position.y = 0.825;
    const wizHead = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 18), skinMat);
    wizHead.position.y = 1.85;
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.52, 10), beardMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, 1.52, 0.16);
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.05, 18), hatMat);
    hatBrim.position.y = 2.05;
    const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 16), hatMat);
    hatCone.position.y = 2.48;
    const staffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.25, 8), timberMat);
    staffShaft.position.set(0.52, 1.125, 0.2);
    const staffGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.8 }),
    );
    staffGem.position.set(0.52, 2.34, 0.2);
    wizardGroup.add(robe, wizHead, beard, hatBrim, hatCone, staffShaft, staffGem);

    // ── Camera Fly-Through & Pointer Interaction ─────────────────────────────────
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let parallaxX = 0;
    let parallaxY = 0;

    const camPos = new THREE.Vector3(2.4, 2.5, 13.5);
    const camLook = new THREE.Vector3(0, 1.65, 2.2);
    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();

    const isDoorHit = (e: PointerEvent | MouseEvent): boolean => {
      if (stageRef.current !== 'exterior') return false;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(doorPivot.children, false);
      return hits.length > 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      parallaxX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 0.9;
      parallaxY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 0.45;
      setDoorHovered(isDoorHit(e));
    };

    const onClick = (e: MouseEvent) => {
      if (isDoorHit(e)) {
        onDoorClickRef.current();
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('click', onClick);

    const onResize = () => {
      if (!container) return;
      const nw = Math.max(320, container.clientWidth);
      const nh = Math.max(320, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;
      const curStage = stageRef.current;

      // Determine camera station per narrative stage (Gallery-like fly-through!)
      if (curStage === 'exterior') {
        desiredPos.set(1.8 + parallaxX * 0.8, 2.35 - parallaxY * 0.4, 11.4);
        desiredLook.set(-0.2, 1.55, 2.2);
      } else if (curStage === 'hall_request' || curStage === 'hall_byok') {
        desiredPos.set(0.6 + parallaxX * 0.7, 2.35 - parallaxY * 0.35, -3.4);
        desiredLook.set(-0.4, 1.7, -8.6);
      } else if (curStage === 'casting') {
        desiredPos.set(0.15 + parallaxX * 0.5, 2.25 - parallaxY * 0.3, -4.9);
        desiredLook.set(-0.2, 1.95, -8.2);
      } else {
        // complete
        desiredPos.set(0.5 + parallaxX * 0.6, 2.4 - parallaxY * 0.35, -3.9);
        desiredLook.set(-0.2, 1.85, -8.2);
      }

      camPos.lerp(desiredPos, 1 - Math.exp(-3.2 * dt));
      camLook.lerp(desiredLook, 1 - Math.exp(-3.6 * dt));
      camera.position.copy(camPos);
      camera.lookAt(camLook);

      // Door swings smoothly open once user enters the hall
      const targetDoorAngle = curStage === 'exterior' ? 0 : -Math.PI * 0.62;
      doorPivot.rotation.y += (targetDoorAngle - doorPivot.rotation.y) * (1 - Math.exp(-4.5 * dt));
      (doorOutline.material as THREE.MeshBasicMaterial).opacity =
        curStage === 'exterior' ? 0.3 + 0.25 * Math.sin(t * 3.0) : 0.08;

      // Techy human idle bounce outside / walks up when entering
      const targetHumanZ = curStage === 'exterior' ? 6.6 : 1.8;
      humanGroup.position.z += (targetHumanZ - humanGroup.position.z) * (1 - Math.exp(-2.8 * dt));
      humanGroup.position.y = Math.sin(t * 2.2) * 0.03;
      headGroup.rotation.y = Math.sin(t * 0.9) * 0.14;

      // Wizard gentle idle + staff pulse
      wizardGroup.position.y = Math.sin(t * 1.6) * 0.04;
      staffGem.rotation.y += dt * (curStage === 'casting' ? 4.5 : 1.2);
      towerOrb.rotation.y += dt * 0.9;

      // Scrying Orb & Rings animation
      const orbSpeed = curStage === 'casting' ? 3.2 + (progressRef.current / 100) * 3.0 : 0.9;
      orbGroup.position.y = 2.05 + Math.sin(t * 2.0) * 0.08;
      orbRing1.rotation.x += dt * orbSpeed;
      orbRing1.rotation.y += dt * orbSpeed * 0.7;
      orbRing2.rotation.y -= dt * orbSpeed * 0.8;
      orbRing2.rotation.z += dt * orbSpeed * 0.5;

      if (curStage === 'complete') {
        scryingOrb.visible = false;
        forgedCube.visible = true;
        forgedCube.rotation.y += dt * 0.9;
        forgedCube.rotation.x = Math.sin(t * 1.2) * 0.2;
        orbLight.color.setHex(0x22c55e);
      } else {
        scryingOrb.visible = true;
        forgedCube.visible = false;
        orbLight.color.setHex(curStage === 'casting' ? 0xa855f7 : 0x38bdf8);
        orbMat.emissiveIntensity = curStage === 'casting' ? 1.5 + 0.5 * Math.sin(t * 6) : 1.1;
      }

      // Gentle upward drift of arcane motes
      const attr = moteGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < MOTE_COUNT; i++) {
        let y = attr.getY(i) + dt * 0.22;
        if (y > 10) y = 0.4;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  if (webglFailed) {
    return <div className="wizard-world-fallback" />;
  }

  return (
    <div
      ref={mountRef}
      className="wizard-world-canvas"
      style={{ cursor: doorHovered && stage === 'exterior' ? 'pointer' : 'default' }}
    />
  );
}

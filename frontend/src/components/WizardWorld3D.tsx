import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createWizardTextures } from './wizardTextures';
import {
  animateHumanAvatar,
  animateWizardCharacter,
  buildHumanAvatar,
  buildWizardCharacter,
} from './wizardCharacters';

export type WizardStage = 'exterior' | 'hall_request' | 'hall_byok' | 'casting' | 'complete';

interface WizardWorld3DProps {
  stage: WizardStage;
  progressPct: number;
  onDoorClick: () => void;
}

export const WizardWorld3D: React.FC<WizardWorld3DProps> = ({
  stage,
  progressPct,
  onDoorClick,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<WizardStage>(stage);
  const progressRef = useRef<number>(progressPct);
  const onDoorClickRef = useRef<() => void>(onDoorClick);
  const [doorHovered, setDoorHovered] = useState(false);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    progressRef.current = progressPct;
  }, [progressPct]);

  useEffect(() => {
    onDoorClickRef.current = onDoorClick;
  }, [onDoorClick]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const textures = createWizardTextures();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070a17);
    scene.fog = new THREE.FogExp2(0x080c1c, 0.0175);

    const camera = new THREE.PerspectiveCamera(
      47,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      140
    );
    camera.position.set(0.6, 3.2, 13.8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // Atmospheric Moonlight & Warm Arcane Lighting
    const hemiLight = new THREE.HemisphereLight(0x8bb4ff, 0x161224, 0.72);
    scene.add(hemiLight);

    const moonLight = new THREE.DirectionalLight(0xcbdcff, 1.55);
    moonLight.position.set(11, 18, 14);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(2048, 2048);
    moonLight.shadow.camera.near = 1;
    moonLight.shadow.camera.far = 48;
    moonLight.shadow.camera.left = -14;
    moonLight.shadow.camera.right = 14;
    moonLight.shadow.camera.top = 14;
    moonLight.shadow.camera.bottom = -14;
    moonLight.shadow.bias = -0.0005;
    scene.add(moonLight);

    const porchLampLight = new THREE.PointLight(0xffb454, 4.2, 13, 1.7);
    porchLampLight.position.set(0, 3.55, 2.75);
    scene.add(porchLampLight);

    const hallChandelierLight = new THREE.PointLight(0xffc978, 5.5, 16, 1.4);
    hallChandelierLight.position.set(0, 4.35, -5.8);
    scene.add(hallChandelierLight);

    const orbPointLight = new THREE.PointLight(0x38bdf8, 4.0, 12, 1.5);
    orbPointLight.position.set(0, 2.2, -7.2);
    scene.add(orbPointLight);

    // Shared Architectural PBR Materials
    const stoneMat = new THREE.MeshStandardMaterial({
      map: textures.stoneMap,
      bumpMap: textures.stoneBump,
      bumpScale: 0.08,
      roughness: 0.88,
      metalness: 0.05,
    });
    const darkStoneMat = new THREE.MeshStandardMaterial({
      map: textures.stoneMap,
      bumpMap: textures.stoneBump,
      bumpScale: 0.1,
      color: 0x9aa4c2,
      roughness: 0.9,
    });
    const plasterMat = new THREE.MeshStandardMaterial({
      map: textures.plasterMap,
      bumpMap: textures.plasterBump,
      bumpScale: 0.04,
      roughness: 0.85,
    });
    const timberMat = new THREE.MeshStandardMaterial({
      map: textures.woodMap,
      bumpMap: textures.woodBump,
      bumpScale: 0.06,
      roughness: 0.8,
    });
    const darkTimberMat = new THREE.MeshStandardMaterial({
      map: textures.woodMap,
      bumpMap: textures.woodBump,
      bumpScale: 0.06,
      color: 0x6e5340,
      roughness: 0.84,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      map: textures.roofMap,
      bumpMap: textures.roofBump,
      bumpScale: 0.08,
      roughness: 0.72,
      metalness: 0.14,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      metalness: 0.78,
      roughness: 0.25,
      emissive: 0x713f12,
      emissiveIntensity: 0.18,
    });
    const wroughtIronMat = new THREE.MeshStandardMaterial({
      color: 0x1e222e,
      metalness: 0.7,
      roughness: 0.45,
    });
    const stainedGlassMat = new THREE.MeshStandardMaterial({
      map: textures.stainedGlassMap,
      emissiveMap: textures.stainedGlassMap,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });

    // =========================================================================
    // 1. COURTYARD, COBBLESTONE PLAZA, LANDSCAPE, TREES & PATH LANTERNS
    // =========================================================================
    const meadow = new THREE.Mesh(
      new THREE.CircleGeometry(48, 64),
      new THREE.MeshStandardMaterial({ color: 0x0b1322, roughness: 0.96 })
    );
    meadow.rotation.x = -Math.PI / 2;
    meadow.receiveShadow = true;
    scene.add(meadow);

    const cobblePlaza = new THREE.Mesh(
      new THREE.CylinderGeometry(8.6, 9.0, 0.12, 48),
      new THREE.MeshStandardMaterial({
        map: textures.cobbleMap,
        bumpMap: textures.cobbleBump,
        bumpScale: 0.07,
        roughness: 0.88,
      })
    );
    cobblePlaza.position.set(0, 0.05, 5.2);
    cobblePlaza.receiveShadow = true;
    scene.add(cobblePlaza);

    // Stepping Stones leading to Manor Steps
    for (let i = 0; i < 6; i++) {
      const stepStone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68 - i * 0.02, 0.72, 0.08, 10),
        darkStoneMat
      );
      stepStone.scale.set(1.3, 1, 0.72);
      stepStone.position.set((i % 2 === 0 ? -0.18 : 0.18), 0.12, 8.8 - i * 0.92);
      stepStone.receiveShadow = true;
      scene.add(stepStone);
    }

    // Crescent Moon + Starfield
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(2.1, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    moon.position.set(16, 17, -26);
    scene.add(moon);

    const starCount = 260;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 24 + Math.random() * 26;
      starPos[i * 3] = Math.cos(angle) * dist;
      starPos[i * 3 + 1] = 6 + Math.random() * 24;
      starPos[i * 3 + 2] = Math.sin(angle) * dist - 8;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    scene.add(
      new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ color: 0xdbeafe, size: 0.16, transparent: true, opacity: 0.85 })
      )
    );

    // Stylized Ancient Trees Flanking the Manor
    function buildStylizedTree(x: number, z: number, scale: number): void {
      const tree = new THREE.Group();
      tree.position.set(x, 0, z);
      tree.scale.setScalar(scale);

      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.44, 3.1, 10),
        darkTimberMat
      );
      trunk.position.y = 1.5;
      trunk.castShadow = true;
      tree.add(trunk);

      const foliageMat = new THREE.MeshStandardMaterial({ color: 0x163832, roughness: 0.9 });
      const crowns: Array<[number, number, number, number]> = [
        [0, 3.3, 0, 1.35],
        [-0.75, 2.85, 0.3, 0.95],
        [0.75, 2.95, -0.25, 1.0],
        [0, 4.15, -0.1, 0.92],
      ];
      for (const [cx, cy, cz, r] of crowns) {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), foliageMat);
        bush.position.set(cx, cy, cz);
        bush.castShadow = true;
        tree.add(bush);
      }
      scene.add(tree);
    }

    buildStylizedTree(-8.4, 3.2, 1.15);
    buildStylizedTree(-9.2, -3.5, 1.3);
    buildStylizedTree(8.6, 2.6, 1.1);
    buildStylizedTree(9.4, -4.2, 1.25);

    // Path Wrought-Iron Arcane Lanterns
    function buildLantern(x: number, z: number): void {
      const l = new THREE.Group();
      l.position.set(x, 0, z);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 2.5, 10), wroughtIronMat);
      post.position.y = 1.25;
      post.castShadow = true;
      l.add(post);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.06), wroughtIronMat);
      arm.position.set(x < 0 ? 0.2 : -0.2, 2.45, 0);
      l.add(arm);

      const globe = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18, 1),
        new THREE.MeshStandardMaterial({
          color: 0xfde68a,
          emissive: 0xf59e0b,
          emissiveIntensity: 1.8,
        })
      );
      globe.position.set(x < 0 ? 0.38 : -0.38, 2.24, 0);
      l.add(globe);

      const glow = new THREE.PointLight(0xffb454, 1.8, 7, 1.8);
      glow.position.copy(globe.position);
      l.add(glow);
      scene.add(l);
    }
    buildLantern(-2.8, 5.1);
    buildLantern(2.8, 5.1);

    // =========================================================================
    // 2. GRAND TWO-STORY WIZARD'S MANOR & OBSERVATORY TOWER
    // =========================================================================
    const manorGroup = new THREE.Group();
    scene.add(manorGroup);

    // Raised Stone Manor Plinth & Front Porch Steps
    const foundation = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.42, 14.4), darkStoneMat);
    foundation.position.set(0, 0.21, -4.8);
    foundation.receiveShadow = true;
    manorGroup.add(foundation);

    for (let s = 0; s < 2; s++) {
      const porchStep = new THREE.Mesh(
        new THREE.BoxGeometry(4.2 - s * 0.55, 0.14, 1.2),
        darkStoneMat
      );
      porchStep.position.set(0, 0.07 + s * 0.14, 2.65 - s * 0.45);
      porchStep.receiveShadow = true;
      manorGroup.add(porchStep);
    }

    // Left & Right Ground-Floor Stone Wings flanking the central arched Doorway
    for (const side of [-1, 1]) {
      const frontWing = new THREE.Mesh(new THREE.BoxGeometry(4.45, 4.1, 0.55), stoneMat);
      frontWing.position.set(side * 3.45, 2.25, 1.55);
      frontWing.castShadow = true;
      frontWing.receiveShadow = true;
      manorGroup.add(frontWing);

      // Stone buttress pillar
      const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.68, 4.35, 0.95), darkStoneMat);
      buttress.position.set(side * 5.65, 2.35, 1.6);
      buttress.castShadow = true;
      manorGroup.add(buttress);

      // Ground-floor glowing Stained Glass Lancet Window
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.25, 0.22), darkTimberMat);
      winFrame.position.set(side * 3.45, 2.25, 1.85);
      manorGroup.add(winFrame);

      const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.92), stainedGlassMat);
      glassPane.position.set(side * 3.45, 2.25, 1.97);
      manorGroup.add(glassPane);

      // Side Hall Walls (extending from z = +1.6 back to z = -11.6)
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.4, 13.4), stoneMat);
      sideWall.position.set(side * 5.65, 2.9, -4.95);
      sideWall.receiveShadow = true;
      sideWall.castShadow = true;
      manorGroup.add(sideWall);

      // Interior Stained Glass Windows along side walls
      for (const wz of [-2.4, -6.2, -9.5]) {
        const iWin = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), stainedGlassMat);
        iWin.position.set(side * 5.34, 2.8, wz);
        iWin.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
        manorGroup.add(iWin);
      }
    }

    // Back Grand Hall Wall
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(11.8, 5.4, 0.6), stoneMat);
    backWall.position.set(0, 2.9, -11.6);
    backWall.receiveShadow = true;
    manorGroup.add(backWall);

    // Tall Rose Stained-Glass Window behind the Scrying Orb
    const backRose = new THREE.Mesh(new THREE.CircleGeometry(1.62, 32), stainedGlassMat);
    backRose.position.set(0, 3.35, -11.25);
    manorGroup.add(backRose);
    const backRoseRing = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.12, 12, 32), darkStoneMat);
    backRoseRing.position.set(0, 3.35, -11.23);
    manorGroup.add(backRoseRing);

    // Center Stone Arch Portico around Front Door
    const lintelHeader = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.45, 0.8), darkStoneMat);
    lintelHeader.position.set(0, 4.45, 1.6);
    manorGroup.add(lintelHeader);

    const doorArchTorus = new THREE.Mesh(
      new THREE.TorusGeometry(1.28, 0.24, 12, 24, Math.PI),
      darkStoneMat
    );
    doorArchTorus.position.set(0, 2.45, 1.85);
    manorGroup.add(doorArchTorus);

    // Portico Overhang Gable Roof
    const porchRoof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.5, 4), roofMat);
    porchRoof.position.set(0, 5.3, 2.1);
    porchRoof.rotation.y = Math.PI / 4;
    porchRoof.castShadow = true;
    manorGroup.add(porchRoof);

    // Upper Half-Timbered Second Story (starts above y = 5.4 Grand Hall vaulted ceiling)
    const upperFront = new THREE.Mesh(new THREE.BoxGeometry(12.2, 2.8, 13.8), plasterMat);
    upperFront.position.set(0, 6.8, -4.9);
    upperFront.castShadow = true;
    manorGroup.add(upperFront);

    // Half-Timber Oak Beams across upper facade
    const beamYPositions = [5.45, 6.8, 8.15];
    for (const by of beamYPositions) {
      const hBeam = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.22, 0.26), darkTimberMat);
      hBeam.position.set(0, by, 2.02);
      manorGroup.add(hBeam);
    }
    for (const bx of [-5.8, -3.5, -1.6, 1.6, 3.5, 5.8]) {
      const vBeam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.8, 0.26), darkTimberMat);
      vBeam.position.set(bx, 6.8, 2.02);
      manorGroup.add(vBeam);
    }

    // Upper Bay Windows
    for (const side of [-1, 1]) {
      const bayBox = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.75, 0.75), darkTimberMat);
      bayBox.position.set(side * 3.5, 6.8, 2.18);
      manorGroup.add(bayBox);

      const bayGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.25), stainedGlassMat);
      bayGlass.position.set(side * 3.5, 6.8, 2.57);
      manorGroup.add(bayGlass);
    }

    // Steep Pitched Gable Main Roof
    const mainRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 9.2, 4.6, 4), roofMat);
    mainRoof.position.set(0, 10.35, -4.9);
    mainRoof.rotation.y = Math.PI / 4;
    mainRoof.scale.set(1.1, 1, 1.15);
    mainRoof.castShadow = true;
    manorGroup.add(mainRoof);

    // Tall Wizard Observatory Tower on Right Wing
    const towerGroup = new THREE.Group();
    towerGroup.position.set(6.5, 0, -2.5);
    manorGroup.add(towerGroup);

    const towerShaft = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.25, 9.6, 24), stoneMat);
    towerShaft.position.y = 4.8;
    towerShaft.castShadow = true;
    towerGroup.add(towerShaft);

    const towerCornice = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.05, 0.55, 24), darkStoneMat);
    towerCornice.position.y = 9.75;
    towerGroup.add(towerCornice);

    const towerUpper = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 1.4, 24), plasterMat);
    towerUpper.position.y = 10.6;
    towerGroup.add(towerUpper);

    const towerSpire = new THREE.Mesh(new THREE.ConeGeometry(2.65, 4.6, 24), roofMat);
    towerSpire.position.y = 13.45;
    towerSpire.castShadow = true;
    towerGroup.add(towerSpire);

    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), brassMat);
    finial.position.y = 15.95;
    towerGroup.add(finial);

    // Spiral Tower Stained-Glass Windows
    for (const wy of [4.2, 6.8, 10.6]) {
      const tw = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.45), stainedGlassMat);
      tw.position.set(-1.35, wy, 1.6);
      tw.rotation.y = -0.68;
      towerGroup.add(tw);
    }

    // Left Chimney
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.15, 11.2, 1.15), stoneMat);
    chimney.position.set(-5.8, 5.6, -5.8);
    chimney.castShadow = true;
    manorGroup.add(chimney);

    // =========================================================================
    // 3. CLICKABLE CARVED OAK DOOR + "scrapSeller Wizard" CREST PLAQUE
    // =========================================================================
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-1.12, 0.36, 1.68);
    manorGroup.add(doorPivot);

    const oakDoorMat = new THREE.MeshStandardMaterial({
      map: textures.woodMap,
      bumpMap: textures.woodBump,
      bumpScale: 0.08,
      roughness: 0.72,
    });
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(2.24, 3.25, 0.22), oakDoorMat);
    doorPanel.position.set(1.12, 1.62, 0);
    doorPanel.castShadow = true;
    doorPivot.add(doorPanel);

    // Iron Strap Hinges + Brass Handle Ring
    for (const hy of [0.7, 2.55]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.11, 0.25), wroughtIronMat);
      strap.position.set(0.8, hy, 0.02);
      doorPivot.add(strap);
    }
    const doorRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 10, 20), brassMat);
    doorRing.position.set(1.88, 1.48, 0.15);
    doorPivot.add(doorRing);

    // Carved "scrapSeller Wizard" Door Crest Plaque
    const crestFrame = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.74, 0.06), brassMat);
    crestFrame.position.set(1.12, 2.28, 0.13);
    doorPivot.add(crestFrame);

    const crestFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.76, 0.66),
      new THREE.MeshStandardMaterial({
        map: textures.doorCrestMap,
        emissiveMap: textures.doorCrestMap,
        emissive: new THREE.Color(0x38bdf8),
        emissiveIntensity: 0.28,
        roughness: 0.35,
      })
    );
    crestFace.position.set(1.12, 2.28, 0.17);
    doorPivot.add(crestFace);

    // Generous invisible raycast target for smooth door clicking
    const doorHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 3.6, 0.6),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    doorHitbox.position.set(1.12, 1.75, 0.1);
    doorPivot.add(doorHitbox);

    // =========================================================================
    // 4. GRAND HALL INTERIOR (ARCANE RUG, BOOKSHELVES, CHANDELIER, ORB)
    // =========================================================================
    const hallFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(11.4, 13.0),
      timberMat
    );
    hallFloor.rotation.x = -Math.PI / 2;
    hallFloor.position.set(0, 0.43, -5.0);
    hallFloor.receiveShadow = true;
    manorGroup.add(hallFloor);

    const arcaneRug = new THREE.Mesh(
      new THREE.PlaneGeometry(6.6, 8.2),
      new THREE.MeshStandardMaterial({ map: textures.rugMap, roughness: 0.9 })
    );
    arcaneRug.rotation.x = -Math.PI / 2;
    arcaneRug.position.set(0, 0.445, -6.2);
    arcaneRug.receiveShadow = true;
    manorGroup.add(arcaneRug);

    // Timber Chandelier hanging clearly below the y=5.4 Grand Hall ceiling
    const chandelier = new THREE.Group();
    chandelier.position.set(0, 4.35, -5.8);
    manorGroup.add(chandelier);

    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 8), wroughtIronMat);
    chain.position.y = 0.55;
    chandelier.add(chain);

    const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.07, 10, 28), brassMat);
    wheel.rotation.x = Math.PI / 2;
    chandelier.add(wheel);

    for (let c = 0; c < 6; c++) {
      const ang = (c * Math.PI * 2) / 6;
      const flame = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      flame.position.set(Math.cos(ang) * 1.05, 0.16, Math.sin(ang) * 1.05);
      chandelier.add(flame);
    }

    // Tall Oak Bookshelves with Colored Spellbooks & Potions
    const bookColors = [0x991b1b, 0x1e40af, 0x065f46, 0x7c2d12, 0x581c87, 0xb45309];
    function buildBookshelf(x: number, z: number, rotY: number): void {
      const shelf = new THREE.Group();
      shelf.position.set(x, 0.44, z);
      shelf.rotation.y = rotY;

      const caseMesh = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.6, 0.55), darkTimberMat);
      caseMesh.position.y = 1.8;
      caseMesh.castShadow = true;
      shelf.add(caseMesh);

      for (let row = 0; row < 4; row++) {
        const yBase = 0.55 + row * 0.78;
        const plank = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.08, 0.58), timberMat);
        plank.position.set(0, yBase, 0.04);
        shelf.add(plank);

        for (let b = 0; b < 11; b++) {
          const bkH = 0.42 + ((b * 7 + row * 3) % 5) * 0.045;
          const bk = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, bkH, 0.36),
            new THREE.MeshStandardMaterial({
              color: bookColors[(b + row * 2) % bookColors.length],
              roughness: 0.7,
            })
          );
          bk.position.set(-0.98 + b * 0.19, yBase + 0.04 + bkH * 0.5, 0.12);
          shelf.add(bk);
        }
      }
      manorGroup.add(shelf);
    }

    buildBookshelf(-4.95, -4.4, Math.PI / 2);
    buildBookshelf(-4.95, -8.0, Math.PI / 2);
    buildBookshelf(4.95, -4.4, -Math.PI / 2);
    buildBookshelf(4.95, -8.0, -Math.PI / 2);

    // Ornate Pedestal & Glowing Scrying Orb
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.92, 1.15, 8), darkStoneMat);
    pedestal.position.set(0, 1.0, -7.2);
    pedestal.castShadow = true;
    manorGroup.add(pedestal);

    const pedestalRim = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.06, 10, 8), brassMat);
    pedestalRim.rotation.x = Math.PI / 2;
    pedestalRim.position.set(0, 1.56, -7.2);
    manorGroup.add(pedestalRim);

    const orbGroup = new THREE.Group();
    orbGroup.position.set(0, 2.28, -7.2);
    manorGroup.add(orbGroup);

    const scryingOrbMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.4,
      roughness: 0.08,
      metalness: 0.2,
      transparent: true,
      opacity: 0.9,
    });
    const scryingOrb = new THREE.Mesh(new THREE.SphereGeometry(0.56, 32, 32), scryingOrbMat);
    orbGroup.add(scryingOrb);

    const orbRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.032, 12, 48),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.8 })
    );
    orbGroup.add(orbRing1);

    const orbRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.04, 0.024, 12, 48),
      new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 0.85 })
    );
    orbRing2.rotation.x = Math.PI / 3;
    orbGroup.add(orbRing2);

    // Forged Module Crystal Artifact (revealed on completion)
    const forgedCube = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.68, 0),
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x059669,
        emissiveIntensity: 1.15,
        metalness: 0.35,
        roughness: 0.12,
      })
    );
    forgedCube.visible = false;
    orbGroup.add(forgedCube);

    // =========================================================================
    // 5. DETAILED HUMAN 3D AVATAR & ARCANE WIZARD CHARACTERS
    // =========================================================================
    const humanRig = buildHumanAvatar();
    // Stand at 3/4 angle in front courtyard so glasses/face AND Wizard Manor are both framed cleanly
    humanRig.group.position.set(-2.1, 0.11, 7.6);
    humanRig.group.rotation.y = Math.PI * 0.68;
    scene.add(humanRig.group);

    const wizardRig = buildWizardCharacter();
    wizardRig.group.position.set(-1.95, 0.44, -6.55);
    wizardRig.group.rotation.y = 0.52;
    scene.add(wizardRig.group);

    // Ambient Floating Arcane Firefly Motes
    const moteCount = 90;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 16;
      motePos[i * 3 + 1] = 0.8 + Math.random() * 6.5;
      motePos[i * 3 + 2] = -10 + Math.random() * 20;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({
        color: 0xfde047,
        size: 0.085,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
      })
    );
    scene.add(motes);

    // =========================================================================
    // 6. INTERACTION & SMOOTH CINEMATIC STORY ANIMATION LOOP
    // =========================================================================
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const parallax = { x: 0, y: 0 };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      parallax.x = pointer.x * 0.28;
      parallax.y = pointer.y * 0.14;

      if (stageRef.current === 'exterior') {
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(doorPivot.children, true);
        setDoorHovered(hits.length > 0);
      } else {
        setDoorHovered(false);
      }
    };

    const onClick = (e: MouseEvent) => {
      if (stageRef.current !== 'exterior') return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(doorPivot.children, true);
      if (hits.length > 0) {
        onDoorClickRef.current();
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('click', onClick);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(container.clientHeight, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    const targetCamPos = new THREE.Vector3(0.6, 3.2, 13.8);
    const targetLookAt = new THREE.Vector3(-0.2, 2.7, 0.5);
    const currentLookAt = new THREE.Vector3(-0.2, 2.7, 0.5);

    let doorAngle = 0;
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();
      const curStage = stageRef.current;

      // Camera target per story stage
      if (curStage === 'exterior') {
        targetCamPos.set(2.3 + parallax.x * 1.4, 3.05 + parallax.y * 0.7, 13.6);
        targetLookAt.set(-0.35, 2.75, 0.8);
      } else if (curStage === 'hall_request' || curStage === 'hall_byok') {
        targetCamPos.set(0.35 + parallax.x * 0.45, 2.25 + parallax.y * 0.25, -1.35);
        targetLookAt.set(-0.85, 1.9, -6.8);
      } else if (curStage === 'casting') {
        targetCamPos.set(parallax.x * 0.35, 2.4 + parallax.y * 0.25, -2.9);
        targetLookAt.set(-0.35, 1.85, -7.1);
      } else {
        targetCamPos.set(0.85 + parallax.x * 0.45, 2.35 + parallax.y * 0.25, -3.5);
        targetLookAt.set(-0.25, 1.9, -7.0);
      }

      const smooth = 1 - Math.exp(-3.0 * dt);
      camera.position.lerp(targetCamPos, smooth);
      currentLookAt.lerp(targetLookAt, smooth);
      camera.lookAt(currentLookAt);

      // Door swings open when entering the Wizard's manor
      const desiredDoor = curStage === 'exterior' ? 0 : -Math.PI * 0.62;
      doorAngle += (desiredDoor - doorAngle) * (1 - Math.exp(-4.5 * dt));
      doorPivot.rotation.y = doorAngle;

      // Human walks smoothly up the cobblestone steps when invited inside
      const targetHumanZ = curStage === 'exterior' ? 7.6 : 2.2;
      const targetHumanX = curStage === 'exterior' ? -2.1 : -0.15;
      const targetHumanY = curStage === 'exterior' ? 0.11 : 0.43;
      const targetHumanRotY = curStage === 'exterior' ? Math.PI * 0.68 : Math.PI * 0.96;
      humanRig.group.rotation.y += (targetHumanRotY - humanRig.group.rotation.y) * (1 - Math.exp(-3.2 * dt));
      const distRemaining = Math.hypot(
        targetHumanX - humanRig.group.position.x,
        targetHumanZ - humanRig.group.position.z
      );
      const isWalking = distRemaining > 0.08;
      humanRig.group.position.z += (targetHumanZ - humanRig.group.position.z) * (1 - Math.exp(-2.6 * dt));
      humanRig.group.position.x += (targetHumanX - humanRig.group.position.x) * (1 - Math.exp(-2.6 * dt));
      humanRig.group.position.y += (targetHumanY - humanRig.group.position.y) * (1 - Math.exp(-3.0 * dt));
      animateHumanAvatar(humanRig, t, isWalking);

      // Wizard animation & spell orb energy
      const isCasting = curStage === 'casting';
      animateWizardCharacter(wizardRig, t, isCasting);

      const spinBoost = isCasting ? 2.8 + (progressRef.current / 100) * 3.0 : 0.65;
      orbRing1.rotation.z += dt * 0.9 * spinBoost;
      orbRing1.rotation.y += dt * 0.55 * spinBoost;
      orbRing2.rotation.x -= dt * 0.8 * spinBoost;
      orbRing2.rotation.z += dt * 0.45 * spinBoost;

      if (curStage === 'complete') {
        scryingOrb.visible = false;
        forgedCube.visible = true;
        forgedCube.rotation.y += dt * 1.15;
        forgedCube.position.y = Math.sin(t * 2.2) * 0.1;
        orbPointLight.color.setHex(0x34d399);
        orbPointLight.intensity = 5.4;
      } else {
        scryingOrb.visible = true;
        forgedCube.visible = false;
        scryingOrbMat.emissiveIntensity = isCasting
          ? 1.8 + Math.sin(t * 7.5) * 0.45
          : 1.05 + Math.sin(t * 2.2) * 0.2;
        orbPointLight.color.setHex(isCasting ? 0x22d3ee : 0x38bdf8);
        orbPointLight.intensity = isCasting ? 6.2 + Math.sin(t * 8) * 1.2 : 3.6;
      }

      // Gentle firefly drift & flickering lantern warmth
      motes.rotation.y = Math.sin(t * 0.1) * 0.12;
      porchLampLight.intensity = 3.9 + Math.sin(t * 5.2) * 0.35;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onClick);
      textures.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="wizard-world-canvas"
      style={{ cursor: stage === 'exterior' && doorHovered ? 'pointer' : 'default' }}
      aria-label="3D Wizard House and Hall"
    />
  );
};

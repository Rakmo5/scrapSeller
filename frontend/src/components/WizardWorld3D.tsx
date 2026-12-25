import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createWizardTextures } from './wizardTextures';
import {
  animateDoctorStrange,
  animateSpiderMan,
  buildDoctorStrangeCharacter,
  buildSpiderManAvatar,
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
    scene.background = new THREE.Color(0x070b18);
    scene.fog = new THREE.FogExp2(0x090e20, 0.0145);

    const camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      160
    );
    camera.position.set(1.4, 4.1, 20.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);

    // Lighting: Crisp Winter NYC Twilight + Warm Sanctum Sconces & Eldritch Glow
    const hemiLight = new THREE.HemisphereLight(0x9fc2ff, 0x1b1526, 0.78);
    scene.add(hemiLight);

    const moonLight = new THREE.DirectionalLight(0xdce8ff, 1.55);
    moonLight.position.set(13, 21, 16);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(2048, 2048);
    moonLight.shadow.camera.near = 1;
    moonLight.shadow.camera.far = 55;
    moonLight.shadow.camera.left = -16;
    moonLight.shadow.camera.right = 16;
    moonLight.shadow.camera.top = 16;
    moonLight.shadow.camera.bottom = -16;
    moonLight.shadow.bias = -0.0005;
    scene.add(moonLight);

    const stoopLampLight = new THREE.PointLight(0xffb454, 4.6, 14, 1.6);
    stoopLampLight.position.set(0, 4.1, 3.4);
    scene.add(stoopLampLight);

    const rotundaLight = new THREE.PointLight(0xffcc7a, 6.2, 18, 1.35);
    rotundaLight.position.set(0, 5.1, -6.2);
    scene.add(rotundaLight);

    const orbPointLight = new THREE.PointLight(0xf59e0b, 4.4, 13, 1.45);
    orbPointLight.position.set(0, 2.5, -7.2);
    scene.add(orbPointLight);

    // PBR Architectural Materials
    const brickMat = new THREE.MeshStandardMaterial({
      map: textures.brickMap,
      bumpMap: textures.brickBump,
      bumpScale: 0.06,
      roughness: 0.86,
    });
    const brownstoneMat = new THREE.MeshStandardMaterial({
      map: textures.brownstoneMap,
      bumpMap: textures.brownstoneBump,
      bumpScale: 0.08,
      roughness: 0.84,
    });
    const trimStoneMat = new THREE.MeshStandardMaterial({
      map: textures.brownstoneMap,
      bumpMap: textures.brownstoneBump,
      bumpScale: 0.06,
      color: 0xc2ab95,
      roughness: 0.8,
    });
    const mahoganyMat = new THREE.MeshStandardMaterial({
      map: textures.woodMap,
      bumpMap: textures.woodBump,
      bumpScale: 0.06,
      roughness: 0.65,
      metalness: 0.06,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      map: textures.roofMap,
      bumpMap: textures.roofBump,
      bumpScale: 0.07,
      roughness: 0.72,
      metalness: 0.14,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      metalness: 0.82,
      roughness: 0.24,
      emissive: 0x713f12,
      emissiveIntensity: 0.2,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x161922,
      metalness: 0.72,
      roughness: 0.42,
    });
    const warmWindowMat = new THREE.MeshStandardMaterial({
      map: textures.tallGlassMap,
      emissiveMap: textures.tallGlassMap,
      emissive: new THREE.Color(0xffdfa0),
      emissiveIntensity: 0.78,
      roughness: 0.25,
    });
    const vishantiGlassMat = new THREE.MeshStandardMaterial({
      map: textures.vishantiWindowMap,
      emissiveMap: textures.vishantiWindowMap,
      emissive: new THREE.Color(0xffcf6e),
      emissiveIntensity: 1.08,
      roughness: 0.2,
    });

    // =========================================================================
    // 1. BLEECKER STREET SIDEWALK, WINTER NYC SKYLINE & IRON FENCE
    // =========================================================================
    const streetGround = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({ color: 0x101522, roughness: 0.94 })
    );
    streetGround.rotation.x = -Math.PI / 2;
    streetGround.receiveShadow = true;
    scene.add(streetGround);

    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.18, 11.5),
      new THREE.MeshStandardMaterial({
        map: textures.sidewalkMap,
        bumpMap: textures.sidewalkBump,
        bumpScale: 0.05,
        roughness: 0.85,
      })
    );
    sidewalk.position.set(0, 0.08, 6.2);
    sidewalk.receiveShadow = true;
    scene.add(sidewalk);

    // Wrought-Iron Greenwich Village Sidewalk Railings + Stone Gate Pillars
    for (const side of [-1, 1]) {
      const fenceWall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.45, 0.35), brownstoneMat);
      fenceWall.position.set(side * 5.8, 0.38, 3.8);
      fenceWall.castShadow = true;
      scene.add(fenceWall);

      const postStone = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.35, 0.55), trimStoneMat);
      postStone.position.set(side * 2.35, 0.78, 3.8);
      postStone.castShadow = true;
      scene.add(postStone);

      for (let p = 0; p < 12; p++) {
        const picket = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 8), ironMat);
        picket.position.set(side * (2.8 + p * 0.52), 1.0, 3.8);
        scene.add(picket);
      }
      const railBar = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.06, 0.06), ironMat);
      railBar.position.set(side * 5.8, 1.45, 3.8);
      scene.add(railBar);
    }

    // NYC Greenwich Village Streetlamps
    function buildStreetLamp(x: number, z: number): void {
      const lamp = new THREE.Group();
      lamp.position.set(x, 0.16, z);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.13, 3.8, 12), ironMat);
      pole.position.y = 1.9;
      pole.castShadow = true;
      lamp.add(pole);

      const headGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.16, 0.48, 8),
        new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          emissive: 0xfbbf24,
          emissiveIntensity: 1.75,
        })
      );
      headGlass.position.y = 3.95;
      lamp.add(headGlass);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.25, 8), ironMat);
      cap.position.y = 4.3;
      lamp.add(cap);

      const pLight = new THREE.PointLight(0xffb85c, 2.2, 9, 1.7);
      pLight.position.y = 3.85;
      lamp.add(pLight);
      scene.add(lamp);
    }
    buildStreetLamp(-5.8, 8.8);
    buildStreetLamp(5.8, 8.8);

    // Subtle Adjacent Brownstone Buildings Framing the Sanctum on Bleecker St
    for (const side of [-1, 1]) {
      const neighbor = new THREE.Mesh(new THREE.BoxGeometry(8.5, 11.5, 12), brownstoneMat);
      neighbor.position.set(side * 12.2, 5.75, -5.2);
      neighbor.receiveShadow = true;
      scene.add(neighbor);
    }

    // Crisp Starfield & Crescent Winter Moon
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(2.0, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    moon.position.set(17, 19, -28);
    scene.add(moon);

    const starPos = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 26 + Math.random() * 28;
      starPos[i * 3] = Math.cos(ang) * dist;
      starPos[i * 3 + 1] = 8 + Math.random() * 24;
      starPos[i * 3 + 2] = Math.sin(ang) * dist - 8;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdbeafe, size: 0.16, transparent: true, opacity: 0.85 })));

    // =========================================================================
    // 2. SANCTUM SANCTORUM MANSION (177A BLEECKER STREET)
    // =========================================================================
    const sanctumGroup = new THREE.Group();
    scene.add(sanctumGroup);

    // Grand Raised Brownstone Stoop & Balustrades Leading to Front Double Doors
    const foundation = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.72, 15.6), brownstoneMat);
    foundation.position.set(0, 0.36, -5.5);
    foundation.receiveShadow = true;
    sanctumGroup.add(foundation);

    for (let s = 0; s < 5; s++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 0.15, 0.55),
        trimStoneMat
      );
      step.position.set(0, 0.15 + s * 0.14, 3.9 - s * 0.44);
      step.receiveShadow = true;
      step.castShadow = true;
      sanctumGroup.add(step);
    }
    for (const side of [-1, 1]) {
      const cheekWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 2.3), trimStoneMat);
      cheekWall.position.set(side * 2.25, 0.62, 2.95);
      cheekWall.castShadow = true;
      sanctumGroup.add(cheekWall);
    }

    // Left & Right Ground & 2nd-Story Brick/Brownstone Facade Wings
    for (const side of [-1, 1]) {
      // Ground Floor Ashlar Brownstone Facade
      const groundWing = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.1, 0.7), brownstoneMat);
      groundWing.position.set(side * 4.55, 2.65, 1.85);
      groundWing.castShadow = true;
      groundWing.receiveShadow = true;
      sanctumGroup.add(groundWing);

      // Second Story Brick Facade
      const secondWing = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.55, 0.7), brickMat);
      secondWing.position.set(side * 4.55, 6.45, 1.85);
      secondWing.castShadow = true;
      sanctumGroup.add(secondWing);

      // Decorative Horizontal Stone Cornice Mouldings
      for (const cy of [4.68, 8.22]) {
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.28, 0.95), trimStoneMat);
        cornice.position.set(side * 4.55, cy, 1.9);
        sanctumGroup.add(cornice);
      }

      // Corner Stone Quoins / Pilasters
      const quoin = new THREE.Mesh(new THREE.BoxGeometry(0.75, 7.8, 0.92), trimStoneMat);
      quoin.position.set(side * 7.35, 4.4, 1.9);
      quoin.castShadow = true;
      sanctumGroup.add(quoin);

      // Ground & 2nd-Floor Tall Classical Mullioned Windows
      for (const [wy, wh] of [[2.8, 2.35], [6.4, 2.15]] as Array<[number, number]>) {
        const sill = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.45), trimStoneMat);
        sill.position.set(side * 4.65, wy - wh / 2 - 0.1, 2.18);
        sanctumGroup.add(sill);

        const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.34, 0.48), trimStoneMat);
        lintel.position.set(side * 4.65, wy + wh / 2 + 0.15, 2.18);
        sanctumGroup.add(lintel);

        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, wh, 0.24), mahoganyMat);
        frame.position.set(side * 4.65, wy, 2.15);
        sanctumGroup.add(frame);

        const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.45, wh - 0.24), warmWindowMat);
        pane.position.set(side * 4.65, wy, 2.28);
        sanctumGroup.add(pane);
      }

      // Rotunda Side Walls (Brick interior/exterior walls)
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.7, 7.8, 15.0), brickMat);
      sideWall.position.set(side * 7.35, 4.4, -5.6);
      sideWall.receiveShadow = true;
      sideWall.castShadow = true;
      sanctumGroup.add(sideWall);

      // Tall Arched Interior Sanctuary Windows
      for (const wz of [-2.4, -6.5, -10.2]) {
        const iGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 3.0), warmWindowMat);
        iGlass.position.set(side * 6.96, 3.5, wz);
        iGlass.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
        sanctumGroup.add(iGlass);
      }
    }

    // Center Classical Beaux-Arts Portico framing 177A Doors + Upper 2nd Story Center Bay
    for (const side of [-1, 1]) {
      const jambSeal = new THREE.Mesh(new THREE.BoxGeometry(0.56, 4.2, 0.72), brownstoneMat);
      jambSeal.position.set(side * 1.56, 2.75, 1.85);
      sanctumGroup.add(jambSeal);

      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.58, 4.1, 0.92), trimStoneMat);
      pilaster.position.set(side * 1.85, 2.75, 1.98);
      pilaster.castShadow = true;
      sanctumGroup.add(pilaster);

      // Brass Exterior Wall Sconce Lanterns
      const sconce = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.9 })
      );
      sconce.position.set(side * 1.9, 3.15, 2.52);
      sanctumGroup.add(sconce);
    }

    const porticoEntablature = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.85, 1.1), trimStoneMat);
    porticoEntablature.position.set(0, 4.65, 2.02);
    porticoEntablature.castShadow = true;
    sanctumGroup.add(porticoEntablature);

    const upperCenterWall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.55, 0.7), brickMat);
    upperCenterWall.position.set(0, 6.45, 1.85);
    sanctumGroup.add(upperCenterWall);

    const upperCenterWindow = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 2.25), warmWindowMat);
    upperCenterWindow.position.set(0, 6.45, 2.24);
    sanctumGroup.add(upperCenterWindow);

    const mainCornice = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.42, 1.2), trimStoneMat);
    mainCornice.position.set(0, 8.28, 1.95);
    sanctumGroup.add(mainCornice);

    // Upper Third-Floor Mansard Slate Roof (starts cleanly above y = 8.28 ceiling so interior Rotunda is huge & unobstructed)
    const mansardBody = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 8.6, 3.8, 4), roofMat);
    mansardBody.position.set(0, 10.18, -5.6);
    mansardBody.rotation.y = Math.PI / 4;
    mansardBody.scale.set(1.22, 1, 1.22);
    mansardBody.castShadow = true;
    sanctumGroup.add(mansardBody);

    // Signature Central Gable Penthouse housing the Iconic "Window of the Worlds" (Seal of the Vishanti)
    const gableWall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.3, 3.4), brickMat);
    gableWall.position.set(0, 10.25, 0.95);
    gableWall.castShadow = true;
    sanctumGroup.add(gableWall);

    const gablePediment = new THREE.Mesh(new THREE.ConeGeometry(4.25, 2.3, 4), roofMat);
    gablePediment.position.set(0, 13.45, 0.95);
    gablePediment.rotation.y = Math.PI / 4;
    gablePediment.scale.set(1.05, 1, 0.72);
    sanctumGroup.add(gablePediment);

    // Monumental Circular Seal of the Vishanti Oculus Window (Exterior Front Gable)
    const oculusRim = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.2, 16, 48), trimStoneMat);
    oculusRim.position.set(0, 10.45, 2.66);
    sanctumGroup.add(oculusRim);

    const oculusBrass = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.06, 12, 48), brassMat);
    oculusBrass.position.set(0, 10.45, 2.74);
    sanctumGroup.add(oculusBrass);

    const oculusGlass = new THREE.Mesh(new THREE.CircleGeometry(1.6, 40), vishantiGlassMat);
    oculusGlass.position.set(0, 10.45, 2.71);
    sanctumGroup.add(oculusGlass);

    // Flanking Roof Dormers & Corner Cupola Dome + Chimneys
    for (const side of [-1, 1]) {
      const dormer = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.9, 1.6), trimStoneMat);
      dormer.position.set(side * 4.8, 9.65, 1.6);
      sanctumGroup.add(dormer);
      const dormerGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.3), warmWindowMat);
      dormerGlass.position.set(side * 4.8, 9.65, 2.42);
      sanctumGroup.add(dormerGlass);
      const dormerRoof = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.1, 4), roofMat);
      dormerRoof.position.set(side * 4.8, 11.1, 1.6);
      dormerRoof.rotation.y = Math.PI / 4;
      sanctumGroup.add(dormerRoof);

      const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4.4, 1.2), brickMat);
      chimney.position.set(side * 6.5, 12.2, -3.5);
      sanctumGroup.add(chimney);
    }

    // Beaux-Arts Corner Turret Cupola on Right Corner
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.95, 8.6, 16), brownstoneMat);
    turret.position.set(7.6, 4.5, 1.2);
    turret.castShadow = true;
    sanctumGroup.add(turret);
    const turretDome = new THREE.Mesh(new THREE.SphereGeometry(2.05, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), roofMat);
    turretDome.position.set(7.6, 8.8, 1.2);
    sanctumGroup.add(turretDome);
    const turretSpire = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.5, 12), brassMat);
    turretSpire.position.set(7.6, 11.3, 1.2);
    sanctumGroup.add(turretSpire);

    // =========================================================================
    // 3. CLICKABLE 177A DOUBLE MAHOGANY DOORS + BRASS SANCTUM PLAQUE
    // =========================================================================
    const leftDoorPivot = new THREE.Group();
    leftDoorPivot.position.set(-1.35, 0.72, 1.88);
    sanctumGroup.add(leftDoorPivot);

    const rightDoorPivot = new THREE.Group();
    rightDoorPivot.position.set(1.35, 0.72, 1.88);
    sanctumGroup.add(rightDoorPivot);

    const leftLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.34, 3.55, 0.22), mahoganyMat);
    leftLeaf.position.set(0.67, 1.77, 0);
    leftLeaf.castShadow = true;
    leftDoorPivot.add(leftLeaf);

    const rightLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.34, 3.55, 0.22), mahoganyMat);
    rightLeaf.position.set(-0.67, 1.77, 0);
    rightLeaf.castShadow = true;
    rightDoorPivot.add(rightLeaf);

    // Brass Ring Knockers on Both Double Doors
    const lKnock = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 10, 20), brassMat);
    lKnock.position.set(1.1, 1.55, 0.14);
    leftDoorPivot.add(lKnock);
    const rKnock = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 10, 20), brassMat);
    rKnock.position.set(-1.1, 1.55, 0.14);
    rightDoorPivot.add(rKnock);

    // Iconic "177A BLEECKER STREET · SANCTUM SANCTORUM" Crest Above Double Doors
    const plaqueBack = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.85, 0.08), brassMat);
    plaqueBack.position.set(0, 4.65, 2.58);
    sanctumGroup.add(plaqueBack);

    const plaqueFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.42, 0.74),
      new THREE.MeshStandardMaterial({
        map: textures.sanctumPlaqueMap,
        emissiveMap: textures.sanctumPlaqueMap,
        emissive: new THREE.Color(0xf59e0b),
        emissiveIntensity: 0.35,
        roughness: 0.3,
      })
    );
    plaqueFace.position.set(0, 4.65, 2.63);
    sanctumGroup.add(plaqueFace);

    // Generous Click Hitbox spanning the entire Double Doorway
    const doorClickGroup = new THREE.Group();
    sanctumGroup.add(doorClickGroup);
    const doorHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 4.1, 0.8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    doorHitbox.position.set(0, 2.55, 2.05);
    doorClickGroup.add(doorHitbox);

    // =========================================================================
    // 4. SANCTUM GRAND ROTUNDA INTERIOR (DOUBLE STAIRCASE, BALCONY & ORB)
    // =========================================================================
    const rotundaFloor = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 14.5), mahoganyMat);
    rotundaFloor.rotation.x = -Math.PI / 2;
    rotundaFloor.position.set(0, 0.73, -5.6);
    rotundaFloor.receiveShadow = true;
    sanctumGroup.add(rotundaFloor);

    const sanctumRug = new THREE.Mesh(
      new THREE.PlaneGeometry(7.6, 8.8),
      new THREE.MeshStandardMaterial({ map: textures.sanctumRugMap, roughness: 0.88 })
    );
    sanctumRug.rotation.x = -Math.PI / 2;
    sanctumRug.position.set(0, 0.745, -6.2);
    sanctumRug.receiveShadow = true;
    sanctumGroup.add(sanctumRug);

    // Back Rotunda Wall + Upper Mezzanine Balcony + Sweeping Double Staircase
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(14.6, 8.2, 0.7), brickMat);
    backWall.position.set(0, 4.4, -12.9);
    backWall.receiveShadow = true;
    sanctumGroup.add(backWall);

    // Huge Interior "Window of the Worlds" (Seal of the Vishanti) above Upper Landing
    const innerVishantiRim = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.16, 14, 48), brassMat);
    innerVishantiRim.position.set(0, 5.15, -12.48);
    sanctumGroup.add(innerVishantiRim);
    const innerVishantiGlass = new THREE.Mesh(new THREE.CircleGeometry(2.08, 40), vishantiGlassMat);
    innerVishantiGlass.position.set(0, 5.15, -12.5);
    sanctumGroup.add(innerVishantiGlass);

    // Upper Balcony Deck & Mahogany Railings
    const balconyDeck = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.35, 3.2), mahoganyMat);
    balconyDeck.position.set(0, 3.35, -11.0);
    balconyDeck.castShadow = true;
    sanctumGroup.add(balconyDeck);

    const balconyRail = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.12, 0.16), brassMat);
    balconyRail.position.set(0, 4.25, -9.45);
    sanctumGroup.add(balconyRail);
    for (let bx = -6.0; bx <= 6.0; bx += 0.8) {
      const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.85, 8), mahoganyMat);
      baluster.position.set(bx, 3.82, -9.45);
      sanctumGroup.add(baluster);
    }

    // Twin Sweeping Sanctum Grand Staircases leading up Left & Right to Balcony
    for (const side of [-1, 1]) {
      for (let st = 0; st < 10; st++) {
        const stairStep = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.26, 0.62), mahoganyMat);
        stairStep.position.set(side * (3.1 + st * 0.22), 0.88 + st * 0.26, -7.2 - st * 0.36);
        stairStep.castShadow = true;
        stairStep.receiveShadow = true;
        sanctumGroup.add(stairStep);
      }
    }

    // Towering Arcane Library Shelves inside Rotunda
    const bookColors = [0x7f1d1d, 0x1e3a8a, 0x064e3b, 0x78350f, 0x4c1d95, 0xb45309];
    function buildRelicShelf(x: number, z: number, rotY: number): void {
      const shelf = new THREE.Group();
      shelf.position.set(x, 0.74, z);
      shelf.rotation.y = rotY;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.8, 0.6), mahoganyMat);
      frame.position.y = 1.9;
      frame.castShadow = true;
      shelf.add(frame);

      for (let row = 0; row < 4; row++) {
        const yBase = 0.55 + row * 0.82;
        for (let b = 0; b < 11; b++) {
          const h = 0.45 + ((b * 5 + row * 3) % 4) * 0.05;
          const book = new THREE.Mesh(
            new THREE.BoxGeometry(0.15, h, 0.36),
            new THREE.MeshStandardMaterial({ color: bookColors[(b + row) % bookColors.length], roughness: 0.7 })
          );
          book.position.set(-1.0 + b * 0.2, yBase + h * 0.5, 0.14);
          shelf.add(book);
        }
      }
      sanctumGroup.add(shelf);
    }
    buildRelicShelf(-6.35, -3.5, Math.PI / 2);
    buildRelicShelf(-6.35, -7.4, Math.PI / 2);
    buildRelicShelf(6.35, -3.5, -Math.PI / 2);
    buildRelicShelf(6.35, -7.4, -Math.PI / 2);

    // Central Octagonal Multiverse Pedestal & Runes of Kof-Kol Scrying Orb
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.96, 1.12, 8), brownstoneMat);
    pedestal.position.set(0, 1.3, -7.2);
    pedestal.castShadow = true;
    sanctumGroup.add(pedestal);

    const pedestalBrass = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.06, 10, 8), brassMat);
    pedestalBrass.rotation.x = Math.PI / 2;
    pedestalBrass.position.set(0, 1.86, -7.2);
    sanctumGroup.add(pedestalBrass);

    const orbGroup = new THREE.Group();
    orbGroup.position.set(0, 2.6, -7.2);
    sanctumGroup.add(orbGroup);

    const scryingOrbMat = new THREE.MeshStandardMaterial({
      color: 0xffb72b,
      emissive: 0xea580c,
      emissiveIntensity: 1.45,
      roughness: 0.08,
      metalness: 0.25,
      transparent: true,
      opacity: 0.9,
    });
    const scryingOrb = new THREE.Mesh(new THREE.SphereGeometry(0.56, 32, 32), scryingOrbMat);
    orbGroup.add(scryingOrb);

    const orbMandala = new THREE.Mesh(
      new THREE.PlaneGeometry(2.15, 2.15),
      new THREE.MeshBasicMaterial({
        map: textures.eldritchMandalaMap,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    orbGroup.add(orbMandala);

    const orbRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.86, 0.03, 12, 48),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.9 })
    );
    orbGroup.add(orbRing1);

    const orbRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.06, 0.025, 12, 48),
      new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 0.85 })
    );
    orbRing2.rotation.x = Math.PI / 3;
    orbGroup.add(orbRing2);

    const forgedCube = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.68, 0),
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x059669,
        emissiveIntensity: 1.25,
        metalness: 0.35,
        roughness: 0.12,
      })
    );
    forgedCube.visible = false;
    orbGroup.add(forgedCube);

    // =========================================================================
    // 5. SPIDER-MAN (OUTSIDE/ENTERING) & DOCTOR STRANGE (SANCTUM ROTUNDA)
    // =========================================================================
    const spiderRig = buildSpiderManAvatar(textures);
    // Stand in full view on the Bleecker St sidewalk to the left of the 177A stoop
    spiderRig.group.position.set(-2.95, 0.17, 7.8);
    spiderRig.group.rotation.y = Math.PI * 0.72;
    spiderRig.group.scale.setScalar(1.06);
    scene.add(spiderRig.group);

    const strangeRig = buildDoctorStrangeCharacter(textures);
    strangeRig.group.position.set(-2.05, 0.74, -6.45);
    strangeRig.group.rotation.y = 0.56;
    scene.add(strangeRig.group);

    // Subtle Winter NYC Snow & Golden Mystic Spark Motes
    const moteCount = 140;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 20;
      motePos[i * 3 + 1] = 0.5 + Math.random() * 11.5;
      motePos[i * 3 + 2] = -10 + Math.random() * 22;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({
        color: 0xfef3c7,
        size: 0.085,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
      })
    );
    scene.add(motes);

    // =========================================================================
    // 6. INTERACTION & CINEMATIC ANIMATION LOOP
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
        const hits = raycaster.intersectObjects(doorClickGroup.children, true);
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
      const hits = raycaster.intersectObjects(doorClickGroup.children, true);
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

    const targetCamPos = new THREE.Vector3(1.4, 4.1, 20.4);
    const targetLookAt = new THREE.Vector3(0.0, 5.1, 0.5);
    const currentLookAt = new THREE.Vector3(0.0, 5.1, 0.5);

    let doorAngle = 0;
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();
      const curStage = stageRef.current;

      if (curStage === 'exterior') {
        targetCamPos.set(1.4 + parallax.x * 1.6, 4.1 + parallax.y * 0.8, 20.4);
        targetLookAt.set(0.0, 5.1, 0.5);
      } else if (curStage === 'hall_request' || curStage === 'hall_byok') {
        targetCamPos.set(0.45 + parallax.x * 0.45, 2.45 + parallax.y * 0.25, -1.15);
        targetLookAt.set(-0.65, 2.25, -7.2);
      } else if (curStage === 'casting') {
        targetCamPos.set(parallax.x * 0.35, 2.6 + parallax.y * 0.25, -2.7);
        targetLookAt.set(-0.4, 2.2, -7.2);
      } else {
        targetCamPos.set(0.95 + parallax.x * 0.45, 2.55 + parallax.y * 0.25, -3.4);
        targetLookAt.set(-0.25, 2.25, -7.1);
      }

      const smooth = 1 - Math.exp(-3.0 * dt);
      camera.position.lerp(targetCamPos, smooth);
      currentLookAt.lerp(targetLookAt, smooth);
      camera.lookAt(currentLookAt);

      // Double Mahogany Doors swing inward cleanly
      const desiredDoor = curStage === 'exterior' ? 0 : Math.PI * 0.56;
      doorAngle += (desiredDoor - doorAngle) * (1 - Math.exp(-4.5 * dt));
      leftDoorPivot.rotation.y = -doorAngle;
      rightDoorPivot.rotation.y = doorAngle;

      // Spider-Man walks up the Bleecker Street brownstone steps when entering
      const targetSpideyZ = curStage === 'exterior' ? 7.8 : 2.15;
      const targetSpideyX = curStage === 'exterior' ? -2.95 : -0.1;
      const targetSpideyY = curStage === 'exterior' ? 0.17 : 0.74;
      const targetSpideyRotY = curStage === 'exterior' ? Math.PI * 0.72 : Math.PI * 0.96;
      spiderRig.group.rotation.y += (targetSpideyRotY - spiderRig.group.rotation.y) * (1 - Math.exp(-3.2 * dt));

      const distRem = Math.hypot(
        targetSpideyX - spiderRig.group.position.x,
        targetSpideyZ - spiderRig.group.position.z
      );
      const isWalking = distRem > 0.08;
      spiderRig.group.position.x += (targetSpideyX - spiderRig.group.position.x) * (1 - Math.exp(-2.6 * dt));
      spiderRig.group.position.z += (targetSpideyZ - spiderRig.group.position.z) * (1 - Math.exp(-2.6 * dt));
      spiderRig.group.position.y += (targetSpideyY - spiderRig.group.position.y) * (1 - Math.exp(-3.0 * dt));
      animateSpiderMan(spiderRig, t, isWalking);

      // Doctor Strange animation + Eldritch Mandalas
      const isCasting = curStage === 'casting';
      animateDoctorStrange(strangeRig, t, isCasting);

      const spinBoost = isCasting ? 2.8 + (progressRef.current / 100) * 3.0 : 0.7;
      orbRing1.rotation.z += dt * 0.9 * spinBoost;
      orbRing1.rotation.y += dt * 0.55 * spinBoost;
      orbRing2.rotation.x -= dt * 0.8 * spinBoost;
      orbRing2.rotation.z += dt * 0.45 * spinBoost;
      orbMandala.rotation.z += dt * 0.6 * spinBoost;

      if (curStage === 'complete') {
        scryingOrb.visible = false;
        orbMandala.visible = true;
        forgedCube.visible = true;
        forgedCube.rotation.y += dt * 1.15;
        forgedCube.position.y = Math.sin(t * 2.2) * 0.1;
        orbPointLight.color.setHex(0x34d399);
        orbPointLight.intensity = 5.6;
      } else {
        scryingOrb.visible = true;
        forgedCube.visible = false;
        orbMandala.visible = isCasting;
        scryingOrbMat.emissiveIntensity = isCasting
          ? 2.0 + Math.sin(t * 7.5) * 0.45
          : 1.15 + Math.sin(t * 2.2) * 0.2;
        orbPointLight.color.setHex(isCasting ? 0xf97316 : 0xf59e0b);
        orbPointLight.intensity = isCasting ? 6.8 + Math.sin(t * 8) * 1.3 : 4.2;
      }

      // Gentle falling snow / arcane sparks
      const posAttr = moteGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < moteCount; i++) {
        let ny = posAttr.getY(i) - dt * 0.42;
        if (ny < 0.4) ny = 12.0;
        posAttr.setY(i, ny);
      }
      posAttr.needsUpdate = true;
      stoopLampLight.intensity = 4.4 + Math.sin(t * 5.0) * 0.35;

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
      aria-label="3D Sanctum Sanctorum Mansion — 177A Bleecker Street"
    />
  );
};

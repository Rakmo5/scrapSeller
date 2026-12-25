import * as THREE from 'three';
import type { TexturePack } from './wizardTextures';

export interface SpiderManRig {
  group: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  eyeRims: THREE.Mesh[];
}

export interface StrangeRig {
  group: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  cloakGroup: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  rightMandala: THREE.Group;
  leftMandala: THREE.Group;
  eyeStone: THREE.Mesh;
}

function addShadow(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    const mat = mesh.material as THREE.Material | undefined;
    if (mesh.isMesh && mat && !mat.transparent) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
}

function buildSpiderEmblem(mat: THREE.Material): THREE.Group {
  const spider = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), mat);
  body.scale.set(0.75, 1.35, 0.45);
  spider.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), mat);
  head.scale.set(0.85, 0.9, 0.45);
  head.position.y = 0.026;
  spider.add(head);

  const legSpecs: Array<[number, number, number]> = [
    [0.026, 0.032, -0.55],
    [0.034, 0.012, -0.22],
    [0.034, -0.014, 0.25],
    [0.026, -0.036, 0.62],
  ];
  for (const side of [-1, 1]) {
    for (const [lx, ly, rz] of legSpecs) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.0032, 0.038, 4, 6), mat);
      leg.position.set(side * lx, ly, 0.004);
      leg.rotation.z = side * (Math.PI / 2 + rz);
      spider.add(leg);
    }
  }
  return spider;
}

/**
 * Builds an articulated, athletic Spider-Man 3D avatar wearing the classic
 * webbed red & midnight-blue Spider-Suit with expressive mechanical white lenses
 * and wrist web-shooters.
 */
export function buildSpiderManAvatar(textures: TexturePack): SpiderManRig {
  const group = new THREE.Group();

  const redWebMat = new THREE.MeshStandardMaterial({
    map: textures.spiderRedMap,
    roughness: 0.56,
    metalness: 0.08,
  });
  const blueSuitMat = new THREE.MeshStandardMaterial({
    color: 0x132659,
    roughness: 0.54,
    metalness: 0.14,
  });
  const blackTrimMat = new THREE.MeshStandardMaterial({
    color: 0x11131a,
    roughness: 0.45,
    metalness: 0.35,
  });
  const whiteLensMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe2e8f0,
    emissiveIntensity: 0.42,
    roughness: 0.18,
  });
  const shooterMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.8,
    roughness: 0.25,
  });

  // Athletic Hips
  const hips = new THREE.Group();
  hips.position.y = 0.93;
  group.add(hips);

  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.118, 0.08, 10, 18), blueSuitMat);
  pelvis.rotation.z = Math.PI / 2;
  pelvis.scale.set(1, 1.02, 0.78);
  hips.add(pelvis);

  // Classic Red V-Belt
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.136, 0.055, 20), redWebMat);
  belt.position.y = 0.05;
  belt.scale.set(1.06, 1, 0.78);
  hips.add(belt);

  // Athletic V-Tapered Torso
  const torso = new THREE.Group();
  torso.position.y = 0.07;
  hips.add(torso);

  const torsoProfile = [
    new THREE.Vector2(0.125, 0.0),
    new THREE.Vector2(0.128, 0.12),
    new THREE.Vector2(0.158, 0.3),
    new THREE.Vector2(0.175, 0.44),
    new THREE.Vector2(0.145, 0.52),
    new THREE.Vector2(0.062, 0.55),
  ];
  const chestBlue = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 26), blueSuitMat);
  chestBlue.scale.set(1.12, 1, 0.78);
  torso.add(chestBlue);

  // Classic Red Chest & Shoulders Bib Overlay
  const chestRed = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.112, 0.46, 20), redWebMat);
  chestRed.position.set(0, 0.29, 0.015);
  chestRed.scale.set(0.86, 1, 0.84);
  torso.add(chestRed);

  // Front & Back Spider Emblems
  const frontSpider = buildSpiderEmblem(blackTrimMat);
  frontSpider.position.set(0, 0.32, 0.146);
  frontSpider.scale.setScalar(1.25);
  torso.add(frontSpider);

  const backSpider = buildSpiderEmblem(redWebMat);
  backSpider.position.set(0, 0.33, -0.14);
  backSpider.rotation.y = Math.PI;
  backSpider.scale.setScalar(1.45);
  torso.add(backSpider);

  // Neck
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.06, 8, 14), redWebMat);
  neck.position.set(0, 0.555, 0.008);
  torso.add(neck);

  // Iconic Masked Spider-Man Head
  const head = new THREE.Group();
  head.position.set(0, 0.675, 0.016);
  torso.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.115, 26, 22), redWebMat);
  cranium.scale.set(0.92, 1.08, 0.99);
  cranium.position.y = 0.02;
  head.add(cranium);

  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.086, 20, 16), redWebMat);
  jaw.scale.set(0.84, 0.88, 0.95);
  jaw.position.set(0, -0.036, 0.022);
  head.add(jaw);

  // Expressive Angular White Mechanical Lenses + Matte Black Frames
  const eyeRims: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.044, 0.015, 0.104);
    eyeGroup.rotation.y = side * 0.24;
    eyeGroup.rotation.z = side * 0.32; // Iconic heroic upward-angled Spider-eyes
    head.add(eyeGroup);

    const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.0068, 10, 22), blackTrimMat);
    rimMesh.scale.set(1.24, 0.72, 0.75);
    eyeGroup.add(rimMesh);
    eyeRims.push(rimMesh);

    const lensMesh = new THREE.Mesh(new THREE.CircleGeometry(0.027, 20), whiteLensMat);
    lensMesh.scale.set(1.18, 0.68, 1);
    lensMesh.position.z = 0.003;
    eyeGroup.add(lensMesh);
  }

  // Articulated Arms (Red upper stripes + Blue lower + Red gloves + Web-Shooters)
  function buildSpiderArm(side: -1 | 1): { shoulder: THREE.Group; elbow: THREE.Group } {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.205, 0.455, 0);
    torso.add(shoulder);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), redWebMat);
    shoulder.add(deltoid);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.043, 0.21, 8, 12), blueSuitMat);
    upperArm.position.y = -0.13;
    shoulder.add(upperArm);

    const redStripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.18, 8, 10), redWebMat);
    redStripe.position.set(side * 0.012, -0.125, 0);
    shoulder.add(redStripe);

    const elbow = new THREE.Group();
    elbow.position.y = -0.26;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.18, 8, 12), redWebMat);
    forearm.position.y = -0.115;
    elbow.add(forearm);

    // Mechanical Web-Shooter Bracelet
    const shooter = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.04, 0.042, 14), shooterMat);
    shooter.position.y = -0.18;
    elbow.add(shooter);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), redWebMat);
    glove.scale.set(0.75, 1.15, 0.95);
    glove.position.y = -0.24;
    elbow.add(glove);

    return { shoulder, elbow };
  }

  const leftArm = buildSpiderArm(-1);
  const rightArm = buildSpiderArm(1);

  // Articulated Legs (Midnight Blue thighs/knees + Crimson Webbed Boots)
  function buildSpiderLeg(side: -1 | 1): { hip: THREE.Group; knee: THREE.Group } {
    const hip = new THREE.Group();
    hip.position.set(side * 0.092, -0.04, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.31, 8, 14), blueSuitMat);
    thigh.position.y = -0.2;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.4;
    hip.add(knee);

    const upperShin = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.14, 8, 12), blueSuitMat);
    upperShin.position.y = -0.09;
    knee.add(upperShin);

    const redBoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.18, 8, 14), redWebMat);
    redBoot.position.y = -0.25;
    knee.add(redBoot);

    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.11, 8, 12), redWebMat);
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(0.92, 1, 0.68);
    foot.position.set(0, -0.4, 0.038);
    knee.add(foot);

    return { hip, knee };
  }

  const leftLeg = buildSpiderLeg(-1);
  const rightLeg = buildSpiderLeg(1);

  addShadow(group);

  return {
    group,
    hips,
    torso,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    eyeRims,
  };
}

export function animateSpiderMan(rig: SpiderManRig, t: number, walking: boolean): void {
  if (walking) {
    const stride = Math.sin(t * 8.2);
    const bounce = Math.abs(Math.cos(t * 8.2));
    rig.hips.position.y = 0.93 + bounce * 0.04;
    rig.torso.rotation.y = stride * 0.09;
    rig.torso.rotation.x = 0.08;

    rig.leftHip.rotation.x = stride * 0.56;
    rig.rightHip.rotation.x = -stride * 0.56;
    rig.leftKnee.rotation.x = Math.max(0, -stride * 0.6) + 0.12;
    rig.rightKnee.rotation.x = Math.max(0, stride * 0.6) + 0.12;

    rig.leftShoulder.rotation.x = -stride * 0.45;
    rig.rightShoulder.rotation.x = stride * 0.45;
    rig.leftElbow.rotation.x = -0.48;
    rig.rightElbow.rotation.x = -0.48;
  } else {
    // Signature alert Spider-Man idle poise
    rig.hips.position.y = 0.91 + Math.sin(t * 2.2) * 0.014;
    rig.torso.rotation.x = 0.08;
    rig.torso.rotation.y = Math.sin(t * 0.8) * 0.05;

    rig.leftHip.rotation.x = -0.08;
    rig.rightHip.rotation.x = 0.06;
    rig.leftKnee.rotation.x = 0.14;
    rig.rightKnee.rotation.x = 0.08;

    rig.leftShoulder.rotation.x = -0.18 + Math.sin(t * 1.6) * 0.04;
    rig.leftShoulder.rotation.z = 0.12;
    rig.rightShoulder.rotation.x = -0.14 - Math.sin(t * 1.6) * 0.04;
    rig.rightShoulder.rotation.z = -0.12;
    rig.leftElbow.rotation.x = -0.42;
    rig.rightElbow.rotation.x = -0.42;
  }

  rig.head.rotation.y = Math.sin(t * 0.95) * 0.12;
  rig.head.rotation.x = -0.08 + Math.sin(t * 1.4) * 0.03;

  // Expressive squinting lens pulse
  const squintCycle = t % 4.5;
  const squint = squintCycle > 4.18 && squintCycle < 4.4 ? 0.56 : 0.72;
  for (const rim of rig.eyeRims) {
    rim.scale.y = squint;
  }
}

/**
 * Builds Doctor Strange (Master of the Mystic Arts):
 * Dark indigo layered sorcerer tunic with crisscrossing sashes, golden Eye of Agamotto,
 * iconic crimson Cloak of Levitation with tall gold-trimmed collar, silver-temple dark hair,
 * neat pointed goatee, and floating golden Eldritch spell mandalas.
 */
export function buildDoctorStrangeCharacter(textures: TexturePack): StrangeRig {
  const group = new THREE.Group();

  const tunicMat = new THREE.MeshStandardMaterial({
    color: 0x162b54,
    roughness: 0.74,
    metalness: 0.1,
  });
  const innerTunicMat = new THREE.MeshStandardMaterial({
    color: 0x203e73,
    roughness: 0.72,
  });
  const sashMat = new THREE.MeshStandardMaterial({
    color: 0x2d1f18,
    roughness: 0.65,
  });
  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b, // Iconic Scarlet Cloak of Levitation
    roughness: 0.68,
    side: THREE.DoubleSide,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.82,
    roughness: 0.24,
    emissive: 0x78350f,
    emissiveIntensity: 0.25,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe6b698,
    roughness: 0.6,
  });
  const darkHairMat = new THREE.MeshStandardMaterial({
    color: 0x1a1514,
    roughness: 0.7,
  });
  const silverStreakMat = new THREE.MeshStandardMaterial({
    color: 0xdbe3ee,
    roughness: 0.55,
  });

  // Boots & Sorcerer Trousers + Long Skirt Split Tunic Tails
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.068, 0.72, 8, 12),
      new THREE.MeshStandardMaterial({ color: 0x131926, roughness: 0.82 })
    );
    leg.position.set(side * 0.11, 0.46, 0);
    group.add(leg);

    const boot = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.1, 0.23),
      sashMat
    );
    boot.position.set(side * 0.11, 0.05, 0.03);
    group.add(boot);
  }

  // Flowing Split Tunic Coattails
  const skirtProfile = [
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.31, 0.28),
    new THREE.Vector2(0.24, 0.68),
    new THREE.Vector2(0.21, 0.9),
  ];
  const tunicSkirt = new THREE.Mesh(
    new THREE.LatheGeometry(skirtProfile, 24, 0.35, Math.PI * 1.75),
    tunicMat
  );
  tunicSkirt.position.y = 0.22;
  tunicSkirt.rotation.y = Math.PI * 0.62;
  group.add(tunicSkirt);

  // Waist Sash & Leather Belt Clasps
  const waistSash = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.245, 0.16, 22), sashMat);
  waistSash.position.y = 1.02;
  waistSash.scale.set(1.05, 1, 0.82);
  group.add(waistSash);

  // Upper Torso
  const torso = new THREE.Group();
  torso.position.y = 1.08;
  group.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.54, 22), innerTunicMat);
  chest.position.y = 0.27;
  chest.scale.set(1.16, 1, 0.8);
  torso.add(chest);

  // Diagonal Master-of-Mystic-Arts Tabard Lapel
  const diagSash = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.04), tunicMat);
  diagSash.position.set(-0.04, 0.28, 0.15);
  diagSash.rotation.z = -0.32;
  torso.add(diagSash);

  // Eye of Agamotto Medallion on Chest
  const amuletRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.015, 10, 24), goldMat);
  amuletRing.position.set(0, 0.36, 0.175);
  torso.add(amuletRing);

  const eyeStone = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 14, 12),
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 1.6,
      roughness: 0.15,
    })
  );
  eyeStone.scale.set(1.2, 0.85, 0.5);
  eyeStone.position.set(0, 0.36, 0.18);
  torso.add(eyeStone);

  // Iconic Crimson Cloak of Levitation (Tall Upturned Collar + Flowing Living Cape)
  const cloakGroup = new THREE.Group();
  cloakGroup.position.set(0, 0.5, -0.02);
  torso.add(cloakGroup);

  const collarProfile = [
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.24, 0.15),
    new THREE.Vector2(0.31, 0.34),
  ];
  const collar = new THREE.Mesh(
    new THREE.LatheGeometry(collarProfile, 24, Math.PI * 0.55, Math.PI * 1.45),
    cloakMat
  );
  collar.position.set(0, 0.0, -0.02);
  collar.rotation.y = Math.PI * 0.22;
  cloakGroup.add(collar);

  const goldCollarTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.295, 0.014, 8, 24, Math.PI * 1.35),
    goldMat
  );
  goldCollarTrim.position.set(0, 0.33, -0.02);
  goldCollarTrim.rotation.x = Math.PI / 2;
  goldCollarTrim.rotation.z = Math.PI * 0.82;
  cloakGroup.add(goldCollarTrim);

  // Sweeping Asymmetric Cape Panel
  const capeGeo = new THREE.CylinderGeometry(0.24, 0.62, 1.45, 24, 4, true, Math.PI * 0.58, Math.PI * 0.86);
  const capeMesh = new THREE.Mesh(capeGeo, cloakMat);
  capeMesh.position.set(0, -0.68, -0.14);
  capeMesh.rotation.x = 0.08;
  cloakGroup.add(capeMesh);

  // Neck + Sculpted Doctor Strange Head
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.06, 8, 14), skinMat);
  neck.position.set(0, 0.57, 0.01);
  torso.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.7, 0.02);
  torso.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.125, 24, 20), skinMat);
  cranium.scale.set(0.9, 1.1, 0.96);
  head.add(cranium);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 14), skinMat);
  chin.scale.set(0.84, 0.92, 0.94);
  chin.position.set(0, -0.055, 0.025);
  head.add(chin);

  // Nose + Eyes + Arched Brows
  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.032, 6, 8), skinMat);
  nose.position.set(0, -0.005, 0.12);
  nose.rotation.x = 0.25;
  head.add(nose);

  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.2 });
  for (const side of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), eyeWhiteMat);
    sclera.position.set(side * 0.042, 0.015, 0.102);
    head.add(sclera);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), irisMat);
    iris.position.set(side * 0.042, 0.015, 0.114);
    head.add(iris);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.032, 4, 8), darkHairMat);
    brow.position.set(side * 0.044, 0.042, 0.108);
    brow.rotation.z = Math.PI / 2 - side * 0.15;
    head.add(brow);
  }

  // Signature Neat Pointed Goatee & Mustache
  const goatee = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 12), darkHairMat);
  goatee.rotation.x = Math.PI;
  goatee.position.set(0, -0.095, 0.088);
  head.add(goatee);

  for (const side of [-1, 1]) {
    const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.0065, 0.03, 4, 8), darkHairMat);
    stache.position.set(side * 0.02, -0.045, 0.108);
    stache.rotation.z = Math.PI / 2 - side * 0.22;
    head.add(stache);
  }

  // Swept Dark Hair + Iconic Silver-White Temple Streaks
  const hairTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    darkHairMat
  );
  hairTop.position.set(0, 0.025, -0.01);
  hairTop.rotation.x = -0.26;
  hairTop.scale.set(0.94, 1.05, 1.02);
  head.add(hairTop);

  for (const side of [-1, 1]) {
    const templeStreak = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.068, 6, 10), silverStreakMat);
    templeStreak.position.set(side * 0.104, 0.025, 0.018);
    templeStreak.rotation.x = 0.25;
    head.add(templeStreak);
  }

  // Articulated Casting Arms + Glowing Eldritch Mandala Discs
  function buildMandala(): THREE.Group {
    const g = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.68),
      new THREE.MeshBasicMaterial({
        map: textures.eldritchMandalaMap,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    g.add(disc);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.008, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xfb923c })
    );
    g.add(innerRing);
    return g;
  }

  function buildStrangeArm(side: -1 | 1): { arm: THREE.Group; mandala: THREE.Group } {
    const arm = new THREE.Group();
    arm.position.set(side * 0.24, 0.48, 0);
    torso.add(arm);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), tunicMat);
    arm.add(shoulder);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.23, 8, 12), tunicMat);
    sleeve.position.y = -0.15;
    arm.add(sleeve);

    const wrap = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.2, 8, 12), innerTunicMat);
    wrap.position.set(0, -0.35, 0.06);
    wrap.rotation.x = -0.45;
    arm.add(wrap);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), skinMat);
    hand.position.set(0, -0.44, 0.14);
    arm.add(hand);

    const mandala = buildMandala();
    mandala.position.set(0, -0.46, 0.26);
    mandala.rotation.x = 0.2;
    arm.add(mandala);

    return { arm, mandala };
  }

  const left = buildStrangeArm(-1);
  const right = buildStrangeArm(1);

  addShadow(group);

  return {
    group,
    torso,
    head,
    cloakGroup,
    rightArm: right.arm,
    leftArm: left.arm,
    rightMandala: right.mandala,
    leftMandala: left.mandala,
    eyeStone,
  };
}

export function animateDoctorStrange(rig: StrangeRig, t: number, casting: boolean): void {
  rig.torso.position.y = 1.08 + Math.sin(t * 1.4) * 0.014;
  rig.head.rotation.y = Math.sin(t * 0.75) * 0.08;

  // Living Cloak of Levitation subtle float
  rig.cloakGroup.rotation.x = Math.sin(t * 1.8) * 0.05;
  rig.cloakGroup.rotation.z = Math.cos(t * 1.3) * 0.03;

  // Eye of Agamotto gentle pulse
  const eyeMat = rig.eyeStone.material as THREE.MeshStandardMaterial;
  eyeMat.emissiveIntensity = casting ? 2.4 + Math.sin(t * 6) * 0.6 : 1.3 + Math.sin(t * 2) * 0.25;

  if (casting) {
    rig.leftArm.rotation.x = -1.15 + Math.sin(t * 4.2) * 0.18;
    rig.leftArm.rotation.z = -0.25;
    rig.rightArm.rotation.x = -1.15 + Math.cos(t * 4.0) * 0.18;
    rig.rightArm.rotation.z = 0.25;

    rig.leftMandala.visible = true;
    rig.rightMandala.visible = true;
    rig.leftMandala.scale.setScalar(1.32 + Math.sin(t * 5) * 0.1);
    rig.rightMandala.scale.setScalar(1.32 + Math.cos(t * 5) * 0.1);
    rig.leftMandala.rotation.z += 0.04;
    rig.rightMandala.rotation.z -= 0.045;
  } else {
    rig.leftArm.rotation.x = -0.45 + Math.sin(t * 1.5) * 0.05;
    rig.leftArm.rotation.z = -0.08;
    rig.rightArm.rotation.x = -0.25 - Math.sin(t * 1.3) * 0.04;
    rig.rightArm.rotation.z = 0.08;

    // One subtle conjured mandala spinning gently in left palm while greeting Peter
    rig.leftMandala.visible = true;
    rig.leftMandala.scale.setScalar(0.68);
    rig.leftMandala.rotation.z += 0.018;
    rig.rightMandala.visible = false;
  }
}

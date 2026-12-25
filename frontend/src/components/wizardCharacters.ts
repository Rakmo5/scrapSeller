import * as THREE from 'three';

export interface HumanRig {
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
  eyelids: THREE.Mesh[];
}

export interface WizardRig {
  group: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  staffCrystal: THREE.Mesh;
  beardGroup: THREE.Group;
}

function addShadow(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

/**
 * Builds an articulated, naturally proportioned human 3D avatar wearing eyeglasses
 * and smart-casual techwear (hooded overshirt over tee, tapered trousers, sneakers).
 */
export function buildHumanAvatar(): HumanRig {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe6b593,
    roughness: 0.62,
    metalness: 0.02,
  });
  const warmShadowSkinMat = new THREE.MeshStandardMaterial({
    color: 0xd49b78,
    roughness: 0.66,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1c1715,
    roughness: 0.72,
    metalness: 0.05,
  });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0x223859, // Slate-navy overshirt / tech hoodie
    roughness: 0.78,
  });
  const teeMat = new THREE.MeshStandardMaterial({
    color: 0xe8edf5,
    roughness: 0.85,
  });
  const denimMat = new THREE.MeshStandardMaterial({
    color: 0x1f293b,
    roughness: 0.84,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x2b3446,
    roughness: 0.55,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.45,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x181c24,
    metalness: 0.78,
    roughness: 0.22,
  });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.24,
    roughness: 0.05,
    metalness: 0.1,
    clearcoat: 1.0,
  });
  const badgeMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });

  // Hips / pelvis root at ~0.92m height
  const hips = new THREE.Group();
  hips.position.y = 0.92;
  group.add(hips);

  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.08, 8, 16), denimMat);
  pelvis.rotation.z = Math.PI / 2;
  pelvis.scale.set(1, 1.05, 0.78);
  hips.add(pelvis);

  // Subtle belt
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.15, 0.04, 18), new THREE.MeshStandardMaterial({ color: 0x2b2019, roughness: 0.5 }));
  belt.position.y = 0.06;
  belt.scale.set(1.06, 1, 0.76);
  hips.add(belt);

  // Articulated Torso (natural chest taper using LatheGeometry)
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  hips.add(torso);

  const torsoProfile = [
    new THREE.Vector2(0.135, 0.0),
    new THREE.Vector2(0.132, 0.12),
    new THREE.Vector2(0.155, 0.28),
    new THREE.Vector2(0.172, 0.42),
    new THREE.Vector2(0.148, 0.50),
    new THREE.Vector2(0.07, 0.54),
  ];
  const jacketBody = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 24), jacketMat);
  jacketBody.scale.set(1.12, 1, 0.76);
  torso.add(jacketBody);

  // Front open shirt / crisp tee V-panel + collar
  const teePanel = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.46, 14), teeMat);
  teePanel.position.set(0, 0.28, 0.085);
  teePanel.scale.set(0.95, 1, 0.55);
  torso.add(teePanel);

  // Jacket lapels
  for (const side of [-1, 1]) {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.42, 0.025), jacketMat);
    lapel.position.set(side * 0.07, 0.29, 0.118);
    lapel.rotation.z = side * -0.09;
    lapel.rotation.y = side * 0.25;
    torso.add(lapel);
  }

  // Hood folded softly behind shoulders + backpack strap / tech badge
  const hood = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.042, 10, 18, Math.PI * 1.2), jacketMat);
  hood.position.set(0, 0.49, -0.045);
  hood.rotation.x = Math.PI * 0.55;
  hood.rotation.z = -Math.PI * 0.1;
  torso.add(hood);

  const lanyard = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.06, 0.012), badgeMat);
  lanyard.position.set(0.085, 0.31, 0.13);
  torso.add(lanyard);

  // Neck
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.06, 8, 14), skinMat);
  neck.position.set(0, 0.555, 0.008);
  torso.add(neck);

  // Sculpted Human Head Group
  const head = new THREE.Group();
  head.position.set(0, 0.68, 0.016);
  torso.add(head);

  // Cranium + sculpted jaw/chin
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.116, 24, 20), skinMat);
  cranium.scale.set(0.92, 1.06, 0.98);
  cranium.position.y = 0.02;
  head.add(cranium);

  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.088, 20, 16), skinMat);
  jaw.scale.set(0.86, 0.85, 0.94);
  jaw.position.set(0, -0.036, 0.02);
  head.add(jaw);

  // Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), warmShadowSkinMat);
    ear.scale.set(0.45, 1.15, 0.75);
    ear.position.set(side * 0.106, -0.005, -0.005);
    head.add(ear);
  }

  // Sculpted Nose (bridge + tip)
  const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.028, 6, 10), warmShadowSkinMat);
  noseBridge.position.set(0, -0.004, 0.112);
  noseBridge.rotation.x = 0.25;
  head.add(noseBridge);
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), warmShadowSkinMat);
  noseTip.position.set(0, -0.022, 0.12);
  head.add(noseTip);

  // Subtle mouth / warm smile
  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.02, 0.0045, 8, 12, Math.PI * 0.85),
    new THREE.MeshStandardMaterial({ color: 0xb97663, roughness: 0.55 })
  );
  mouth.position.set(0, -0.048, 0.098);
  mouth.rotation.z = Math.PI + 0.25;
  mouth.rotation.x = 0.15;
  head.add(mouth);

  // Detailed Realistic Eyes (Sclera + Iris + Pupil + Eyelids + Eyebrows)
  const eyelids: THREE.Mesh[] = [];
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x3b2f26, roughness: 0.25 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.1 });

  for (const side of [-1, 1]) {
    const ex = side * 0.041;
    const ey = 0.016;
    const ez = 0.095;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 12), scleraMat);
    sclera.scale.set(1.05, 0.88, 0.72);
    sclera.position.set(ex, ey, ez);
    head.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 12, 10), irisMat);
    iris.scale.set(1, 1, 0.6);
    iris.position.set(ex, ey, ez + 0.009);
    head.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 10, 8), pupilMat);
    pupil.position.set(ex, ey, ez + 0.013);
    head.add(pupil);

    const eyelid = new THREE.Mesh(new THREE.SphereGeometry(0.0195, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), skinMat);
    eyelid.position.set(ex, ey + 0.004, ez);
    eyelid.rotation.x = -0.35;
    eyelid.scale.set(1.08, 0.25, 0.85);
    head.add(eyelid);
    eyelids.push(eyelid);

    // Eyebrows
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.028, 6, 8), hairMat);
    brow.rotation.z = Math.PI / 2 + side * 0.1;
    brow.position.set(ex, ey + 0.028, ez + 0.008);
    head.add(brow);
  }

  // Stylized Human Eyeglasses (left rim, right rim, bridge, lenses, temple arms)
  for (const side of [-1, 1]) {
    const gx = side * 0.044;
    const gy = 0.015;
    const gz = 0.118;

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0036, 10, 24), frameMat);
    rim.scale.set(1.12, 0.9, 1);
    rim.position.set(gx, gy, gz);
    head.add(rim);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.024, 20), lensMat);
    lens.scale.set(1.1, 0.88, 1);
    lens.position.set(gx, gy, gz);
    head.add(lens);

    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.115), frameMat);
    temple.position.set(side * 0.072, gy + 0.004, gz - 0.056);
    temple.rotation.y = side * -0.14;
    head.add(temple);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.0045, 0.005), frameMat);
  bridge.position.set(0, 0.019, 0.119);
  head.add(bridge);

  // Organic Sculpted Hair (main cap + layered textured swept locks)
  const hairBase = new THREE.Mesh(new THREE.SphereGeometry(0.123, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairBase.position.set(0, 0.03, -0.01);
  hairBase.rotation.x = -0.3;
  hairBase.scale.set(0.95, 1.02, 1.04);
  head.add(hairBase);

  const lockSpecs: Array<[number, number, number, number, number, number, number]> = [
    [-0.04, 0.125, 0.045, 0.045, 0.08, -0.3, 0.35],
    [0.015, 0.132, 0.05, 0.048, 0.09, -0.25, -0.2],
    [0.06, 0.118, 0.03, 0.038, 0.07, -0.2, -0.55],
    [-0.078, 0.095, 0.01, 0.034, 0.07, 0.05, 0.6],
    [0, 0.095, -0.095, 0.055, 0.09, 0.4, 0],
  ];
  for (const [lx, ly, lz, r, len, rx, rz] of lockSpecs) {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 12), hairMat);
    lock.position.set(lx, ly, lz);
    lock.rotation.set(rx, 0, rz);
    head.add(lock);
  }

  // Articulated Arms
  function buildArm(side: -1 | 1): { shoulder: THREE.Group; elbow: THREE.Group } {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.21, 0.46, 0);
    torso.add(shoulder);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), jacketMat);
    shoulder.add(deltoid);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.21, 8, 12), jacketMat);
    upperArm.position.y = -0.13;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.26;
    shoulder.add(elbow);

    // Rolled sleeve cuff + bare forearm
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.044, 0.05, 12), jacketMat);
    cuff.position.y = -0.02;
    elbow.add(cuff);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.18, 8, 12), skinMat);
    forearm.position.y = -0.13;
    elbow.add(forearm);

    // Sculpted Hand (palm + thumb)
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), skinMat);
    palm.scale.set(0.7, 1.15, 0.95);
    palm.position.y = -0.245;
    elbow.add(palm);

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.024, 6, 8), skinMat);
    thumb.position.set(-side * 0.022, -0.235, 0.02);
    thumb.rotation.z = side * 0.5;
    elbow.add(thumb);

    return { shoulder, elbow };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Articulated Legs + Sneakers
  function buildLeg(side: -1 | 1): { hip: THREE.Group; knee: THREE.Group } {
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, -0.04, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.31, 8, 14), denimMat);
    thigh.position.y = -0.2;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.4;
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.32, 8, 14), denimMat);
    shin.position.y = -0.2;
    knee.add(shin);

    // Sneaker (sole + sculpted upper + tongue)
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.032, 0.21), soleMat);
    sole.position.set(0, -0.42, 0.035);
    knee.add(sole);

    const shoeUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.11, 8, 12), shoeMat);
    shoeUpper.rotation.x = Math.PI / 2;
    shoeUpper.scale.set(0.95, 1, 0.72);
    shoeUpper.position.set(0, -0.39, 0.038);
    knee.add(shoeUpper);

    return { hip, knee };
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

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
    eyelids,
  };
}

export function animateHumanAvatar(rig: HumanRig, t: number, walking: boolean): void {
  if (walking) {
    const stride = Math.sin(t * 7.8);
    const cosStride = Math.cos(t * 7.8);
    rig.hips.position.y = 0.92 + Math.abs(cosStride) * 0.035;
    rig.torso.rotation.y = stride * 0.08;
    rig.torso.rotation.x = 0.06;

    rig.leftHip.rotation.x = stride * 0.52;
    rig.rightHip.rotation.x = -stride * 0.52;
    rig.leftKnee.rotation.x = Math.max(0, -stride * 0.55) + 0.1;
    rig.rightKnee.rotation.x = Math.max(0, stride * 0.55) + 0.1;

    rig.leftShoulder.rotation.x = -stride * 0.42;
    rig.rightShoulder.rotation.x = stride * 0.42;
    rig.leftElbow.rotation.x = -0.35;
    rig.rightElbow.rotation.x = -0.35;
  } else {
    rig.hips.position.y = 0.92 + Math.sin(t * 2.1) * 0.012;
    rig.torso.rotation.y = Math.sin(t * 0.7) * 0.04;
    rig.torso.rotation.x = 0.015;

    rig.leftHip.rotation.x = 0;
    rig.rightHip.rotation.x = 0;
    rig.leftKnee.rotation.x = 0;
    rig.rightKnee.rotation.x = 0;

    rig.leftShoulder.rotation.x = Math.sin(t * 1.4) * 0.04;
    rig.leftShoulder.rotation.z = 0.07;
    rig.rightShoulder.rotation.x = -Math.sin(t * 1.4) * 0.04;
    rig.rightShoulder.rotation.z = -0.07;
    rig.leftElbow.rotation.x = -0.22;
    rig.rightElbow.rotation.x = -0.22;
  }

  // Curious head gaze + natural periodic eye blink
  rig.head.rotation.y = Math.sin(t * 0.9) * 0.12;
  rig.head.rotation.x = -0.05 + Math.sin(t * 1.3) * 0.03;
  const blinkCycle = t % 4.2;
  const blinking = blinkCycle > 4.04 && blinkCycle < 4.16;
  for (const lid of rig.eyelids) {
    lid.scale.y = blinking ? 1.1 : 0.25;
  }
}

/**
 * Builds a richly detailed Arcane Wizard character with layered embroidered robe,
 * shoulder mantle, expressive elder face, sculpted flowing beard, pointed buckled hat,
 * and gnarled curved staff cradling a glowing levitating crystal.
 */
export function buildWizardCharacter(): WizardRig {
  const group = new THREE.Group();

  const robeMat = new THREE.MeshStandardMaterial({
    color: 0x3b1d72,
    roughness: 0.72,
    metalness: 0.08,
  });
  const mantleMat = new THREE.MeshStandardMaterial({
    color: 0x22144b,
    roughness: 0.75,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.72,
    roughness: 0.25,
    emissive: 0x78350f,
    emissiveIntensity: 0.22,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe6baa0,
    roughness: 0.65,
  });
  const beardMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.85,
  });
  const staffWoodMat = new THREE.MeshStandardMaterial({
    color: 0x452715,
    roughness: 0.88,
  });

  // Flared ceremonial robe skirt
  const robeProfile = [
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.49, 0.22),
    new THREE.Vector2(0.39, 0.62),
    new THREE.Vector2(0.28, 1.02),
    new THREE.Vector2(0.23, 1.18),
  ];
  const skirt = new THREE.Mesh(new THREE.LatheGeometry(robeProfile, 28), robeMat);
  group.add(skirt);

  // Gold embroidered lower hem & vertical front stole
  const hemRing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.02, 10, 32), goldMat);
  hemRing.rotation.x = Math.PI / 2;
  hemRing.position.y = 0.03;
  group.add(hemRing);

  const stole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.08, 0.03), goldMat);
  stole.position.set(0, 0.58, 0.36);
  stole.rotation.x = -0.22;
  group.add(stole);

  // Waist sash & brass buckle
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.31, 0.09, 24), mantleMat);
  sash.position.y = 1.02;
  group.add(sash);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.05), goldMat);
  buckle.position.set(0, 1.02, 0.28);
  group.add(buckle);

  // Upper Torso + Draped Velvet Mantle
  const torso = new THREE.Group();
  torso.position.y = 1.08;
  group.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.26, 0.52, 20), robeMat);
  chest.position.y = 0.26;
  chest.scale.set(1.12, 1, 0.82);
  torso.add(chest);

  const mantleProfile = [
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.29, 0.14),
    new THREE.Vector2(0.16, 0.28),
  ];
  const mantle = new THREE.Mesh(new THREE.LatheGeometry(mantleProfile, 24), mantleMat);
  mantle.position.y = 0.27;
  mantle.scale.set(1.15, 1, 0.9);
  torso.add(mantle);

  // Neck + Sculpted Elder Head
  const head = new THREE.Group();
  head.position.set(0, 0.68, 0.02);
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.155, 22, 18), skinMat);
  skull.scale.set(0.95, 1.08, 0.98);
  head.add(skull);

  // Nose + Cheeks
  const wizNose = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.036, 6, 10), skinMat);
  wizNose.position.set(0, -0.005, 0.152);
  wizNose.rotation.x = 0.35;
  head.add(wizNose);

  // Glowing wise eyes + bushy silver eyebrows
  const eyeGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), eyeGlowMat);
    eye.position.set(side * 0.052, 0.025, 0.13);
    head.add(eye);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.055, 6, 10), beardMat);
    brow.position.set(side * 0.056, 0.058, 0.135);
    brow.rotation.z = Math.PI / 2 - side * 0.22;
    head.add(brow);
  }

  // Sculpted flowing beard & curled mustache (multi-lock organic silhouette)
  const beardGroup = new THREE.Group();
  beardGroup.position.set(0, -0.04, 0.095);
  head.add(beardGroup);

  const beardLocks: Array<[number, number, number, number, number, number]> = [
    [0, -0.18, 0.025, 0.068, 0.28, 0],
    [-0.055, -0.13, 0.01, 0.048, 0.22, -0.18],
    [0.055, -0.13, 0.01, 0.048, 0.22, 0.18],
    [0, -0.34, 0.035, 0.042, 0.18, 0],
  ];
  for (const [bx, by, bz, r, len, rz] of beardLocks) {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 12), beardMat);
    lock.position.set(bx, by, bz);
    lock.rotation.z = rz;
    beardGroup.add(lock);
  }
  for (const side of [-1, 1]) {
    const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.065, 6, 10), beardMat);
    stache.position.set(side * 0.046, 0.004, 0.055);
    stache.rotation.z = Math.PI / 2 - side * 0.35;
    beardGroup.add(stache);
  }

  // Iconic Curved Starlight Wizard Hat
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.1, -0.01);
  head.add(hatGroup);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.032, 32), mantleMat);
  brim.scale.set(1.04, 1, 1.08);
  hatGroup.add(brim);

  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.19, 0.065, 24), goldMat);
  hatBand.position.y = 0.045;
  hatGroup.add(hatBand);

  const hatLower = new THREE.Mesh(new THREE.ConeGeometry(0.185, 0.36, 24), robeMat);
  hatLower.position.y = 0.21;
  hatLower.rotation.x = -0.14;
  hatGroup.add(hatLower);

  const hatTip = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.32, 20), robeMat);
  hatTip.position.set(0.04, 0.44, -0.09);
  hatTip.rotation.x = -0.45;
  hatTip.rotation.z = -0.18;
  hatGroup.add(hatTip);

  // Articulated Wizard Sleeves & Hands
  const rightArm = new THREE.Group();
  rightArm.position.set(0.28, 0.45, 0);
  torso.add(rightArm);

  const rSleeve = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 16), robeMat);
  rSleeve.position.set(0.05, -0.18, 0.04);
  rSleeve.rotation.z = 0.28;
  rightArm.add(rSleeve);

  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), skinMat);
  rHand.position.set(0.11, -0.36, 0.12);
  rightArm.add(rHand);

  // Gnarled Twisted Wooden Staff (CatmullRomCurve3 + TubeGeometry) + Levitating Crystal
  const staffCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.13, -1.52, 0.14),
    new THREE.Vector3(0.15, -0.82, 0.11),
    new THREE.Vector3(0.11, -0.12, 0.15),
    new THREE.Vector3(0.14, 0.45, 0.13),
    new THREE.Vector3(0.21, 0.78, 0.17),
    new THREE.Vector3(0.13, 0.94, 0.22),
  ]);
  const staffMesh = new THREE.Mesh(new THREE.TubeGeometry(staffCurve, 36, 0.028, 10, false), staffWoodMat);
  rightArm.add(staffMesh);

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.5,
    roughness: 0.12,
    metalness: 0.25,
  });
  const staffCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), crystalMat);
  staffCrystal.position.set(0.14, 0.88, 0.19);
  rightArm.add(staffCrystal);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.28, 0.45, 0);
  torso.add(leftArm);

  const lSleeve = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 16), robeMat);
  lSleeve.position.set(-0.05, -0.18, 0.04);
  lSleeve.rotation.z = -0.28;
  leftArm.add(lSleeve);

  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), skinMat);
  lHand.position.set(-0.1, -0.35, 0.12);
  leftArm.add(lHand);

  addShadow(group);

  return {
    group,
    torso,
    head,
    rightArm,
    leftArm,
    staffCrystal,
    beardGroup,
  };
}

export function animateWizardCharacter(rig: WizardRig, t: number, casting: boolean): void {
  rig.torso.position.y = 1.08 + Math.sin(t * 1.5) * 0.015;
  rig.head.rotation.y = Math.sin(t * 0.7) * 0.08;
  rig.beardGroup.rotation.x = Math.sin(t * 1.8) * 0.03;

  rig.staffCrystal.rotation.y = t * 1.8;
  rig.staffCrystal.position.y = 0.88 + Math.sin(t * 2.6) * 0.035;

  if (casting) {
    rig.leftArm.rotation.x = -0.95 + Math.sin(t * 4.5) * 0.2;
    rig.leftArm.rotation.z = -0.22;
    rig.rightArm.rotation.x = -0.45 + Math.cos(t * 3.8) * 0.15;
  } else {
    rig.leftArm.rotation.x = -0.35 + Math.sin(t * 1.4) * 0.06;
    rig.leftArm.rotation.z = 0;
    rig.rightArm.rotation.x = Math.sin(t * 1.2) * 0.05;
  }
}

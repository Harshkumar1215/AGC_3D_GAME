import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

const material = (color: string, roughness = 0.82, metalness = 0): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function box(
  scene: THREE.Scene,
  world: RAPIER.World,
  size: [number, number, number],
  position: [number, number, number],
  color: string | THREE.Material,
  collision = false,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), typeof color === 'string' ? material(color) : color);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (collision) mesh.userData.cameraBlocker = true;
  scene.add(mesh);
  if (collision) {
    const [w, h, d] = size;
    world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(...position).setFriction(0.8), world.createRigidBody(RAPIER.RigidBodyDesc.fixed()));
  }
  return mesh;
}

function asphaltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to create asphalt texture canvas.');
  context.fillStyle = '#303331';
  context.fillRect(0, 0, 512, 512);
  let seed = 2612026;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 18000; i++) {
    const shade = Math.floor(45 + random() * 48);
    context.fillStyle = `rgba(${shade},${shade},${shade},${random() * 0.28})`;
    context.fillRect(random() * 512, random() * 512, 1 + random() * 3, 1 + random() * 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(16, 8);
  return texture;
}

function signTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Unable to create AGC sign texture.');
  c.fillStyle = '#302524';
  c.fillRect(0, 0, 1024, 1024);
  c.save();
  c.translate(512, 512);
  c.fillStyle = '#213982';
  c.beginPath();
  c.moveTo(-44, -286); c.lineTo(0, -390); c.lineTo(44, -286); c.closePath(); c.fill();
  c.fillStyle = '#bb342b';
  c.fillRect(-28, -278, 56, 20);
  c.fillStyle = '#e8e4dc';
  c.textAlign = 'center';
  c.font = '700 82px Arial, sans-serif';
  c.fillText('AMRITSAR', 0, -90);
  c.fillText('GROUP OF', 0, 20);
  c.fillText('COLLEGES', 0, 130);
  c.font = '600 27px Arial, sans-serif';
  c.fillStyle = '#b9afa7';
  c.fillText('EXCELLENCE · KNOWLEDGE · CHARACTER', 0, 218);
  c.restore();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createPalm(scene: THREE.Scene, world: RAPIER.World, x: number, z: number, height = 8): void {
  const trunkMaterial = material('#66513b', 0.92);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, height, 8, 6), trunkMaterial);
  trunk.position.set(x, height / 2, z);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  scene.add(trunk);
  world.createCollider(
    RAPIER.ColliderDesc.cylinder(height / 2, 0.35).setTranslation(x, height / 2, z),
    world.createRigidBody(RAPIER.RigidBodyDesc.fixed()),
  );
  const leafMaterial = material('#294b36', 0.9);
  const leafTipMaterial = material('#476846', 0.9);
  const leafletGeometry = new THREE.ConeGeometry(0.09, 1, 4);
  const leafletInstances = new THREE.InstancedMesh(leafletGeometry, leafMaterial, 9 * 12 * 2);
  const leafDummy = new THREE.Object3D();
  let leafletIndex = 0;
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    const length = 3.1 + (i % 3) * 0.25;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(angle) * length * 0.45, -0.12, Math.sin(angle) * length * 0.45),
      new THREE.Vector3(Math.cos(angle) * length, -1.05, Math.sin(angle) * length),
    );
    const frond = new THREE.Mesh(new THREE.TubeGeometry(curve, 9, 0.035, 4, false), leafTipMaterial);
    frond.position.set(x, height * 0.9, z);
    frond.castShadow = true;
    scene.add(frond);
    const leafletCount = 12;
    for (let j = 1; j <= leafletCount; j++) {
      const t = j / (leafletCount + 1);
      const point = curve.getPoint(t);
      const leafletLength = Math.sin(t * Math.PI) * 0.9 + 0.1;
      for (const side of [-1, 1]) {
        leafDummy.position.set(x + point.x + Math.cos(angle + side * 0.9) * leafletLength * 0.42, height * 0.9 + point.y - leafletLength * 0.25, z + point.z + Math.sin(angle + side * 0.9) * leafletLength * 0.42);
        leafDummy.rotation.set(Math.sin(angle + side * 0.9) * 0.8, 0, Math.cos(angle + side * 0.9) * 0.8);
        leafDummy.scale.set(1, leafletLength, 1);
        leafDummy.updateMatrix();
        leafletInstances.setMatrixAt(leafletIndex, leafDummy.matrix);
        leafletInstances.setColorAt(leafletIndex, j % 2 ? new THREE.Color('#294b36') : new THREE.Color('#476846'));
        leafletIndex++;
      }
    }
  }
  leafletInstances.count = leafletIndex;
  leafletInstances.castShadow = true;
  leafletInstances.receiveShadow = true;
  scene.add(leafletInstances);
}

function createRailing(scene: THREE.Scene, world: RAPIER.World, x1: number, x2: number, z: number): void {
  const railMat = material('#aeb5b4', 0.34, 0.65);
  const count = Math.floor((x2 - x1) / 0.55);
  for (let i = 0; i <= count; i++) {
    const x = x1 + (x2 - x1) * (i / count);
    box(scene, world, [0.07, 1.35, 0.07], [x, 0.82, z], railMat, true);
  }
  box(scene, world, [x2 - x1, 0.09, 0.12], [(x1 + x2) / 2, 1.48, z], railMat, false);
  box(scene, world, [x2 - x1, 0.09, 0.12], [(x1 + x2) / 2, 0.2, z], railMat, false);
}

function createSign(scene: THREE.Scene): void {
  const rim = new THREE.Mesh(new THREE.TorusGeometry(5.15, 0.27, 12, 96), material('#946346', 0.45, 0.22));
  rim.position.set(0, 13.2, -8.45);
  rim.castShadow = true;
  scene.add(rim);
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(5.03, 96),
    new THREE.MeshStandardMaterial({ map: signTexture(), roughness: 0.56, metalness: 0.08 }),
  );
  face.position.set(0, 13.2, -8.43);
  face.castShadow = true;
  face.receiveShadow = true;
  scene.add(face);
}

function createGarden(scene: THREE.Scene): void {
  const shrubGeometry = new THREE.IcosahedronGeometry(0.62, 1);
  const shrubMaterial = material('#38583b', 0.98);
  const shrubs = new THREE.InstancedMesh(shrubGeometry, shrubMaterial, 62);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 62; i++) {
    const x = -24 + i * 0.78;
    const z = -0.1 - (i % 4) * 0.28;
    dummy.position.set(x, 0.65 + (i % 3) * 0.12, z);
    dummy.scale.set(0.75 + (i % 3) * 0.11, 0.55 + (i % 4) * 0.09, 0.7 + (i % 2) * 0.12);
    dummy.rotation.y = i * 1.4;
    dummy.updateMatrix();
    shrubs.setMatrixAt(i, dummy.matrix);
  }
  shrubs.castShadow = true;
  shrubs.receiveShadow = true;
  scene.add(shrubs);
  const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.11, 0.55, 4), material('#5e7548'), 90);
  for (let i = 0; i < 90; i++) {
    dummy.position.set(-23 + (i * 13 % 470) / 10, 0.23, -2.6 + (i % 6) * 0.45);
    dummy.scale.set(0.55, 0.55 + (i % 5) * 0.12, 0.55);
    dummy.rotation.set(0, i * 1.7, (i % 7 - 3) * 0.06);
    dummy.updateMatrix();
    grass.setMatrixAt(i, dummy.matrix);
  }
  grass.castShadow = true;
  scene.add(grass);
}

export function buildEnvironment(scene: THREE.Scene, world: RAPIER.World): void {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(190, 130), material('#68715d', 1));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.12, 26);
  ground.receiveShadow = true;
  scene.add(ground);
  world.createCollider(RAPIER.ColliderDesc.cuboid(95, 0.1, 65).setTranslation(0, -0.25, 26), world.createRigidBody(RAPIER.RigidBodyDesc.fixed()));

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 39),
    new THREE.MeshStandardMaterial({ map: asphaltTexture(), roughness: 0.92, metalness: 0.01 }),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, -0.02, 29);
  road.receiveShadow = true;
  scene.add(road);
  const shoulder = material('#8e8879', 0.95);
  box(scene, world, [180, 0.18, 3.2], [0, 0.02, 7.9], shoulder);
  box(scene, world, [180, 0.18, 3.2], [0, 0.02, 50.1], shoulder);
  const marking = material('#ded8bd', 0.8);
  for (const z of [11.2, 18.5, 39.5, 46.8]) {
    for (let x = -87; x < 88; x += 16) box(scene, world, [8, 0.025, 0.14], [x, 0.09, z], marking);
  }
  const median = material('#6b6b61');
  for (const side of [-1, 1]) {
    box(scene, world, [85, 0.34, 1.15], [side * 47.5, 0.12, 29], median, true);
  }
  const medianTop = material('#d7c88f');
  for (const side of [-1, 1]) {
    box(scene, world, [85, 0.06, 0.12], [side * 47.5, 0.31, 29], medianTop);
  }

  const pavement = box(scene, world, [70, 0.36, 5], [0, 0.02, 3.4], '#9b9587');
  pavement.receiveShadow = true;
  box(scene, world, [70, 0.3, 4], [0, 0.02, 54], '#9b9587');
  for (const side of [-1, 1]) {
    box(scene, world, [29.7, 0.26, 0.65], [side * 20.15, -0.04, 0.35], '#716e64', true);
  }
  box(scene, world, [56, 18, 3.5], [0, 9, -11.2], '#d0c8b3', true);

  const darkCladding = material('#51433b', 0.7);
  box(scene, world, [57, 0.55, 0.18], [0, 5.25, -9.32], darkCladding);
  box(scene, world, [56, 0.72, 0.22], [0, 4.35, -9.3], '#755a49');
  box(scene, world, [58, 0.6, 0.22], [0, 6.05, -9.32], '#a57858');
  const beamMat = material('#805b48', 0.58);
  for (const side of [-1, 1]) {
    box(scene, world, [20, 0.78, 0.7], [side * 17.1, 12.75, -8.7], beamMat, true);
    box(scene, world, [10, 0.58, 0.5], [side * 24.5, 12.75, -8.45], beamMat, true);
    box(scene, world, [0.25, 4.4, 1.25], [side * 27.6, 9.4, -9.1], '#9d7958', true);
  }
  box(scene, world, [24, 0.55, 0.75], [0, 7.95, -9.2], '#805b48');
  for (const x of [-9.3, 9.3]) {
    box(scene, world, [2.4, 4.2, 1.8], [x, 3.1, -8.75], '#634c3f', true);
    for (let y = 1.45; y <= 4.8; y += 0.55) box(scene, world, [2.5, 0.12, 1.85], [x, y, -7.78], '#aa8060');
  }
  const windowMat = new THREE.MeshStandardMaterial({ color: '#34434a', roughness: 0.25, metalness: 0.35 });
  for (const x of [-20, -14, 14, 20]) {
    box(scene, world, [3, 2.8, 0.15], [x, 3.25, -9.35], windowMat);
    box(scene, world, [0.09, 2.8, 0.08], [x, 3.25, -9.22], '#b9b8ad');
    box(scene, world, [3, 0.09, 0.08], [x, 3.25, -9.22], '#b9b8ad');
  }
  createSign(scene);

  createRailing(scene, world, -30, -5.3, 1.05);
  createRailing(scene, world, 5.3, 30, 1.05);
  createGarden(scene);
  for (const [x, z, h] of [
    [-25, -3.1, 8.5], [-18, -5.7, 9.2], [-11.5, -4.5, 8], [12, -4.5, 9],
    [19, -5.1, 8.5], [26, -3.3, 9], [-31, 5.8, 7], [32, 7.2, 7.5],
  ] as const) createPalm(scene, world, x, z, h);

  const poleMat = material('#555a57', 0.56, 0.36);
  for (const x of [-42, -13, 16, 45]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 8.5, 8), poleMat);
    pole.position.set(x, 4.25, 14);
    pole.castShadow = true;
    scene.add(pole);
    box(scene, world, [2.8, 0.14, 0.2], [x + 0.85, 8.2, 14], poleMat);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.42), material('#d6d2b7', 0.35));
    lamp.position.set(x + 1.65, 8.08, 14);
    scene.add(lamp);
    world.createCollider(RAPIER.ColliderDesc.cylinder(4.25, 0.18).setTranslation(x, 4.25, 14), world.createRigidBody(RAPIER.RigidBodyDesc.fixed()));
  }

  for (const x of [-92, 92]) {
    box(scene, world, [2, 6, 110], [x, 3, 26], '#4b4c46', true);
  }
  for (const z of [-18, 72]) box(scene, world, [188, 6, 2], [0, 3, z], '#4b4c46', true);
}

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
  c.fillStyle = '#191a1d';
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
  c.font = '700 105px Arial, sans-serif';
  c.fillText('AMRITSAR', 0, -90);
  c.fillText('GROUP OF', 0, 20);
  c.fillText('COLLEGES', 0, 130);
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
  const leafMaterial = material('#ffffff', 0.9);
  const leafTipMaterial = material('#476846', 0.9);
  const leafletGeometry = new THREE.ConeGeometry(0.15, 1, 4);
  const leafletInstances = new THREE.InstancedMesh(leafletGeometry, leafMaterial, 9 * 12 * 2);
  const leafDummy = new THREE.Object3D();
  let leafletIndex = 0;
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    const length = 3.1 + (i % 3) * 0.25;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(angle) * length * 0.45, 1.8, Math.sin(angle) * length * 0.45),
      new THREE.Vector3(Math.cos(angle) * length, -1.05, Math.sin(angle) * length),
    );
    const frond = new THREE.Mesh(new THREE.TubeGeometry(curve, 9, 0.035, 4, false), leafTipMaterial);
    frond.position.set(x, height, z);
    frond.castShadow = true;
    scene.add(frond);
    const leafletCount = 12;
    for (let j = 1; j <= leafletCount; j++) {
      const t = j / (leafletCount + 1);
      const point = curve.getPoint(t);
      const leafletLength = Math.sin(t * Math.PI) * 0.9 + 0.1;
      for (const side of [-1, 1]) {
        leafDummy.position.set(x + point.x + Math.cos(angle + side * 0.9) * leafletLength * 0.42, height + point.y - leafletLength * 0.25, z + point.z + Math.sin(angle + side * 0.9) * leafletLength * 0.42);
        leafDummy.rotation.set(Math.sin(angle + side * 0.9) * 0.8, 0, -Math.cos(angle + side * 0.9) * 0.8);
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
    box(scene, world, [0.07, 1.35, 0.07], [x, 0.82, z], railMat, false);
  }
  box(scene, world, [x2 - x1, 0.09, 0.12], [(x1 + x2) / 2, 1.48, z], railMat, false);
  box(scene, world, [x2 - x1, 0.09, 0.12], [(x1 + x2) / 2, 0.2, z], railMat, false);
}

function createSign(scene: THREE.Scene): void {
  const rim = new THREE.Mesh(new THREE.TorusGeometry(4.28, 0.22, 12, 96), material('#946346', 0.45, 0.22));
  rim.position.set(0, 12.6, -8.45);
  rim.castShadow = true;
  scene.add(rim);
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(4.23, 96),
    new THREE.MeshStandardMaterial({ map: signTexture(), roughness: 0.56, metalness: 0.08 }),
  );
  face.position.set(0, 12.6, -8.43);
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
    const x = -10.5 + i * 0.344;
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
    dummy.position.set(-10 + (i * 37 % 200) / 10, 0.56, -2.6 + (i % 6) * 0.45);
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
  world.createCollider(RAPIER.ColliderDesc.cuboid(95, 0.1, 65).setTranslation(0, -0.1, 26), world.createRigidBody(RAPIER.RigidBodyDesc.fixed()));

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 39),
    new THREE.MeshStandardMaterial({ map: asphaltTexture(), roughness: 0.92, metalness: 0.01 }),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.01, 29);
  road.receiveShadow = true;
  scene.add(road);
  const shoulder = material('#8e8879', 0.95);
  box(scene, world, [180, 0.18, 3.2], [0, -0.08, 7.9], shoulder);
  box(scene, world, [180, 0.18, 3.2], [0, 0.02, 50.1], shoulder);
  const marking = material('#ded8bd', 0.8);
  for (const z of [11.2, 18.5, 39.5, 46.8]) {
    for (let x = -87; x < 88; x += 16) box(scene, world, [8, 0.025, 0.14], [x, 0.015, z], marking);
  }
  const median = material('#6b6b61');
  for (const side of [-1, 1]) {
    box(scene, world, [85, 0.34, 1.15], [side * 47.5, 0.12, 29], median, true);
  }
  const medianTop = material('#d7c88f');
  for (const side of [-1, 1]) {
    box(scene, world, [85, 0.06, 0.12], [side * 47.5, 0.31, 29], medianTop);
  }


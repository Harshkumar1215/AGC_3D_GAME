import * as THREE from 'three';

// Static transforms are stored in local groups so off-screen roadside sections
// can be culled independently. Physics stays with the placement functions.
export class StaticInstances {
  private readonly groups = new Map<string, {
    geometry: THREE.BufferGeometry;
    material: THREE.Material;
    blocker: boolean;
    placements: { matrix: THREE.Matrix4; color?: THREE.Color }[];
  }>();

  add(geometry: THREE.BufferGeometry, material: THREE.Material, transform: THREE.Object3D,
      color?: THREE.Color, blocker = false) {
    const { x, z } = transform.position;
    const cell = Math.floor((x + 20) / 40) + ',' + Math.floor((z + 20) / 40);
    const key = [geometry.id, material.id, blocker, cell].join('/');
    let group = this.groups.get(key);
    if (!group) {
      group = { geometry, material, blocker, placements: [] };
      this.groups.set(key, group);
    }
    transform.updateMatrix();
    group.placements.push({ matrix: transform.matrix.clone(), color });
  }

  flush(scene: THREE.Scene) {
    for (const { geometry, material, blocker, placements } of this.groups.values()) {
      const batch = new THREE.InstancedMesh(geometry, material, placements.length);
      batch.castShadow = batch.receiveShadow = true;
      batch.userData.cameraBlocker = blocker;
      placements.forEach(({ matrix, color }, i) => {
        batch.setMatrixAt(i, matrix);
        if (color) batch.setColorAt(i, color);
      });
      batch.computeBoundingSphere();
      scene.add(batch);
    }
    this.groups.clear();
  }
}

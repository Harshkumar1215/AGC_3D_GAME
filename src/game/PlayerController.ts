import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import RAPIER from '@dimforge/rapier3d-compat';

type MovementInput = { x: number; y: number; lift: number; sprint: boolean; jump: boolean };

export class PlayerController {
  readonly group = new THREE.Group();
  private readonly world: RAPIER.World;
  private readonly body: RAPIER.RigidBody;
  private readonly scene: THREE.Scene;
  private walkCycle = 0;
  get stride() { return this.walkCycle; }
  get airborne() { return this.flying || !this.grounded; }

  flying = false;
  private grounded = false;
  private readonly legs: THREE.Group[] = [];
  private readonly velocity = new THREE.Vector3();
  lastSpeed = 0;

  constructor(world: RAPIER.World, scene: THREE.Scene) {
    this.world = world;
    this.scene = scene;
    const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(2, 1.05, 37)
      .setLinearDamping(1.7)
      .setAngularDamping(1)
      .lockRotations();
    this.body = world.createRigidBody(bodyDesc);
    world.createCollider(RAPIER.ColliderDesc.capsule(0.55, 0.34).setFriction(0.1), this.body);
    this.buildCharacter();
    scene.add(this.group);
  }

  update(dt: number, input: MovementInput, cameraYaw: number): void {
    const forward = new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
    const right = new THREE.Vector3(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));
    const direction = right.multiplyScalar(input.x).addScaledVector(forward, input.y);
    if (direction.lengthSq() > 1) direction.normalize();
    const running = input.sprint && direction.lengthSq() > 0;
    const speed = running ? 8.3 : 4.3;
    const currentVelocity = this.body.linvel();
    const response = Math.min(1, dt * 12);
    this.velocity.set(currentVelocity.x, currentVelocity.y, currentVelocity.z);
    this.velocity.x += (direction.x * speed - this.velocity.x) * response;
    this.velocity.z += (direction.z * speed - this.velocity.z) * response;
    const nearFloor = !!this.world.castRay(
      new RAPIER.Ray(this.body.translation(), {x:0,y:-1,z:0}), 0.98, true,
      undefined, undefined, undefined, this.body
    );
    this.grounded = nearFloor && Math.abs(currentVelocity.y) < 0.55;
    const flying = input.lift > 0 || (this.flying && !(input.lift < 0 && nearFloor));
    if (flying !== this.flying) {
      this.flying = flying;
      this.body.setGravityScale(flying ? 0 : 1, true);
    }
    if (flying) this.velocity.y = input.lift * 6;
    else if (input.jump && this.grounded) this.velocity.y = 5.4;
    this.body.setLinvel({ x: this.velocity.x, y: this.velocity.y, z: this.velocity.z }, true);
    this.lastSpeed = Math.hypot(this.velocity.x, this.velocity.z);

    const position = this.body.translation();
    this.group.position.set(position.x, position.y, position.z);
    this.animate(dt, this.flying ? 0 : this.lastSpeed, running);
    if (!this.flying && this.lastSpeed > 0.5) this.group.position.y += Math.abs(Math.sin(this.walkCycle * 2)) * 0.025;
  }

  position(): THREE.Vector3 {
    const p = this.body.translation();
    return new THREE.Vector3(p.x, p.y, p.z);
  }

  remove(): void {
    this.scene.remove(this.group);
  }

  private buildCharacter(): void {
    const shirt = new THREE.MeshStandardMaterial({ color: '#17191b', roughness: 0.84 });
    const denim = new THREE.MeshStandardMaterial({ color: '#254d78', roughness: 0.88 });
    const shoe = new THREE.MeshStandardMaterial({ color: '#ececea', roughness: 0.72 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.42, 4, 8), shirt);
    torso.position.set(0, 0.1, 0.07);
    torso.scale.z = 0.48;
    torso.castShadow = torso.receiveShadow = true;
    this.group.add(torso);
    for (const x of [-0.13, 0.13]) {
      const leg = new THREE.Group();
      leg.position.set(x, -0.39, 0);
      const trousers = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.45, 4, 8), denim);
      trousers.position.y = -0.12;
      trousers.castShadow = true;
      leg.add(trousers);
      const foot = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.105, 0.3, 3, 0.05), shoe);
      foot.position.set(0, -0.42, -0.065);
      foot.castShadow = true;
      leg.add(foot);
      const sole = new THREE.Mesh(new RoundedBoxGeometry(0.164,0.032,0.305,2,0.016),shirt);
      sole.position.set(0,-0.458,-0.065);
      leg.add(sole);
      for (let i=0;i<3;i++) {
        const lace = new THREE.Mesh(new THREE.BoxGeometry(0.09,0.008,0.009),denim);
        lace.position.set(0,-0.365,-0.105-i*0.021);
        leg.add(lace);
      }
      this.legs.push(leg);
      this.group.add(leg);
    }
  }

  private animate(dt: number, speed: number, running: boolean): void {
    const moving = speed > 0.5;
    this.walkCycle += dt * (running ? 13 : 8) * (moving ? 1 : 0);
    const swing = moving ? Math.sin(this.walkCycle) * (running ? 0.65 : 0.4) : 0;
    this.legs[0].rotation.x = swing;
    this.legs[1].rotation.x = -swing;
  }
}
